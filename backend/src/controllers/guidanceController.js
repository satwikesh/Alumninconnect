const GuidanceRequest = require("../models/GuidanceRequest");
const User = require("../models/User");

let Notification = null;

try {
  Notification = require("../models/Notification");
} catch (error) {
  Notification = null;
}

// ==========================================
// SAFE NOTIFICATION
// ==========================================
const createNotificationSafe = async (payload) => {
  try {
    if (Notification) {
      await Notification.create(payload);
    }
  } catch (error) {
    console.log("NOTIFICATION SKIPPED:", error.message);
  }
};

// ==========================================
// ANALYTICS HELPER
// ==========================================
const buildAnalytics = (requests) => {
  return {
    total: requests.length,
    pending: requests.filter((r) => r.status === "Pending").length,
    accepted: requests.filter((r) => r.status === "Accepted").length,
    scheduled: requests.filter((r) => r.status === "Scheduled").length,
    completed: requests.filter((r) => r.status === "Completed").length,
    rejected: requests.filter((r) => r.status === "Rejected").length,
  };
};

// ==========================================
// CREATE GUIDANCE REQUEST
// alumniId is now OPTIONAL:
//   - If provided → sends to that specific alumni
//   - If not provided → broadcast to ALL alumni
// ==========================================
const createRequest = async (req, res) => {
  try {
    const {
      alumniId,
      alumniName,
      domain,
      topic,
      description,
      urgency,
      category,
    } = req.body;

    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can send guidance requests",
      });
    }

    // alumniId no longer required — domain, topic, description are enough
    if (!domain?.trim() || !topic?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill domain, topic, and description",
      });
    }

    // ====================================
    // BROADCAST MODE — no specific alumni
    // ====================================
    if (!alumniId) {
      // Fetch all active alumni
      const allAlumni = await User.find({
        role: "alumni",
        isActive: true,
      }).select("_id name email").lean();

      if (allAlumni.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No alumni available right now. Please try again later.",
        });
      }

      // Duplicate check — same topic already pending broadcast
      const existingRequest = await GuidanceRequest.findOne({
        studentId: req.user._id,
        alumniId: null,
        topic: topic.trim(),
        status: { $in: ["Pending", "Accepted", "Scheduled"] },
      });

      if (existingRequest) {
        return res.status(400).json({
          success: false,
          message: "A similar active guidance request already exists",
        });
      }

      // Create ONE broadcast doubt record (no specific alumni)
      const request = await GuidanceRequest.create({
        studentId:    req.user._id,
        studentName:  req.user.name,
        studentEmail: req.user.email || "",

        // alumniId left as null for broadcast
        alumniId:    null,
        alumniName:  "All Alumni",
        alumniEmail: "",

        domain:      domain.trim(),
        topic:       topic.trim(),
        description: description.trim(),
        urgency:     urgency || "Medium",
        category:    category || "General",
        status:      "Pending",
      });

      // Notify ALL alumni using insertMany (fast, one DB call)
      try {
        if (Notification && allAlumni.length > 0) {
          await Notification.insertMany(
            allAlumni.map((a) => ({
              recipient:  a._id,
              sender:     req.user._id,
              title:      "New Doubt Raised",
              message:    `${req.user.name} raised a doubt on "${topic}" (${domain})`,
              type:       "guidance",
              priority:   urgency ? String(urgency).toLowerCase() : "medium",
              relatedId:  request._id,
            })),
            { ordered: false }
          );
        }
      } catch (notifErr) {
        console.log("BROADCAST NOTIFICATION SKIPPED:", notifErr.message);
      }

      return res.status(201).json({
        success: true,
        message: `Doubt raised successfully. ${allAlumni.length} alumni notified.`,
        request,
      });
    }

    // ====================================
    // SPECIFIC ALUMNI MODE — alumniId provided
    // (original logic — unchanged)
    // ====================================
    const alumni = await User.findById(alumniId).select("-password");

    if (!alumni) {
      return res.status(404).json({
        success: false,
        message: "Alumni not found",
      });
    }

    if (alumni.role !== "alumni") {
      return res.status(400).json({
        success: false,
        message: "Guidance request can be sent only to alumni",
      });
    }

    const existingRequest = await GuidanceRequest.findOne({
      studentId: req.user._id,
      alumniId,
      topic: topic.trim(),
      status: { $in: ["Pending", "Accepted", "Scheduled"] },
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: "A similar active guidance request already exists",
      });
    }

    const request = await GuidanceRequest.create({
      studentId:    req.user._id,
      studentName:  req.user.name,
      studentEmail: req.user.email || "",

      alumniId,
      alumniName:  alumniName || alumni.name,
      alumniEmail: alumni.email || "",

      domain:      domain.trim(),
      topic:       topic.trim(),
      description: description.trim(),
      urgency:     urgency || "Medium",
      category:    category || "General",
      status:      "Pending",
    });

    await createNotificationSafe({
      recipient: alumniId,
      sender:    req.user._id,
      title:     "New Guidance Request",
      message:   `${req.user.name} sent a guidance request on ${topic}`,
      type:      "guidance",
      priority:  urgency ? String(urgency).toLowerCase() : "medium",
      relatedId: request._id,
    });

    return res.status(201).json({
      success: true,
      message: "Guidance request sent successfully",
      request,
    });
  } catch (error) {
    console.log("CREATE REQUEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET ALUMNI REQUESTS
// Alumni sees requests students sent to them
// NOW includes broadcast doubts (alumniId = null)
// ==========================================
const getMyRequests = async (req, res) => {
  try {
    if (req.user.role !== "alumni" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only alumni/admin can view incoming guidance requests",
      });
    }

    // Show requests addressed specifically to this alumni OR broadcast (null)
    const requests = await GuidanceRequest.find({
      $or: [
        { alumniId: req.user._id },
        { alumniId: null },
      ],
    })
      .populate("studentId", "name email role branch domain profileImage")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      analytics: buildAnalytics(requests),
      requests,
    });
  } catch (error) {
    console.log("GET ALUMNI REQUESTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET STUDENT REQUESTS — unchanged
// ==========================================
const getStudentRequests = async (req, res) => {
  try {
    if (req.user.role !== "student" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only students/admin can view sent guidance requests",
      });
    }

    const requests = await GuidanceRequest.find({
      studentId: req.user._id,
    })
      .populate("alumniId", "name email role company jobRole domain profileImage")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: requests.length,
      analytics: buildAnalytics(requests),
      requests,
    });
  } catch (error) {
    console.log("GET STUDENT REQUESTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MENTORSHIP CONNECTIONS — unchanged
// ==========================================
const getMentorshipConnections = async (req, res) => {
  try {
    const query = {
      status: { $in: ["Accepted", "Scheduled", "Completed"] },
    };

    if (req.user.role === "student") {
      query.studentId = req.user._id;
    } else if (req.user.role === "alumni") {
      query.alumniId = req.user._id;
    } else {
      return res.status(403).json({
        success: false,
        message: "Only students/alumni can view mentorship connections",
      });
    }

    const requests = await GuidanceRequest.find(query)
      .populate("studentId", "name email role branch domain profileImage")
      .populate("alumniId", "name email role company jobRole domain profileImage")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      total: requests.length,
      connections: requests,
    });
  } catch (error) {
    console.log("GET MENTORSHIP CONNECTIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET SINGLE REQUEST — unchanged
// ==========================================
const getSingleRequest = async (req, res) => {
  try {
    const request = await GuidanceRequest.findById(req.params.id)
      .populate("studentId", "name email role branch domain profileImage")
      .populate("alumniId", "name email role company jobRole domain profileImage");

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    const isAllowed =
      request.studentId._id.toString() === req.user._id.toString() ||
      (request.alumniId && request.alumniId._id.toString() === req.user._id.toString()) ||
      request.alumniId === null ||   // broadcast — any alumni can view
      req.user.role === "admin";

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    return res.status(200).json({
      success: true,
      request,
    });
  } catch (error) {
    console.log("GET SINGLE REQUEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// UPDATE STATUS — unchanged
// ==========================================
const updateStatus = async (req, res) => {
  try {
    const { status, meetingLink, scheduledDate, mentorNotes, duration } =
      req.body;

    const allowedStatuses = [
      "Pending",
      "Accepted",
      "Rejected",
      "Scheduled",
      "Completed",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid guidance request status",
      });
    }

    const request = await GuidanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    // For broadcast doubts (alumniId = null), any alumni can accept
    const isAuthorized =
      (request.alumniId && request.alumniId.toString() === req.user._id.toString()) ||
      request.alumniId === null ||
      req.user.role === "admin";

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    // When an alumni accepts a broadcast doubt, assign them
    if (request.alumniId === null && status === "Accepted") {
      request.alumniId   = req.user._id;
      request.alumniName = req.user.name;
    }

    request.status = status;

    if (meetingLink !== undefined) request.meetingLink = meetingLink;
    if (scheduledDate !== undefined) request.scheduledDate = scheduledDate || null;
    if (mentorNotes !== undefined) request.mentorNotes = mentorNotes;
    if (duration !== undefined) request.duration = Number(duration) || 30;

    const updatedRequest = await request.save();

    await createNotificationSafe({
      recipient: request.studentId,
      sender:    req.user._id,
      title:     "Guidance Request Updated",
      message:   `Your guidance request "${request.topic}" was marked as ${status}`,
      type:      "guidance",
      relatedId: request._id,
    });

    return res.status(200).json({
      success: true,
      message: `Guidance request ${status.toLowerCase()} successfully`,
      request: updatedRequest,
    });
  } catch (error) {
    console.log("UPDATE STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// SUBMIT FEEDBACK — unchanged
// ==========================================
const submitGuidanceFeedback = async (req, res) => {
  try {
    const { feedback, rating, studentNotes } = req.body;

    const request = await GuidanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    if (request.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    request.feedback     = feedback || "";
    request.rating       = rating || 5;
    request.studentNotes = studentNotes || request.studentNotes || "";
    request.status       = "Completed";

    await request.save();

    await createNotificationSafe({
      recipient: request.alumniId,
      sender:    req.user._id,
      title:     "Guidance Feedback Submitted",
      message:   `${req.user.name} submitted feedback for ${request.topic}`,
      type:      "guidance",
      relatedId: request._id,
    });

    return res.status(200).json({
      success: true,
      message: "Feedback submitted successfully",
      request,
    });
  } catch (error) {
    console.log("FEEDBACK ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// DELETE REQUEST — unchanged
// ==========================================
const deleteGuidanceRequest = async (req, res) => {
  try {
    const request = await GuidanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    if (
      request.studentId.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    if (["Accepted", "Scheduled", "Completed"].includes(request.status)) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete an accepted or completed guidance request",
      });
    }

    await request.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Guidance request deleted successfully",
    });
  } catch (error) {
    console.log("DELETE REQUEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GUIDANCE STATS — unchanged
// ==========================================
const getGuidanceStats = async (req, res) => {
  try {
    const query = {};

    if (req.user.role === "student") {
      query.studentId = req.user._id;
    } else if (req.user.role === "alumni") {
      query.alumniId = req.user._id;
    } else {
      return res.status(403).json({
        success: false,
        message: "Only students/alumni can view guidance stats",
      });
    }

    const requests = await GuidanceRequest.find(query);

    return res.status(200).json({
      success: true,
      stats: buildAnalytics(requests),
    });
  } catch (error) {
    console.log("GUIDANCE STATS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// EXPORTS — unchanged
// ==========================================
module.exports = {
  createRequest,
  getMyRequests,
  getStudentRequests,
  getMentorshipConnections,
  getSingleRequest,
  updateStatus,
  submitGuidanceFeedback,
  deleteGuidanceRequest,
  getGuidanceStats,
};