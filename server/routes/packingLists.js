const express = require('express');
const PackingList = require('../models/PackingList');
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

const router = express.Router();

// Get packing lists for a trip
router.get('/trip/:tripId', auth, async (req, res) => {
  try {
    const { tripId } = req.params;
    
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

    const packingLists = await PackingList.find({ trip: tripId })
      .populate('createdBy', 'name avatar')
      .populate('items.assignedTo', 'name')
      .populate('items.packedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(packingLists);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new packing list
router.post('/', auth, async (req, res) => {
  try {
    const { trip, name, description, items = [] } = req.body;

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

    const packingList = new PackingList({
      trip,
      name: name.trim(),
      description: description?.trim() || '',
      items,
      createdBy: req.userId
    });

    await packingList.save();
    await packingList.populate('createdBy', 'name avatar');

    res.status(201).json(packingList);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add item to packing list
router.post('/:listId/items', auth, async (req, res) => {
  try {
    const { name, category, quantity, assignedTo, notes, priority } = req.body;
    
    const packingList = await PackingList.findById(req.params.listId);
    if (!packingList) {
      return res.status(404).json({ message: 'Packing list not found' });
    }

    // Verify user is member of trip
    const trip = await Trip.findById(packingList.trip);
    const isMember = trip.members.some(member => 
      member.user.toString() === req.userId
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const newItem = {
      name: name.trim(),
      category: category || 'other',
      quantity: quantity || 1,
      assignedTo,
      notes: notes?.trim() || '',
      priority: priority || 'medium'
    };

    packingList.items.push(newItem);
    await packingList.save();

    await packingList.populate('items.assignedTo', 'name');
    await packingList.populate('items.packedBy', 'name');

    res.json(packingList);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update packing item (mark as packed/unpacked, edit details)
router.put('/:listId/items/:itemId', auth, async (req, res) => {
  try {
    const { packed, name, category, quantity, assignedTo, notes, priority } = req.body;
    
    const packingList = await PackingList.findById(req.params.listId);
    if (!packingList) {
      return res.status(404).json({ message: 'Packing list not found' });
    }

    const item = packingList.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    // Update item fields
    if (name !== undefined) item.name = name.trim();
    if (category !== undefined) item.category = category;
    if (quantity !== undefined) item.quantity = quantity;
    if (assignedTo !== undefined) item.assignedTo = assignedTo;
    if (notes !== undefined) item.notes = notes?.trim() || '';
    if (priority !== undefined) item.priority = priority;
    
    // Handle packed status
    if (packed !== undefined) {
      item.packed = packed;
      if (packed) {
        item.packedBy = req.userId;
        item.packedAt = new Date();
      } else {
        item.packedBy = undefined;
        item.packedAt = undefined;
      }
    }

    await packingList.save();
    await packingList.populate('items.assignedTo', 'name');
    await packingList.populate('items.packedBy', 'name');

    res.json(packingList);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete packing item
router.delete('/:listId/items/:itemId', auth, async (req, res) => {
  try {
    const packingList = await PackingList.findById(req.params.listId);
    if (!packingList) {
      return res.status(404).json({ message: 'Packing list not found' });
    }

    packingList.items.id(req.params.itemId).remove();
    await packingList.save();

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get packing list statistics
router.get('/:listId/stats', auth, async (req, res) => {
  try {
    const packingList = await PackingList.findById(req.params.listId);
    if (!packingList) {
      return res.status(404).json({ message: 'Packing list not found' });
    }

    const totalItems = packingList.items.length;
    const packedItems = packingList.items.filter(item => item.packed).length;
    const completionPercentage = totalItems > 0 ? Math.round((packedItems / totalItems) * 100) : 0;

    const categoryStats = packingList.items.reduce((acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = { total: 0, packed: 0 };
      }
      acc[item.category].total++;
      if (item.packed) acc[item.category].packed++;
      return acc;
    }, {});

    res.json({
      totalItems,
      packedItems,
      completionPercentage,
      categoryStats
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;