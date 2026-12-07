const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    customerName: {
      type: String,
      required: true
    },

    email: {
      type: String
    },

    phone: {
      type: String,
      required: true
    },

    deliveryAddress: {
      addressLine: String,
      city: String,
      state: String,
      postalCode: String,
      country: {
        type: String,
        default: "India"
      }
    },

    trackingId: {
      type: String,
      unique: true,
      sparse: true
    },

    courierName: {
      type: String,
      default: ""
    },

    estimatedDelivery: {
      type: Date
    },

    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true
        },
        productName: {
          type: String,
          required: true
        },
        quantity: {
          type: Number,
          required: true,
          min: 1
        },
        price: {
          type: Number,
          required: true,
          min: 0
        }
      }
    ],

    totalAmount: {
      type: Number,
      required: true
    },

    status: {
      type: String,
      enum: [
          "Pending",
            "Approved",
            "Packed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled"
        
      ],
      default: "Pending"
    },

    statusHistory: [
      {
        status: {
          type: String,
          enum: [
            "Pending",
            "Approved",
            "Packed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled"
          ]
        },
        updatedAt: {
          type: Date,
          default: Date.now
        },
        note: {
          type: String,
          default: ""
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Order", orderSchema);