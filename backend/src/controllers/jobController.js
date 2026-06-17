const Job = require("../models/Job");

let Notification = null;
try {
  Notification = require("../models/Notification");
} catch (error) {
  Notification = null;
}

// ==========================================
// HELPERS
// ==========================================
const normalizeJobType = (value) => {
  const map = {
    internship: "Internship",
    "full time": "Full-time",
    "full-time": "Full-time",
    fulltime: "Full-time",
    "part time": "Part-time",
    "part-time": "Part-time",
    parttime: "Part-time",
    remote: "Remote",
    hybrid: "Hybrid",
  };

  const key = String(value || "Internship").trim().toLowerCase();
  return map[key] || "Internship";
};

const normalizeExperienceLevel = (value) => {
  const map = {
    fresher: "Fresher",
    junior: "Junior",
    "mid-level": "Mid-Level",
    midlevel: "Mid-Level",
    "mid level": "Mid-Level",
    senior: "Senior",
  };

  const key = String(value || "Fresher").trim().toLowerCase();
  return map[key] || "Fresher";
};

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

const attachStudentFlags = (jobs, studentId) => {
  return jobs.map((job) => {
    const obj = job.toObject ? job.toObject() : job;

    const savedBy = obj.savedBy || [];
    const applications = obj.applications || [];

    obj.isSaved = savedBy.some((id) => id.toString() === studentId.toString());

    obj.hasApplied = applications.some((app) => {
      const appStudentId =
        typeof app.student === "string" ? app.student : app.student?.toString();

      return appStudentId === studentId.toString();
    });

    obj.totalSaved = savedBy.length;
    obj.totalApplications = applications.length;

    return obj;
  });
};

// ==========================================
// CREATE JOB
// ==========================================
const createJob = async (req, res) => {
  try {
    const {
      title,
      company,
      companyLogo,
      location,
      type,
      experienceLevel,
      description,
      responsibilities,
      skillsRequired,
      preferredSkills,
      skills,
      experience,
      eligibility,
      experienceRequired,
      salary,
      applyLink,
      deadline,
      isFeatured,
    } = req.body;

    if (!title?.trim() || !company?.trim() || !location?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please fill job title, company, location, and description",
      });
    }

    if (req.user.role !== "alumni" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only alumni/admin can post jobs",
      });
    }

    const job = await Job.create({
      title: title.trim(),
      company: company.trim(),
      companyLogo: companyLogo || "",
      location: location.trim(),
      type: normalizeJobType(type),
      experienceLevel: normalizeExperienceLevel(experienceLevel),
      description: description.trim(),
      responsibilities: toArray(responsibilities),
      skillsRequired: toArray(skillsRequired || skills),
      preferredSkills: toArray(preferredSkills),
      eligibility: eligibility || "",
      experienceRequired: experienceRequired || experience || "",
      salary: salary || "",
      applyLink: applyLink || "",
      deadline: deadline || null,
      postedBy: req.user._id,
      postedByName: req.user.name,
      isFeatured: Boolean(isFeatured),
      isActive: true,
    });
    try {
  const User = require("../models/User");
  const students = await User.find({ role: "student", isActive: true }).select("_id").lean();
  if (Notification && students.length > 0) {
    await Notification.insertMany(
      students.map(s => ({
        recipient: s._id, sender: req.user._id,
        title: "New Job Posted",
        message: `${req.user.name} posted: ${job.title} at ${job.company}`,
        type: "job", relatedId: job._id,
      })),
      { ordered: false }
    );
  }
} catch (e) { console.log("JOB NOTIF SKIPPED:", e.message); }

    return res.status(201).json({
      success: true,
      message: "Job posted successfully",
      job,
    });
  } catch (error) {
    console.log("CREATE JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET ALL JOBS
// ==========================================
const getJobs = async (req, res) => {
  try {
    const { keyword, location, type, skill, company, featured } = req.query;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filters = { isActive: true };

    if (location) filters.location = { $regex: location, $options: "i" };
    if (type) filters.type = normalizeJobType(type);
    if (company) filters.company = { $regex: company, $options: "i" };
    if (featured === "true") filters.isFeatured = true;
    if (skill) filters.skillsRequired = { $in: [String(skill).toLowerCase()] };

    if (keyword) {
      filters.$or = [
        { title: { $regex: keyword, $options: "i" } },
        { company: { $regex: keyword, $options: "i" } },
        { description: { $regex: keyword, $options: "i" } },
        { skillsRequired: { $in: [String(keyword).toLowerCase()] } },
      ];
    }

    const jobsRaw = await Job.find(filters)
      .populate("postedBy", "name email role profileImage")
      .sort({ isFeatured: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Job.countDocuments(filters);

    let jobs = jobsRaw;

    if (req.user && req.user.role === "student") {
      jobs = attachStudentFlags(jobsRaw, req.user._id);
    }

    return res.status(200).json({
      success: true,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      jobs,
    });
  } catch (error) {
    console.log("GET JOBS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET SINGLE JOB
// ==========================================
const getSingleJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      "postedBy",
      "name email role profileImage"
    );

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    job.views += 1;
    await job.save();

    return res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    console.log("GET SINGLE JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// UPDATE JOB
// ==========================================
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const updateData = { ...req.body };

    if (updateData.type) updateData.type = normalizeJobType(updateData.type);
    if (updateData.experienceLevel) {
      updateData.experienceLevel = normalizeExperienceLevel(updateData.experienceLevel);
    }
    if (updateData.skillsRequired || updateData.skills) {
      updateData.skillsRequired = toArray(updateData.skillsRequired || updateData.skills);
    }
    if (updateData.preferredSkills) {
      updateData.preferredSkills = toArray(updateData.preferredSkills);
    }
    if (updateData.responsibilities) {
      updateData.responsibilities = toArray(updateData.responsibilities);
    }

    const updatedJob = await Job.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: "Job updated successfully",
      job: updatedJob,
    });
  } catch (error) {
    console.log("UPDATE JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// DELETE JOB
// ==========================================
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    await job.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Job deleted successfully",
    });
  } catch (error) {
    console.log("DELETE JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// APPLY FOR JOB
// ==========================================
const applyJob = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can apply",
      });
    }

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (!job.isActive) {
      return res.status(400).json({
        success: false,
        message: "This job is not active",
      });
    }

    if (job.deadline && new Date(job.deadline) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Application deadline passed",
      });
    }

    const alreadyApplied = job.applications.some((app) => {
      const studentId =
        typeof app.student === "string" ? app.student : app.student?.toString();

      return studentId === req.user._id.toString();
    });

    if (alreadyApplied) {
      return res.status(400).json({
        success: false,
        message: "Already applied for this job",
      });
    }

    job.applications.push({
      student: req.user._id,
      studentName: req.user.name,
      studentEmail: req.user.email,
      resumeUrl: req.user.resumeUrl || "",
      coverLetter: req.body.coverLetter || "",
      atsScore: Math.floor(Math.random() * 30) + 70,
    });

    job.clicks += 1;
    await job.save();

    await createNotificationSafe({
      recipient: job.postedBy,
      sender: req.user._id,
      title: "New Job Application",
      message: `${req.user.name} applied for ${job.title}`,
      type: "job",
      relatedId: job._id,
    });

    return res.status(200).json({
      success: true,
      message: "Applied successfully",
    });
  } catch (error) {
    console.log("APPLY JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// SAVE / UNSAVE JOB
// ==========================================
const saveJob = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can save jobs",
      });
    }

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    const alreadySaved = job.savedBy.some(
      (id) => id.toString() === req.user._id.toString()
    );

    if (alreadySaved) {
      job.savedBy = job.savedBy.filter(
        (id) => id.toString() !== req.user._id.toString()
      );
    } else {
      job.savedBy.push(req.user._id);
    }

    job.totalSaved = job.savedBy.length;

    await job.save();

    return res.status(200).json({
      success: true,
      saved: !alreadySaved,
      isSaved: !alreadySaved,
      totalSaved: job.savedBy.length,
      message: alreadySaved ? "Job removed from saved jobs" : "Job saved successfully",
    });
  } catch (error) {
    console.log("SAVE JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MY SAVED JOBS
// ==========================================
const getMySavedJobs = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can view saved jobs",
      });
    }

    const jobsRaw = await Job.find({
      savedBy: req.user._id,
      isActive: true,
    })
      .populate("postedBy", "name email role profileImage")
      .sort({ createdAt: -1 });

    const jobs = attachStudentFlags(jobsRaw, req.user._id);

    return res.status(200).json({
      success: true,
      total: jobs.length,
      jobs,
    });
  } catch (error) {
    console.log("GET SAVED JOBS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET JOB APPLICATIONS
// ==========================================
const getJobApplications = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      "applications.student",
      "name email role profileImage skills"
    );

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    return res.status(200).json({
      success: true,
      total: job.applications.length,
      applications: job.applications,
    });
  } catch (error) {
    console.log("GET APPLICATIONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET TRENDING JOBS
// ==========================================
const getTrendingJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ isActive: true })
      .sort({ views: -1, totalApplications: -1, createdAt: -1 })
      .limit(10);

    return res.status(200).json({
      success: true,
      jobs,
    });
  } catch (error) {
    console.log("TRENDING JOB ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MY POSTED JOBS
// ==========================================
const getMyPostedJobs = async (req, res) => {
  try {
    if (req.user.role !== "alumni" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only alumni/admin can view posted jobs",
      });
    }

    const jobs = await Job.find({ postedBy: req.user._id }).sort({
      createdAt: -1,
    });

    const totalApplications = jobs.reduce(
      (acc, job) => acc + (job.applications?.length || 0),
      0
    );

    return res.status(200).json({
      success: true,
      total: jobs.length,
      totalApplications,
      jobs,
    });
  } catch (error) {
    console.log("MY JOBS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET MY APPLICATIONS
// ==========================================
const getMyApplications = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can view applications",
      });
    }

    const jobs = await Job.find({
      "applications.student": req.user._id,
    }).populate("postedBy", "name email profileImage");

    const applications = jobs.map((job) => {
      const myApp = job.applications.find((app) => {
        const studentId =
          typeof app.student === "string" ? app.student : app.student?.toString();

        return studentId === req.user._id.toString();
      });

      return {
        job: {
          _id: job._id,
          title: job.title,
          company: job.company,
          location: job.location,
          type: job.type,
          salary: job.salary,
          postedBy: job.postedBy,
        },
        application: myApp,
      };
    });

    return res.status(200).json({
      success: true,
      total: applications.length,
      applications,
    });
  } catch (error) {
    console.log("GET MY APPLICATIONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// UPDATE APPLICATION STATUS
// ==========================================
const updateApplicationStatus = async (req, res) => {
  try {
    const { jobId, applicationId } = req.params;
    const { status } = req.body;

    const validStatuses = ["Applied", "Shortlisted", "Interview", "Rejected", "Selected"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    const application = job.applications.id(applicationId);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    application.status = status;
    await job.save();

    await createNotificationSafe({
      recipient: application.student,
      sender: req.user._id,
      title: "Application Status Updated",
      message: `Your application for ${job.title} has been ${status.toLowerCase()}`,
      type: "job",
      relatedId: job._id,
    });

    return res.status(200).json({
      success: true,
      message: "Status updated",
      application,
    });
  } catch (error) {
    console.log("UPDATE APPLICATION STATUS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

// ==========================================
// GET JOB ANALYTICS
// ==========================================
const getJobAnalytics = async (req, res) => {
  try {
    if (req.user.role !== "alumni" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only alumni/admin can view analytics",
      });
    }

    const jobs = await Job.find({ postedBy: req.user._id });

    const analytics = {
      totalJobs: jobs.length,
      activeJobs: jobs.filter((job) => job.isActive).length,
      totalApplications: jobs.reduce(
        (acc, job) => acc + (job.applications?.length || 0),
        0
      ),
      totalViews: jobs.reduce((acc, job) => acc + (job.views || 0), 0),
      totalClicks: jobs.reduce((acc, job) => acc + (job.clicks || 0), 0),
      byType: {},
      applicationsByStatus: {
        Applied: 0,
        Shortlisted: 0,
        Interview: 0,
        Rejected: 0,
        Selected: 0,
      },
    };

    jobs.forEach((job) => {
      analytics.byType[job.type] = (analytics.byType[job.type] || 0) + 1;

      job.applications?.forEach((app) => {
        const status = app.status || "Applied";

        if (analytics.applicationsByStatus[status] !== undefined) {
          analytics.applicationsByStatus[status] += 1;
        }
      });
    });

    return res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    console.log("JOB ANALYTICS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

module.exports = {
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
};