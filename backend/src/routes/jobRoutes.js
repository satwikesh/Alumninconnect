const express = require("express");

const {
  createJob,
  getJobs,
  getSingleJob,
  updateJob,
  applyJob,
  saveJob,
  getMySavedJobs,
  getJobApplications,
  getTrendingJobs,
  deleteJob,
  getMyPostedJobs,
  getMyApplications,
  updateApplicationStatus,
  getJobAnalytics,
} = require("../controllers/jobController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// JOB LIST ROUTES
// ==========================================
// Protected so student-specific fields like isSaved and hasApplied can work
router.get("/", protect, getJobs);
router.get("/trending", getTrendingJobs);

// ==========================================
// STUDENT ROUTES
// These must come before /:id
// ==========================================
router.get("/my-applications", protect, getMyApplications);
router.get("/saved", protect, getMySavedJobs);

// ==========================================
// ALUMNI ROUTES
// These must come before /:id
// ==========================================
router.get("/my-jobs", protect, getMyPostedJobs);
router.get("/analytics", protect, getJobAnalytics);

// ==========================================
// CREATE JOB
// ==========================================
router.post("/", protect, createJob);

// ==========================================
// SINGLE JOB ROUTES
// Keep these after fixed routes like /saved and /my-jobs
// ==========================================
router.get("/:id", getSingleJob);
router.put("/:id", protect, updateJob);
router.delete("/:id", protect, deleteJob);

// ==========================================
// APPLICATION ROUTES
// ==========================================
router.post("/:id/apply", protect, applyJob);
router.post("/:id/save", protect, saveJob);
router.get("/:id/applications", protect, getJobApplications);
router.put("/:jobId/applications/:applicationId", protect, updateApplicationStatus);

module.exports = router;