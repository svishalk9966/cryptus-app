# Cryptus Cyber Security — Full Stack App v2.0

## 🚀 What Was Fixed & Added

### 🔴 Bug Fixes
| Bug | Fix |
|-----|-----|
| Login not working | Added `isApproved` field to User model; login now checks approval status |
| No role separation | Role passed from WelcomeScreen → LoginScreen via navigation params |
| Silent error on login fail | Auth context now returns `{success, message}` from login; UI shows error banners |
| Wrong response destructuring | Fixed `response.data.data` to include `_id`, `name`, `role`, `token` |
| API interceptor killing UX | Removed Alert calls from interceptor; let screens handle their own errors |

---

## 📁 Project Structure

```
cryptus-app-final/
├── server/                      # Node.js + Express Backend
│   ├── src/
│   │   ├── models/
│   │   │   └── User.js          ← Added: isApproved field
│   │   ├── controllers/
│   │   │   ├── authController.js ← Fixed: login checks isApproved; register sets isApproved:false
│   │   │   └── adminController.js ← Added: getPendingUsers, approveUser, rejectUser
│   │   ├── routes/
│   │   │   └── adminRoutes.js   ← Added: /pending-users, /approve/:id, /reject/:id
│   │   └── middlewares/
│   └── seed.js                  ← Updated: all seeded users have isApproved:true
│
└── client/                      # React Native + Expo Frontend
    └── src/
        ├── context/
        │   └── AuthContext.js   ← Fixed: login returns result; added register(); added userId
        ├── services/
        │   └── api.js           ← Fixed: removed Alert from interceptor
        └── screens/
            ├── auth/
            │   ├── WelcomeScreen.js  ← NEW: Role selection modal on "Get Started"
            │   ├── LoginScreen.js    ← NEW: Role-aware login with error banners
            │   └── RegisterScreen.js ← NEW: Registration for Student/Teacher
            ├── admin/
            │   ├── AdminApprovalScreen.js ← NEW: Approve/reject pending users
            │   └── AdminSettingsScreen.js ← NEW: Admin settings & logout
            ├── teacher/
            │   └── TeacherClassesScreen.js ← NEW: My Classes tab
            ├── student/
            │   └── StudentCoursesScreen.js ← NEW: My Courses tab
            └── shared/
                └── ProfileScreen.js ← NEW: Shared profile + logout
```

---

## 🔧 Setup & Running

### 1. Backend (Server)

```bash
cd server
npm install

# Update .env with your MongoDB URI and JWT secret
# Port 3000 by default

# Seed the database with demo data
node seed.js

# Start the server
npm start  # or: node src/server.js
```

### 2. Frontend (Client)

```bash
cd client
npm install

# ⚠️ IMPORTANT: Update LAN IP in src/services/api.js
# Change LAN_IP to your machine's local IP address
# Run: ipconfig (Windows) or ifconfig (Mac/Linux) to find it

npm start  # then press 'w' for web, 'a' for Android, 'i' for iOS
```

---

## 🔑 Demo Credentials (after running seed.js)

All accounts use password: **password123**

| Role    | Email                    | Status   |
|---------|--------------------------|----------|
| Admin   | admin@cryptus.in         | ✅ Approved |
| Teacher | anderson@cryptus.in      | ✅ Approved |
| Teacher | smith@cryptus.in         | ✅ Approved |
| Student | alice@student.com        | ✅ Approved |
| Student | bob@student.com          | ✅ Approved |
| Student | charlie@student.com      | ⏳ Pending  |
| Teacher | diana@teacher.com        | ⏳ Pending  |

---

## 🏗️ Architecture

### Authentication Flow
```
WelcomeScreen
    ↓ "Get Started" → Role Selection Modal
    ↓ Select Role
LoginScreen (role-aware)
    ↓ POST /api/auth/login
    ↓ Server checks: credentials + isApproved
    ↓ Returns JWT token
App.js RootNavigator
    ↓ userRole === 'Admin'   → AdminTabs (Dashboard | Approvals | Settings)
    ↓ userRole === 'Teacher' → TeacherTabs (Dashboard | My Classes | Profile)
    ↓ userRole === 'Student' → StudentTabs (Dashboard | My Courses | Profile)
```

### Registration Flow
```
RegisterScreen (Student or Teacher only)
    ↓ POST /api/auth/register
    ↓ Creates user with isApproved: false
    ↓ Shows "Pending Approval" confirmation
Admin logs in
    ↓ AdminTabs → Approvals tab
    ↓ Sees pending users list
    ↓ Approve → PATCH /api/admin/approve/:id → isApproved: true
    ↓ Reject  → DELETE /api/admin/reject/:id → user deleted
User logs in → succeeds!
```

### API Endpoints (New)
```
POST   /api/auth/register         → Register student/teacher (isApproved: false)
POST   /api/auth/login            → Login (checks isApproved, returns 403 if pending)

GET    /api/admin/pending-users   → List unapproved users (Admin only)
PATCH  /api/admin/approve/:id     → Approve user (Admin only)
DELETE /api/admin/reject/:id      → Reject & delete user (Admin only)
```

---

## 🔐 Security
- Passwords hashed with bcrypt (salt rounds: 10)
- JWT tokens with 7-day expiry
- Role-based middleware (`authorizeRoles`) on all protected routes
- Admin route cannot be registered via API — only seeded
- isApproved check on every login attempt
