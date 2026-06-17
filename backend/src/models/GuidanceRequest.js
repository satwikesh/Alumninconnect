const mongoose = require("mongoose");

// ==========================================
// GUIDANCE REQUEST SCHEMA
// ==========================================
const guidanceRequestSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    studentName: {
      type: String,
      required: true,
      trim: true,
    },

    studentEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    // ====================================
    // alumniId is now OPTIONAL (null = broadcast to all alumni)
    // ====================================
    alumniId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,   // null means broadcast
      index: true,
    },

    // alumniName is now OPTIONAL (defaults to "All Alumni" for broadcasts)
    alumniName: {
      type: String,
      trim: true,
      default: "All Alumni",
    },

    alumniEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    domain: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    topic: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },

    category: {
      type: String,
      enum: [
        "General",
        "Career Guidance",
        "Project Help",
        "Interview Prep",
        "Resume Review",
        "Higher Studies",
        "Startup Mentorship",
        "Technical Doubt",
      ],
      default: "General",
    },

    urgency: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Rejected",
        "Scheduled",
        "Completed",
        "Cancelled",
      ],
      default: "Pending",
      index: true,
    },

    meetingLink: {
      type: String,
      trim: true,
      default: "",
    },

    scheduledDate: {
      type: Date,
      default: null,
    },

    duration: {
      type: Number,
      default: 30,
    },

    mentorNotes: {
      type: String,
      trim: true,
      default: "",
    },

    studentNotes: {
      type: String,
      trim: true,
      default: "",
    },

    resources: [
      {
        title: {
          type: String,
          trim: true,
          default: "",
        },
        link: {
          type: String,
          trim: true,
          default: "",
        },
      },
    ],

    feedback: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },

    acceptedAt: {
      type: Date,
      default: null,
    },

    rejectedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// INDEXES
// ==========================================
guidanceRequestSchema.index({ studentId: 1, createdAt: -1 });
guidanceRequestSchema.index({ alumniId: 1, createdAt: -1 });
guidanceRequestSchema.index({ status: 1, createdAt: -1 });
guidanceRequestSchema.index({
  topic: "text",
  description: "text",
  domain: "text",
  studentName: "text",
  alumniName: "text",
});

// ==========================================
// AUTO DATE UPDATES — unchanged
// ==========================================
guidanceRequestSchema.pre("save", function () {
  if (this.isModified("status")) {
    if (this.status === "Accepted" && !this.acceptedAt) {
      this.acceptedAt = new Date();
    }

    if (this.status === "Rejected" && !this.rejectedAt) {
      this.rejectedAt = new Date();
    }

    if (this.status === "Completed" && !this.completedAt) {
      this.completedAt = new Date();
    }
  }
});

const GuidanceRequest = mongoose.model(
  "GuidanceRequest",
  guidanceRequestSchema
);

module.exports = GuidanceRequest;