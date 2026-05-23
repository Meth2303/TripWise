const express = require('express');
const Trip = require('../models/Trip');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all trips for user
router.get('/', auth, async (req, res) => {
  try {
    const trips = await Trip.find({
      $or: [
        { organizer: req.userId },
        { 'members.user': req.userId }
      ]
    }).populate('organizer', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json(trips);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new trip
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, destination, dates, budget } = req.body;

    const trip = new Trip({
      name,
      description,
      destination,
      dates,
      budget,
      organizer: req.userId,
      members: [{ user: req.userId, role: 'organizer' }]
    });

    await trip.save();
    await trip.populate('organizer', 'name email avatar');
    await trip.populate('members.user', 'name email avatar');

    // Add trip to user's trips
    await User.findByIdAndUpdate(req.userId, {
      $push: { trips: trip._id }
    });

    res.status(201).json(trip);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get trip by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('organizer', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .populate('expenses');

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Check if user is member
    const isMember = trip.members.some(member => 
      member.user._id.toString() === req.userId
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(trip);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add member to trip
router.post('/:id/members', auth, async (req, res) => {
  try {
    const { email } = req.body;
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Check if user is organizer or has permission
    const userMember = trip.members.find(member => 
      member.user.toString() === req.userId
    );

    if (!userMember || (userMember.role !== 'organizer' && !trip.settings.allowMemberInvites)) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    // Find user to add
    const userToAdd = await User.findOne({ email });
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already member
    const isAlreadyMember = trip.members.some(member => 
      member.user.toString() === userToAdd._id.toString()
    );

    if (isAlreadyMember) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    // Add member
    trip.members.push({ user: userToAdd._id, role: 'member' });
    await trip.save();

    // Add trip to user's trips
    await User.findByIdAndUpdate(userToAdd._id, {
      $push: { trips: trip._id }
    });

    await trip.populate('members.user', 'name email avatar');
    res.json(trip);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update trip itinerary
router.put('/:id/itinerary', auth, async (req, res) => {
  try {
    const { itinerary } = req.body;
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Check if user is member
    const isMember = trip.members.some(member => 
      member.user.toString() === req.userId
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    trip.itinerary = itinerary;
    await trip.save();

    res.json(trip);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete trip
router.delete('/:id', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Check if user is organizer
    if (trip.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: 'Only organizer can delete trip' });
    }

    // Delete associated expenses
    const Expense = require('../models/Expense');
    await Expense.deleteMany({ trip: req.params.id });

    // Delete associated packing lists
    const PackingList = require('../models/PackingList');
    await PackingList.deleteMany({ trip: req.params.id });

    // Delete associated messages
    const Message = require('../models/Message');
    await Message.deleteMany({ trip: req.params.id });

    // Remove trip from users' trip arrays
    const User = require('../models/User');
    await User.updateMany(
      { trips: req.params.id },
      { $pull: { trips: req.params.id } }
    );

    // Delete the trip
    await Trip.findByIdAndDelete(req.params.id);

    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete activity from itinerary
router.delete('/:tripId/itinerary/:dayIndex/activities/:activityIndex', auth, async (req, res) => {
  try {
    const { tripId, dayIndex, activityIndex } = req.params;
    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Check if user is member
    const isMember = trip.members.some(member => 
      member.user.toString() === req.userId
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Remove activity
    if (trip.itinerary[dayIndex] && trip.itinerary[dayIndex].activities[activityIndex]) {
      trip.itinerary[dayIndex].activities.splice(activityIndex, 1);
      await trip.save();
    }

    res.json(trip);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;