const mongoose = require("mongoose");

// ==========================================
// APPLICATION SCHEMA
// ==========================================
const applicationSchema = new mongoose.Schema(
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
      maxlength: 100,
    },

    studentEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },

    resumeUrl: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["Applied", "Shortlisted", "Interview", "Rejected", "Selected"],
      default: "Applied",
      index: true,
    },

    coverLetter: {
      type: String,
      default: "",
      maxlength: 2000,
    },

    atsScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  }
);

// ==========================================
// JOB SCHEMA
// ==========================================
const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      index: true,
    },

    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      index: true,
    },

    companyLogo: {
      type: String,
      default: "",
    },

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    type: {
      type: String,
      enum: ["Internship", "Full-time", "Part-time", "Remote", "Hybrid"],
      default: "Internship",
      index: true,
    },

    experienceLevel: {
      type: String,
      enum: ["Fresher", "Junior", "Mid-Level", "Senior"],
      default: "Fresher",
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    responsibilities: [
      {
        type: String,
        trim: true,
      },
    ],

    skillsRequired: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],

    preferredSkills: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],

    eligibility: {
      type: String,
      default: "",
      trim: true,
    },

    experienceRequired: {
      type: String,
      default: "",
      trim: true,
    },

    salary: {
      type: String,
      default: "",
      trim: true,
    },

    applyLink: {
      type: String,
      default: "",
      trim: true,
    },

    deadline: {
      type: Date,
      index: true,
      default: null,
    },

    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    postedByName: {
      type: String,
      default: "",
      trim: true,
    },

    applications: [applicationSchema],

    savedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    aiRecommended: {
      type: Boolean,
      default: false,
    },

    views: {
      type: Number,
      default: 0,
      min: 0,
    },

    clicks: {
      type: Number,
      default: 0,
    },

    totalApplications: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalSaved: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// INDEXES
// ==========================================
jobSchema.index({
  title: "text",
  company: "text",
  description: "text",
  skillsRequired: "text",
  preferredSkills: "text",
});

jobSchema.index({ company: 1, type: 1 });
jobSchema.index({ isActive: 1, createdAt: -1 });
jobSchema.index({ isFeatured: 1, createdAt: -1 });
jobSchema.index({ postedBy: 1, createdAt: -1 });
jobSchema.index({ skillsRequired: 1, type: 1 });

// ==========================================
// AUTO UPDATE COUNTS
// Do not use next() here.
// ==========================================
jobSchema.pre("save", function () {
  this.totalApplications = this.applications?.length || 0;
  this.totalSaved = this.savedBy?.length || 0;
});

// ==========================================
// METHODS
// ==========================================
jobSchema.methods.hasApplied = function (studentId) {
  return this.applications.some(
    (app) => app.student.toString() === studentId.toString()
  );
};

jobSchema.methods.isSavedBy = function (userId) {
  return this.savedBy.some((id) => id.toString() === userId.toString());
};

const Job = mongoose.model("Job", jobSchema);

module.exports = Job;