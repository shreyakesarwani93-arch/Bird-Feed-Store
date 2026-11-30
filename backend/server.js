require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const Product = require("./Product");
const Order = require("./Order");
const authRoutes = require("./auth");
const authMiddleware = require("./authMiddleware");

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

// Add new product
app.post("/api/products", async (req, res) => {
  try {
    const product = new Product(req.body);
    const savedProduct = await product.save();

    res.status(201).json(savedProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Create order - Login required
app.post("/api/orders", authMiddleware, async (req, res) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order items are required."
      });
    }

    const invalidItems = items.some((item) =>
      !item.productName ||
      !Number.isFinite(Number(item.price)) ||
      Number(item.price) < 0 ||
      !Number.isInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1
    );

    if (invalidItems) {
      return res.status(400).json({
        message: "Invalid order items."
      });
    }

    const totalAmount = items.reduce((total, item) => {
      return total + Number(item.price) * Number(item.quantity);
    }, 0);

    const order = new Order({
      userId: req.user._id,
      customerName: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      items,
      totalAmount
    });

    const savedOrder = await order.save();

    res.status(201).json({
      message: "Order placed successfully!",
      order: savedOrder
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to place order."
    });
  }
});

// Get logged-in customer's orders only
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