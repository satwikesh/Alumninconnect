const User =
  require("../models/User");

const OtpRequest =
  require("../models/OtpRequest");

const bcrypt =
  require("bcryptjs");

const jwt =
  require("jsonwebtoken");

const nodemailer =
  require("nodemailer");

const twilio =
  require("twilio");


// =========================================
// GENERATE JWT TOKEN
// =========================================
const generateToken =
  (id) => {

    return jwt.sign(

      { id },

      process.env.JWT_SECRET,

      {

        expiresIn:
          process.env.JWT_EXPIRE || "7d",

      }

    );

  };


// =========================================
// SMS TRANSPORTER (TWILIO)
// =========================================
const getSmsTransporter =
  () => {

    try {

      if (

        process.env.TWILIO_ACCOUNT_SID &&

        process.env.TWILIO_AUTH_TOKEN &&

        process.env.TWILIO_PHONE_NUMBER

      ) {

        return twilio(

          process.env.TWILIO_ACCOUNT_SID,

          process.env.TWILIO_AUTH_TOKEN

        );

      }

      return null;

    }

    catch (error) {

      console.log(
        "TWILIO ERROR:",
        error
      );

      return null;

    }

  };


// =========================================
// SEND SMS
// =========================================
const sendSms =
  async (

    phone,
    message

  ) => {

    try {

      const client =
        getSmsTransporter();

      if (!client) {

        console.log(

          "⚠️ SMS service not configured"

        );

        return false;

      }

      await client.messages.create({

        body: message,

        from:
          process.env.TWILIO_PHONE_NUMBER,

        to: phone,

      });

      return true;

    }

    catch (error) {

      console.log(
        "SMS ERROR:",
        error
      );

      return false;

    }

  };
const getTransporter =
  () => {

    try {

      if (

        process.env.EMAIL_HOST &&

        process.env.EMAIL_USER &&

        process.env.EMAIL_PASS

      ) {

        console.log(
          "✅ Email configured - Using:",
          process.env.EMAIL_HOST
        );

        return nodemailer.createTransport({

          host:
            process.env.EMAIL_HOST,

          port:
            Number(
              process.env.EMAIL_PORT
            ) || 587,

          secure:

            process.env.EMAIL_SECURE ===
            "true",

          auth: {

            user:
              process.env.EMAIL_USER,

            pass:
              process.env.EMAIL_PASS,

          },

        });

      }

      console.log(
        "⚠️ EMAIL NOT CONFIGURED - Missing: EMAIL_HOST, EMAIL_USER, or EMAIL_PASS in .env"
      );

      return null;

    }

    catch (error) {

      console.log(
        "🔴 TRANSPORT ERROR:",
        error.message
      );

      return null;

    }

  };


// =========================================
// SEND EMAIL
// =========================================
const sendEmail =
  async (

    to,
    subject,
    text

  ) => {

    try {

      const transporter =
        getTransporter();

      if (!transporter) {

        console.log(

          "⚠️ Email service not configured"

        );

        return false;

      }

      await transporter.sendMail({

        from:

          process.env.EMAIL_FROM ||

          process.env.EMAIL_USER,

        to,

        subject,

        text,

      });

      console.log("✅ Email sent to:", to);

      return true;

    }

    catch (error) {

      console.log(
        "🔴 EMAIL ERROR:",
        error.message || error
      );

      return false;

    }

  };


// =========================================
// HELPERS
// =========================================
const maskEmail =
  (email) => {

    if (!email) return "";

    const [
      local,
      domain
    ] = email.split("@");

    return `${local.slice(0, 2)}*****@${domain}`;

  };


const maskPhone =
  (phone) => {

    if (!phone) return "";

    const cleaned =
      phone.toString().trim();

    if (cleaned.length < 4) {
      return "****";
    }

    return `${cleaned.slice(0, 2)}******${cleaned.slice(-2)}`;

  };


const sendOtpViaBothChannels =
  async (

    email,
    phone,
    otp

  ) => {

    try {

      const emailSent =
        await sendEmail(

          email,

          "Your AlumniConnect OTP",

          `Your OTP is ${otp}. It expires in ${process.env.OTP_EXPIRY_MINUTES || 5} minutes.`

        );

      let smsSent = true;

      if (phone) {

        smsSent =
          await sendSms(

            phone,

            `Your AlumniConnect OTP is ${otp}. It expires in ${process.env.OTP_EXPIRY_MINUTES || 5} minutes.`

          );

      }

      return {

        emailSent,

        smsSent,

      };

    }

    catch (error) {

      console.log(
        "SEND OTP ERROR:",
        error
      );

      return {

        emailSent: false,

        smsSent: false,

      };

    }

  };


const generateOtp =
  () => {

    return Math.floor(

      100000 +

      Math.random() * 900000

    ).toString();

  };


// =========================================
// PASSWORD STRENGTH
// =========================================
const isStrongPassword =
  (password) => {

    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

      .test(password);

  };


// =========================================
// ACCOUNT LOCK CHECK
// =========================================
const isAccountLocked =
  (user) => {

    return (

      user.lockUntil &&

      user.lockUntil > Date.now()

    );

  };


// =========================================
// SAVE OTP
// =========================================
const saveOtpRequest =
  async (

    identifier,
    otp,
    expiryMinutes = 15

  ) => {

    return await OtpRequest.findOneAndUpdate(

      {

        identifier:
          identifier.toLowerCase(),

      },

      {

        otp,

        attempts: 0,

        resendCount: 0,

        lastSentAt:
          new Date(),

        expiresAt:

          new Date(

            Date.now() +

            expiryMinutes * 60 * 1000

          ),

      },

      {

        upsert: true,

        new: true,

      }

    );

  };


// =========================================
// VALIDATE OTP
// =========================================
const validateOtpRequest =
  async (

    identifier,
    otp

  ) => {

    const record =
      await OtpRequest.findOne({

        identifier:
          identifier.toLowerCase(),

      });


    if (!record) {

      return {

        valid: false,

        reason:
          "OTP not found",

      };

    }


    if (

      record.expiresAt <
      new Date()

    ) {

      return {

        valid: false,

        reason:
          "OTP expired",

      };

    }


    if (
      record.attempts >= 3
    ) {

      return {

        valid: false,

        reason:
          "OTP attempt limit reached",

      };

    }


    if (
      record.otp !== otp
    ) {

      record.attempts += 1;

      await record.save({

        validateBeforeSave:
          false,

      });

      return {

        valid: false,

        reason:
          "Invalid OTP",

      };

    }


    return {

      valid: true,

      record,

    };

  };


// =========================================
// REGISTER USER
// =========================================
const registerUser =
  async (req, res) => {

    try {

      const {

        identifier,
        name,
        email,
        password,
        role,

      } = req.body;


      const cleanIdentifier =
        identifier?.trim().toLowerCase();

      const cleanEmail =
        email?.trim().toLowerCase();

      const cleanName =
        name?.trim();


      if (

        !cleanIdentifier ||
        !cleanName ||
        !cleanEmail ||
        !password ||
        !role

      ) {

        return res.status(400).json({

          success: false,

          message:
            "All fields are required",

        });

      }


      const existingUser =
        await User.findOne({

          $or: [

            {
              email:
                cleanEmail,
            },

            {
              identifier:
                cleanIdentifier,
            },

          ],

        });


      if (existingUser) {

        return res.status(400).json({

          success: false,

          message:
            "User already exists",

        });

      }


      const salt =
        await bcrypt.genSalt(10);

      const hashedPassword =
        await bcrypt.hash(

          password,

          salt

        );


      const user =
        await User.create({

          identifier:
            cleanIdentifier,

          name:
            cleanName,

          email:
            cleanEmail,

          password:
            hashedPassword,

          role,

          profileImage: "",

          isOnline:
            false,

          isActive:
            true,

          loginAttempts:
            0,

          lockUntil:
            null,

          isFirstLogin:
            true,

          trustScore: 0,

        });


      const token =
        generateToken(
          user._id
        );


      return res.status(201).json({

        success: true,

        message:
          "Registration successful",

        token,

        user: {
          _id: user._id,
          identifier: user.identifier,
          name: user.name,
          email: user.email,
          role: user.role,
          isFirstLogin: user.isFirstLogin,
          isActive: user.isActive,
        },

      });

    }

    catch (error) {

      console.log(
        "REGISTER ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// LOGIN USER
// =========================================
const loginUser =
  async (req, res) => {

    try {

      const {

        identifier,
        password,
        role,

      } = req.body;


      if (

        !identifier ||
        !password

      ) {

        return res.status(400).json({

          success: false,

          message:
            "Identifier and password are required",

        });

      }


      const cleanIdentifier =
        identifier
          .trim()
          .toLowerCase();


      const user =
        await User.findOne({

          $or: [

            {
              email:
                cleanIdentifier,
            },

            {
              identifier:
                cleanIdentifier,
            },

          ],

        }).select("+password");


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "User not found",

        });

      }


      const cleanRole =
  role
    ? role.trim().toLowerCase()
    : "";

if (
  cleanRole &&
  user.role !== cleanRole
) {

  return res.status(403).json({

    success: false,

    message:
      "Role does not match",

  });

}


      if (
        isAccountLocked(user)
      ) {

        return res.status(423).json({

          success: false,

          message:
            "Account temporarily locked",

        });

      }


      const isMatch =
        await bcrypt.compare(

          password,

          user.password

        );


      if (!isMatch) {

        user.loginAttempts =
          (user.loginAttempts || 0) + 1;


        if (
          user.loginAttempts >= 5
        ) {

          user.lockUntil =
            Date.now() +
            15 * 60 * 1000;

        }


        await user.save({

          validateBeforeSave:
            false,

        });


        return res.status(401).json({

          success: false,

          message:
            "Invalid credentials",

        });

      }


      user.loginAttempts = 0;

      user.lockUntil = null;

      user.isOnline = true;

      await user.save({

        validateBeforeSave:
          false,

      });


      const token =
        generateToken(
          user._id
        );


      return res.status(200).json({

        success: true,

        token,

        user: {
          _id: user._id,
          identifier: user.identifier,
          name: user.name,
          email: user.email,
          role: user.role,
          isFirstLogin: user.isFirstLogin,
          isActive: user.isActive,
        },

      });

    }

    catch (error) {

      console.log(
        "LOGIN ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };
  //
// =========================================
// LOGOUT USER
// =========================================
const logoutUser =
  async (req, res) => {

    try {

      if (req.user?._id) {

        await User.findByIdAndUpdate(

          req.user._id,

          {

            isOnline: false,

            lastActive:
              new Date(),

          }

        );

      }


      return res.status(200).json({

        success: true,

        message:
          "Logged out successfully",

      });

    }

    catch (error) {

      console.log(
        "LOGOUT ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// CHANGE PASSWORD
// =========================================
const changePassword =
  async (req, res) => {

    try {

      const {

        oldPassword,
        newPassword,

      } = req.body;


      if (

        !oldPassword ||
        !newPassword

      ) {

        return res.status(400).json({

          success: false,

          message:
            "All fields are required",

        });

      }


      const user =
        await User.findById(
          req.user._id
        ).select("+password");


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "User not found",

        });

      }


      const isMatch =
        await bcrypt.compare(

          oldPassword,
          user.password

        );


      if (!isMatch) {

        return res.status(400).json({

          success: false,

          message:
            "Old password incorrect",

        });

      }


      const salt =
        await bcrypt.genSalt(10);

      user.password =
        await bcrypt.hash(

          newPassword,
          salt

        );


      user.isFirstLogin =
        false;

      user.passwordChangedAt =
        new Date();


      await user.save({

        validateBeforeSave:
          false,

      });


      return res.status(200).json({

        success: true,

        message:
          "Password changed successfully",

      });

    }

    catch (error) {

      console.log(
        "CHANGE PASSWORD ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// FORGOT PASSWORD
// =========================================
const forgotPassword =
  async (req, res) => {

    try {

      const {
        identifier
      } = req.body;


      const cleanIdentifier =
        identifier
          ?.trim()
          .toLowerCase();


      if (!cleanIdentifier) {

        return res.status(400).json({

          success: false,

          message:
            "Email or username is required",

        });

      }


      const user =
        await User.findOne({

          $or: [
            { identifier: cleanIdentifier },
            { email: cleanIdentifier }
          ]

        });


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "Username or email not found. Please enter a valid username or email.",

        });

      }


      const otp =
        generateOtp();


      await saveOtpRequest(

        user.email,
        otp

      );


      if (user.email) {

        await sendEmail(

          user.email,

          "Your AlumniConnect OTP",

          `Your OTP is ${otp}. It expires in 15 minutes.`

        );

      }


      return res.status(200).json({

        success: true,

        message:
          "OTP sent successfully",

        email:
          maskEmail(
            user.email
          ),

        phone:
          maskPhone(
            user.phone
          ),

      });

    }

    catch (error) {

      console.log(
        "FORGOT PASSWORD ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// RESEND OTP
// =========================================
const resendOtp =
  async (req, res) => {

    try {

      const {
        identifier
      } = req.body;


      const cleanIdentifier =
        identifier
          ?.trim()
          .toLowerCase();


      const user =
        await User.findOne({

          $or: [
            { identifier: cleanIdentifier },
            { email: cleanIdentifier }
          ]

        });


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "Username or email not found. Please enter a valid username or email.",

        });

      }


      const otp =
        generateOtp();


      await saveOtpRequest(

        user.email,
        otp

      );


      if (user.email) {

        await sendEmail(

          user.email,

          "Your AlumniConnect OTP",

          `Your OTP is ${otp}. It expires in 15 minutes.`

        );

      }


      return res.status(200).json({

        success: true,

        message:
          "OTP resent successfully",

        email:
          maskEmail(
            user.email
          ),

        phone:
          maskPhone(
            user.phone
          ),

      });

    }

    catch (error) {

      console.log(
        "RESEND OTP ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// VERIFY OTP
// =========================================
const verifyOtp =
  async (req, res) => {

    try {

      const {

        identifier,
        otp,

      } = req.body;


      const cleanIdentifier =
        identifier
          ?.trim()
          .toLowerCase();


      // Find user by identifier (email or username)
      const user =
        await User.findOne({

          $or: [
            { identifier: cleanIdentifier },
            { email: cleanIdentifier }
          ]

        });


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "User not found",

        });

      }


      // Verify OTP using the user's email
      const result =
        await validateOtpRequest(

          user.email,
          otp

        );


      if (!result.valid) {

        return res.status(400).json({

          success: false,

          message:
            result.reason,

        });

      }


      return res.status(200).json({

        success: true,

        message:
          "OTP verified successfully",

      });

    }

    catch (error) {

      console.log(
        "VERIFY OTP ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// RESET PASSWORD
// =========================================
const resetPassword =
  async (req, res) => {

    try {

      const {

        identifier,
        otp,
        password,

      } = req.body;


      const cleanIdentifier =
        identifier
          ?.trim()
          .toLowerCase();


      // Find user by identifier (email or username)
      const user =
        await User.findOne({

          $or: [
            { identifier: cleanIdentifier },
            { email: cleanIdentifier }
          ]

        }).select("+password");


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "User not found",

        });

      }


      // Verify OTP using the user's email
      const result =
        await validateOtpRequest(

          user.email,
          otp

        );


      if (!result.valid) {

        return res.status(400).json({

          success: false,

          message:
            result.reason,

        });

      }


      const salt =
        await bcrypt.genSalt(10);

      user.password =
        await bcrypt.hash(

          password,
          salt

        );


      user.isFirstLogin =
        false;

      user.passwordChangedAt =
        new Date();

      user.loginAttempts =
        0;

      user.lockUntil =
        null;


      await user.save({

        validateBeforeSave:
          false,

      });


      await OtpRequest.deleteOne({

        identifier:
          user.email.toLowerCase(),

      });


      return res.status(200).json({

        success: true,

        message:
          "Password reset successfully",

      });

    }

    catch (error) {

      console.log(
        "RESET PASSWORD ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// GET CURRENT USER
// =========================================
const getMe =
  async (req, res) => {

    try {

      const user =
        await User.findById(
          req.user._id
        ).select("-password");


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "User not found",

        });

      }


      return res.status(200).json({

        success: true,

        user,

      });

    }

    catch (error) {

      console.log(
        "GET ME ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// ALUMNI: INIT PASSWORD RESET
// =========================================
const initAlumniPasswordReset =
  async (req, res) => {

    try {

      const {
        identifier
      } = req.body;


      const cleanIdentifier =
        identifier
          ?.trim()
          .toLowerCase();


      if (!cleanIdentifier) {

        return res.status(400).json({

          success: false,

          message:
            "Identifier is required",

        });

      }


      const user =
        await User.findOne({

          identifier:
            cleanIdentifier,

          role: "alumni",

        }).select("+password");


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "Alumni not found",

        });

      }


      if (user.password) {

        console.log(
          "⚠️ Alumni already has password set. Identifier:",
          cleanIdentifier
        );

        return res.status(400).json({

          success: false,

          message:
            "Password already set. Use forgot-password instead.",

        });

      }


      const otp =
        generateOtp();

      const otpExpiry =
        parseInt(
          process.env.OTP_EXPIRY_MINUTES
        ) || 5;

      console.log(
        "✅ Alumni password is empty. Sending OTP. Identifier:",
        cleanIdentifier
      );

      await saveOtpRequest(

        cleanIdentifier,
        otp,
        otpExpiry

      );


      const {

        emailSent,
        smsSent,

      } = await sendOtpViaBothChannels(

        user.email,
        user.phone,
        otp

      );


      return res.status(200).json({

        success: true,

        message:
          "OTP sent successfully",

        email:
          maskEmail(
            user.email
          ),

        phone:
          maskPhone(
            user.phone
          ),

        emailSent,

        smsSent,

      });

    }

    catch (error) {

      console.log(
        "INIT ALUMNI PASSWORD RESET ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// ALUMNI: VERIFY OTP
// =========================================
const verifyAlumniOtp =
  async (req, res) => {

    try {

      const {

        identifier,
        otp,

      } = req.body;


      const result =
        await validateOtpRequest(

          identifier,
          otp

        );


      if (!result.valid) {

        return res.status(400).json({

          success: false,

          message:
            result.reason,

        });

      }


      return res.status(200).json({

        success: true,

        message:
          "OTP verified successfully",

      });

    }

    catch (error) {

      console.log(
        "VERIFY ALUMNI OTP ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// ALUMNI: REGISTER PASSWORD
// =========================================
const registerAlumniPassword =
  async (req, res) => {

    try {

      const {

        identifier,
        otp,
        password,

      } = req.body;


      if (!password) {

        return res.status(400).json({

          success: false,

          message:
            "Password is required",

        });

      }


      if (
        !isStrongPassword(
          password
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Password must be at least 8 characters with uppercase, lowercase, and numbers",

        });

      }


      const result =
        await validateOtpRequest(

          identifier,
          otp

        );


      if (!result.valid) {

        return res.status(400).json({

          success: false,

          message:
            result.reason,

        });

      }


      const user =
        await User.findOne({

          identifier:
            identifier.toLowerCase(),

          role: "alumni",

        }).select("+password");


      if (!user) {

        return res.status(404).json({

          success: false,

          message:
            "Alumni not found",

        });

      }


      const salt =
        await bcrypt.genSalt(10);

      user.password =
        await bcrypt.hash(

          password,
          salt

        );


      user.isFirstLogin =
        false;

      user.passwordChangedAt =
        new Date();

      user.loginAttempts =
        0;

      user.lockUntil =
        null;


      await user.save({

        validateBeforeSave:
          false,

      });


      await OtpRequest.deleteOne({

        identifier:
          identifier.toLowerCase(),

      });


      const token =
        generateToken(
          user._id
        );


      return res.status(200).json({

        success: true,

        message:
          "Password registered successfully",

        token,

        user: {

          _id: user._id,

          identifier: user.identifier,

          name: user.name,

          email: user.email,

          role: user.role,

          isFirstLogin: user.isFirstLogin,

          isActive: user.isActive,

        },

      });

    }

    catch (error) {

      console.log(
        "REGISTER ALUMNI PASSWORD ERROR:",
        error
      );

      return res.status(500).json({

        success: false,

        message:
          "Server Error",

      });

    }

  };


// =========================================
// EXPORTS
// =========================================
module.exports = {

  registerUser,

  loginUser,

  logoutUser,

  changePassword,

  forgotPassword,

  resendOtp,

  verifyOtp,

  resetPassword,

  getMe,

  initAlumniPasswordReset,

  verifyAlumniOtp,

  registerAlumniPassword,

};