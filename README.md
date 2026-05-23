# TripWise

**A comprehensive, real-time collaborative trip planning and expense management platform designed for group travel.**

TripWise combines the power of **Splitwise-like expense splitting** with **advanced trip planning features**, **real-time collaboration**, and **interactive Google Maps integration** to create the ultimate group travel companion.

---

## Key Features

### Advanced Expense Splitting
- **Splitwise-like functionality** with multiple split types (equal, percentage, custom amounts)
- **Smart settlement calculations** with optimal payment recommendations
- **Real-time expense tracking** with live updates across all devices
- **Category-based organization** (food, accommodation, transport, activities)
- **Who-paid-what tracking** with detailed balance summaries
- **Delete and edit expenses** with proper permissions

### Interactive Trip Planning
- **Google Maps integration** with interactive trip visualization
- **Click-to-add locations** directly from map interface
- **Smart place discovery** with nearby attractions, restaurants, and hotels
- **Visual activity markers** showing day-by-day itinerary on map
- **Real-time place search** with Google Places API
- **Activity management** with detailed location information

### Real-Time Collaboration
- **Live chat system** with WebSocket-powered instant messaging
- **Typing indicators** and online status tracking
- **Real-time expense notifications** when teammates add expenses
- **Live activity updates** when itinerary changes
- **System messages** for automated trip activity notifications
- **Multi-device synchronization** across all platforms

### Collaborative Packing Management
- **Shared packing lists** with real-time collaboration
- **Smart categorization** (clothing, electronics, toiletries, documents)
- **Member assignment** for specific items
- **Progress tracking** with visual completion percentages
- **Priority levels** for essential vs optional items

### Group Management
- **Trip member invitations** via email
- **Role-based permissions** (organizer vs member)
- **Member activity tracking** and participation management
- **Trip deletion** with proper authorization controls

---

## Tech Stack

### **Frontend**
- **React 18** with TypeScript for type safety
- **Tailwind CSS** for modern, responsive design
- **Socket.IO Client** for real-time features
- **React Query** for optimized data fetching and caching
- **React Hook Form** for form management
- **Google Maps JavaScript API** for interactive maps

### **Backend**
- **Node.js + Express** RESTful API architecture
- **Socket.IO** for real-time WebSocket communication
- **MongoDB + Mongoose** for flexible data modeling
- **JWT Authentication** with bcrypt password hashing
- **Google Places API** for location services

### **Real-Time Architecture**
- **WebSocket connections** with room-based communication
- **Event-driven updates** for expenses, activities, and chat
- **Optimistic UI updates** with server synchronization
- **Connection state management** with automatic reconnection

---

## Getting Started

### **Prerequisites**
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Google Maps API key (optional but recommended)

### **Quick Setup**

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd tripwise
   npm run install-all
   ```

2. **Set up environment variables:**
   ```bash
   # Backend (.env in server folder)
   cp server/.env.example server/.env
   
   # Frontend (.env in client folder)  
   cp client/.env.example client/.env
   ```

3. **Configure your environment:**
   ```bash
   # server/.env
   PORT=5001
   MONGODB_URI=mongodb://localhost:27017/tripwise
   JWT_SECRET=your_jwt_secret_here
   
   # client/.env
   REACT_APP_SERVER_URL=http://localhost:5001
   REACT_APP_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
   ```

4. **Start MongoDB:**
   ```bash
   # macOS with Homebrew
   brew services start mongodb/brew/mongodb-community
   
   # Or use MongoDB Atlas (cloud)
   ```

5. **Launch the application:**
   ```bash
   # Start both frontend and backend
   npm run dev
   
   # Or start individually
   cd server && npm run dev    # Backend on :5001
   cd client && npm start      # Frontend on :3000
   ```

6. **Open your browser:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5001

---

## How to Use

### 1. Create Your First Trip
- Register/login to your account
- Click "Create Trip" and add destination, dates
- Invite friends via email addresses

### 2. Plan Your Itinerary
- Go to "Itinerary" tab and toggle map view
- Click anywhere on the map to add activities
- Search for places or select from nearby recommendations
- Activities appear as numbered markers on the map

### 3. Track Expenses
- Add expenses with detailed split options
- Choose who paid and how to split costs
- See real-time balance updates and settlement recommendations
- Delete or edit expenses as needed

### 4. Collaborate in Real-Time
- Use the floating chat widget for group communication
- See typing indicators and online status
- Get instant notifications for new expenses and activities
- Create shared packing lists with progress tracking

---

## Project Structure

```
tripwise/
├── client/                 # React TypeScript Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   │   ├── TripMap.tsx           # Interactive Google Maps
│   │   │   ├── TripChat.tsx          # Real-time chat widget
│   │   │   ├── AddExpenseModal.tsx   # Expense creation with splits
│   │   │   ├── AddActivityModal.tsx  # Activity creation with map
│   │   │   └── PackingListManager.tsx # Collaborative packing
│   │   ├── contexts/       # React contexts
│   │   │   ├── AuthContext.tsx       # Authentication state
│   │   │   └── SocketContext.tsx     # WebSocket management
│   │   ├── pages/          # Main application pages
│   │   │   ├── Dashboard.tsx         # Trip overview
│   │   │   ├── TripDetail.tsx        # Comprehensive trip view
│   │   │   └── CreateTrip.tsx        # Trip creation
│   │   └── utils/          # Helper functions
│   └── public/             # Static assets
├── server/                 # Node.js Express Backend
│   ├── models/             # MongoDB schemas
│   │   ├── User.js         # User authentication
│   │   ├── Trip.js         # Trip data structure
│   │   ├── Expense.js      # Expense splitting logic
│   │   ├── Message.js      # Chat messages
│   │   └── PackingList.js  # Packing list items
│   ├── routes/             # API endpoints
│   │   ├── auth.js         # Authentication routes
│   │   ├── trips.js        # Trip CRUD operations
│   │   ├── expenses.js     # Expense management
│   │   ├── messages.js     # Chat functionality
│   │   └── packingLists.js # Packing list management
│   ├── middleware/         # Custom middleware
│   └── index.js           # Server entry point with Socket.IO
├── SETUP.md               # Detailed setup instructions
├── GOOGLE_MAPS_SETUP.md   # Maps API configuration guide
└── package.json           # Root package configuration
```

---

## Advanced Features

### **Real-Time Synchronization**
- **WebSocket Architecture**: Room-based real-time communication
- **Live Updates**: Expenses, activities, and chat sync instantly
- **Offline Resilience**: Automatic reconnection and state recovery
- **Multi-Tab Support**: Changes sync across browser tabs

### **Smart Expense Splitting**
- **Multiple Split Types**: Equal, percentage-based, or custom amounts
- **Validation**: Ensures splits add up to total expense amount
- **Settlement Algorithm**: Calculates optimal payment recommendations
- **Permission System**: Only payers and organizers can delete expenses

### **Interactive Maps**
- **Custom Markers**: Day-numbered activity markers with detailed info
- **Place Discovery**: Find nearby attractions, restaurants, hotels
- **Click-to-Add**: Select locations directly from map interface
- **Category Filtering**: Filter places by type (attractions, food, etc.)

### **Collaborative Features**
- **Real-Time Chat**: Instant messaging with typing indicators
- **Shared Packing**: Collaborative packing lists with progress tracking
- **Member Management**: Invite system with role-based permissions
- **Activity Participation**: Track who's involved in each activity

---

## API Documentation

### **Authentication**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### **Trips**
- `GET /api/trips` - Get user's trips
- `POST /api/trips` - Create new trip
- `GET /api/trips/:id` - Get trip details
- `POST /api/trips/:id/members` - Add trip member
- `PUT /api/trips/:id/itinerary` - Update itinerary
- `DELETE /api/trips/:id` - Delete trip (organizer only)

### **Expenses**
- `GET /api/expenses/trip/:tripId` - Get trip expenses
- `POST /api/expenses` - Create expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense
- `GET /api/expenses/balance/:tripId` - Get balance summary

### **Real-Time Events**
- `join-trip` - Join trip room for real-time updates
- `new-message` - Send chat message
- `expense-added` - Broadcast new expense
- `activity-added` - Broadcast new activity
- `typing-start/stop` - Typing indicators

---

## Deployment

### **Frontend (Vercel/Netlify)**
```bash
cd client
npm run build
# Deploy build folder
```

### **Backend (Railway/Heroku)**
```bash
cd server
# Set environment variables
# Deploy with MongoDB Atlas connection
```

### **Environment Variables for Production**
```bash
# Backend
MONGODB_URI=mongodb+srv://...
JWT_SECRET=secure_random_string
CLIENT_URL=https://your-frontend-domain.com

# Frontend  
REACT_APP_SERVER_URL=https://your-backend-domain.com
REACT_APP_GOOGLE_MAPS_API_KEY=your_production_api_key
```

---

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 **Acknowledgments**

- **Google Maps Platform** for location services
- **Socket.IO** for real-time communication
- **MongoDB** for flexible data storage
- **React** and **TypeScript** for robust frontend development
- **Tailwind CSS** for beautiful, responsive design

---

**Built with ❤️ for seamless group travel experiences**
