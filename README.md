@"
# Mini Online Test App (MERN Stack)

A full-stack online assessment platform built with **MongoDB, Express.js, React (Vite), and Node.js**. Features secure JWT authentication, a persistent server-validated 10-minute countdown timer, zero answer leakage before submission, single-submission enforcement, attempt history, and an admin question-management panel.

## Live Demo
- **Frontend (Vercel):** [https://online-test-mern.vercel.app](https://online-test-mern.vercel.app)
- **Backend API (Render):** [https://online-test-mern.onrender.com](https://online-test-mern.onrender.com)

### Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@demo.com` | `Student@123` |
| **Admin** | `admin@demo.com` | `Admin@123` |

---

## Key Security & Functional Highlights
1. **Zero Answer Exposure:** `correctOptionIndex` is stripped at the database query layer (`$project: { correctOptionIndex: 0 }`) when serving active test questions. The `/result` endpoint returns `403 Forbidden` until `status === 'completed'`.
2. **Persistent Server-Backed Timer:** Starting a test records `startedAt` and `expiresAt` (`+10 minutes`) in MongoDB. Refreshing or reopening the browser resumes the active attempt and computes remaining seconds from `expiresAt`.
3. **Single-Submission Guarantee:** Finalizing an attempt uses an atomic `findOneAndUpdate({ _id, status: 'in-progress' })` query, rejecting duplicate submissions with `409 Conflict`.
4. **Mobile-First Responsive UI:** Built with CSS Grid/Flexbox so the question palette collapses cleanly below the active question on mobile screens.

---

## Local Setup Instructions

### 1. Clone the Repository
```bash
git clone [https://github.com/Coolhead-dot/online-test-mern.git](https://github.com/Coolhead-dot/online-test-mern.git)
cd online-test-mern