# Cryptus Enhanced — Change Log

## Features Implemented

### Feature 1: Attendance Request Approval System
**Server:**
- NEW `models/AttendanceRequest.js` — studentId, teacherId, courseId, attendanceDate, status (Pending/Approved/Rejected), reason, approvedAt, unique index
- NEW `controllers/attendanceRequestController.js` — createRequest, getStudentRequests, getTeacherRequests, approveRequest, rejectRequest, getAdminRequests
- NEW `routes/attendanceRequestRoutes.js` — registered at `/api/attendance-requests`
- `server.js` — registered new route

**Client:**
- NEW `screens/student/StudentAttendanceRequestScreen.js` — submit requests, view by status (Pending/Approved/Rejected), summary cards
- NEW `screens/teacher/TeacherAttendanceRequestsScreen.js` — review/approve/reject with optional note, filter by status

### Feature 2: Persistent Login (Already Implemented)
- `AuthContext.js` was already correctly using `AsyncStorage.multiGet/multiSet`
- Auto-login on app launch ✅, logout clears storage ✅, 401 interceptor ✅

### Feature 3: Advanced Teacher Attendance Management
**Server:**
- `controllers/attendanceController.js` — added `getAttendanceHistory`, `getCourseMonthlyAttendance`, `manualMarkAttendance`, `getCourseSummary`
- `routes/attendanceRoutes.js` — added `/history`, `/monthly`, `/manual`, `/summary`

**Client:**
- NEW `screens/teacher/TeacherAttendanceHistoryScreen.js` — daily view with present/absent/unmarked stats, monthly calendar view, tap-to-cycle edit mode, bulk save, student name filter

### Feature 4: Course Duration Management
**Server:**
- `models/Course.js` — added `startDate`, `endDate`, `durationType`, `durationValue`, `totalClasses`, `attendanceRequirementPercentage` (default 75%)
- `controllers/adminController.js` — `createCourse` and `updateCourse` handle duration fields with validation (endDate > startDate)

**Client:**
- `screens/admin/AdminCourseList.js` — course create/edit modal now has Start Date, End Date, Total Classes, Required Attendance % fields

### Feature 5: Dashboard Improvements
- `screens/student/StudentDashboard.js` — attendance requests summary (Pending/Approved/Rejected), low attendance warning badge, required % marker on progress bar
- `screens/teacher/TeacherDashboard.js` — attendance requests summary, quick action buttons (Attendance History, Requests)
- `screens/admin/AdminDashboard.js` — attendance request counts (pending/approved/rejected) added to system overview
- All dashboards: `attendanceRequests` object now returned from server

### Feature 6: Reports & Analytics
- `screens/admin/AdminReportsList.js` — rewritten with 3 tabs: Weekly Attendance (daily bar with %, color-coded), Attendance Requests analytics, Course Stats placeholder

### Feature 7: UI/UX Improvements (Throughout)
- Status badges: Approved=Green, Rejected=Red, Pending=Orange throughout all new screens
- Low attendance warning on StudentDashboard
- Empty states with icons on all new screens
- Pull-to-refresh on all new screens
- Toast notifications (existing ToastContext reused)
- Loading indicators

### Feature 8: Security & Validation
- `attendanceRequestController`: student enrollment check, future date block, course duration check, duplicate request block (DB unique index + pre-check)
- `attendanceController` history/manual: teacher course ownership verified
- Role-based route protection on all new routes

### Feature 9: Notifications Infrastructure
- NEW `services/notificationService.js` — in-app notification queue, subscribe/unsubscribe pattern, event emitters (onStudentSubmittedRequest, onRequestApproved, onRequestRejected)
- Integrated in StudentAttendanceRequestScreen and TeacherAttendanceRequestsScreen

## API Endpoints Added

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST   | /api/attendance-requests | Student | Submit request |
| GET    | /api/attendance-requests/student | Student | View own requests |
| GET    | /api/attendance-requests/teacher | Teacher | View student requests |
| PUT    | /api/attendance-requests/:id/approve | Teacher | Approve |
| PUT    | /api/attendance-requests/:id/reject | Teacher | Reject |
| GET    | /api/attendance-requests/admin | Admin | All requests |
| GET    | /api/attendance/history | Teacher | Daily history |
| GET    | /api/attendance/monthly | Teacher | Monthly calendar |
| POST   | /api/attendance/manual | Teacher | Manual mark |
| GET    | /api/attendance/summary | Teacher/Admin | Course summary |

## Navigation Added (App.js)
- Student: `SReqTab` tab (Requests), `SAttReqTab` stack screen
- Teacher: `TAttReqTab` stack screen, `TeacherAttendanceHistory` stack screen
- All existing navigation preserved
