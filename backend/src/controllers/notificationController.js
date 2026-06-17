const Notification = require("../models/Notification");
const mongoose = require("mongoose");

// ==========================================
// GET NOTIFICATIONS
// ==========================================
const getNotifications = async (req, res) => {
  try {
    const { type, isRead, priority } = req.query;
    const page  = Math.max(Number(req.query.page)  || 1,   1);
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const skip  = (page - 1) * limit;

    const filters = { recipient: req.user._id, deleted: false };
    if (type)             filters.type     = type;
    if (isRead === "true")  filters.isRead = true;
    if (isRead === "false") filters.isRead = false;
    if (priority)         filters.priority = priority;

    const notifications = await Notification.find(filters)
      .populate("sender", "name email role profileImage")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id, isRead: false, deleted: false,
    });
    const total = await Notification.countDocuments(filters);

    return res.status(200).json({
      success: true,
      total,
      unreadCount,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      notifications,
    });
  } catch (error) {
    console.log("GET NOTIFICATIONS ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// GET UNREAD COUNT
// ==========================================
const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id, isRead: false, deleted: false,
    });
    return res.status(200).json({ success: true, unreadCount });
  } catch (error) {
    console.log("UNREAD COUNT ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// MARK SINGLE READ
// ==========================================
const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    return res.status(200).json({ success: true, notification });
  } catch (error) {
    console.log("MARK READ ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// MARK ALL READ
// ==========================================
const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false, deleted: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.log("MARK ALL READ ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// DELETE SINGLE
// ==========================================
const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    notification.deleted = true;
    await notification.save();

    return res.status(200).json({ success: true, message: "Notification deleted" });
  } catch (error) {
    console.log("DELETE NOTIFICATION ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// DELETE ALL
// ==========================================
const deleteAllNotifications = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id },
      { $set: { deleted: true } }
    );
    return res.status(200).json({ success: true, message: "All notifications deleted" });
  } catch (error) {
    console.log("DELETE ALL ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// CREATE NOTIFICATION (used by other controllers)
// Also emits socket event so bell updates instantly
// ==========================================
const createNotification = async ({
  recipient,
  sender     = null,
  title,
  message,
  type       = "system",
  priority   = "medium",
  relatedId  = null,
  actionLink = "",
  expiresAt  = null,
  icon       = "🔔",
}) => {
  try {
    const notification = await Notification.create({
      recipient,
      sender,
      title,
      message,
      type,
      priority,
      relatedId,
      actionLink,
      expiresAt,
      icon,
      isRead:    false,
      delivered: false,
    });

    // ====================================
    // EMIT SOCKET EVENT — bell updates instantly
    // ====================================
    try {
      const { io } = require("../../../server");
      if (io) {
        // Send to the recipient's room (they join with their userId)
        io.to(recipient.toString()).emit("newNotification", {
          _id:       notification._id,
          title,
          message,
          type,
          priority,
          isRead:    false,
          createdAt: notification.createdAt,
        });
      }
    } catch (socketError) {
      // Socket emit failing should not break notification creation
      console.log("SOCKET EMIT SKIPPED:", socketError.message);
    }

    return notification;
  } catch (error) {
    console.log("CREATE NOTIFICATION ERROR:", error);
    return null;
  }
};

// ==========================================
// NOTIFICATION ANALYTICS
// ==========================================
const getNotificationAnalytics = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    const total   = await Notification.countDocuments({ recipient: userId, deleted: false });
    const unread  = await Notification.countDocuments({ recipient: userId, isRead: false, deleted: false });
    const read    = await Notification.countDocuments({ recipient: userId, isRead: true,  deleted: false });

    const typeStats = await Notification.aggregate([
      { $match: { recipient: userId, deleted: false } },
      { $group: { _id: "$type", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const priorityStats = await Notification.aggregate([
      { $match: { recipient: userId, deleted: false } },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    return res.status(200).json({
      success: true,
      analytics: { total, unread, read, typeStats, priorityStats },
    });
  } catch (error) {
    console.log("ANALYTICS ERROR:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================================
// EXPORTS
// ==========================================
module.exports = {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  deleteAllNotifications,
  createNotification,
  getNotificationAnalytics,
};