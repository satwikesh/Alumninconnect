const express = require("express");

const User = require("../models/User");
const Profile = require("../models/Profile");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();


// ==========================================
// HELPER: MERGE USER + PROFILE DATA
// Keeps User _id for chat/guidance routes
// ==========================================
const mergeUserWithProfile = (user, profile) => {
  const u = user.toObject ? user.toObject() : user;
  const p = profile && profile.toObject ? profile.toObject() : profile;

  return {
    _id: u._id,
    identifier: p?.identifier || u.identifier || "",
    name: p?.name || u.name || "",
    email: p?.email || u.email || "",
    role: p?.role || u.role || "",
    phone: p?.phone || u.phone || "",
    branch: p?.branch || u.branch || "",
    batch: p?.batch || u.batch || "",
    year: p?.year || "",
    domain: p?.domain || u.domain || "",
    company: p?.company || u.company || "",
    jobRole: p?.jobRole || u.jobRole || "",
    experience: p?.experience || u.experience || "",
    bio: p?.bio || u.bio || "",
    skills: p?.skills?.length ? p.skills : u.skills || [],
    interests: p?.interests?.length ? p.interests : u.interests || [],
    linkedinUrl: p?.linkedinUrl || u.linkedinUrl || "",
    githubUrl: p?.githubUrl || u.githubUrl || "",
    portfolioUrl: p?.portfolioUrl || u.portfolioUrl || "",
    resumeUrl: p?.resumeUrl || u.resumeUrl || "",
    profileImage: p?.profileImage || u.profileImage || "",
    mentorshipAvailable:
      p?.mentorshipAvailable !== undefined
        ? p.mentorshipAvailable
        : u.mentorshipAvailable !== undefined
        ? u.mentorshipAvailable
        : true,
    isOnline: u.isOnline || p?.isOnline || false,
    isVerified: p?.isVerified || u.isVerified || false,
    profileCompleted: p?.profileCompleted || u.profileCompleted || false,
    projects: p?.projects || [],
    certificates: p?.certificates || [],
  };
};


// ==========================================
// SEARCH USERS
// GET /api/users/search?q=
// ==========================================
router.get("/search", protect, async (req, res) => {
  try {
    const q = req.query.q || "";

    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { domain: { $regex: q, $options: "i" } },
        { skills: { $elemMatch: { $regex: q, $options: "i" } } },
        { interests: { $elemMatch: { $regex: q, $options: "i" } } },
        { company: { $regex: q, $options: "i" } },
        { jobRole: { $regex: q, $options: "i" } },
      ],
      isActive: true,
    })
      .select("-password")
      .limit(20);

    const profiles = await Profile.find({
      user: { $in: users.map((u) => u._id) },
    });

    const profileMap = new Map(
      profiles.map((p) => [p.user.toString(), p])
    );

    const mergedUsers = users.map((u) =>
      mergeUserWithProfile(u, profileMap.get(u._id.toString()))
    );

    res.status(200).json({
      success: true,
      total: mergedUsers.length,
      users: mergedUsers,
    });
  } catch (error) {
    console.log("SEARCH USER ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// ==========================================
// FILTER USERS
// GET /api/users/filter
// ==========================================
router.get("/filter", protect, async (req, res) => {
  try {
    const { domain, role, skill } = req.query;

    const filters = {
      isActive: true,
    };

    if (domain) {
      filters.domain = {
        $regex: domain,
        $options: "i",
      };
    }

    if (role) {
      filters.role = role;
    }

    if (skill) {
      filters.skills = {
        $in: [skill],
      };
    }

    const users = await User.find(filters)
      .select("-password")
      .sort({ name: 1 });

    const profiles = await Profile.find({
      user: { $in: users.map((u) => u._id) },
    });

    const profileMap = new Map(
      profiles.map((p) => [p.user.toString(), p])
    );

    const mergedUsers = users.map((u) =>
      mergeUserWithProfile(u, profileMap.get(u._id.toString()))
    );

    res.status(200).json({
      success: true,
      total: mergedUsers.length,
      users: mergedUsers,
    });
  } catch (error) {
    console.log("FILTER USER ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// ==========================================
// GET STUDENTS
// GET /api/users/students
// ==========================================
router.get("/students", protect, async (req, res) => {
  try {
    const students = await User.find({
      role: "student",
      isActive: true,
    }).select("-password");

    const profiles = await Profile.find({
      user: { $in: students.map((u) => u._id) },
    });

    const profileMap = new Map(
      profiles.map((p) => [p.user.toString(), p])
    );

    const mergedStudents = students.map((u) =>
      mergeUserWithProfile(u, profileMap.get(u._id.toString()))
    );

    res.status(200).json({
      success: true,
      total: mergedStudents.length,
      students: mergedStudents,
    });
  } catch (error) {
    console.log("GET STUDENTS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// ==========================================
// GET ALUMNI
// GET /api/users/alumni
// IMPORTANT: returns User _id, but merged Profile details
// ==========================================
router.get("/alumni", protect, async (req, res) => {
  try {
    const alumniUsers = await User.find({
      role: "alumni",
      isActive: true,
    })
      .select("-password")
      .sort({ name: 1 });

    const profiles = await Profile.find({
      user: { $in: alumniUsers.map((u) => u._id) },
    });

    const profileMap = new Map(
      profiles.map((p) => [p.user.toString(), p])
    );

    const alumni = alumniUsers.map((u) =>
      mergeUserWithProfile(u, profileMap.get(u._id.toString()))
    );

    res.status(200).json({
      success: true,
      total: alumni.length,
      alumni,
    });
  } catch (error) {
    console.log("GET ALUMNI ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// ==========================================
// GET USER BY ID
// GET /api/users/:id
// ==========================================
router.get("/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const profile = await Profile.findOne({
      user: user._id,
    });

    const mergedUser = mergeUserWithProfile(user, profile);

    res.status(200).json({
      success: true,
      user: mergedUser,
    });
  } catch (error) {
    console.log("GET USER ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// ==========================================
// GET ALL USERS
// GET /api/users
// ==========================================
router.get("/", protect, async (req, res) => {
  try {
    const users = await User.find({
      isActive: true,
    })
      .select("-password")
      .sort({
        isOnline: -1,
        name: 1,
      });

    const profiles = await Profile.find({
      user: { $in: users.map((u) => u._id) },
    });

    const profileMap = new Map(
      profiles.map((p) => [p.user.toString(), p])
    );

    const mergedUsers = users.map((u) =>
      mergeUserWithProfile(u, profileMap.get(u._id.toString()))
    );

    res.status(200).json({
      success: true,
      total: mergedUsers.length,
      users: mergedUsers,
    });
  } catch (error) {
    console.log("GET USERS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});


// ==========================================
// EXPORT ROUTER
// ==========================================
module.exports = router;