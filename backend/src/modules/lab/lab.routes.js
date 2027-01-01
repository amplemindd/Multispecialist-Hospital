const express = require("express");
const router = express.Router();

const labController = require("./lab.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

// Create lab order: DOCTOR, RECEPTIONIST, SUPER_ADMIN
router.post(
  "/orders",
  authenticate,
  authorize("SUPER_ADMIN", "DOCTOR", "RECEPTIONIST"),
  labController.createLabOrder,
);

// List lab orders with filters
router.get(
  "/orders",
  authenticate,
  authorize("SUPER_ADMIN", "DOCTOR", "LAB_TECH", "RECEPTIONIST", "FLOOR_STAFF"),
  labController.getAllLabOrders,
);

// Get single lab order by ID
router.get(
  "/orders/:id",
  authenticate,
  authorize("SUPER_ADMIN", "DOCTOR", "LAB_TECH", "RECEPTIONIST", "FLOOR_STAFF"),
  labController.getLabOrderById,
);

// Update sample/completion status: LAB_TECH, SUPER_ADMIN
router.patch(
  "/orders/:id/status",
  authenticate,
  authorize("SUPER_ADMIN", "LAB_TECH"),
  labController.updateLabStatus,
);

// Upload report PDF URL & mark completed: LAB_TECH, SUPER_ADMIN
router.patch(
  "/orders/:id/report",
  authenticate,
  authorize("SUPER_ADMIN", "LAB_TECH"),
  labController.uploadLabReport,
);

module.exports = router;