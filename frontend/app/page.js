"use client";

import { useEffect, useState } from "react";

const initialProducts = [
  {
    id: 1,
    name: "Bird Seed Blends",
    description:
      "Nutritious fortified seed blends for birds. A healthy food mix for pet birds.",
    category: "Bird Food",
    price: 299,
    image: "/bird-seed.jpg",
    details:
      "Fortified seed blends made for pet birds. Store in a cool and dry place.",
  },
  {
    id: 2,
    name: "Timothy Hay",
    description: "Fresh green Timothy hay for rabbits and guinea pigs.",
    category: "Rabbit Food",
    price: 399,
    image: "/timothy-hay.webp",
    details:
      "Natural dried Timothy hay. A useful source of fibre for rabbits and guinea pigs.",
  },
  {
    id: 3,
    name: "Calcium Blocks",
    description: "Compressed mineral calcium blocks for healthy small pets.",
    category: "Rabbit Food",
    price: 199,
    image: "/calcium-blocks.jpg",
    details:
      "Mineral calcium blocks for small pets. Provide according to the product instructions.",
  },
  {
    id: 4,
    name: "Aspen Wood Shavings",
    description: "Clean aspen wood shavings for small animal bedding.",
    category: "Bedding",
    price: 249,
    image: "/aspen-shavings.jpg",
    details:
      "Clean wood shavings for small animal bedding. Keep bedding dry and replace when needed.",
  },
];

const shopCategories = [
  { name: "Bird food" , image: "/images/bird-food.jpg" },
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

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const [orderPhone, setOrderPhone] = useState("");
  const [myOrders, setMyOrders] = useState([]);
  const [showMyOrders, setShowMyOrders] = useState(false);

  const categories = ["All", "Bird Food", "Rabbit Food", "Bedding"];

  // LOAD PRODUCTS FROM BACKEND
  useEffect(() => {
    fetch("https://bird-feed-store.onrender.com/api/products")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load products");
        }
        return response.json();
      })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const formattedProducts = data.map((product) => ({
            ...product,
            id: product.id ?? product._id,
          }));

          setProducts(formattedProducts);
        }
      })
      .catch((error) => {
        console.log("Using default products:", error);
      });
  }, []);

  // ADD TO CART
  const addToCart = (product) => {
    setCart((previousCart) => {
      const existingProduct = previousCart.find(
        (item) => String(item.id) === String(product.id)
      );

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

  // CHANGE PRODUCT QUANTITY
  const changeQuantity = (productId, amount) => {
    setCart((previousCart) =>
      previousCart.map((item) =>
        String(item.id) === String(productId)
          ? { ...item, quantity: Math.max(1, item.quantity + amount) }
          : item
      )
    );
  };

  // REMOVE PRODUCT FROM CART
  const removeFromCart = (productId) => {
    setCart((previousCart) =>
      previousCart.filter(
        (item) => String(item.id) !== String(productId)
      )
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

    return matchesSearch && matchesCategory;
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

  // PLACE ORDER
  const placeOrder = async () => {
    if (!customerName.trim() || !phone.trim()) {
      alert("Please enter your name and mobile number.");
      return;
    }

    if (!/^\d{10}$/.test(phone.trim())) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    try {
      setIsPlacingOrder(true);

      const response = await fetch(
        "https://bird-feed-store.onrender.com/api/orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerName: customerName.trim(),
            phone: phone.trim(),
            items: cart.map((item) => ({
              productName: item.name,
              quantity: item.quantity,
              price: Number(item.price),
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Order could not be placed.");
      }

      alert("Order placed successfully! Order ID: " + data.order._id);

      setCart([]);
      setCustomerName("");
      setPhone("");
      setShowCheckout(false);
      setShowCart(false);
    } catch (error) {
      console.error("Order error:", error);
      alert(error.message || "Something went wrong.");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // FETCH CUSTOMER ORDERS
  const fetchMyOrders = async () => {
    if (!/^\d{10}$/.test(orderPhone.trim())) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    try {
      const response = await fetch(
        `https://bird-feed-store.onrender.com/api/orders/customer/${orderPhone.trim()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch orders.");
      }

      setMyOrders(data);
      setShowMyOrders(true);

      if (data.length === 0) {
        alert("No orders found for this mobile number.");
      }
    } catch (error) {
      console.error("My Orders Error:", error);
      alert(error.message || "Something went wrong.");
    }
  };

  // SHOP CATEGORY CLICK
  const selectShopCategory = (categoryName) => {
    if (categoryName === "Bird food") {
      setCategory("Bird Food");
    } else {
      setCategory("All");
    }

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
          <button
            className="nav-icon cart-nav"
            onClick={() => setShowCart(!showCart)}
            aria-label="Open shopping cart"
          >
            🛒 <span>{cartCount}</span>
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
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

          <a href="#shop" className="primary-btn">
            Shop Now
          </a>

          <small className="hero-note">
            Bird food / Feeders / Everyday essentials
          </small>
        </div>

       <div className="hero-image">
        <img src="/images/hero-birds.png"
        alt="Colorful birds eating seeds from a bird feeder" />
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
                <img src={item.image}
                alt={item.name} />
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

          <a href="#shop" className="text-link">
            Browse the shop →
          </a>
        </div>

        {/* SEARCH */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* PRODUCT FILTERS */}
        <div className="categories">
          {categories.map((item) => (
            <button
              key={item}
              className={`category-btn ${
                category === item ? "active" : ""
              }`}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {/* PRODUCT CARDS */}
        <div className="product-grid">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((product) => (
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

                  <p className="product-price">
                    ₹{product.price}
                  </p>

                  <button
                    className="outline-btn"
                    onClick={() => addToCart(product)}
                  >
                    Add to Cart
                  </button>

                  <button
                    className="details-link"
                    onClick={() => setSelectedProduct(product)}
                  >
                    View Details
                  </button>
                </div>
              </article>
            ))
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
          Enter the mobile number used while placing your order.
        </p>

        <div className="orders-search">
          <input
            type="tel"
            placeholder="Enter your 10-digit mobile number"
            value={orderPhone}
            onChange={(e) => setOrderPhone(e.target.value)}
            maxLength={10}
          />

          <button
            className="primary-btn"
            onClick={fetchMyOrders}
          >
            Find My Orders
          </button>
        </div>

        {showMyOrders && (
          <div className="orders-list">
            {myOrders.length === 0 ? (
              <p>No orders found.</p>
            ) : (
              myOrders.map((order) => (
                <div className="order-card" key={order._id}>
                  <h3>Order ID: {order._id}</h3>

                  <p>Customer: {order.customerName}</p>
                  <p>Phone: {order.phone}</p>
                  <p>Status: {order.status}</p>
                  <p>Total: ₹{order.totalAmount}</p>

                  <p>
                    Date:{" "}
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString()
                      : "Not available"}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </section>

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
            <p className="empty-message">
              Your Cart is Empty!
            </p>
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

              <h3 className="cart-total">
                Total: ₹{cartTotal}
              </h3>

              <button
                className="primary-btn"
                onClick={() => setShowCheckout(true)}
              >
                Proceed to Checkout
              </button>
            </>
          )}
        </section>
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

            <input
              type="text"
              placeholder="Enter Your Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />

            <input
              type="tel"
              placeholder="Enter Mobile Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={10}
            />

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

            <button
              className="outline-btn"
              onClick={() => addToCart(selectedProduct)}
            >
              Add to Cart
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
            <p> For healthier,happier birds.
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