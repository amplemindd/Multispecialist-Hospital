# HMS V9 Backend (Setup Guide for Team)

## 1. First Time Setup
1. `git clone <repo-url>` or `git pull origin main`
2. `cd backend`
3. `npm install`
4. Create `.env` file (get values from team lead)
5. `npx prisma generate`
6. `npm run dev` (or `node src/server.js`)

## 2. How to Use Shared Helpers (Every Module)
- Wrap every controller with: `const asyncHandler = require('../../utils/asyncHandler');`
- Send responses using: `const { sendResponse } = require('../../utils/apiResponse');`
- Protect routes with:
  - `const authenticate = require('../../middleware/authenticate');`
  - `const authorize = require('../../middleware/authorize');`
  - `const floorAccess = require('../../middleware/floorAccess');`
- Log actions with: `const { logAudit } = require('../../services/audit.service');`

## 3. Work Split (No Git Conflicts)
- **Developer 1 (Super Admin Core):** `auth/`, `users/`, `departments/`, `floors/`, `wards-beds/`, `audit/`
- **Developer 2 (Operations):** `staff/`, `payroll/`, `patients/`, `visits/`, `lab/`, `billing/`

Create your own branch per module (e.g., `git checkout -b feat/staff`).