const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  destination: {
    city: String,
    country: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  dates: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  coverImage: {
    type: String,
    default: ''
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['organizer', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  itinerary: [{
    day: Number,
    date: Date,
    activities: [{
      time: String,
      title: String,
      description: String,
      location: {
        name: String,
        address: String,
        coordinates: {
          lat: Number,
          lng: Number
        }
      },
      type: {
        type: String,
        enum: ['accommodation', 'restaurant', 'activity', 'transport', 'other']
      },
      estimatedCost: Number,
      bookingInfo: {
        confirmed: Boolean,
        confirmationNumber: String,
        bookingUrl: String
      }
    }]
  }],

  expenses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Expense'
  }],
  settings: {
    visibility: {
      type: String,
      enum: ['private', 'public'],
      default: 'private'
    },
    allowMemberInvites: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Trip', tripSchema);