require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const Product = require("./Product");
const Order = require("./Order");
const User = require("./User");

const authRoutes = require("./auth");
const authMiddleware = require("./authMiddleware");
const adminMiddleware = authMiddleware.adminMiddleware;

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);

// Home API
app.get("/", (req, res) => {
  res.send("Bird Feed Store Backend is Running!");
});

// Get all products
app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add product
app.post("/api/products", async (req, res) => {
  try {
    const product = new Product(req.body);
    const savedProduct = await product.save();

    res.status(201).json(savedProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Create customer order with stock validation
app.post("/api/orders", authMiddleware, async (req, res) => {
  const session = await mongoose.startSession();

  try {
      
        const { items, deliveryAddress } = req.body;

        if (!deliveryAddress || !deliveryAddress.trim()) {
        return res.status(400).json({
         message: "Delivery address is required."
     });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order items are required."
      });
    }

    const invalidItems = items.some((item) =>
      !mongoose.isValidObjectId(item.productId) ||
      !Number.isInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1
    );

    if (invalidItems) {
      return res.status(400).json({
        message: "Invalid order items."
      });
    }

    // Combine duplicate products
    const quantities = new Map();

    for (const item of items) {
      const id = String(item.productId);
      quantities.set(
        id,
        (quantities.get(id) || 0) + Number(item.quantity)
      );
    }

    let savedOrder;

    await session.withTransaction(async () => {
      const orderItems = [];
      let totalAmount = 0;

      for (const [productId, quantity] of quantities) {
        const product = await Product.findById(productId).session(session);

        if (!product) {
          throw new Error("Product not found.");
        }

        if (product.stock < quantity) {
          throw new Error(
            `${product.name} has only ${product.stock} items available.`
          );
        }

        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            stock: { $gte: quantity }
          },
          {
            $inc: { stock: -quantity }
          },
          {
            new: true,
            session
          }
        );

        if (!updatedProduct) {
          throw new Error(
            `${product.name} is out of stock or stock has changed.`
          );
        }

        orderItems.push({
          productId: product._id,
          productName: product.name,
          quantity,
          price: product.price
        });

        totalAmount += product.price * quantity;
      }

    
    const orders = await Order.create(
  [{
    userId: req.user._id,
    customerName: req.user.name,
    email: req.user.email,
     phone: req.user.phone,
     deliveryAddress: deliveryAddress.trim(),
      items: orderItems,
      totalAmount,
    trackingId: `BFS-${Date.now()}`,

    status: "Pending",

    statusHistory: [{
      status: "Pending",
      updatedAt: new Date(),
      note: "Your order has been placed successfully."
    }]
  }],
  { session }
  );

      savedOrder = orders[0];
    });

    res.status(201).json({
      message: "Order placed successfully!",
      order: savedOrder
    });

 } catch (error) {
  console.log("Order Error:", error);

  const isStockError =
    error.message.includes("has only") ||
    error.message.includes("out of stock");

  const isValidationError =
    error.message.includes("Product not found") ||
    error.message.includes("Invalid order") ||
    error.message.includes("Order items");

  if (isStockError) {
    return res.status(400).json({
      message: "This product is out of stock. Please update your cart and try again."
    });
  }

  if (isValidationError) {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(500).json({
    message: "Unable to place order. Please try again later."
  });

} finally {
  await session.endSession();
}
});


// Customer: View own orders
app.get("/api/orders/my", authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    res.json(orders);

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch your orders."
    });
  }
});


// Admin Dashboard
console.log("NEW ANALYTICS DASHBOARD ROUTE LOADED");

app.get(
  "/api/admin/dashboard",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      console.log("NEW ANALYTICS DASHBOARD ROUTE HIT");

      // Basic Dashboard Counts
      const totalOrders = await Order.countDocuments();

      const totalCustomers = await User.countDocuments({
        role: { $ne: "admin" }
      });

      // New Customers This Month
      const now = new Date();

      const istNow = new Date(
        now.getTime() + 330 * 60 * 1000
      );

      const monthStart = new Date(
        Date.UTC(
          istNow.getUTCFullYear(),
          istNow.getUTCMonth(),
          1
        ) - 330 * 60 * 1000
      );

      const newCustomersThisMonth = await User.countDocuments({
        role: { $ne: "admin" },
        createdAt: { $gte: monthStart }
      });

      // Pending Orders
      const pendingOrders = await Order.countDocuments({
        status: "Pending"
      });

      // Delivered Orders
      const deliveredOrders = await Order.countDocuments({
        status: "Delivered"
      });

      // Total Revenue
      const revenueResult = await Order.aggregate([
        {
          $match: {
            status: { $ne: "Cancelled" }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" }
          }
        }
      ]);

      // Low Stock Products
      const lowStockProducts = await Product.find({
        stock: { $gt: 0, $lte: 5 }
      }).select("name stock");

      // Out of Stock Products
      const outOfStockProducts = await Product.find({
        stock: 0
      }).select("name stock");

      // Last 6 Months Sales
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setDate(1);
      sixMonthsAgo.setHours(0, 0, 0, 0);
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

      const monthlySales = await Order.aggregate([
        {
          $match: {
            status: { $ne: "Cancelled" },
            createdAt: { $gte: sixMonthsAgo }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
                timezone: "Asia/Kolkata"
              }
            },
            totalSales: { $sum: "$totalAmount" },
            totalOrders: { $sum: 1 }
          }
        },
        {
          $sort: { _id: 1 }
        }
      ]);

      // Customer Analytics
      const customerAnalyticsResult = await Order.aggregate([
        {
          $match: {
            status: { $ne: "Cancelled" }
          }
        },
        {
          $group: {
            _id: "$userId",
            customerName: { $first: "$customerName" },
            email: { $first: "$email" },
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
          }
        },
        {
          $facet: {
            repeatCustomers: [
              {
                $match: {
                  totalOrders: { $gt: 1 }
                }
              },
              {
                $count: "count"
              }
            ],
            topCustomers: [
              {
                $sort: {
                  totalSpent: -1
                }
              },
              {
                $limit: 5
              },
              {
                $project: {
                  _id: 0,
                  customerId: "$_id",
                  customerName: 1,
                  email: 1,
                  totalOrders: 1,
                  totalSpent: 1
                }
              }
            ]
          }
        }
      ]);

      const customerAnalytics =
        customerAnalyticsResult[0] || {};
        console.log(
        "CUSTOMER ANALYTICS DEBUG:",
         JSON.stringify(customerAnalyticsResult, null, 2)
       );

      const repeatCustomers =
        customerAnalytics.repeatCustomers?.[0]?.count || 0;

      const topCustomers =
        customerAnalytics.topCustomers || [];

      // Dashboard Response
      res.json({
        analyticsVersion: "NEW-2026",

        totalOrders,
        totalCustomers,
        newCustomersThisMonth,
        repeatCustomers,
        topCustomers,

        pendingOrders,
        deliveredOrders,

        totalRevenue: revenueResult[0]?.total || 0,

        lowStockCount: lowStockProducts.length,
        lowStockProducts,

        outOfStockCount: outOfStockProducts.length,
        outOfStockProducts,

        monthlySales
      });

    } catch (error) {
      console.error("Admin Dashboard Error:", error);

      res.status(500).json({
        message: "Unable to load admin dashboard."
      });
    }
  }
);
      

// Admin: View all customer orders
app.get(
  "/api/admin/orders",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const orders = await Order.find()
        .populate("userId", "name email phone")
        .sort({ createdAt: -1 });

      res.json(orders);

    } catch (error) {
      res.status(500).json({
        message: "Unable to fetch all orders."
      });
    }
  }
);

// Admin: View all registered customers
app.get(
  "/api/admin/customers",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const customers = await User.find({ role: "customer" })
        .select("name email phone createdAt")
        .sort({ createdAt: -1 });

      res.json(customers);

    } catch (error) {
      console.error("Fetch Customers Error:", error);

      res.status(500).json({
        message: "Unable to fetch customers."
      });
    }
  }
);

// Admin: Update product stock
app.patch(
  "/api/admin/products/:id/stock",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { stock } = req.body;

      if (
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        return res.status(400).json({
          message: "Stock must be a valid non-negative number."
        });
      }

      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          message: "Invalid product ID."
        });
      }

      const product = await Product.findByIdAndUpdate(
        req.params.id,
        { stock },
        { new: true, runValidators: true }
      );

      if (!product) {
        return res.status(404).json({
          message: "Product not found."
        });
      }

      res.json({
        message: "Product stock updated successfully!",
        product
      });

    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// Connect MongoDB and start server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB Connection Error:", error);
  });