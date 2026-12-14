"use client";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useEffect, useState } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";


const API = "https://bird-feed-store.onrender.com";

const initialProducts = [
  {
    id: 1,
    name: "Bird Seed Blends",
    description: "Nutritious fortified seed blends for birds. A healthy food mix for pet birds.",
    category: "Bird Food",
    price: 500,
    image: "/bird-seed.jpg",
    details: "Fortified seed blends made for pet birds. Store in a cool and dry place.",
  },
  {
    id: 2,
    name: "Timothy Hay",
    description: "Fresh green Timothy hay for rabbits and guinea pigs.",
    category: "Rabbit Food",
    price: 399,
    image: "/timothy-hay.webp",
    details: "Natural dried Timothy hay. A useful source of fibre for rabbits and guinea pigs.",
  },
  {
    id: 3,
    name: "Calcium Blocks",
    description: "Compressed mineral calcium blocks for healthy small pets.",
    category: "Rabbit Food",
    price: 199,
    image: "/calcium-blocks.jpg",
    details: "Mineral calcium blocks for small pets. Provide according to the product instructions.",
  },
  {
    id: 4,
    name: "Aspen Wood Shavings",
    description: "Clean aspen wood shavings for small animal bedding.",
    category: "Bedding",
    price: 249,
    image: "/aspen-shavings.jpg",
    details: "Clean wood shavings for small animal bedding. Keep bedding dry and replace when needed.",
  },
];

const shopCategories = [
  { name: "Bird food", image: "/images/bird-food.jpg" },
  { name: "Outdoor cages", image: "/images/outdoor-cages.jpg" },
  { name: "Wooden cages", image: "/images/wooden-cages.jpg" },
  { name: "Bird cages", image: "/images/bird-cages.jpg" },
  { name: "Seeds & grains", image: "/images/seeds-grains.jpg" },
];

export default function Home() {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [showMyOrders, setShowMyOrders] = useState(false);

  // LOGIN / SIGNUP STATES
  const [authToken, setAuthToken] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [continueToCheckout, setContinueToCheckout] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice ,setMaxPrice] = useState("");
  const [availability, setAvailability] = useState("All");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  

  const categories = ["All", "Bird Food", "Rabbit Food", "Bedding"];
   
  // ADMIN PANEL STATES
    const [showAdminPanel, setShowAdminPanel] = useState(false);
    const [adminDashboard, setAdminDashboard] = useState(null);
    const [allOrders, setAllOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [isLoadingAdmin, setIsLoadingAdmin] = useState(false);
    const [updatingOrderId, setUpdatingOrderId] = useState(null);
    const [adminProducts, setAdminProducts] = useState([]);
    const [allCustomers, setAllCustomers] = useState([]);
    const [customerSearch, setCustomerSearch] = useState("");
    const [selectedCustomer, setSelectedCustomer] = useState(null);
  
    // RESTORE LOGIN SESSION
  useEffect(() => {
    const savedToken = localStorage.getItem("birdFeedToken");
    const savedUser = localStorage.getItem("birdFeedUser");

    if (savedToken && savedUser) {
      try {
        setAuthToken(savedToken);
        setAuthUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("birdFeedToken");
        localStorage.removeItem("birdFeedUser");
      }
    }
  }, []);

  // LOAD PRODUCTS
  useEffect(() => {
    fetch(`${API}/api/products`)
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load products");
        return response.json();
      })
      .then((data) => {
        console.log("PRODUCT API DATA:",data);
        if (Array.isArray(data) && data.length > 0) {
          setProducts(
            data.map((product) => ({
              ...product,
              id: product.id ?? product._id,
            }))
          );
        }
      })
      .catch((error) => console.log("Using default products:", error));
  }, []);

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("birdFeedToken");
    localStorage.removeItem("birdFeedUser");
    setAuthToken("");
    setAuthUser(null);
    setMyOrders([]);
    setShowMyOrders(false);
    setShowCheckout(false);
    alert("You have been logged out.");
  };

  // LOGIN / SIGNUP
  const handleAuthentication = async () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      alert("Please enter your email and password.");
      return;
    }

    if (authMode === "signup") {
      if (!authName.trim() || !authPhone.trim()) {
        alert("Please enter your name and mobile number.");
        return;
      }

      if (!/^\d{10}$/.test(authPhone.trim())) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
      }

      if (authPassword.length < 8) {
        alert("Password must be at least 8 characters.");
        return;
      }
    }

    try {
      setIsAuthenticating(true);

      const endpoint =
        authMode === "signup" ? "/api/auth/signup" : "/api/auth/login";

      const body =
        authMode === "signup"
          ? {
              name: authName.trim(),
              phone: authPhone.trim(),
              email: authEmail.trim(),
              password: authPassword,
            }
          : {
              email: authEmail.trim(),
              password: authPassword,
            };

      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Login response is incomplete. Please try again.");
      }

      localStorage.setItem("birdFeedToken", data.token);
      localStorage.setItem("birdFeedUser", JSON.stringify(data.user));

      setAuthToken(data.token);
      setAuthUser(data.user);
      setShowAuth(false);
      setAuthPassword("");
      setAuthName("");
      setAuthPhone("");
      setAuthEmail("");

      alert(data.message || "Login successful!");

      if (continueToCheckout) {
        setShowCheckout(true);
        setContinueToCheckout(false);
      }
    } catch (error) {
      console.error("UPDATED ORDER ERROR:", error);
      alert(error.message || "Something went wrong."); 
    } finally {
      setIsAuthenticating(false);
    }
  };

  // OPEN CHECKOUT
  const openCheckout = () => {
    if (!authToken || !authUser) {
      setContinueToCheckout(true);
      setAuthMode("login");
      setShowCart(false);
      setShowAuth(true);
      alert("Please login or create an account before checkout.");
      return;
    }

    setShowCheckout(true);
  };

 // ADD TO CART
const addToCart = (product) => {
  const availableStock = Number(product.stock);

  if (!Number.isFinite(availableStock) || availableStock <= 0) {
    alert("Sorry! This product is out of stock.");
    return;
  }

  setCart((previousCart) => {
    const existingProduct = previousCart.find(
      (item) => String(item.id) === String(product.id)
    );

    const currentQuantity = existingProduct
      ? existingProduct.quantity
      : 0;

    if (currentQuantity >= availableStock) {
      alert("Available stock limit reached!");
      return previousCart;
    }

    if (existingProduct) {
      return previousCart.map((item) =>
        String(item.id) === String(product.id)
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    }

    return [...previousCart, { ...product, quantity: 1 }];
  });

  setSelectedProduct(null);
  alert("Product added to cart!");
};

 // CHANGE QUANTITY
  const changeQuantity = (productId, amount) => {
    setCart((previousCart) =>
      previousCart.map((item) =>
        String(item.id) === String(productId)
          ? { ...item, quantity: Math.max(1, item.quantity + amount) }
          : item
      )
    );
  };

  // REMOVE FROM CART
  const removeFromCart = (productId) => {
    setCart((previousCart) =>
      previousCart.filter((item) => String(item.id) !== String(productId))
    );
  };

// FILTER PRODUCTS
const filteredProducts = products.filter((product) => {
  const searchText = search.toLowerCase().trim();

  const matchesSearch =
    product.name?.toLowerCase().includes(searchText) ||
    product.description?.toLowerCase().includes(searchText) ||
    product.category?.toLowerCase().includes(searchText);

  const matchesCategory =
    category === "All" || product.category === category;

  const price = Number(product.price);

  const matchesMinPrice =
    minPrice === "" || price >= Number(minPrice);

  const matchesMaxPrice =
    maxPrice === "" || price <= Number(maxPrice);

  const matchesAvailability =
    availability === "All" ||
    (availability === "In Stock" && Number(product.stock) > 0) ||
    (availability === "Out of Stock" && Number(product.stock) === 0);

  return (
    matchesSearch &&
    matchesCategory &&
    matchesMinPrice &&
    matchesMaxPrice &&
    matchesAvailability
  );
});
  // CART TOTAL
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  // PLACE ORDER - LOGIN REQUIRED
const placeOrder = async () => {
  if (!authToken || !authUser) {
    setShowCheckout(false);
    setAuthMode("login");
    setContinueToCheckout(true);
    setShowAuth(true);
    return;
  }

  
  if (cart.length === 0) {
  alert("Your cart is empty.");
  return;
}

   if (!deliveryAddress.trim()) {
  alert("Please enter your complete delivery address.");
  return;
}

  try {
    setIsPlacingOrder(true);

   
const response = await fetch(`${API}/api/orders`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${authToken}`,
  },
  body: JSON.stringify({
    deliveryAddress: deliveryAddress.trim(),

    items: cart.map((item) => ({
      productId: item._id || item.id,
      productName: item.name,
      quantity: item.quantity,
      price: Number(item.price),
    })),
  }),
});

const data = await response.json();

if (!response.ok) {
  if (response.status === 401) {
    handleLogout();
    setAuthMode("login");
    setShowAuth(true);
  }

  throw new Error(data.message || "Order could not be placed.");
}

alert("Order placed successfully! Order ID: " + data.order._id);

setCart([]);
setDeliveryAddress("");
setShowCheckout(false);
setShowCart(false);
fetchMyOrders();

} catch (error) {
  console.error("Order error:", error);
  alert(error.message || "Something went wrong.");
} finally {
  setIsPlacingOrder(false);
}
};


  // FETCH ONLY LOGGED-IN CUSTOMER ORDERS
  const fetchMyOrders = async () => {
    if (!authToken) {
      setAuthMode("login");
      setShowAuth(true);
      alert("Please login to view your orders.");
      return;
    }

    try {
      const response = await fetch(`${API}/api/orders/my`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          handleLogout();
          setAuthMode("login");
          setShowAuth(true);
        }
        throw new Error(data.message || "Unable to fetch orders.");
      }

      setMyOrders(data);
      setShowMyOrders(true);

      if (data.length === 0) {
        alert("You have not placed any orders yet.");
      }
    } catch (error) {
      console.error("My Orders Error:", error);
      alert(error.message || "Something went wrong.");
    }
  };



 // CREATE ORDER INVOICE PDF
const createInvoicePDF = (order) => {
  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text("Bird Feed Store", 14, 20);

  doc.setFontSize(14);
  doc.text("ORDER INVOICE", 14, 32);

  doc.setFontSize(10);
  doc.text(`Invoice Number: ${order._id}`, 14, 42);

  doc.text(
    `Order Date: ${
      order.createdAt
        ? new Date(order.createdAt).toLocaleDateString()
        : "Not available"
    }`,
    14,
    49
  );

  doc.text(`Customer: ${order.customerName || "Not available"}`, 14, 60);
  doc.text(`Email: ${order.email || "Not available"}`, 14, 67);
  doc.text(`Phone: ${order.phone || "Not available"}`, 14, 74);

  const address =
    typeof order.deliveryAddress === "string"
      ? order.deliveryAddress
      : order.deliveryAddress
        ? [
            order.deliveryAddress.addressLine,
            order.deliveryAddress.city,
            order.deliveryAddress.state,
            order.deliveryAddress.postalCode,
            order.deliveryAddress.country,
          ]
            .filter(Boolean)
            .join(", ")
        : "Not available";

  doc.text("Delivery Address:", 14, 85);

  const addressLines = doc.splitTextToSize(address, 180);
  doc.text(addressLines, 14, 92);

  const tableStartY = 92 + addressLines.length * 6 + 5;

  autoTable(doc, {
    startY: tableStartY,
    head: [["Product", "Quantity", "Price", "Subtotal"]],
    body: (order.items || []).map((item) => [
      item.productName || "Product",
      String(item.quantity || 0),
      `Rs. ${Number(item.price || 0)}`,
      `Rs. ${
        Number(item.price || 0) * Number(item.quantity || 0)
      }`,
    ]),
    theme: "grid",
  });

  const finalY = (doc.lastAutoTable?.finalY || tableStartY + 20) + 12;

  doc.setFontSize(12);

  doc.text(
    `Total Amount: Rs. ${Number(order.totalAmount || 0)}`,
    14,
    finalY
  );

  doc.text(
    `Order Status: ${order.status || "Pending"}`,
    14,
    finalY + 9
  );

  return doc;
};


// DOWNLOAD ORDER INVOICE PDF
const downloadInvoice = (order) => {
  const doc = createInvoicePDF(order);
  doc.save(`Invoice-${order._id}.pdf`);
};


// PRINT ORDER INVOICE
const printInvoice = (order) => {
  const doc = createInvoicePDF(order);

  doc.autoPrint();

  window.open(doc.output("bloburl"), "_blank");
};


// FETCH ADMIN DASHBOARD DATA
const fetchAdminData = async () => {
  if (!authToken || authUser?.role !== "admin") {
    alert("Access denied. Admin only.");
    return;
  }

  try {
    setIsLoadingAdmin(true);

    const headers = {
      Authorization: `Bearer ${authToken}`,
    };

   const [
  dashboardResponse,
  ordersResponse,
  productsResponse,
  customersResponse,
] = await Promise.all([
  fetch(`${API}/api/admin/dashboard`, { headers }),
  fetch(`${API}/api/admin/orders`, { headers }),
  fetch(`${API}/api/products`),
  fetch(`${API}/api/admin/customers`, { headers }),
]);

    const dashboardData = await dashboardResponse.json();
    const ordersData = await ordersResponse.json();
    const productsData = await productsResponse.json();
    const customersData = await customersResponse.json();

    console.log("Products API Status:", productsResponse.status);
    console.log("Products Data:", productsData);

    if (!dashboardResponse.ok) {
      throw new Error(
        dashboardData.message || "Unable to load dashboard."
      );
    }

    if (!ordersResponse.ok) {
      throw new Error(
        ordersData.message || "Unable to load orders."
      );
    }

    if (!productsResponse.ok) {
      throw new Error(
        productsData.message || "Unable to load products."
      );
    }

    if (!customersResponse.ok) {
  throw new Error(
    customersData.message || "Unable to load customers."
  );
}

    setAdminProducts(productsData);
    setAllCustomers(customersData);
    setAdminDashboard(dashboardData);
    console.log("ADMIN DASHBOARD DATA:", dashboardData);
    setAllOrders(ordersData);

    setShowMyOrders(false);
    setShowCart(false);
    setShowAdminPanel(true);

  } catch (error) {
    console.error("Admin Dashboard Error:", error);
    alert(error.message || "Unable to load Admin Panel.");
  } finally {
    setIsLoadingAdmin(false);
  }
};


  // UPDATE ORDER STATUS
const updateOrderStatus = async (orderId, newStatus) => {
  try {
    setUpdatingOrderId(orderId);

    const response = await fetch(
      `${API}/api/admin/orders/${orderId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: newStatus }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to update order status.");
    }

   setAllOrders((previousOrders) =>
      previousOrders.map((order) =>
      order._id === orderId
      ? data.order
      : order
  )
);
    alert("Order status updated successfully!");

    // Refresh dashboard counts
    const dashboardResponse = await fetch(
      `${API}/api/admin/dashboard`,
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      }
    );

    if (dashboardResponse.ok) {
      const dashboardData = await dashboardResponse.json();
      setAdminDashboard(dashboardData);
    }

  } catch (error) {
    alert(error.message || "Something went wrong.");
  } finally {
    setUpdatingOrderId(null);
  }
};


// UPDATE PRODUCT STOCK
const updateProductStock = async (productId, currentStock) => {
  const newStock = window.prompt(
    "Enter new stock quantity:",
    currentStock
  );

  if (newStock === null) return;

  const stock = Number(newStock);

  if (!Number.isInteger(stock) || stock < 0) {
    alert("Please enter a valid stock quantity.");
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/admin/products/${productId}/stock`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ stock }),
      }
    );

    const responseText = await response.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error("Backend returned an invalid response.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Unable to update stock.");
    }

    // Update product stock
    setAdminProducts((prevProducts) =>
      prevProducts.map((product) =>
        product._id === productId
          ? { ...product, stock: data.product.stock }
          : product
      )
    );

    // Refresh dashboard stock alerts
    try {
      const dashboardResponse = await fetch(
        `${API}/api/admin/dashboard`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const dashboardData = await dashboardResponse.json();

      if (!dashboardResponse.ok) {
        throw new Error(
          dashboardData.message || "Dashboard refresh failed."
        );
      }

      setAdminDashboard(dashboardData);

    } catch (refreshError) {
      console.error("Dashboard Refresh Error:", refreshError);
      alert("Stock updated, but dashboard alerts could not refresh. Please reopen Admin Panel.");
      return;
    }

    alert("Product stock and dashboard alerts updated successfully!");

  } catch (error) {
    console.error("Stock Update Error:", error);
    alert(error.message || "Something went wrong.");
  }
};


  // CATEGORY CLICK
  const selectShopCategory = (categoryName) => {
    setCategory(categoryName === "Bird food" ? "Bird Food" : "All");

    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <main>
      {/* NAVBAR */}
      <header className="navbar" id="home">
        <a href="#home" className="brand">
          <span className="brand-icon">🦜</span>
          <span>
            <strong>Bird Feed Store</strong>
            <small>FEED · CARE · LOVE</small>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#shop">Shop</a>
          <a href="#about">About</a>
          <a href="#why-us">Why Us</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="nav-actions">
          {authUser ? (
            <>
              <span className="user-greeting">
                Hi, {authUser.name}
                <small>Role: {authUser?.role || "Missing"}</small>
              </span>
              {authUser.role === "admin" && (
                <button
                  className="outline-btn"
                  onClick={fetchAdminData}
                  disabled={isLoadingAdmin}
                  >
                    {isLoadingAdmin ? "Loading..." :
                   "Admin Panel"}
                </button>
              )}
              <button className="outline-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <button
              className="outline-btn"
              onClick={() => {
                setAuthMode("login");
                setShowAuth(true);
              }}
            >
              Login / Signup
            </button>
          )}

          <button
            className="nav-icon cart-nav"
            onClick={() => setShowCart(!showCart)}
            aria-label="Open shopping cart"
          >
            🛒 <span>{cartCount}</span>
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">FEED · CARE · LOVE</span>
          <h1>
            Happy Birds.
            <br />
            Happy You.
          </h1>
          <p>
            Premium bird food, feeders & accessories for a
            healthier, happier flock.
          </p>
          <a href="#shop" className="primary-btn">Shop Now</a>
          <small className="hero-note">
            Bird food / Feeders / Everyday essentials
          </small>
        </div>

        <div className="hero-image">
          <img
            src="/images/hero-birds.png"
            alt="Colorful birds eating seeds from a bird feeder"
          />
          <div className="hero-image-label">
            Healthy Food for Happy Birds
          </div>
        </div>
      </section>

      {/* SHOP BY CATEGORY */}
      <section className="category-section">
        <div className="section-heading">
          <span className="eyebrow">FIND THEIR FAVOURITES</span>
          <h2>Shop By Category</h2>
        </div>

        <div className="category-grid">
          {shopCategories.map((item) => (
            <button
              className="category-card"
              key={item.name}
              onClick={() => selectShopCategory(item.name)}
            >
              <div className="category-art">
                <img src={item.image} alt={item.name} />
              </div>
              <strong>{item.name}</strong>
            </button>
          ))}
        </div>

        <p className="category-note">
          Explore our categories. The product list below includes your
          existing store products.
        </p>
      </section>

      {/* PRODUCTS */}
      <section className="products-section" id="shop">
        <div className="section-heading products-heading">
          <div>
            <span className="eyebrow">A LITTLE CARE, EVERY DAY</span>
            <h2>Best Selling Products</h2>
          </div>
          <a href="#shop" className="text-link">Browse the shop →</a>
        </div>

        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="categories">
          {categories.map((item) => (
            <button
              key={item}
              className={`category-btn ${category === item ? "active" : ""}`}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="filter-panel">
  <h3>Filter Products</h3>

  <div className="filter-group">
    <label>Minimum Price (₹)</label>
    <input
      type="number"
      placeholder="Min price"
      value={minPrice}
      onChange={(e) => setMinPrice(e.target.value)}
    />
  </div>

  <div className="filter-group">
    <label>Maximum Price (₹)</label>
    <input
      type="number"
      placeholder="Max price"
      value={maxPrice}
      onChange={(e) => setMaxPrice(e.target.value)}
    />
  </div>

  <div className="filter-group">
    <label>Availability</label>
    <select
      value={availability}
      onChange={(e) => setAvailability(e.target.value)}
    >
      <option value="All">All Products</option>
      <option value="In Stock">In Stock</option>
      <option value="Out of Stock">Out of Stock</option>
    </select>
  </div>

  <button
    className="outline-btn"
    onClick={() => {
      setMinPrice("");
      setMaxPrice("");
      setAvailability("All");
      setSearch("");
      setCategory("All");
    }}
  >
    Clear Filters
  </button>
</div>

      <div className="product-grid">
  {filteredProducts.length > 0 ? (
    filteredProducts.map((product) => {
      const isOutOfStock = Number(product.stock ?? 0) <= 0;

      return (
        <article className="product-card" key={product.id}>
          <button
            className="product-photo-button"
            onClick={() => setSelectedProduct(product)}
            aria-label={`View ${product.name} details`}
          >
            <img
              className="product-image"
              src={product.image}
              alt={product.name}
            />
          </button>

          <div className="product-info">
            <span className="product-category">
              {product.category}
            </span>

            <h3>{product.name}</h3>

            <p className="product-description">
              {product.description}
            </p>

            <p className="product-price">₹{Number(product.price) || 0}</p>

            <p className={isOutOfStock ? "out-of-stock" : "in-stock"}>
              {isOutOfStock ? "Out of Stock" : "In Stock"}
            </p>

            <button
              className="outline-btn"
              onClick={() => addToCart(product)}
              disabled={isOutOfStock}
            >
              {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </button>

            <button
              className="details-link"
              onClick={() => setSelectedProduct(product)}
            >
              View Details
            </button>

          </div>
        </article>
      );
    })
  ) : (
    <p className="no-products">Product Not Found!</p>
  )}
</div>
</section>
      {/* WHY CHOOSE US */}
      <section className="why-section" id="why-us">
        <h2>Why Choose Us?</h2>

        <div className="why-grid">
          <div>
            <strong>01&nbsp; Trust Worthy</strong>
            <p>Care in every little detail.</p>
          </div>

          <div>
            <strong>02&nbsp; Fast Delivery</strong>
            <p>From our store to their nest.</p>
          </div>

          <div>
            <strong>03&nbsp; Bird Friendly</strong>
            <p>Made for everyday bird care.</p>
          </div>

          <div>
            <strong>04&nbsp; Support</strong>
            <p>We are here when you need us.</p>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="about-section" id="about">
        <h2>About Bird Feed Store</h2>
        <p>
          We believe happy birds start with good care. Explore food,
          bedding and everyday essentials for your pets.
        </p>
      </section>

      {/* MY ORDERS */}
      <section className="orders-section">
        <h2>My Orders 📦</h2>

        <p>
          {authUser
            ? "View your orders placed using your account."
            : "Please login to view your orders."}
        </p>

        <button className="primary-btn" onClick={fetchMyOrders}>
          View My Orders
        </button>

        {showMyOrders && (
  <div className="orders-list">
    {myOrders.length === 0 ? (
      <p>No orders found.</p>
    ) : (
      myOrders.map((order) => {
        const trackingSteps = [
          "Pending",
          "Approved",
          "Packed",
          "Shipped",
          "Out for Delivery",
          "Delivered",
        ];

        const currentIndex = trackingSteps.indexOf(order.status);

        return (
          <div className="order-card" key={order._id}>
            <h3>Order ID: {order._id}</h3>
            <button
              className="primary-btn"
              onClick={() => setSelectedOrder(order)}
           >
              View Details
             </button>

             <button
                className="primary-btn"
                onClick={() => downloadInvoice(order)}
              >
                Download Invoice PDF
            </button>
           
              <button
               className="primary-btn"
               onClick={() => printInvoice(order)}
           >
               Print Invoice
            </button>

            <p>Customer: {order.customerName}</p>
            <p>Phone: {order.phone}</p>

            <p>
               <strong>Delivery Address:</strong>{" "}
               {typeof order.deliveryAddress === "string"
                ? order.deliveryAddress
                 : order.deliveryAddress
               ? [
               order.deliveryAddress.addressLine,
               order.deliveryAddress.city,
              order.deliveryAddress.state,
              order.deliveryAddress.postalCode,
               order.deliveryAddress.country,
              ]
                .filter(Boolean)
                .join(", ")
                : "Not available"}
            </p>

           <p>
                 <strong>Delivery Address:</strong>{" "}
                 {typeof order.deliveryAddress === "string"
                  ? order.deliveryAddress
                : order.deliveryAddress
               ? [
          order.deliveryAddress.addressLine,
          order.deliveryAddress.city,
          order.deliveryAddress.state,
          order.deliveryAddress.postalCode,
          order.deliveryAddress.country,
        ]
          .filter(Boolean)
          .join(", ")
      : "Not available"}
    </p>

            <p>
              <strong>Status:</strong> {order.status}
            </p>

            <p>
              <strong>Total:</strong> ₹{order.totalAmount}
            </p>

            <p>
              Date:{" "}
              {order.createdAt
                ? new Date(order.createdAt).toLocaleDateString()
                : "Not available"}
            </p>

            <div className="tracking-details">
              <h3>Track Your Order</h3>

              <p>
                <strong>Tracking ID:</strong>{" "}
                {order.trackingId || "Not available"}
              </p>

              {order.courierName && (
                <p>
                  <strong>Courier:</strong> {order.courierName}
                </p>
              )}

              {order.estimatedDelivery && (
                <p>
                  <strong>Estimated Delivery:</strong>{" "}
                  {new Date(order.estimatedDelivery).toLocaleDateString()}
                </p>
              )}

              {order.status === "Cancelled" ? (
                <p className="tracking-cancelled">
                  Your order has been cancelled.
                </p>
              ) : (
                <div className="tracking-timeline">
                  {trackingSteps.map((step, index) => {
                    const completed = currentIndex >= index;

                    const historyEntry = order.statusHistory?.find(
                      (entry) => entry.status === step
                    );

                    return (
                      <div
                        className={`tracking-step ${
                          completed ? "completed" : ""
                        }`}
                        key={step}
                      >
                        <div className="tracking-dot">
                          {completed ? "✓" : index + 1}
                        </div>

                        <div className="tracking-step-info">
                          <strong>{step}</strong>

                          {historyEntry && (
                            <p>
                              {new Date(
                                historyEntry.updatedAt
                              ).toLocaleString()}
                            </p>
                          )}

                          {historyEntry?.note && (
                            <p>{historyEntry.note}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <h4>Order Items</h4>

            {order.items?.map((item, index) => (
              <p key={index}>
                {item.productName} × {item.quantity} — ₹
                {item.price * item.quantity}
              </p>
            ))}
          </div>
        );
      })
    )}
  </div>
)}
</section>
      {/* ADMIN DASHBOARD */}
      {showAdminPanel && authUser?.role === "admin" && (
        <section className="orders-section admin-section">
          <div className="panel-heading">
            <h2>Admin Dashboard 📊</h2>

            <button
              className="close-btn"
              onClick={() => setShowAdminPanel(false)}
            >
              ×
            </button>
          </div>

       
{isLoadingAdmin ? (
  <p>Loading dashboard...</p>
) : adminDashboard ? (
  <>
    {/* ADMIN DASHBOARD STATS */}
    <div className="admin-stats">
      <div className="order-card">
        <h3>Total Orders</h3>
        <p>{adminDashboard.totalOrders ?? 0}</p>
      </div>

      <div className="order-card">
        <h3>Total Customers</h3>
        <p>{adminDashboard.totalCustomers ?? 0}</p>
      </div>

      <div className="order-card">
        <h3>Pending Orders</h3>
        <p>{adminDashboard.pendingOrders ?? 0}</p>
      </div>

      <div className="order-card">
        <h3>Delivered Orders</h3>
        <p>{adminDashboard.deliveredOrders ?? 0}</p>
      </div>

      <div className="order-card">
        <h3>Total Revenue</h3>
        <p>₹{adminDashboard.totalRevenue ?? 0}</p>
      </div>
    </div>
 
      {/* CUSTOMER MANAGEMENT */}
<h2>👥 Customer Management</h2>
<div className="customer-search-box">
  <input
    type="text"
    placeholder="🔍 Search by name, email or phone..."
    value={customerSearch}
    onChange={(e) => setCustomerSearch(e.target.value)}
  />
</div>

<div className="order-card">
  {allCustomers.length > 0 ? (
    <div className="table-responsive">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Customer Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Registration Date</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {allCustomers
           .filter((customer) => {
          const search = customerSearch.toLowerCase();

          return (
          customer.name?.toLowerCase().includes(search) ||
          customer.email?.toLowerCase().includes(search) ||
           customer.phone?.includes(customerSearch)
        );
        })
           .map((customer) => (
            <tr key={customer._id}>
              <td>{customer.name}</td>
              <td>{customer.email}</td>
              <td>{customer.phone || "N/A"}</td>
              <td>
                {customer.createdAt
                  ? new Date(customer.createdAt).toLocaleDateString("en-IN")
                  : "N/A"}
              </td>
              <td>
              <button
             className="view-orders-btn"
             onClick={() => setSelectedCustomer(customer)}
           >
            View Orders
            </button>
            </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>No registered customers found.</p>
  )}
</div>

{/* SELECTED CUSTOMER ORDER HISTORY */}
{selectedCustomer && (
 <div className="order-card customer-order-history">
    <h2>📦 Order History - {selectedCustomer.name}</h2>

    <button
      type="button"
      onClick={() => setSelectedCustomer(null)}
    >
      Close
    </button>

    {allOrders.filter(
      (order) =>
        String(order.userId?._id || order.userId) ===
        String(selectedCustomer._id)
    ).length > 0 ? (
      <div className="table-responsive">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Order Date</th>
              <th>Total Amount</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {allOrders
              .filter(
                (order) =>
                  String(order.userId?._id || order.userId) ===
                  String(selectedCustomer._id)
              )
              .map((order) => (
                <tr key={order._id}>
                  <td>{order._id.slice(-8)}</td>
                  <td>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString("en-IN")
                      : "N/A"}
                  </td>
                  <td>₹{order.totalAmount ?? 0}</td>
                 <td>
                  <span className={`status-badge status-${order.status
                  ?.toLowerCase()
                  .replace(/\s+/g, "-")}`}>
                 {order.status}
                 </span>
                 </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p>No orders found for this customer.</p>
    )}
  </div>
)}

    {/* CUSTOMER ANALYTICS */}
    <h2>👥 Customer Analytics</h2>

    <div className="admin-stats">
      <div className="order-card">
        <h3>New Customers This Month</h3>
        <p>{adminDashboard.newCustomersThisMonth ?? 0}</p>
      </div>

      <div className="order-card">
        <h3>Repeat Customers</h3>
        <p>{adminDashboard.repeatCustomers ?? 0}</p>
      </div>
    </div>

    {/* TOP 5 CUSTOMERS */}
    <h2>🏆 Top 5 Customers</h2>

    <div className="order-card">
      {adminDashboard.topCustomers?.length > 0 ? (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Email</th>
                <th>Total Orders</th>
                <th>Total Spent</th>
              </tr>
            </thead>

            <tbody>
              {adminDashboard.topCustomers.map((customer) => (
                <tr key={customer.customerId}>
                  <td>{customer.customerName}</td>
                  <td>{customer.email || "N/A"}</td>
                  <td>{customer.totalOrders}</td>
                  <td>₹{customer.totalSpent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No customer purchase data available yet.</p>
      )}
    </div>

    {/* MONTHLY SALES OVERVIEW */}
    <h2>📊 Monthly Sales Overview</h2>

    <div className="order-card monthly-sales-chart">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart
          data={Array.from({ length: 6 }, (_, index) => {
            const date = new Date();
            date.setDate(1);
            date.setMonth(date.getMonth() - (5 - index));

            const key =
              `${date.getFullYear()}-${String(
                date.getMonth() + 1
              ).padStart(2, "0")}`;

            const sale = adminDashboard.monthlySales?.find(
              (item) => item._id === key
            );

            return {
              month: date.toLocaleString("en-IN", {
                month: "short"
              }),
              totalSales: sale?.totalSales || 0
            };
          })}
          margin={{ top: 20, right: 20, left: 10, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip
            formatter={(value) => [`₹${value}`, "Sales"]}
          />
          <Bar
            dataKey="totalSales"
            fill="#2e8b57"
            name="Monthly Sales"
            barSize={50}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  

{/* STOCK ALERTS */}
<div className="admin-stats">
  <div className="order-card">
    <h3>⚠️ Low Stock Products</h3>
    <p>{adminDashboard.lowStockCount ?? 0}</p>
    <small>Products with stock of 5 or less</small>
  </div>

  <div className="order-card">
    <h3>🚫 Out of Stock Products</h3>
    <p>{adminDashboard.outOfStockCount ?? 0}</p>
    <small>Products currently unavailable</small>
  </div>
</div>

{/* LOW STOCK PRODUCT LIST */}
<h2>⚠️ Low Stock Alerts</h2>

{adminDashboard.lowStockProducts?.length > 0 ? (
  <div className="orders-list">
    {adminDashboard.lowStockProducts.map((product) => (
      <div className="order-card" key={product._id}>
        <h3>{product.name}</h3>
        <p>
          Remaining Stock: <strong>{product.stock}</strong>
        </p>
        <p>Please update product stock soon.</p>
      </div>
    ))}
  </div>
) : (
  <p>All products have sufficient stock.</p>
)}

{/* OUT OF STOCK PRODUCT LIST */}
<h2>🚫 Out of Stock Products</h2>

{adminDashboard.outOfStockProducts?.length > 0 ? (
  <div className="orders-list">
    {adminDashboard.outOfStockProducts.map((product) => (
      <div className="order-card" key={product._id}>
        <h3>{product.name}</h3>
        <p><strong>Stock: 0</strong></p>
        <p>This product is currently unavailable.</p>
      </div>
    ))}
  </div>
) : (
  <p>No products are out of stock.</p>
)}

<h2>📊 Stock Summary</h2>

<div className="stock-summary">

  <div className="stock-summary-card">
    <h3>Total Products</h3>
    <p>{adminProducts.length}</p>
  </div>

  <div className="stock-summary-card">
    <h3>In Stock</h3>
    <p>
      {adminProducts.filter(
        (product) => Number(product.stock ?? 0) > 5
      ).length}
    </p>
  </div>

  <div className="stock-summary-card">
    <h3>Low Stock</h3>
    <p>
      {adminProducts.filter(
        (product) =>
          Number(product.stock ?? 0) > 0 &&
          Number(product.stock ?? 0) <= 5
      ).length}
    </p>
  </div>

  <div className="stock-summary-card">
    <h3>Out of Stock</h3>
    <p>
      {adminProducts.filter(
        (product) => Number(product.stock ?? 0) === 0
      ).length}
    </p>
  </div>

</div>


              <h2>Manage Product Stock 📦</h2>

<div className="orders-list">
  {adminProducts.map((product) => (
    <div className="order-card" key={product._id}>
      <h3>{product.name}</h3>

      <p>Category: {product.category}</p>
      <p>Price: ₹{product.price}</p>

      <p>
        Current Stock: <strong>{product.stock ?? 0}</strong>
      </p>

     <p>
          Stock Status:{" "}
         <strong
           className={`stock-status ${
            Number(product.stock ?? 0) === 0
            ? "out-of-stock"
            : Number(product.stock ?? 0) <= 5
          ? "low-stock"
          : "in-stock"
         }`}
       >
          {Number(product.stock ?? 0) === 0
          ? "Out of Stock"
           : Number(product.stock ?? 0) <= 5
            ? "Low Stock"
           : "In Stock"}
          </strong>
     </p>
      <button
        className="primary-btn"
        onClick={() =>
          updateProductStock(product._id, product.stock ?? 0)
        }
      >
        Update Stock
      </button>
    </div>
  ))}
</div>

<h2>🕒 Recent Orders</h2>

{allOrders.length === 0 ? (
  <p>No recent orders found.</p>
) : (
  <div className="orders-list">
    {allOrders.slice(0, 5).map((order) => (
      <div className="order-card" key={order._id}>
        <h3>Order ID: {order._id}</h3>

        <p>Customer: {order.customerName}</p>

        <p>
          Amount: ₹{order.totalAmount}
        </p>

        <p>
          Date:{" "}
          {order.createdAt
            ? new Date(order.createdAt).toLocaleDateString()
            : "Not available"}
        </p>

        <p>
          Order Status: <strong>{order.status}</strong>
        </p>
      </div>
    ))}
  </div>
)}

              <h2>All Customer Orders 📦</h2>

              {allOrders.length === 0 ? (
                <p>No customer orders found.</p>
              ) : (
                <div className="orders-list">
                  {allOrders.map((order) => (
                    <div className="order-card" key={order._id}>
                      <h3>Order ID: {order._id}</h3>

                      <p>Customer: {order.customerName}</p>
                      <p>Email: {order.email}</p>
                      <p>Phone: {order.phone}</p>
                      <p>Delivery Address: {order.deliveryAddress || "Not available"}</p>
                      <p>Total Amount: ₹{order.totalAmount}</p>

                      <p>
                        Date:{" "}
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleDateString()
                          : "Not available"}
                      </p>

                      <h4>Products:</h4>

                      {order.items?.map((item, index) => (
                        <p key={index}>
                          {item.productName} × {item.quantity} — ₹
                          {item.price * item.quantity}
                        </p>
                      ))}

                      <p>
                        <strong>Current Status: {order.status}</strong>
                      </p>

                      <label>Update Order Status:</label>

                      <select
                        value={order.status}
                        disabled={updatingOrderId === order._id}
                        onChange={(e) =>
                          updateOrderStatus(order._id, e.target.value)
                        }
                      >
                       <option value="Pending">Pending</option>
                       <option value="Approved">Approved</option>
                       <option value="Packed">Packed</option>
                       <option value="Shipped">Shipped</option>
                       <option value="Out for Delivery">Out for Delivery</option>
                       <option value="Delivered">Delivered</option>
                       <option value="Cancelled">Cancelled</option>
                      </select>

                      {updatingOrderId === order._id && (
                        <p>Updating status...</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p>Unable to load dashboard data.</p>
          )}
        </section>
      )}

      {/* ADMIN ORDER DETAILS MODAL */}
{selectedOrder && (
  <div
    className="modal-overlay"
    onClick={() => setSelectedOrder(null)}
  >
    <div
      className="modal-box"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="close-btn modal-close"
        onClick={() => setSelectedOrder(null)}
      >
        ×
      </button>

      <h2>Order Details 📦</h2>

      <p><strong>Order ID:</strong> {selectedOrder._id}</p>
      <p><strong>Customer:</strong> {selectedOrder.customerName}</p>
      <p><strong>Email:</strong> {selectedOrder.email}</p>
      <p><strong>Phone:</strong> {selectedOrder.phone}</p>

      <p>
        <strong>Delivery Address:</strong>{" "}
        {typeof selectedOrder.deliveryAddress === "string"
          ? selectedOrder.deliveryAddress
          : selectedOrder.deliveryAddress
            ? [
                selectedOrder.deliveryAddress.addressLine,
                selectedOrder.deliveryAddress.city,
                selectedOrder.deliveryAddress.state,
                selectedOrder.deliveryAddress.postalCode,
                selectedOrder.deliveryAddress.country,
              ].filter(Boolean).join(", ")
            : "Not available"}
      </p>

      <p>
        <strong>Order Date:</strong>{" "}
        {selectedOrder.createdAt
          ? new Date(selectedOrder.createdAt).toLocaleDateString()
          : "Not available"}
      </p>

      <h3>Products</h3>

      {selectedOrder.items?.map((item, index) => (
        <p key={index}>
          {item.productName} × {item.quantity} — ₹
          {item.price * item.quantity}
        </p>
      ))}

      <h3>Total Amount: ₹{selectedOrder.totalAmount}</h3>

      <p>
        <strong>Order Status:</strong> {selectedOrder.status}
      </p>

      <button
        className="primary-btn full-btn"
        onClick={() => setSelectedOrder(null)}
      >
        Close
      </button>
    </div>
  </div>
 )}

      {/* CART */}
      {showCart && (
        <section className="cart-panel">
          <div className="panel-heading">
            <h2>My Shopping Cart 🛒</h2>

            <button
              className="close-btn"
              onClick={() => setShowCart(false)}
              aria-label="Close cart"
            >
              ×
            </button>
          </div>

          {cart.length === 0 ? (
            <p className="empty-message">Your Cart is Empty!</p>
          ) : (
            <>
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div>
                    <h3>{item.name}</h3>
                    <p>Price: ₹{item.price}</p>
                    <p>
                      Subtotal: ₹{item.price * item.quantity}
                    </p>
                  </div>

                  <div className="quantity-controls">
                    <button
                      onClick={() => changeQuantity(item.id, -1)}
                    >
                      -
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() => changeQuantity(item.id, 1)}
                    >
                      +
                    </button>

                    <button
                      className="remove-btn"
                      onClick={() => removeFromCart(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              <h3 className="cart-total">Total: ₹{cartTotal}</h3>

              <button
                className="primary-btn"
                onClick={openCheckout}
              >
                Proceed to Checkout
              </button>
            </>
          )}
        </section>
      )}

      {/* LOGIN / SIGNUP MODAL */}
      {showAuth && (
        <div
          className="modal-overlay"
          onClick={() => {
            setShowAuth(false);
            setContinueToCheckout(false);
          }}
        >
          <div
            className="modal-box auth-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-btn modal-close"
              onClick={() => {
                setShowAuth(false);
                setContinueToCheckout(false);
              }}
              aria-label="Close login"
            >
              ×
            </button>

            <h2>
              {authMode === "login"
                ? "Welcome Back!"
                : "Create Your Account"}
            </h2>

            <p>
              {authMode === "login"
                ? "Login to continue shopping."
                : "Sign up to become a Bird Feed Store customer."}
            </p>

            {authMode === "signup" && (
              <>
                <input
                  type="text"
                  placeholder="Enter Your Full Name"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                />

                <input
                  type="tel"
                  placeholder="Enter Mobile Number"
                  value={authPhone}
                  onChange={(e) =>
                    setAuthPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  maxLength={10}
                />
              </>
            )}

            <input
              type="email"
              placeholder="Enter Email Address"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
            />

            <input
              type="password"
              placeholder="Enter Password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
            />

            <button
              className="primary-btn full-btn"
              onClick={handleAuthentication}
              disabled={isAuthenticating}
            >
              {isAuthenticating
                ? "Please wait..."
                : authMode === "login"
                  ? "Login"
                  : "Create Account"}
            </button>

            <p className="auth-switch">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "signup" : "login"
                  );
                  setAuthPassword("");
                }}
              >
                {authMode === "login" ? "Sign Up" : "Login"}
              </button>
            </p>
          </div>
        </div>
      )}

      {/* CHECKOUT */}
      {showCheckout && (
        <div
          className="modal-overlay"
          onClick={() => setShowCheckout(false)}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-btn modal-close"
              onClick={() => setShowCheckout(false)}
              aria-label="Close checkout"
            >
              ×
            </button>

            <h2>Checkout Details</h2>

            <p>Customer: {authUser?.name}</p>
            <p>Email: {authUser?.email}</p>
            <p>Mobile: {authUser?.phone}</p>
            <div className="filter-group address-field">
            <label>Delivery Address</label>
            <textarea
             placeholder="Enter your complete delivery address"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            rows={4}
             required
            />
           </div>

            <h3>Order Total: ₹{cartTotal}</h3>

            <button
              className="primary-btn full-btn"
              onClick={placeOrder}
              disabled={isPlacingOrder}
            >
              {isPlacingOrder
                ? "Placing Order..."
                : "Place Order"}
            </button>

            <button
              className="cancel-btn full-btn"
              onClick={() => setShowCheckout(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* PRODUCT DETAILS */}
{selectedProduct && (
  <div
    className="modal-overlay"
    onClick={() => setSelectedProduct(null)}
  >
    <div
      className="modal-box product-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="close-btn modal-close"
        onClick={() => setSelectedProduct(null)}
        aria-label="Close product details"
      >
        ×
      </button>

      <img
        src={selectedProduct.image}
        alt={selectedProduct.name}
      />

      <h2>{selectedProduct.name}</h2>
      <p>{selectedProduct.description}</p>

      <p>
        <strong>Category:</strong>{" "}
        {selectedProduct.category}
      </p>

      <h3>Price: ₹{selectedProduct.price}</h3>
      <p>{selectedProduct.details}</p>

      <p
        className={
          Number(selectedProduct.stock ?? 0) <= 0
            ? "out-of-stock"
            : "in-stock"
        }
      >
        {Number(selectedProduct.stock ?? 0) <= 0
          ? "Out of Stock"
          : "In Stock"}
      </p>

      <button
        className="outline-btn"
        onClick={() => addToCart(selectedProduct)}
        disabled={Number(selectedProduct.stock ?? 0) <= 0}
      >
        {Number(selectedProduct.stock ?? 0) <= 0
          ? "Out of Stock"
          : "Add to Cart"}
      </button>
    </div>
  </div>
)}

      {/* FOOTER */}
      <footer className="site-footer" id="contact">
        <div className="footer-grid">
          <div className="footer-brand">
            <h2>🦜 Bird Feed Store</h2>
            <small>FEED · CARE · LOVE</small>
            <p>
              For healthier, happier birds.
              <br />
              And the people who love them
            </p>
          </div>

          <div>
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#shop">Shop</a>
            <a href="#about">About</a>
            <a href="#why-us">Why Us</a>
            <a href="#contact">Contact</a>
          </div>

          <div>
            <h3>Customer Care</h3>
            <a href="#contact">FAQ</a>
            <a href="#contact">Shipping</a>
            <a href="#contact">Returns</a>
            <a href="#contact">Support</a>
          </div>

          <div>
            <h3>Let's stay connected</h3>
            <p>Find more care inspiration.</p>
            <p>Instagram&nbsp;&nbsp; WhatsApp</p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Bird Feed Store</span>
          <span>Feed · Care · Love</span>
        </div>
      </footer>
    </main>
  );
}