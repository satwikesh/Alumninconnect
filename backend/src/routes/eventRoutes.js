const express = require("express");

const {
  createEvent,
  getEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
  registerEvent,
  saveEvent,
  getMySavedEvents,
  getMyRegisteredEvents,
  getMyCreatedEvents,
  getEventAttendees,
} = require("../controllers/eventController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// EVENT LIST
// Protected so student-specific flags like isSaved and isRegistered can work
// ==========================================
router.get("/", protect, getEvents);

// ==========================================
// STUDENT ROUTES
// Keep these before /:id
// ==========================================
router.get("/saved", protect, getMySavedEvents);
router.get("/registered", protect, getMyRegisteredEvents);

// ==========================================
// ALUMNI ROUTES
// Keep this before /:id
// ==========================================
router.get("/my-events", protect, getMyCreatedEvents);

// ==========================================
// CREATE EVENT
// ==========================================
router.post("/", protect, createEvent);

// ==========================================
// SINGLE EVENT ROUTES
// ==========================================
router.get("/:id", protect, getSingleEvent);
router.put("/:id", protect, updateEvent);
router.delete("/:id", protect, deleteEvent);

// ==========================================
// STUDENT ACTIONS
// ==========================================
router.post("/:id/register", protect, registerEvent);
router.post("/:id/save", protect, saveEvent);

// ==========================================
// ALUMNI ATTENDEES
// ==========================================
router.get("/:id/attendees", protect, getEventAttendees);

module.exports = router;