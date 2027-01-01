const express = require("express");
const router = express.Router();

const auditLogsController = require("./audit-logs.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

// Audit logs are strictly read-only and restricted to SUPER_ADMIN.
router.get(
  "/",
  authenticate,
  authorize("SUPER_ADMIN"),
  auditLogsController.getAllAuditLogs,
);
router.get(
  "/:id",
  authenticate,
  authorize("SUPER_ADMIN"),
  auditLogsController.getAuditLogById,
);

module.exports = router;