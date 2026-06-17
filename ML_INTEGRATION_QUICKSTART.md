# Quick Start - Enhanced AlumniConnect with ML Service

## 🚀 Complete Setup in 5 Steps

### Step 1: Install All Dependencies

```bash
# Frontend & Backend dependencies (already done)
npm install
cd backend && npm install && cd ..

# ML Service dependencies
cd ml-case-study
pip install -r requirements.txt
cd ..
```

### Step 2: Configure Environment

Verify `backend/.env` contains:
```env
MONGO_URI=your_mongodb_connection_string
ML_SERVICE_URL=http://localhost:8001
ML_SERVICE_PORT=8001
```

### Step 3: Start ML Service (New Terminal)

```bash
cd ml-case-study
python ml_service.py
```

Expected: `🚀 Uvicorn running on http://0.0.0.0:8001`

### Step 4: Start Backend (Another Terminal)

```bash
cd backend
npm run dev
```

Expected: `🚀 Server running on port 5000`

### Step 5: Start Frontend (Another Terminal)

```bash
npm run dev
```

Expected: `VITE ready in X ms`

---

## 📊 Test the ML Integration

### Test 1: Check ML Health

```bash
curl http://localhost:5000/ml/health
```

### Test 2: Get Recommendations

```bash
curl http://localhost:5000/ml/recommendations/Rishitha?topK=3
```

### Test 3: View Statistics

```bash
curl http://localhost:5000/ml/stats
```

---

## 🎯 What's New in This Enhanced Version

| Feature | Before | After |
|---------|--------|-------|
| Recommendations | Python script spawned each time | FastAPI microservice (instant) |
| Performance | Slow (script startup overhead) | Fast (model stays in memory) |
| Scalability | Single request only | Multiple concurrent requests |
| Error Handling | Limited error info | Detailed error messages |
| Monitoring | No health checks | `/health` and `/stats` endpoints |
| Retraining | Manual process | `/ml/retrain` endpoint |
| Debugging | Complex (subprocess logs) | Easy (FastAPI logs + API) |

---

## 📱 Frontend Usage

The recommendations component automatically calls the ML API:

```tsx
// This will now get real-time ML recommendations!
<AlumniRecommendations studentName="Rishitha" />
```

The API endpoint is: `GET /api/ml/recommendations/:studentName?topK=3`

---

## 🐛 Troubleshooting

| Error | Solution |
|-------|----------|
| `Connection refused on port 8001` | Start ML service: `python ml_service.py` in `ml-case-study/` |
| `MONGO_URI not found` | Add to `backend/.env` |
| `No profiles found` | Ensure MongoDB has profile data |
| `ML Service unavailable` | Check if FastAPI is running and accessible |

---

## 📖 Full Documentation

See `ml-case-study/ML_SERVICE_SETUP.md` for:
- Detailed API documentation
- React component examples
- Performance optimization tips
- Security considerations
- Production deployment guide

---

## 🔄 Running Everything at Once

**On Windows:**
```bash
# Terminal 1
cd ml-case-study && python ml_service.py

# Terminal 2
cd backend && npm run dev

# Terminal 3
npm run dev
```

**With npm-run-all (Recommended):**

In root directory:
```bash
npm install -g npm-run-all

npm-run-all --parallel ml:start backend:dev dev
```

(Add these scripts to `package.json` first)

---

## 🎉 Success Indicators

✅ ML Service running on port 8001  
✅ Backend calling ML API successfully  
✅ Frontend showing ML-powered recommendations  
✅ All three services communicating properly  

---

## Next: Recommended Enhancements

1. **Real-time Notifications** - Add Socket.io for live updates
2. **Recommendation Feedback** - Users rate recommendations
3. **Advanced Analytics** - Track recommendation accuracy
4. **Auto-Retraining** - Scheduled model updates
5. **Caching Layer** - Redis for faster responses

---

Enjoy your enhanced AlumniConnect with ML-powered recommendations! 🎓
