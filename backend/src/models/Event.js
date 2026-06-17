const mongoose = require("mongoose");

// ==========================================
// ATTENDEE SCHEMA
// ==========================================
const attendeeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    studentName: {
      type: String,
      trim: true,
      default: "",
    },

    studentEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },

    attended: {
      type: Boolean,
      default: false,
    },

    certificateIssued: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: true,
  }
);

// ==========================================
// EVENT SCHEMA
// ==========================================
const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      index: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    organizerName: {
      type: String,
      trim: true,
      default: "",
    },

    // Internal = alumni creates and hosts/posts inside AlumniConnect
    // External = alumni shares an outside event link
    eventPostingType: {
      type: String,
      enum: [
        "Internal Event – Create event and post it",
        "External Event – Post/share outside event",
      ],
      default: "Internal Event – Create event and post it",
      index: true,
    },

    externalOrganizer: {
      type: String,
      trim: true,
      default: "",
    },

    externalLink: {
      type: String,
      trim: true,
      default: "",
    },

    type: {
      type: String,
      enum: [
        "Workshop",
        "Webinar",
        "Networking",
        "Hackathon",
        "Mentorship",
        "Seminar",
        "Placement Drive",
        "Alumni Meet",
        "Career Talk",
        "Technical Session",
      ],
      default: "Workshop",
      index: true,
    },

    status: {
      type: String,
      enum: ["Upcoming", "Ongoing", "Completed", "Cancelled"],
      default: "Upcoming",
      index: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    visibility: {
      type: String,
      enum: ["Public", "Private"],
      default: "Public",
    },

    date: {
      type: Date,
      required: true,
      index: true,
    },

    time: {
      type: String,
      trim: true,
      default: "",
    },

    duration: {
      type: Number,
      default: 60,
    },

    location: {
      type: String,
      trim: true,
      default: "Online",
    },

    mode: {
      type: String,
      enum: ["Online", "Offline", "Hybrid"],
      default: "Online",
    },

    meetingLink: {
      type: String,
      trim: true,
      default: "",
    },

    bannerImage: {
      type: String,
      default: "",
    },

    registrationDeadline: {
      type: Date,
      default: null,
    },

    maxAttendees: {
      type: Number,
      default: 100,
    },

    attendees: [attendeeSchema],

    savedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    totalRatings: {
      type: Number,
      default: 0,
    },

    totalRegistrations: {
      type: Number,
      default: 0,
    },

    totalSaved: {
      type: Number,
      default: 0,
    },

    attendanceCount: {
      type: Number,
      default: 0,
    },

    totalViews: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// INDEXES
// ==========================================
eventSchema.index({
  title: "text",
  description: "text",
  tags: "text",
  location: "text",
  externalOrganizer: "text",
});

eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ organizer: 1, createdAt: -1 });
eventSchema.index({ type: 1, isActive: 1 });
eventSchema.index({ isFeatured: 1, createdAt: -1 });
eventSchema.index({ eventPostingType: 1, isActive: 1 });

// ==========================================
// AUTO UPDATE COUNTS AND STATUS
// IMPORTANT: Do not use next()
// ==========================================
eventSchema.pre("save", function () {
  const now = new Date();

  if (this.date < now && this.status === "Upcoming") {
    this.status = "Completed";
  }

  this.totalRegistrations = this.attendees?.length || 0;
  this.totalSaved = this.savedBy?.length || 0;
  this.attendanceCount =
    this.attendees?.filter((attendee) => attendee.attended).length || 0;
});

// ==========================================
// METHODS
// ==========================================
eventSchema.methods.isRegistered = function (studentId) {
  return this.attendees.some(
    (attendee) => attendee.student.toString() === studentId.toString()
  );
};

eventSchema.methods.isSavedBy = function (studentId) {
  return this.savedBy.some((id) => id.toString() === studentId.toString());
};

// ==========================================
// VIRTUALS
// ==========================================
eventSchema.virtual("availableSeats").get(function () {
  return this.maxAttendees - this.attendees.length;
});

// ==========================================
// MODEL
// ==========================================
const Event = mongoose.model("Event", eventSchema);

module.exports = Event;