# AlumniConnect ML Service - Enhanced Integration Guide

## Overview

The ML Service is now a **separate FastAPI microservice** that provides real-time alumni mentor recommendations using K-Means clustering, TF-IDF vectorization, and cosine similarity matching.

### Architecture

```
Frontend (React)
      ↓
Backend (Node.js/Express)
      ↓
ML Service (FastAPI/Python)
      ↓
MongoDB
```

## Features

✅ **Real-time Recommendations** - Instant alumni mentor suggestions  
✅ **Intelligent Clustering** - Groups students/alumni by domain  
✅ **Similarity Scoring** - Matches profiles based on TF-IDF + cosine similarity  
✅ **MongoDB Integration** - Fetches live profile data  
✅ **Health Monitoring** - Check service status anytime  
✅ **Model Retraining** - Update recommendations with new profiles  

---

## Setup Instructions

### Step 1: Install ML Service Dependencies

```bash
cd ml-case-study
pip install -r requirements.txt
```

**Verify installation:**
```bash
python -c "import fastapi; import sklearn; import matplotlib; print('✅ All dependencies installed')"
```

### Step 2: Configure Environment Variables

The ML service reads from `backend/.env`. Ensure these are set:

```env
# In backend/.env
MONGO_URI=your_mongodb_connection_string
ML_SERVICE_PORT=8001
```

The `ml_service.py` automatically reads from `../backend/.env`

### Step 3: Start the ML Service

```bash
# From ml-case-study directory
python ml_service.py
```

Expected output:
```
✅ Connected to MongoDB
✅ Fetched 24+ profiles from MongoDB
✅ Data preprocessed
✅ Model trained with 5 clusters
🚀 ML Engine initialized successfully
INFO:     Uvicorn running on http://0.0.0.0:8001
```

### Step 4: Verify ML Service is Running

In a new terminal:
```bash
curl http://localhost:8001/health
```

Expected response:
```json
{
  "status": "healthy",
  "ml_engine_initialized": true,
  "total_profiles": 24
}
```

---

## Running All Services Together

### Terminal 1: MongoDB

MongoDB should be running in MongoDB Atlas or locally:
```bash
# If local
mongod
```

### Terminal 2: ML Service

```bash
cd ml-case-study
python ml_service.py
```

### Terminal 3: Backend Server

```bash
cd backend
npm run dev
```

**Backend will now call ML Service for recommendations!**

### Terminal 4: Frontend Server

```bash
npm run dev
```

---

## API Endpoints

### 1. Get Recommendations

**POST** `/ml/recommendations/:studentName`

```bash
curl -X GET http://localhost:5000/ml/recommendations/Rishitha?topK=3
```

Response:
```json
{
  "success": true,
  "data": {
    "student_name": "Rishitha",
    "cluster_name": "AI / ML / Data Science",
    "recommendations": [
      {
        "name": "Vikram",
        "domain": "Data Science",
        "mentorship_area": "Data Analyst",
        "location": "Pune",
        "match_percentage": 44.64,
        "reason": "Profile matches in: python, data, science",
        "email": "vikram@example.com"
      }
    ]
  }
}
```

### 1.b Name Suggestion Endpoint

Use this to provide fuzzy name suggestions while the user types their name in the frontend.

**GET** `/recommendations/suggest?student_name=partialName`

Example:
```bash
curl "http://localhost:8001/recommendations/suggest?student_name=Rish"
```

Response:
```json
{
  "studentName": "Rish",
  "suggestions": ["Rishitha Matam", "Rishi Kumar"]
}
```

### 2. Check ML Service Health

**GET** `/ml/health`

```bash
curl http://localhost:5000/ml/health
```

### 3. Get ML Statistics

**GET** `/ml/stats`

```bash
curl http://localhost:5000/ml/stats
```

Response:
```json
{
  "success": true,
  "data": {
    "total_profiles": 24,
    "students": 12,
    "alumni": 12,
    "clusters": {
      "AI / ML / Data Science": 6,
      "Web Development": 4,
      "Cybersecurity": 3,
      "IoT / Embedded": 5,
      "Career Guidance": 6
    }
  }
}
```

### 4. Retrain ML Model

**POST** `/ml/retrain`

```bash
curl -X POST http://localhost:5000/ml/retrain
```

Triggers retraining with latest MongoDB data.

---

## Frontend Integration

### Using Recommendations in React Component

```tsx
import { useEffect, useState } from 'react';
import axios from 'axios';

function AlumniRecommendations({ studentName }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRecommendations();
  }, [studentName]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `/api/ml/recommendations/${studentName}?topK=3`
      );
      
      if (response.data.success) {
        setRecommendations(response.data.data.recommendations);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch recommendations');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading recommendations...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Recommended Alumni Mentors</h2>
      {recommendations.map((alumni) => (
        <div key={alumni.name} className="p-4 border rounded-lg">
          <h3 className="font-semibold text-lg">{alumni.name}</h3>
          <p className="text-sm text-gray-600">{alumni.domain}</p>
          <p className="text-green-600 font-bold">
            {alumni.match_percentage}% match
          </p>
          <p className="text-sm text-gray-700">{alumni.reason}</p>
          <div className="text-xs text-gray-500 mt-2">
            <p>📍 {alumni.location}</p>
            <p>💼 {alumni.mentorship_area}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default AlumniRecommendations;
```

---

## Troubleshooting

### Error: "ML Service unavailable"

**Solution:** Ensure ML service is running on port 8001:
```bash
cd ml-case-study
python ml_service.py
```

### Error: "MONGO_URI not found"

**Solution:** Verify `backend/.env` has MONGO_URI:
```env
MONGO_URI=mongodb://username:password@host/database
```

### Error: "No profiles found in MongoDB"

**Solution:** Check if profiles exist:
```bash
# In MongoDB shell
use alumniconnect
db.profiles.count()  # Should be > 0
```

### ML recommendations are stale

**Solution:** Retrain the model:
```bash
curl -X POST http://localhost:5000/ml/retrain
```

---

## Performance Tips

1. **Cache Recommendations** - Store results for 1 hour
2. **Lazy Load** - Fetch recommendations only when viewing profile
3. **Batch Processing** - Use /stats to preload model info
4. **Monitor Health** - Check `/ml/health` before showing UI

---

## Security Considerations

✅ ML Service runs on isolated port (8001)  
✅ Input validation on student names  
✅ MongoDB credentials in .env (not in code)  
✅ Error messages don't expose sensitive data  
⚠️ TODO: Add authentication to `/ml/retrain` endpoint

---

## Next Steps

1. ✅ **ML Integration Complete**
2. 📊 **Monitor Model Performance** - Track recommendation accuracy
3. 🔄 **Auto-Retrain** - Set up daily model updates
4. 📈 **Add Feedback Loop** - Users rate recommendations for improvement
5. 🚀 **Deploy to Production** - Use Docker + cloud platforms

---

## Support

For issues or questions about the ML service, check:
- ML logs in terminal output
- Backend logs: `backend/src/routes/mlRoutes.js`
- MongoDB connection: verify MONGO_URI format
