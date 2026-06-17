// ==========================================
// IMPORTS
// ==========================================
const express = require("express");
const axios = require("axios");

// ==========================================
// ROUTER
// ==========================================
const router = express.Router();

// ML Service URL
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

// ==========================================
// GET ML RECOMMENDATIONS
// GET /ml/recommendations and /ml/recommendations/:studentName
// ==========================================
const handleMlRecommendations = async (req, res) => {
  try {
    const studentName = req.params.studentName || req.query.studentName || req.body?.student_name || req.body?.studentName;
    const studentId = req.query.studentId || req.body?.student_id || req.body?.studentId;
    const topK = req.query.topK || 3;

    if (!studentName && !studentId) {
      return res.status(400).json({
        success: false,
        message: "Student name or student ID is required",
      });
    }

    // Call ML microservice
    const response = await axios.post(
      `${ML_SERVICE_URL}/recommendations`,
      {
        student_name: studentName || undefined,
        student_id: studentId || undefined,
        top_k: parseInt(topK),
      },
      { timeout: 30000 }
    );

    return res.status(200).json({
      success: true,
      ...response.data,
    });
  } catch (error) {
    console.error("ML Recommendation Error:", error.message);

    // Handle ML service not available
    if (error.code === "ECONNREFUSED") {
      return res.status(503).json({
        success: false,
        message: "ML Service unavailable. Please ensure ML service is running.",
        error: "Service connection failed",
      });
    }

    if (error.response?.status === 404) {
      return res.status(404).json({
        success: false,
        message: error.response.data.detail || "Student not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error generating recommendations",
      error: error.message,
    });
  }
};

router.get("/recommendations", handleMlRecommendations);
router.get("/recommendations/:studentName", handleMlRecommendations);
router.post("/recommendations", handleMlRecommendations);

router.post("/feedback", async (req, res) => {
  try {
    const { mentor_id, student_id, rating, comment } = req.body;
    if (!mentor_id || typeof rating !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'mentor_id and rating are required',
      });
    }

    const response = await axios.post(
      `${ML_SERVICE_URL}/feedback`,
      { mentor_id, student_id, rating, comment },
      { timeout: 30000 }
    );

    return res.status(200).json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    console.error('ML Feedback Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error submitting mentor feedback',
      error: error.message,
    });
  }
});

router.get("/learning-path/:studentName", async (req, res) => {
  try {
    const response = await axios.get(
      `${ML_SERVICE_URL}/learning-path/${encodeURIComponent(req.params.studentName)}`,
      { timeout: 30000 }
    );
    return res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    console.error('ML Learning Path Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching learning path recommendations',
      error: error.message,
    });
  }
});

router.get("/peer-suggestions/:studentName", async (req, res) => {
  try {
    const topK = parseInt(req.query.topK || '5', 10);
    const response = await axios.get(
      `${ML_SERVICE_URL}/peer-suggestions/${encodeURIComponent(req.params.studentName)}?top_k=${topK}`,
      { timeout: 30000 }
    );
    return res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    console.error('ML Peer Suggestions Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error fetching peer suggestions',
      error: error.message,
    });
  }
});

router.get("/search", async (req, res) => {
  try {
    const { query, role, topK } = req.query;
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter is required',
      });
    }
    const response = await axios.get(
      `${ML_SERVICE_URL}/search`,
      {
        params: {
          query,
          role,
          top_k: parseInt(topK || '5', 10),
        },
        timeout: 30000,
      }
    );
    return res.status(200).json({ success: true, data: response.data });
  } catch (error) {
    console.error('ML Search Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error searching profiles',
      error: error.message,
    });
  }
});

// ==========================================
// GET ML SERVICE HEALTH
// GET /ml/health
// ==========================================
router.get("/health", async (req, res) => {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`, {
      timeout: 5000,
    });

    return res.status(200).json({
      success: true,
      ml_service: response.data,
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "ML Service is not available",
      error: error.message,
    });
  }
});

// ==========================================
// GET ML MODEL STATISTICS
// GET /ml/stats
// ==========================================
router.get("/stats", async (req, res) => {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/stats`, {
      timeout: 10000,
    });

    return res.status(200).json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "ML Service is not available",
      error: error.message,
    });
  }
});

// ==========================================
// RETRAIN ML MODEL
// POST /ml/retrain
// ==========================================
router.post("/retrain", async (req, res) => {
  try {
    // Verify admin/moderator access (implement auth check as needed)
    
    const response = await axios.post(
      `${ML_SERVICE_URL}/retrain`,
      {},
      { timeout: 60000 }
    );

    return res.status(200).json({
      success: true,
      data: response.data,
      message: "ML model retrained successfully",
    });
  } catch (error) {
    console.error("ML Retrain Error:", error.message);

    return res.status(503).json({
      success: false,
      message: "Failed to retrain ML model",
      error: error.message,
    });
  }
});


// ==========================================
// EXPORT ROUTER
// ==========================================
module.exports = router;