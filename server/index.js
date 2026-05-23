const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const expenseRoutes = require('./routes/expenses');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/messages');
const packingListRoutes = require('./routes/packingLists');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/packing-lists', packingListRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'TripWise API is running' });
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tripwise')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Socket.IO Authentication Middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Socket.IO Connection Handling
const activeUsers = new Map(); // userId -> { socketId, tripIds, lastSeen }
const tripRooms = new Map(); // tripId -> Set of userIds

io.on('connection', (socket) => {
  console.log(`User ${socket.userId} connected`);
  
  // Store user connection
  activeUsers.set(socket.userId, {
    socketId: socket.id,
    tripIds: new Set(),
    lastSeen: new Date()
  });

  // Join trip rooms
  socket.on('join-trip', (tripId) => {
    socket.join(`trip-${tripId}`);
    
    // Add to user's trip list
    const user = activeUsers.get(socket.userId);
    if (user) {
      user.tripIds.add(tripId);
    }
    
    // Add to trip room tracking
    if (!tripRooms.has(tripId)) {
      tripRooms.set(tripId, new Set());
    }
    tripRooms.get(tripId).add(socket.userId);
    
    // Notify others in trip about user joining
    socket.to(`trip-${tripId}`).emit('user-online', {
      userId: socket.userId,
      tripId
    });
    
    console.log(`User ${socket.userId} joined trip ${tripId}`);
  });

  // Leave trip rooms
  socket.on('leave-trip', (tripId) => {
    socket.leave(`trip-${tripId}`);
    
    // Remove from user's trip list
    const user = activeUsers.get(socket.userId);
    if (user) {
      user.tripIds.delete(tripId);
    }
    
    // Remove from trip room tracking
    if (tripRooms.has(tripId)) {
      tripRooms.get(tripId).delete(socket.userId);
    }
    
    // Notify others in trip about user leaving
    socket.to(`trip-${tripId}`).emit('user-offline', {
      userId: socket.userId,
      tripId
    });
  });

  // Handle typing indicators
  socket.on('typing-start', (tripId) => {
    socket.to(`trip-${tripId}`).emit('user-typing', {
      userId: socket.userId,
      tripId
    });
  });

  socket.on('typing-stop', (tripId) => {
    socket.to(`trip-${tripId}`).emit('user-stopped-typing', {
      userId: socket.userId,
      tripId
    });
  });

  // Handle new messages
  socket.on('new-message', (data) => {
    socket.to(`trip-${data.tripId}`).emit('message-received', data);
  });

  // Handle expense updates
  socket.on('expense-added', (data) => {
    socket.to(`trip-${data.tripId}`).emit('expense-update', {
      type: 'added',
      expense: data.expense,
      tripId: data.tripId
    });
  });

  // Handle activity updates
  socket.on('activity-added', (data) => {
    socket.to(`trip-${data.tripId}`).emit('activity-update', {
      type: 'added',
      activity: data.activity,
      tripId: data.tripId
    });
  });

  // Handle packing list updates
  socket.on('packing-update', (data) => {
    socket.to(`trip-${data.tripId}`).emit('packing-list-update', data);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User ${socket.userId} disconnected`);
    
    const user = activeUsers.get(socket.userId);
    if (user) {
      // Notify all trips this user was in
      user.tripIds.forEach(tripId => {
        socket.to(`trip-${tripId}`).emit('user-offline', {
          userId: socket.userId,
          tripId
        });
        
        // Remove from trip room tracking
        if (tripRooms.has(tripId)) {
          tripRooms.get(tripId).delete(socket.userId);
        }
      });
    }
    
    activeUsers.delete(socket.userId);
  });
});

// Make io available to routes
app.set('io', io);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});