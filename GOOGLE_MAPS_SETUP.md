# Google Maps API Setup & Cost Protection

## 🎯 Quick Setup (5 minutes)

### 1. Get Your API Key
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project: "TripWise Dev"
3. Enable APIs:
   - Maps JavaScript API
   - Places API
4. Create credentials → API Key
5. Copy the key

### 2. Secure Your API Key

#### Add Restrictions (IMPORTANT):
1. Go to "Credentials" → Click your API key
2. **Application restrictions**:
   - Select "HTTP referrers"
   - Add: `http://localhost:3000/*`
   - Add: `http://localhost:3001/*` (if needed)
   - Later add your deployed domain: `https://yourdomain.com/*`

3. **API restrictions**:
   - Select "Restrict key"
   - Enable only:
     - ✅ Maps JavaScript API
     - ✅ Places API
   - Leave others disabled

### 3. Set Up Cost Protection

#### A. Set Quotas (Prevents Runaway Costs):
1. Go to "APIs & Services" → "Enabled APIs"
2. Click "Maps JavaScript API"
3. Go to "Quotas" tab
4. Set daily quota: **1,000 requests/day**
5. Repeat for "Places API": **500 requests/day**

#### B. Set Billing Alerts:
1. Go to "Billing" → "Budgets & alerts"
2. Create budget:
   - Name: "TripWise Development"
   - Budget: $10/month
   - Alert thresholds: 50%, 90%, 100%
3. Add your email for notifications

### 4. Add to Your Project
```bash
# Create .env file in client folder
cd client
cp .env.example .env

# Edit .env and add:
REACT_APP_GOOGLE_MAPS_API_KEY=your_actual_api_key_here
REACT_APP_SERVER_URL=http://localhost:5001
```

## 💰 Cost Breakdown

### Free Tier (Every Month):
- **$200 credit** - Automatically applied
- **No credit card required** for development
- Resets every month

### What $200 Gets You:
| Service | Price | Free Monthly Allowance |
|---------|-------|----------------------|
| Maps JavaScript API | $7/1,000 loads | ~28,500 loads |
| Places Nearby Search | $32/1,000 requests | ~6,250 searches |
| Places Text Search | $32/1,000 requests | ~6,250 searches |

### Your Realistic Usage:
- **Development**: 50-200 requests/day = **FREE**
- **Portfolio Demo**: 500-1,000 requests/day = **FREE**
- **Small Production**: 5,000 requests/day = **FREE**

### When You'd Pay:
- Only if you exceed $200/month
- That's ~28,000+ map loads/month
- Or ~6,000+ place searches/month
- Unlikely for personal/portfolio projects

## 🛡️ Safety Checklist

Before deploying, ensure:
- [ ] API key has HTTP referrer restrictions
- [ ] Only necessary APIs are enabled
- [ ] Daily quotas are set (1,000 maps, 500 places)
- [ ] Billing alerts are configured
- [ ] API key is in .env (not committed to git)
- [ ] .env is in .gitignore

## 🚨 If You Get Charged

**Unlikely, but if it happens:**
1. Check "Billing" → "Reports" to see usage
2. Reduce quotas immediately
3. Check for API key leaks (GitHub, public repos)
4. Regenerate API key if compromised
5. Contact Google Cloud Support (they often waive first-time charges)

## 📊 Monitor Your Usage

### Check Usage:
1. Go to "APIs & Services" → "Dashboard"
2. View requests per API
3. Monitor daily/weekly trends

### Typical Development Usage:
- **Day 1-7**: 100-500 requests (learning/testing)
- **Week 2-4**: 200-1,000 requests/week (building features)
- **Demo/Portfolio**: 500-2,000 requests/month (showing to recruiters)

**All well within the FREE tier!**

## 💡 Pro Tips

1. **Use Caching**: Store place search results to reduce API calls
2. **Lazy Loading**: Only load maps when user opens itinerary tab
3. **Debouncing**: Wait for user to stop typing before searching
4. **Local Development**: Use mock data when possible

## ✅ You're Safe If:
- ✅ API key is restricted to your domains
- ✅ Quotas are set
- ✅ Billing alerts are configured
- ✅ You're the only user (development)
- ✅ You have <100 demo users/month

## ⚠️ Be Careful If:
- ⚠️ API key is public/unrestricted
- ⚠️ App goes viral (thousands of users)
- ⚠️ No quotas set
- ⚠️ Key is leaked on GitHub

## 🎓 For Your Resume/Portfolio:
**This is completely FREE and safe!**
- Recruiters viewing: ~10-50 requests
- Interview demos: ~20-100 requests
- Total monthly: ~500-2,000 requests
- **Cost: $0** (well within free tier)

---

**Bottom Line**: For development and portfolio use, you will NOT be charged. The $200 monthly credit is more than enough for personal projects and demos.