# TripWise Setup Guide

## Quick Start (Minimal Setup)

Your `.env` file is already configured with basic values to get started. Here's what you need:

### 1. MongoDB (Required)

**Option A: Local MongoDB**
```bash
# Install MongoDB using Homebrew (macOS)
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb/brew/mongodb-community
```

**Option B: MongoDB Atlas (Free Cloud)**
1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a free account
3. Create a new cluster (free tier)
4. Get connection string and replace `MONGODB_URI` in `.env`

### 2. JWT Secret (Already Set)
✅ Already configured with a development secret. Change this in production!

### 3. Optional Services (Can Skip for Now)

#### Cloudinary (Image Uploads)
- **What it's for**: Profile pictures, trip photos, receipt uploads
- **Skip for now**: The app works without it
- **To add later**: Sign up at [Cloudinary](https://cloudinary.com/) (free tier available)

#### Stripe (Payments)
- **What it's for**: Processing actual payments between users
- **Skip for now**: You can track who owes what without processing payments
- **To add later**: Sign up at [Stripe](https://stripe.com/)

#### Google Maps API (Maps & Places) - **RECOMMENDED**
- **What it's for**: Interactive maps, place search, sightseeing recommendations
- **How to get it**: 
  1. Go to [Google Cloud Console](https://console.cloud.google.com/)
  2. Create a new project or select existing
  3. Enable "Maps JavaScript API" and "Places API"
  4. Create credentials (API Key)
  5. Add to `client/.env` as `REACT_APP_GOOGLE_MAPS_API_KEY=your_key`
- **Features enabled**: Interactive trip maps, place search, nearby attractions

#### Email (Notifications)
- **What it's for**: Sending trip invites, expense notifications
- **Skip for now**: Users can share trip links manually
- **To add later**: Use Gmail app password or email service like SendGrid

## Start the Application

1. **Install dependencies:**
   ```bash
   npm run install-all
   ```

2. **Start MongoDB** (if using local):
   ```bash
   brew services start mongodb/brew/mongodb-community
   ```

3. **Start the development servers:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5001

## What Works Right Now

✅ **User registration and login**
✅ **Create and manage trips**
✅ **Add trip members**
✅ **Add and split expenses**
✅ **Balance calculations**
✅ **Settlement recommendations**

## What Needs Optional Services

❌ **Photo uploads** (needs Cloudinary)
❌ **Maps and location search** (needs Google Maps API)
❌ **Email notifications** (needs email config)
❌ **Payment processing** (needs Stripe)

## Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
brew services list | grep mongodb

# Restart MongoDB
brew services restart mongodb/brew/mongodb-community
```

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Dependencies Issues
```bash
# Clean install
rm -rf node_modules client/node_modules server/node_modules
npm run install-all
```

## Next Steps

1. **Start with basic setup** - Just MongoDB and the default config
2. **Test core features** - Create trips, add expenses, invite friends
3. **Add services gradually** - Add Cloudinary for photos, Google Maps for locations, etc.
4. **Deploy when ready** - Use services like Vercel (frontend) + Railway (backend)

The app is fully functional with just MongoDB - you can add the other services as you need them!