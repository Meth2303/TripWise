const express = require('express');
const Expense = require('../models/Expense');
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

const router = express.Router();

// Get expenses for a trip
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

    const expenses = await Expense.find({ trip: tripId })
      .populate('paidBy', 'name email avatar')
      .populate('splits.user', 'name email avatar')
      .sort({ date: -1 });

    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new expense
router.post('/', auth, async (req, res) => {
  try {
    const { 
      trip, title, description, amount, currency, category, 
      paidBy, splitType, splits, location, date, tags, notes 
    } = req.body;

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

    // Verify paidBy user is a member of the trip
    if (paidBy) {
      const isPaidByMember = tripDoc.members.some(member => 
        member.user.toString() === paidBy
      );
      if (!isPaidByMember) {
        return res.status(400).json({ message: 'Paid by user is not a member of this trip' });
      }
    }

    const expense = new Expense({
      trip,
      title,
      description,
      amount,
      currency: currency || 'USD',
      category,
      paidBy: paidBy || req.userId,
      splitType,
      splits,
      location,
      date: date || new Date(),
      tags,
      notes
    });

    // Splits are already calculated on frontend, just save
    await expense.save();

    // Add expense to trip
    await Trip.findByIdAndUpdate(trip, {
      $push: { expenses: expense._id }
    });

    await expense.populate('paidBy', 'name email avatar');
    await expense.populate('splits.user', 'name email avatar');

    // Emit real-time expense update
    const io = req.app.get('io');
    io.to(`trip-${trip}`).emit('expense-update', {
      type: 'added',
      expense,
      tripId: trip
    });

    // Send system message about new expense
    const Message = require('../models/Message');
    const systemMessage = new Message({
      trip,
      sender: req.userId,
      content: `Added expense: ${expense.title} ($${expense.amount})`,
      type: 'system',
      metadata: { expenseId: expense._id }
    });
    await systemMessage.save();
    await systemMessage.populate('sender', 'name avatar');
    
    io.to(`trip-${trip}`).emit('message-received', {
      message: systemMessage,
      tripId: trip
    });

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update expense
router.put('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Check if user paid for expense or is trip organizer
    const trip = await Trip.findById(expense.trip);
    const isOrganizer = trip.organizer.toString() === req.userId;
    const isPayer = expense.paidBy.toString() === req.userId;

    if (!isOrganizer && !isPayer) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    Object.assign(expense, req.body);
    expense.calculateSplits();
    await expense.save();

    await expense.populate('paidBy', 'name email avatar');
    await expense.populate('splits.user', 'name email avatar');

    res.json(expense);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get balance summary for trip
router.get('/balance/:tripId', auth, async (req, res) => {
  try {
    const { tripId } = req.params;
    
    const trip = await Trip.findById(tripId).populate('members.user', 'name');
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const expenses = await Expense.find({ trip: tripId })
      .populate('paidBy', 'name')
      .populate('splits.user', 'name');

    // Initialize balances for all members
    const balances = {};
    const members = {};
    
    trip.members.forEach(member => {
      const userId = member.user._id.toString();
      balances[userId] = 0;
      members[userId] = member.user.name;
    });

    // Calculate balances from expenses
    expenses.forEach(expense => {
      const payerId = expense.paidBy._id.toString();
      
      // Add what they paid
      if (balances[payerId] !== undefined) {
        balances[payerId] += expense.amount;
      }

      // Subtract what they owe
      expense.splits.forEach(split => {
        const userId = split.user._id.toString();
        if (balances[userId] !== undefined) {
          balances[userId] -= split.amount;
        }
      });
    });

    // Calculate settlements
    const settlements = [];
    const creditors = [];
    const debtors = [];

    Object.entries(balances).forEach(([userId, balance]) => {
      if (balance > 0.01) {
        creditors.push({ userId, name: members[userId], amount: balance });
      } else if (balance < -0.01) {
        debtors.push({ userId, name: members[userId], amount: Math.abs(balance) });
      }
    });

    // Simple settlement algorithm
    creditors.forEach(creditor => {
      debtors.forEach(debtor => {
        if (creditor.amount > 0 && debtor.amount > 0) {
          const settleAmount = Math.min(creditor.amount, debtor.amount);
          settlements.push({
            from: debtor.userId,
            fromName: debtor.name,
            to: creditor.userId,
            toName: creditor.name,
            amount: settleAmount
          });
          creditor.amount -= settleAmount;
          debtor.amount -= settleAmount;
        }
      });
    });

    res.json({ balances, settlements });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete expense
router.delete('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Check if user paid for expense or is trip organizer
    const trip = await Trip.findById(expense.trip);
    const isOrganizer = trip.organizer.toString() === req.userId;
    const isPayer = expense.paidBy.toString() === req.userId;

    if (!isOrganizer && !isPayer) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    // Remove expense from trip
    await Trip.findByIdAndUpdate(expense.trip, {
      $pull: { expenses: expense._id }
    });

    // Delete the expense
    await Expense.findByIdAndDelete(req.params.id);

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`trip-${expense.trip}`).emit('expense-update', {
      type: 'deleted',
      expenseId: expense._id,
      tripId: expense.trip
    });

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;