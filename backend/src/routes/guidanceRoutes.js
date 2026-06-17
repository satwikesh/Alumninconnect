const express = require("express");

const {
  createRequest,
  getMyRequests,
  getStudentRequests,
  getMentorshipConnections,
  getSingleRequest,
  updateStatus,
  submitGuidanceFeedback,
  deleteGuidanceRequest,
  getGuidanceStats,
} = require("../controllers/guidanceController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// CREATE REQUEST
// Supports both endpoints:
// POST /api/guidance
// POST /api/guidance/request
// ==========================================
router.post("/", protect, createRequest);
router.post("/request", protect, createRequest);

// ==========================================
// STUDENT REQUESTS
// GET /api/guidance/student
// ==========================================
router.get("/student", protect, getStudentRequests);

// ==========================================
// ALUMNI REQUESTS
// GET /api/guidance/alumni
// ==========================================
router.get("/alumni", protect, getMyRequests);

// ==========================================
// MENTORSHIP CONNECTIONS
// Student: accepted alumni mentors
// Alumni: accepted student mentees
// GET /api/guidance/mentorship
// ==========================================
router.get("/mentorship", protect, getMentorshipConnections);

// ==========================================
// GUIDANCE STATS
// GET /api/guidance/stats
// ==========================================
router.get("/stats", protect, getGuidanceStats);

// ==========================================
// SINGLE REQUEST
// Keep after fixed routes
// ==========================================
router.get("/:id", protect, getSingleRequest);

// ==========================================
// UPDATE STATUS
// PUT /api/guidance/:id/status
// ==========================================
router.put("/:id/status", protect, updateStatus);

// ==========================================
// FEEDBACK
// PUT /api/guidance/:id/feedback
// ==========================================
router.put("/:id/feedback", protect, submitGuidanceFeedback);

// ==========================================
// DELETE REQUEST
// DELETE /api/guidance/:id
// ==========================================
router.delete("/:id", protect, deleteGuidanceRequest);

module.exports = router;