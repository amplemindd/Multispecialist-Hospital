const express = require("express");
const router = express.Router();

const staffController = require("./staff.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

// Every staff-management endpoint is restricted to SUPER_ADMIN.
// Keep these explicit to avoid accidentally making future routes accessible.
router.post(
  "/",
  authenticate,
  authorize("SUPER_ADMIN"),
  staffController.createStaff,
);
router.get(
  "/",
  authenticate,
  authorize("SUPER_ADMIN"),
  staffController.getAllStaff,
);
router.get(
  "/:id",
  authenticate,
  authorize("SUPER_ADMIN"),
  staffController.getStaffById,
);
router.patch(
  "/:id",
  authenticate,
  authorize("SUPER_ADMIN"),
  staffController.updateStaff,
);
router.delete(
  "/:id",
  authenticate,
  authorize("SUPER_ADMIN"),
  staffController.deleteStaff,
);

module.exports = router;
