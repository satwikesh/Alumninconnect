# 📧 Email Configuration Guide - Fix OTP Email Delivery

## ❌ Problem
- ✅ SMS OTP working (via Twilio)
- ❌ Email OTP NOT working
- **Reason**: Email credentials not configured in `.env`

---

## ✅ Solution: Configure Email in `.env`

### Option 1: Gmail (Recommended for Testing)

**Step 1: Create Gmail App Password**
1. Go to: https://myaccount.google.com/apppasswords
2. Select: Phone → Gmail
3. Google generates a 16-character app password
4. Copy this password

**Step 2: Update `.env`**
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_char_app_password
EMAIL_FROM=your_email@gmail.com
EMAIL_SECURE=false
```

**Example:**
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=alumniconnect@gmail.com
EMAIL_PASS=abcd efgh ijkl mnop
EMAIL_FROM=alumniconnect@gmail.com
EMAIL_SECURE=false
```

---

### Option 2: Outlook/Hotmail

**Step 1: Enable SMTP**
- Outlook doesn't require app passwords
- Just use your regular email and password

**Step 2: Update `.env`**
```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=your_email@outlook.com
EMAIL_PASS=your_outlook_password
EMAIL_FROM=your_email@outlook.com
EMAIL_SECURE=false
```

---

### Option 3: Other Email Providers

| Provider | SMTP Host | Port | Security |
|----------|-----------|------|----------|
| Gmail | smtp.gmail.com | 587 | false |
| Outlook | smtp-mail.outlook.com | 587 | false |
| Yahoo | smtp.mail.yahoo.com | 587 | false |
| SendGrid | smtp.sendgrid.net | 587 | false |
| Mailgun | smtp.mailgun.org | 587 | false |
| AWS SES | email-smtp.region.amazonaws.com | 587 | false |

---

## 🧪 Test Email Configuration

After updating `.env`, **restart the backend**:
```bash
npm run dev
```

**You should see in the console:**
```
✅ Email configured - Using: smtp.gmail.com
```

Then try the OTP flow again. **Both email and SMS should arrive!**

---

## 🔍 Debugging Email Issues

### Check Console Logs

**If you see:**
```
⚠️ EMAIL NOT CONFIGURED - Missing: EMAIL_HOST, EMAIL_USER, or EMAIL_PASS
```
→ Email variables not set in `.env`

**If you see:**
```
✅ Email configured - Using: smtp.gmail.com
✅ Email sent to: alumni@domain.com
```
→ Email sent successfully ✅

**If you see:**
```
🔴 EMAIL ERROR: Invalid login credentials
```
→ Email or password incorrect

---

## ⚠️ Common Issues & Fixes

### Issue 1: "Invalid login credentials"
```
🔴 EMAIL ERROR: Invalid login credentials
```
**Fix:**
- ✓ Verify EMAIL_USER and EMAIL_PASS are correct
- ✓ For Gmail, use app password (not regular password)
- ✓ Make sure there are no spaces in credentials
- ✓ Try resetting password on email provider

### Issue 2: "SMTP Connection refused"
```
🔴 EMAIL ERROR: connect ECONNREFUSED 127.0.0.1:587
```
**Fix:**
- ✓ Verify EMAIL_HOST is correct for your provider
- ✓ Check EMAIL_PORT is correct (usually 587)
- ✓ Your firewall may be blocking SMTP

### Issue 3: Gmail not accepting login
```
🔴 EMAIL ERROR: Invalid credentials
```
**Fix:**
- ✓ Gmail REQUIRES app password (not regular password)
- ✓ Go to https://myaccount.google.com/apppasswords
- ✓ Generate app password for Gmail
- ✓ Use the 16-char password in .env

### Issue 4: 2FA blocking access
```
🔴 EMAIL ERROR: Application-specific password required
```
**Fix:**
- ✓ Enable 2-factor authentication on your email
- ✓ Create an app-specific password
- ✓ Use app password instead of regular password

---

## 📝 Complete .env Template

Copy and paste this into your `.env` file:

```env
# ==========================================
# MONGODB
# ==========================================
MONGO_URI=your_mongodb_connection_string

# ==========================================
# JWT
# ==========================================
JWT_SECRET=alumniconnectsecret
JWT_EXPIRE=7d

# ==========================================
# SERVER
# ==========================================
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:8080
FRONTEND_URL=http://localhost:8080

# ==========================================
# EMAIL CONFIGURATION (REQUIRED for OTP)
# ==========================================
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=your_email@gmail.com
EMAIL_SECURE=false

# ==========================================
# SMS/TWILIO CONFIGURATION
# ==========================================
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# ==========================================
# OTP CONFIGURATION
# ==========================================
OTP_EXPIRY_MINUTES=5

# ==========================================
# ML/AI MODELS
# ==========================================
HF_TOKEN=your_huggingface_token
HF_URL=https://router.huggingface.co/v1/chat/completions
HF_MODEL=openai/gpt-oss-120b:fastest
```

---

## ✅ Verification Checklist

After configuring email:

- [ ] EMAIL_HOST is set correctly
- [ ] EMAIL_USER is your email address
- [ ] EMAIL_PASS is set (app password for Gmail)
- [ ] EMAIL_FROM is set
- [ ] EMAIL_SECURE=false (for port 587)
- [ ] Backend restarted after .env changes
- [ ] Console shows: "✅ Email configured - Using: smtp.gmail.com"
- [ ] Test OTP received via both email and SMS
- [ ] Console shows: "✅ Email sent to: alumni@domain.com"

---

## 🚀 Quick Gmail Setup (2 Minutes)

**Step 1:** Go to https://myaccount.google.com/apppasswords
- Phone: Android
- App: Gmail
- Generate → Copy password

**Step 2:** Update `.env`
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_generated_password
EMAIL_FROM=your_gmail@gmail.com
EMAIL_SECURE=false
```

**Step 3:** Restart backend
```bash
npm run dev
```

**Step 4:** Test OTP flow
- Visit: `http://localhost:8080/alumni-setup-password`
- Enter identifier
- Click "Get OTP"
- Check both email and SMS ✅

---

## 📞 Need Help?

**If emails still don't arrive:**

1. Check backend console logs (look for 🔴 errors)
2. Verify all EMAIL_* variables are set
3. For Gmail: Make sure you used APP PASSWORD
4. Restart backend after any .env changes
5. Check email spam folder
6. Verify SMTP provider isn't rate-limiting

---

## 🔗 Helpful Links

- Gmail App Passwords: https://myaccount.google.com/apppasswords
- Nodemailer Documentation: https://nodemailer.com/
- SMTP Port Reference: https://www.mailheader.com/ports.html
- Twilio SMS: https://www.twilio.com/docs/sms
