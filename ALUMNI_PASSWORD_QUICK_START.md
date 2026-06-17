# Quick Start - Alumni Password Setup Feature

## 🎯 What Was Built

A complete multi-step flow allowing pre-imported alumni to set their own password via OTP verification sent to **both email and SMS simultaneously**.

---

## 📍 How to Access on Frontend

### URL
```
http://localhost:8080/alumni-setup-password
```

### The 3-Step Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  STEP 1: Enter College Roll Number                             │
│  ┌──────────────────────────────────────────────────┐           │
│  │ Enter: ts165 (identifier)                        │           │
│  │ Click: "Get OTP"                                 │           │
│  │ Result: OTP sent to email + SMS                  │           │
│  └──────────────────────────────────────────────────┘           │
│                         ↓                                        │
│  STEP 2: Verify OTP                                            │
│  ┌──────────────────────────────────────────────────┐           │
│  │ Enter: 123456 (6-digit from email/SMS)           │           │
│  │ Timer: 5-minute countdown                        │           │
│  │ Option: Resend after 60 seconds                  │           │
│  └──────────────────────────────────────────────────┘           │
│                         ↓                                        │
│  STEP 3: Create New Password                                   │
│  ┌──────────────────────────────────────────────────┐           │
│  │ Enter: Password (8+ chars, Upper, lower, number) │           │
│  │ Confirm: Re-enter password                       │           │
│  │ Click: "Register Password & Login"               │           │
│  │ Result: Auto-logged in, redirected to dashboard  │           │
│  └──────────────────────────────────────────────────┘           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🗄️ OTP Storage in MongoDB

**All OTP codes are stored in the `OtpRequest` collection:**

```javascript
{
  identifier: "ts165",              // Alumni roll number
  otp: "123456",                    // 6-digit code
  expiresAt: "2026-06-14T12:15:00", // Auto-deletes after expiry (TTL index)
  attempts: 0,                      // Failed verification attempts (max 3)
  lastSentAt: "2026-06-14T12:10:00",
  isVerified: false,
  createdAt: "2026-06-14T12:10:00",
  updatedAt: "2026-06-14T12:10:00"
}
```

**Key Points:**
- ✅ OTP stored securely in MongoDB
- ✅ Auto-deletes after 5 minutes via TTL index
- ✅ Tracks failed attempts (max 3 before lockout)
- ✅ One OTP per alumni at a time (upsert)

---

## 🌐 API Endpoints

All endpoints are **PUBLIC** (no auth token required):

### 1. Request OTP
```
POST /api/auth/alumni/init-password-reset

Input:
  { "identifier": "ts165" }

Output:
  {
    "success": true,
    "email": "ab*****@domain.com",    // Masked for privacy
    "phone": "98****52",                // Masked for privacy
    "emailSent": true,
    "smsSent": true
  }
```

### 2. Verify OTP
```
POST /api/auth/alumni/verify-otp

Input:
  {
    "identifier": "ts165",
    "otp": "123456"
  }

Output:
  { "success": true }
```

### 3. Register Password
```
POST /api/auth/alumni/register-password

Input:
  {
    "identifier": "ts165",
    "otp": "123456",
    "password": "StrongPass123"
  }

Output:
  {
    "success": true,
    "token": "eyJhbG...",  // JWT token for auto-login
    "user": { /* user data */ }
  }
```

---

## 📞 SMS & Email Delivery

### What Alumni Receives

**Email:**
```
Subject: Your AlumniConnect OTP

Body:
Your OTP is 123456. It expires in 5 minutes.
```

**SMS:**
```
Your AlumniConnect OTP is 123456. It expires in 5 minutes.
```

### Configuration Required

In `backend/.env`:
```
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890

OTP_EXPIRY_MINUTES=5
```

---

## 🔐 Data Security

| Feature | Details |
|---------|---------|
| **OTP** | 6-digit code, 5-minute expiry, max 3 attempts |
| **Password** | Hashed with bcryptjs (salt rounds: 10) |
| **Privacy** | Email/phone masked as: ab*****@domain.com, 98****52 |
| **Storage** | All OTPs stored in MongoDB `OtpRequest` collection |
| **Auto-cleanup** | Expired OTPs auto-deleted via TTL index |
| **JWT** | Token generated after successful password setup |

---

## 📋 User Model Changes

**Before:**
```javascript
password: {
  type: String,
  required: true,  // ❌ Always needed
  // ...
}
```

**After:**
```javascript
password: {
  type: String,
  default: null,   // ✅ Optional initially
  // ...
}
```

This allows new alumni to exist in the database **without a password** until they set one.

---

## ✨ Key Features

- ✅ **Multi-step wizard** with progress indicators
- ✅ **Real-time OTP timer** showing minutes/seconds remaining
- ✅ **Both SMS & Email** delivery simultaneously
- ✅ **Masked contact info** for privacy (shows: ab*****@domain.com)
- ✅ **Resend OTP** option available after 60 seconds
- ✅ **Password strength validation** enforced
- ✅ **Responsive design** works on mobile & desktop
- ✅ **Error handling** with clear messages
- ✅ **Auto-login** after password setup
- ✅ **Redirect** to alumni dashboard

---

## 🧪 Quick Test

1. **Create test alumni** (without password):
```bash
# In MongoDB
db.users.insertOne({
  identifier: "test001",
  name: "Test Alumni",
  email: "test@example.com",
  phone: "+1234567890",
  role: "alumni",
  password: null
})
```

2. **Open browser**:
   - Go to: `http://localhost:8080/alumni-setup-password`

3. **Enter identifier**:
   - Type: `test001`
   - Click: "Get OTP"

4. **Check messages**:
   - Email should have OTP
   - SMS should have OTP

5. **Verify & Set Password**:
   - Enter OTP code
   - Set new password
   - Click "Register Password & Login"
   - Should be logged in to dashboard

---

## 📂 Files Created/Modified

### Backend
- ✅ `backend/src/models/User.js` - Password optional
- ✅ `backend/package.json` - Added Twilio
- ✅ `backend/src/controllers/authController.js` - SMS + 3 new endpoints
- ✅ `backend/src/routes/authRoutes.js` - 3 new routes
- ✅ `backend/.env` - Twilio config

### Frontend
- ✅ `src/pages/auth/AlumniPasswordSetupPage.tsx` - New component
- ✅ `src/App.tsx` - Added route & import
- ✅ `src/utils/api.ts` - Added to public routes

---

## 🔧 Setup Checklist

- [ ] Run `npm install` in backend (installs Twilio)
- [ ] Add Twilio credentials to `backend/.env`
- [ ] Verify test alumni exists in MongoDB (role="alumni", password=null)
- [ ] Start backend: `npm run dev` (port 5000)
- [ ] Start frontend: `npm run dev` (port 8080)
- [ ] Visit: `http://localhost:8080/alumni-setup-password`
- [ ] Test full flow

---

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| Page not loading | Check if route `/alumni-setup-password` exists in App.tsx |
| SMS not arriving | Verify Twilio credentials in .env |
| OTP not in email | Check EMAIL_HOST/EMAIL_USER/EMAIL_PASS in .env |
| "Alumni not found" | Ensure test alumni has `role: "alumni"` in MongoDB |
| Backend errors | Check console logs, verify database connection |

---

## 📚 Full Documentation

See: `ALUMNI_PASSWORD_SETUP_GUIDE.md` for complete details
