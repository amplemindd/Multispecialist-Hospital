const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { rateLimit } = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const env = require("./config/env");
const { sendResponse } = require("./utils/apiResponse");
const errorHandler = require("./middleware/errorHandler");

// Module imports
const authRoutes = require("./modules/auth/auth.routes");
const usersRoutes = require("./modules/users/users.routes");
const departmentsRoutes = require("./modules/departments/departments.routes");
const floorsRoutes = require("./modules/floors/floors.routes");
const wardsBedsRoutes = require("./modules/wards-beds/wards-beds.routes");
const staffRoutes = require("./modules/staff/staff.routes");
const payrollRoutes = require("./modules/payroll/payroll.routes");
const patientsRoutes = require("./modules/patients/patients.routes");
const visitsRoutes = require("./modules/visits/visits.routes");
const billingRoutes = require("./modules/billing/billing.routes");
const labRoutes = require("./modules/lab/lab.routes");
const auditLogsRoutes = require("./modules/audit-logs/audit-logs.routes");

const app = express();

app.set("trust proxy", 1);

// Global Middleware
app.use(helmet());

app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

// Health Check Route
app.get("/api/v1/health", (req, res) => {
  return sendResponse(res, 200, "Backend Server running!", {
    status: "UP",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/departments", departmentsRoutes);
app.use("/api/v1/floors", floorsRoutes);
app.use("/api/v1/wards-beds", wardsBedsRoutes);
app.use("/api/v1/staff", staffRoutes);
app.use("/api/v1/payroll", payrollRoutes);
app.use("/api/v1/patients", patientsRoutes);
app.use("/api/v1/visits", visitsRoutes);
app.use("/api/v1/invoices", billingRoutes);
app.use("/api/v1/lab", labRoutes);
app.use("/api/v1/audit-logs", auditLogsRoutes);

// 404 Handler
app.use((req, res) => {
  return sendResponse(res, 404, `Route not found: ${req.originalUrl}`);
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;