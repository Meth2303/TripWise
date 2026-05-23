const express = require('express');
const Message = require('../models/Message');
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

const router = express.Router();

// Get messages for a trip
router.get('/trip/:tripId', auth, async (req, res) => {
  try {
    const { tripId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    // Verify user is member of trip
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const isMember = trip.members.some(member => 
      member.user.toString() === req.userId
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = await Message.find({ trip: tripId })
      .populate('sender', 'name avatar')
      .populate('readBy.user', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json(messages.reverse()); // Reverse to show oldest first
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Send a message
router.post('/', auth, async (req, res) => {
  try {
    const { trip, content, type = 'text', metadata = {} } = req.body;

    // Verify user is member of trip
    const tripDoc = await Trip.findById(trip);
    if (!tripDoc) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const isMember = tripDoc.members.some(member => 
      member.user.toString() === req.userId
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const message = new Message({
      trip,
      sender: req.userId,
      content: content.trim(),
      type,
      metadata,
      readBy: [{ user: req.userId }] // Mark as read by sender
    });

    await message.save();
    await message.populate('sender', 'name avatar');

    // Emit real-time message to trip room
    const io = req.app.get('io');
    io.to(`trip-${trip}`).emit('message-received', {
      message,
      tripId: trip
    });

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Mark message as read
router.put('/:messageId/read', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user already marked as read
    const alreadyRead = message.readBy.some(read => 
      read.user.toString() === req.userId
    );

    if (!alreadyRead) {
      message.readBy.push({ user: req.userId });
      await message.save();
    }

    res.json({ message: 'Message marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get unread message count for trip
router.get('/trip/:tripId/unread', auth, async (req, res) => {
  try {
    const { tripId } = req.params;
    
    const unreadCount = await Message.countDocuments({
      trip: tripId,
      'readBy.user': { $ne: req.userId }
    });

    res.json({ unreadCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;