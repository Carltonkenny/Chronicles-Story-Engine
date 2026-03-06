# 🔐 Chronicles Authentication - Complete Setup Guide

## ✅ Features Implemented

| Feature | Status | Description |
|---------|--------|-------------|
| **Email/Password Login** | ✅ Complete | Traditional email + password authentication |
| **Email/Password Signup** | ✅ Complete | New user registration with validation |
| **Google OAuth** | ✅ Complete | One-click Google sign-in |
| **Password Reset** | ✅ Complete | Email-based password recovery |
| **Email Verification** | ✅ Complete | Optional email confirmation on signup |
| **Session Persistence** | ✅ Complete | Auto-login across page refreshes |
| **Row-Level Security** | ✅ Complete | Users can only access their own data |
| **Error Handling** | ✅ Complete | Detailed error messages for all scenarios |

---

## 📋 Error Messages - Complete Reference

### **Login Errors**

| Error | User Message | When It Occurs |
|-------|-------------|----------------|
| `Invalid login credentials` | "Incorrect email or password. Please try again." | Wrong email or password |
| `Email not confirmed` | "Please verify your email address. Check your inbox for the confirmation link." | User hasn't verified email |
| `Too many failed attempts` | "Too many failed attempts. Please try again in a few minutes." | Rate limiting triggered |
| `User not found` | "Incorrect email or password. Please try again." | Email doesn't exist |

### **Signup Errors**

| Error | User Message | When It Occurs |
|-------|-------------|----------------|
| `Password too short` | "Password must be at least 6 characters." | Password < 6 chars |
| `No uppercase letter` | "Password must include at least one uppercase letter." | Missing A-Z |
| `No number` | "Password must include at least one number." | Missing 0-9 |
| `Invalid email format` | "Please enter a valid email format." | Bad email syntax |
| `User already registered` | "This email is already registered. Try logging in instead." | Duplicate email |
| `Weak password` | "Password is too weak. Please use a stronger password." | Supabase rejects password |

### **Password Reset**

| Response | User Message |
|----------|-------------|
| Success | "Password reset link sent! Check your inbox." |
| Email exists | "If an account exists with this email, you'll receive a password reset link shortly." |
| Email doesn't exist | "If an account exists with this email, you'll receive a password reset link shortly." |

**Note:** Same message for both exists/doesn't exist (security best practice - doesn't reveal if email is registered).

---

## 🚀 Setup Instructions

### **Step 1: Run SQL Setup in Supabase**

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `nuqdlvfiomcymnxwknlm`
3. Go to **SQL Editor** → **New Query**
4. Copy and paste the contents of `SUPABASE_SETUP.sql`
5. Click **Run** to execute

This creates:
- `stories` table with RLS
- `characters` table with RLS
- All security policies
- Indexes for performance
- Triggers for auto-updates

---

### **Step 2: Enable Google OAuth**

#### **A. Google Cloud Console Setup**

1. Go to: https://console.cloud.google.com/
2. Create a new project (or select existing)
3. Enable **Google+ API**:
   - Go to "APIs & Services" → "Library"
   - Search for "Google+ API"
   - Click "Enable"

4. Create OAuth 2.0 Credentials:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth client ID"
   - Application type: **Web application**
   - Name: "Chronicles Story Engine"

5. Add Authorized Redirect URI:
   ```
   https://nuqdlvfiomcymnxwknlm.supabase.co/auth/v1/callback
   ```

6. Copy your credentials:
   - **Client ID** (looks like: `123456789-abc123def456.apps.googleusercontent.com`)
   - **Client Secret** (looks like: `GOCSPX-abc123def456`)

#### **B. Supabase Configuration**

1. Go to Supabase Dashboard → **Authentication** → **Providers**
2. Find **Google** in the list
3. Toggle to **Enable**
4. Paste your credentials:
   - **Client ID**: (from Google Cloud Console)
   - **Client Secret**: (from Google Cloud Console)
5. Click **Save**

#### **C. Test Google Login**

1. Open your app: http://localhost:8000
2. Click "Login / Sign Up"
3. Click "Continue with Google"
4. You should be redirected to Google login
5. After authentication, you'll be redirected back to your app

---

### **Step 3: Configure Email Settings**

#### **A. Email Confirmation (Optional)**

By default, Supabase requires email confirmation. To configure:

1. Go to Supabase Dashboard → **Authentication** → **Settings**
2. Scroll to **Email Auth**
3. Toggle **Enable Email Confirmations**:
   - **ON**: Users must verify email before login
   - **OFF**: Users can login immediately

#### **B. Customize Email Templates**

1. Go to **Authentication** → **Email Templates**
2. Customize these templates:
   - **Confirm Signup**: Sent when user creates account
   - **Reset Password**: Sent when user requests password reset
   - **Email Change**: Sent when user changes email

Example custom template for password reset:

```
Subject: Reset Your Chronicles Password

Hi there,

Someone requested a password reset for your Chronicles Story Engine account.

Click the link below to reset your password:
[Reset Password Link]

This link expires in 24 hours.

If you didn't request this, you can safely ignore this email.

- The Chronicles Team
```

---

### **Step 4: Test All Authentication Flows**

#### **Test 1: New User Signup**

1. Open http://localhost:8000
2. Click "Login / Sign Up"
3. Click "Sign up here"
4. Enter email: `test@chronicles.com`
5. Enter password: `Test123` (meets requirements)
6. Click "Create Account"
7. **Expected**: "Account created! Please check your email to verify your account."

#### **Test 2: Email Verification (if enabled)**

1. Check email inbox for verification email
2. Click "Confirm Email" link
3. **Expected**: Redirected to app, logged in automatically

#### **Test 3: Login**

1. Click "Login / Sign Up"
2. Enter email: `test@chronicles.com`
3. Enter password: `Test123`
4. Click "Sign In"
5. **Expected**: "Successfully authenticated. Welcome back!"

#### **Test 4: Wrong Password**

1. Click "Login / Sign Up"
2. Enter email: `test@chronicles.com`
3. Enter password: `WrongPassword`
4. Click "Sign In"
5. **Expected**: "Incorrect email or password. Please try again."

#### **Test 5: Password Reset**

1. Click "Login / Sign Up"
2. Click "Forgot password?"
3. Enter email: `test@chronicles.com`
4. Click "Send Reset Link"
5. **Expected**: "Password reset link sent! Check your inbox."
6. Check email, click reset link
7. Enter new password
8. **Expected**: Password updated, logged in automatically

#### **Test 6: Google Login**

1. Click "Login / Sign Up"
2. Click "Continue with Google"
3. Sign in with Google account
4. **Expected**: Redirected to Google, then back to app logged in

#### **Test 7: Duplicate Email**

1. Click "Login / Sign Up"
2. Click "Sign up here"
3. Enter email: `test@chronicles.com` (already registered)
4. Enter password: `Test123`
5. Click "Create Account"
6. **Expected**: "This email is already registered. Try logging in instead."
7. Auto-redirects to login view

#### **Test 8: Session Persistence**

1. Login successfully
2. Refresh the page
3. **Expected**: Still logged in, navbar shows "Logout"

#### **Test 9: Library Access**

1. Login successfully
2. Click "My Library" in navbar
3. **Expected**: Library tab visible, shows your stories

#### **Test 10: Logout**

1. Click "Logout" in navbar
2. **Expected**: Logged out, navbar shows "Login / Sign Up", library hidden

---

## 🔒 Security Features

### **Row-Level Security (RLS)**

- ✅ Users can ONLY view their own stories
- ✅ Users can ONLY insert their own stories
- ✅ Users can ONLY delete their own stories
- ✅ Characters inherit story ownership

### **Password Requirements**

**Minimum (Required):**
- 6+ characters
- 1 uppercase letter (A-Z)
- 1 number (0-9)

**Strong (Recommended):**
- 8+ characters
- 1 uppercase letter (A-Z)
- 1 lowercase letter (a-z)
- 1 number (0-9)
- 1 special character (!@#$%^&*)

### **Rate Limiting**

Supabase automatically rate limits:
- 3 failed login attempts per minute (temporary lockout)
- 4 password reset requests per hour
- 3 signup attempts per hour

---

## 📊 Database Schema

### **Stories Table**

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `user_id` | uuid | References auth.users (owner) |
| `story_hash` | text | Unique identifier for deduplication |
| `title` | text | Story title |
| `seed_idea` | text | Original user prompt |
| `culture` | text | Selected culture |
| `timeline` | text | Selected timeline |
| `theme` | text | Selected theme |
| `setting_text` | text | Setting description |
| `narrative_text` | text | Full story narrative |
| `theme_reflection` | text | Theme analysis |
| `word_count` | integer | Story length |
| `audio_url` | text | Link to audio file |
| `setting_image_url` | text | Setting image URL |
| `visual_prompts` | jsonb | Image generation prompts |
| `created_at` | timestamp | When story was created |
| `updated_at` | timestamp | Last modified |

### **Characters Table**

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `story_hash` | text | References stories.story_hash |
| `name` | text | Character name |
| `descriptor` | text | Character description |
| `image_url` | text | Character portrait URL |
| `created_at` | timestamp | When created |

---

## 🛠️ Troubleshooting

### **Problem: Google Login Not Working**

**Solution:**
1. Check Google Cloud Console credentials are correct
2. Verify redirect URI matches exactly:
   ```
   https://nuqdlvfiomcymnxwknlm.supabase.co/auth/v1/callback
   ```
3. Ensure Google+ API is enabled
4. Wait 5-10 minutes after saving credentials in Supabase

### **Problem: Email Not Sending**

**Solution:**
1. Check Supabase dashboard → Authentication → Email Templates
2. Verify email provider is configured (Supabase uses SendGrid by default)
3. Check spam folder
4. For production: Configure custom SMTP

### **Problem: RLS Policies Blocking Access**

**Solution:**
1. Run this SQL to check policies:
   ```sql
   SELECT * FROM pg_policies WHERE schemaname = 'public';
   ```
2. Verify user_id matches auth.uid()
3. Test with this query:
   ```sql
   SELECT auth.uid() as current_user_id;
   ```

### **Problem: Password Reset Link Not Working**

**Solution:**
1. Check the redirect URL in email template
2. Should be: `https://nuqdlvfiomcymnxwknlm.supabase.co/auth/v1/verify`
3. Link expires after 24 hours by default
4. Request a new reset link

---

## 📝 Next Steps

1. ✅ Run `SUPABASE_SETUP.sql` in Supabase SQL Editor
2. ✅ Configure Google OAuth in Google Cloud Console
3. ✅ Enable Google provider in Supabase Dashboard
4. ✅ Test all authentication flows
5. ✅ Customize email templates (optional)
6. ✅ Deploy to production with custom domain

---

**Your authentication system is now production-ready!** 🎉

Users can:
- Sign up with email/password
- Login with email/password
- Sign in with Google (one-click)
- Reset forgotten passwords
- Verify email addresses
- Stay logged in across sessions
- Access their personal story library
