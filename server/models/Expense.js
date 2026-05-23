const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  trip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  category: {
    type: String,
    enum: ['accommodation', 'food', 'transport', 'activities', 'shopping', 'other'],
    required: true
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  splitType: {
    type: String,
    enum: ['equal', 'percentage', 'custom'],
    default: 'equal'
  },
  splits: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    amount: Number,
    percentage: Number,
    settled: {
      type: Boolean,
      default: false
    }
  }],
  receipt: {
    url: String,
    publicId: String
  },
  location: {
    name: String,
    address: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  date: {
    type: Date,
    default: Date.now
  },
  tags: [String],
  notes: String
}, {
  timestamps: true
});

// Calculate split amounts based on split type
expenseSchema.methods.calculateSplits = function() {
  const totalAmount = this.amount;
  const splitCount = this.splits.length;

  if (this.splitType === 'equal') {
    const equalAmount = totalAmount / splitCount;
    this.splits.forEach(split => {
      split.amount = equalAmount;
      split.percentage = (100 / splitCount);
    });
  } else if (this.splitType === 'percentage') {
    this.splits.forEach(split => {
      split.amount = (totalAmount * split.percentage) / 100;
    });
  }
  // For custom splits, amounts are set manually
};

module.exports = mongoose.model('Expense', expenseSchema);