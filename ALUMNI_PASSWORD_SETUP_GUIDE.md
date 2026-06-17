# Alumni Password Registration Feature - Frontend & Backend Guide

## 📋 Overview

Complete implementation of the new alumni password registration flow where pre-imported alumni without passwords can set their own password via OTP verification sent to both email and SMS.

---

## 🔧 Backend Implementation

### Files Modified
1. **`backend/src/models/User.js`**
   - Password field is now optional (allows empty passwords initially)

2. **`backend/package.json`**
   - Added `twilio@^5.3.0` dependency

3. **`backend/src/controllers/authController.js`**
   - New functions:
     - `getSmsTransporter()` - Initialize Twilio client
     - `sendSms(phone, message)` - Send SMS via Twilio
     - `sendOtpViaBothChannels(email, phone, otp)` - Send to both email and SMS
     - Modified `saveOtpRequest()` - Configurable expiry time
   - New endpoints:
     - `initAlumniPasswordReset()` - Request OTP
     - `verifyAlumniOtp()` - Verify OTP
     - `registerAlumniPassword()` - Set password

4. **`backend/src/routes/authRoutes.js`**
   - Added three new public routes

5. **`backend/.env`**
   - Added Twilio configuration variables

### 🚀 Setup Backend

```bash
# 1. Install dependencies
cd backend
npm install

# 2. Configure Twilio credentials in .env
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone

# 3. OTP Expiry (optional, defaults to 5 minutes)
OTP_EXPIRY_MINUTES=5
```

### API Endpoints

#### 1️⃣ Init Password Reset (Request OTP)
```
POST /api/auth/alumni/init-password-reset

Request:
{
  "identifier": "college_roll_number"
}

Response (Success):
{
  "success": true,
  "message": "OTP sent successfully",
  "email": "ab*****@domain.com",
  "phone": "98****52",
  "emailSent": true,
  "smsSent": true
}

Errors:
- 404: Alumni not found
- 400: Password already set
```

#### 2️⃣ Verify OTP
```
POST /api/auth/alumni/verify-otp

Request:
{
  "identifier": "college_roll_number",
  "otp": "123456"
}

Response (Success):
{
  "success": true,
  "message": "OTP verified successfully"
}

Errors:
- 400: OTP expired, invalid, or attempt limit exceeded
```

#### 3️⃣ Register Password
```
POST /api/auth/alumni/register-password

Request:
{
  "identifier": "college_roll_number",
  "otp": "123456",
  "password": "StrongPass123"
}

Response (Success):
{
  "success": true,
  "message": "Password registered successfully",
  "token": "jwt_token_here",
  "user": {
    "_id": "user_id",
    "identifier": "college_roll_number",
    "name": "Alumni Name",
    "email": "alumni@example.com",
    "role": "alumni",
    "isFirstLogin": false,
    "isActive": true
  }
}
```

### 📊 OTP Storage (MongoDB)

OTPs are stored in the `OtpRequest` collection with:
- `identifier` - Alumni roll number (unique)
- `otp` - 6-digit code
- `expiresAt` - Auto-deletes after TTL expires (5 minutes)
- `attempts` - Failed verification attempts (max 3)
- `lastSentAt` - Timestamp of last OTP sent
- `isVerified` - Verification status

**TTL Index**: Expired OTPs auto-delete from MongoDB after 5 minutes

---

## 🎨 Frontend Implementation

### New Files Created
1. **`src/pages/auth/AlumniPasswordSetupPage.tsx`** - Multi-step password setup component

### Files Modified
1. **`src/App.tsx`**
   - Imported AlumniPasswordSetupPage
   - Added route: `/alumni-setup-password`

2. **`src/utils/api.ts`**
   - Added `/alumni-setup-password` to public routes list

### 🌐 Access Frontend

**URL**: `http://localhost:8080/alumni-setup-password`

**Flow**:
```
Step 1: Enter College Roll Number
   ↓
Step 2: Verify OTP (received via email + SMS)
   ↓
Step 3: Set New Password
   ↓
Auto-login & Redirect to Alumni Dashboard
```

### 📱 User Journey

1. **Step 1 - Identifier Entry**
   - Enter college roll number (identifier)
   - Click "Get OTP"
   - Backend checks if alumni exists and password is empty
   - OTP sent to email and SMS simultaneously

2. **Step 2 - OTP Verification**
   - Enter 6-digit OTP from email or SMS
   - 5-minute countdown timer displayed
   - Can resend after 60 seconds
   - Shows masked email and phone number
   - Indicates which channels sent OTP

3. **Step 3 - Password Setup**
   - Enter new password (must be 8+ chars with uppercase, lowercase, numbers)
   - Confirm password
   - Click "Register Password & Login"
   - JWT token automatically generated
   - User logged in and redirected to alumni dashboard

### 🔐 Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit

### 💅 UI Features
- Progress indicators (3-step visual)
- Real-time OTP expiry timer
- Masked email/phone display for privacy
- Success/error messages with toasts
- Responsive design
- Loading states
- Back button to previous steps
- Resend OTP option

---

## 🧪 Testing the Feature

### Prerequisites
1. Backend running on `localhost:5000`
2. Frontend running on `localhost:8080`
3. Twilio credentials configured in `.env`

### Manual Testing Steps

1. **Create Test Alumni in MongoDB** (without password):
```javascript
db.users.insertOne({
  identifier: "ts165",
  name: "Test Alumni",
  email: "test@example.com",
  phone: "+1234567890",
  role: "alumni",
  password: null,
  isActive: true,
  // ... other fields
})
```

2. **Access Frontend**:
   - Go to `http://localhost:8080/alumni-setup-password`

3. **Step 1**: Enter `ts165` and click "Get OTP"

4. **Step 2**: Check email and SMS for OTP code
   - Email should have: "Your OTP is XXXXXX. It expires in 5 minutes."
   - SMS should have: "Your AlumniConnect OTP is XXXXXX. It expires in 5 minutes."

5. **Step 3**: Enter OTP and new password

6. **Verify**: Alumni should be logged in and redirected to dashboard

### Testing Edge Cases

```bash
# Invalid identifier
Request: {"identifier": "invalid123"}
Response: 404 - Alumni not found

# Password already set
Request: {"identifier": "existing_alumni"}
Response: 400 - Password already set. Use forgot-password instead.

# Expired OTP
Wait 5+ minutes, try to verify
Response: 400 - OTP expired

# Wrong OTP (3 attempts)
Try wrong OTP 3 times
Response: 400 - OTP attempt limit reached

# Weak password
Request: {"password": "weak"}
Response: 400 - Password must be at least 8 characters...
```

---

## 🔒 Security Features

✅ **OTP Verification**: 6-digit codes with 5-minute expiry  
✅ **Rate Limiting**: 3 failed OTP attempts before lockout  
✅ **Password Hashing**: bcryptjs with salt rounds 10  
✅ **Masked Display**: Email and phone masked for privacy  
✅ **JWT Tokens**: Secure token generation for auto-login  
✅ **HTTPS Ready**: Works with SSL/TLS in production  
✅ **MongoDB TTL**: Auto-deletion of expired OTPs  

---

## 📚 Database Schema

### User Collection
```javascript
{
  _id: ObjectId,
  identifier: "ts165",
  email: "alumni@domain.com",
  phone: "+91xxxxxxxxxx",
  password: null,  // Initially empty, filled after setup
  role: "alumni",
  isActive: true,
  isFirstLogin: false,
  passwordChangedAt: Date,
  // ... other fields
}
```

### OtpRequest Collection
```javascript
{
  _id: ObjectId,
  identifier: "ts165",
  otp: "123456",
  expiresAt: Date,  // TTL index auto-deletes
  attempts: 0,      // Max 3 failed attempts
  lastSentAt: Date,
  isVerified: false,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🚨 Troubleshooting

### SMS Not Sending
- ✓ Check Twilio credentials in `.env`
- ✓ Verify phone number format (+country code required)
- ✓ Check Twilio account has SMS credits
- ✓ Check backend logs for Twilio errors

### Email Not Arriving
- ✓ Check EMAIL_HOST, EMAIL_USER, EMAIL_PASS in `.env`
- ✓ Verify SMTP credentials are correct
- ✓ Check spam folder
- ✓ Verify frontend is actually calling the API

### OTP Endpoint Errors
```
404 Alumni not found
→ Check identifier exists in MongoDB with role="alumni"

400 Password already set
→ This alumni already has a password, use forgot-password

400 OTP expired/invalid
→ Request new OTP or wait for valid one

500 Server Error
→ Check backend logs, verify Twilio/Email config
```

### Frontend Not Showing
- ✓ Verify route exists: `http://localhost:8080/alumni-setup-password`
- ✓ Check browser console for errors
- ✓ Verify AlumniPasswordSetupPage.tsx is in `src/pages/auth/`
- ✓ Restart frontend dev server

---

## 🔄 OTP Verification Flow (Backend)

```
validateOtpRequest(identifier, otp)
  ├─ Check OTP record exists in DB
  ├─ Check NOT expired (expiresAt > now)
  ├─ Check attempts < 3
  ├─ If otp matches:
  │   └─ return { valid: true, record }
  └─ If otp doesn't match:
      ├─ Increment attempts counter
      └─ return { valid: false, reason: "Invalid OTP" }
```

---

## 📝 Next Steps (Optional Enhancements)

- [ ] Email verification before password setup
- [ ] Rate limiting per IP address
- [ ] SMS resend limit (currently can resend after 60s)
- [ ] Admin dashboard to manage alumni setup status
- [ ] Bulk import with setup status tracking
- [ ] Two-factor authentication (2FA)
- [ ] Session management improvements

---

## 📧 Support

For issues with:
- **Backend**: Check `/backend/src/controllers/authController.js`
- **Frontend**: Check `/src/pages/auth/AlumniPasswordSetupPage.tsx`
- **Routes**: Check `/backend/src/routes/authRoutes.js`
- **API**: Review endpoint documentation above
