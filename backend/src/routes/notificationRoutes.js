const express = require("express");

const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  deleteAllNotifications,
  getNotificationAnalytics,
  getUnreadCount,
} = require("../controllers/notificationController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// ALL ROUTES PROTECTED
router.use(protect);

// ==========================================
// GET ALL NOTIFICATIONS
// GET /api/notifications
// ==========================================
router.get("/", getNotifications);

// ==========================================
// GET UNREAD COUNT
// GET /api/notifications/unread-count
// MUST be above /:id routes
// ==========================================
router.get("/unread-count", getUnreadCount);

// ==========================================
// NOTIFICATION ANALYTICS
// GET /api/notifications/analytics
// ==========================================
router.get("/analytics", getNotificationAnalytics);

// ==========================================
// MARK ALL AS READ
// PUT /api/notifications/read-all       ← original route
// PUT /api/notifications/mark-all-read  ← frontend calls this
// Both work — both map to same handler
// ==========================================
router.put("/read-all",       markAllNotificationsRead);
router.put("/mark-all-read",  markAllNotificationsRead);

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// PUT /api/notifications/:id/read
// ==========================================
router.put("/:id/read", markNotificationRead);

// ==========================================
// DELETE SINGLE NOTIFICATION
// DELETE /api/notifications/:id
// ==========================================
router.delete("/:id", deleteNotification);

// ==========================================
// DELETE ALL NOTIFICATIONS
// DELETE /api/notifications
// NOTE: Keep BELOW /:id or Express may match it first
// ==========================================
router.delete("/", deleteAllNotifications);

// ==========================================
// EXPORT
// ==========================================
module.exports = router;