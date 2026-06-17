const Event = require("../models/Event");

let Notification = null;

try {
  Notification = require("../models/Notification");
} catch (error) {
  Notification = null;
}

// ==========================================
// HELPERS
// ==========================================
const INTERNAL_EVENT = "Internal Event – Create event and post it";
const EXTERNAL_EVENT = "External Event – Post/share outside event";

const toArray = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim().toLowerCase())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
  }

  return [];
};

const createNotificationSafe = async (payload) => {
  try {
    if (Notification) {
      await Notification.create(payload);
    }
  } catch (error) {
    console.log("NOTIFICATION CREATE SKIPPED:", error.message);
  }
};

const attachStudentFlags = (events, studentId) => {
  return events.map((event) => {
    const obj = event.toObject ? event.toObject() : event;

    const savedBy = obj.savedBy || [];
    const attendees = obj.attendees || [];

    obj.isSaved = savedBy.some((id) => id.toString() === studentId.toString());

    obj.isRegistered = attendees.some((attendee) => {
      const attendeeStudentId =
        typeof attendee.student === "string"
          ? attendee.student
          : attendee.student?.toString();

      return attendeeStudentId === studentId.toString();
    });

    obj.totalSaved = savedBy.length;
    obj.totalRegistrations = attendees.length;

    return obj;
  });
};

// ==========================================
// CREATE EVENT
// ==========================================
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      type,
      eventPostingType,
      externalOrganizer,
      externalLink,
      date,
      time,
      duration,
      location,
      mode,
      meetingLink,
      maxAttendees,
      registrationDeadline,
      tags,
      bannerImage,
      visibility,
      isFeatured,
    } = req.body;

    if (!title?.trim() || !description?.trim() || !date) {
      return res.status(400).json({
        success: false,
        message: "Please fill event title, description, and date",
      });
    }

    if (req.user.role !== "alumni" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only alumni/admin can post events",
      });
    }

    const finalEventPostingType = eventPostingType || INTERNAL_EVENT;

    if (![INTERNAL_EVENT, EXTERNAL_EVENT].includes(finalEventPostingType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event posting type",
      });
    }

    if (finalEventPostingType === EXTERNAL_EVENT && !externalLink?.trim()) {
      return res.status(400).json({
        success: false,
        message: "External event link is required",
      });
    }

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      type: type || "Workshop",

      eventPostingType: finalEventPostingType,
      externalOrganizer: externalOrganizer || "",
      externalLink: externalLink || "",

      date,
      time: time || "",
      duration: Number(duration) || 60,
      location: location || "Online",
      mode: mode || "Online",
      meetingLink: meetingLink || "",
      maxAttendees: Number(maxAttendees) || 100,
      registrationDeadline: registrationDeadline || null,
      tags: toArray(tags),
      bannerImage: bannerImage || "",
      visibility: visibility || "Public",
      isFeatured: Boolean(isFeatured),

      organizer: req.user._id,
      organizerName: req.user.name,
      isActive: true,
    });
    try {
  const User = require("../models/User");
  const students = await User.find({ role: "student", isActive: true }).select("_id").lean();
  if (Notification && students.length > 0) {
    await Notification.insertMany(
      students.map(s => ({
        recipient: s._id, sender: req.user._id,
        title: "New Event Posted",
        message: `${req.user.name} created: ${event.title}`,
        type: "event", relatedId: event._id,
      })),
      { ordered: false }
    );
  }
} catch (e) { console.log("EVENT NOTIF SKIPPED:", e.message); }

    return res.status(201).json({
      success: true,
      message: "Event posted successfully",
      event,
    });
  } catch (error) {
    console.log("CREATE EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET ALL EVENTS
// ==========================================
const getEvents = async (req, res) => {
  try {
    const { keyword, type, mode, status, eventPostingType } = req.query;

    const filters = { isActive: true };

    if (type) filters.type = type;
    if (mode) filters.mode = mode;
    if (status) filters.status = status;
    if (eventPostingType) filters.eventPostingType = eventPostingType;

    if (keyword) {
      const q = String(keyword).trim();
      filters.$or = [
        { title: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { location: { $regex: q, $options: "i" } },
        { externalOrganizer: { $regex: q, $options: "i" } },
        { tags: { $in: [q.toLowerCase()] } },
      ];
    }

    const eventsRaw = await Event.find(filters)
      .populate("organizer", "name role email profileImage")
      .sort({ isFeatured: -1, date: 1, createdAt: -1 });

    let events = eventsRaw;

    if (req.user && req.user.role === "student") {
      events = attachStudentFlags(eventsRaw, req.user._id);
    }

    return res.status(200).json({
      success: true,
      total: events.length,
      events,
    });
  } catch (error) {
    console.log("GET EVENTS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET SINGLE EVENT
// ==========================================
const getSingleEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      "organizer",
      "name role email profileImage"
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    event.totalViews += 1;
    await event.save();

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.log("GET SINGLE EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// UPDATE EVENT
// ==========================================
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (
      event.organizer.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const updateData = { ...req.body };

    if (updateData.tags) {
      updateData.tags = toArray(updateData.tags);
    }

    if (
      updateData.eventPostingType === EXTERNAL_EVENT &&
      !updateData.externalLink?.trim() &&
      !event.externalLink
    ) {
      return res.status(400).json({
        success: false,
        message: "External event link is required",
      });
    }

    Object.assign(event, updateData);

    const updatedEvent = await event.save();

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event: updatedEvent,
    });
  } catch (error) {
    console.log("UPDATE EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// DELETE EVENT
// ==========================================
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (
      event.organizer.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    await event.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    console.log("DELETE EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// REGISTER EVENT
// ==========================================
const registerEvent = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can register",
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.eventPostingType === EXTERNAL_EVENT) {
      return res.status(400).json({
        success: false,
        message:
          "This is an external event. Please use the external registration link.",
      });
    }

    if (!event.isActive) {
      return res.status(400).json({
        success: false,
        message: "Event inactive",
      });
    }

    if (event.status === "Completed" || event.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot register for completed or cancelled event",
      });
    }

    if (
      event.registrationDeadline &&
      new Date() > new Date(event.registrationDeadline)
    ) {
      return res.status(400).json({
        success: false,
        message: "Registration closed",
      });
    }

    const alreadyRegistered = event.attendees.some(
      (attendee) => attendee.student.toString() === req.user._id.toString()
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: "Already registered",
      });
    }

    if (event.maxAttendees && event.attendees.length >= event.maxAttendees) {
      return res.status(400).json({
        success: false,
        message: "Event full",
      });
    }

    event.attendees.push({
      student: req.user._id,
      studentName: req.user.name,
      studentEmail: req.user.email,
    });

    await event.save();

    await createNotificationSafe({
      recipient: event.organizer,
      sender: req.user._id,
      title: "New Event Registration",
      message: `${req.user.name} registered for ${event.title}`,
      type: "event",
      relatedId: event._id,
    });

    return res.status(200).json({
      success: true,
      message: "Registered successfully",
      isRegistered: true,
      totalRegistrations: event.attendees.length,
    });
  } catch (error) {
    console.log("REGISTER EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// SAVE / UNSAVE EVENT
// ==========================================
const saveEvent = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can save events",
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const alreadySaved = event.savedBy.some(
      (id) => id.toString() === req.user._id.toString()
    );

    if (alreadySaved) {
      event.savedBy = event.savedBy.filter(
        (id) => id.toString() !== req.user._id.toString()
      );
    } else {
      event.savedBy.push(req.user._id);
    }

    await event.save();

    return res.status(200).json({
      success: true,
      saved: !alreadySaved,
      isSaved: !alreadySaved,
      totalSaved: event.savedBy.length,
      message: alreadySaved
        ? "Event removed from saved events"
        : "Event saved successfully",
    });
  } catch (error) {
    console.log("SAVE EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MY SAVED EVENTS
// ==========================================
const getMySavedEvents = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can view saved events",
      });
    }

    const eventsRaw = await Event.find({
      savedBy: req.user._id,
      isActive: true,
    })
      .populate("organizer", "name role email profileImage")
      .sort({ date: 1 });

    const events = attachStudentFlags(eventsRaw, req.user._id);

    return res.status(200).json({
      success: true,
      total: events.length,
      events,
    });
  } catch (error) {
    console.log("GET SAVED EVENTS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MY REGISTERED EVENTS
// ==========================================
const getMyRegisteredEvents = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can view registered events",
      });
    }

    const eventsRaw = await Event.find({
      "attendees.student": req.user._id,
      isActive: true,
    })
      .populate("organizer", "name role email profileImage")
      .sort({ date: 1 });

    const events = attachStudentFlags(eventsRaw, req.user._id);

    return res.status(200).json({
      success: true,
      total: events.length,
      events,
    });
  } catch (error) {
    console.log("GET REGISTERED EVENTS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MY CREATED / POSTED EVENTS
// ==========================================
const getMyCreatedEvents = async (req, res) => {
  try {
    if (req.user.role !== "alumni" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only alumni/admin can view posted events",
      });
    }

    const events = await Event.find({
      organizer: req.user._id,
    }).sort({ createdAt: -1 });

    const totalRegistrations = events.reduce(
      (acc, event) => acc + (event.attendees?.length || 0),
      0
    );

    return res.status(200).json({
      success: true,
      total: events.length,
      totalRegistrations,
      events,
    });
  } catch (error) {
    console.log("GET MY EVENTS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET EVENT ATTENDEES
// ==========================================
const getEventAttendees = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      "attendees.student",
      "name email role profileImage"
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (
      event.organizer.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    return res.status(200).json({
      success: true,
      total: event.attendees.length,
      attendees: event.attendees,
    });
  } catch (error) {
    console.log("GET ATTENDEES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// EXPORTS
// ==========================================
module.exports = {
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
};