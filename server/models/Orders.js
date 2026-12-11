const mongoose = require('mongoose');

const OrdersSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
      },
      quantity: {
        type: Number,
        required: true,
        default: 1
      },
      priceAtTime: {
        type: Number,
        required: true
      }
    }
  ],
  total: {
    type: Number,
    required: true
  },
  shippingAddress: {
    type: String,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card'],
    default: 'cash'
  },
  trackingNumber: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'shipped', 'completed', 'cancelled'],
    default: 'pending'
  }
}, {
  timestamps: true,
  strictPopulate: false
});

// "my orders" (user + newest first) and the admin list / stats (by date, by status)
OrdersSchema.index({ user: 1, createdAt: -1 });
OrdersSchema.index({ createdAt: -1 });
OrdersSchema.index({ status: 1 });

module.exports = mongoose.model('Orders', OrdersSchema);