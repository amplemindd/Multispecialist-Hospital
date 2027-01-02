const express = require("express");
const router = express.Router();

const staffController = require("./staff.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

router.use(authenticate);

// Registration and profile edits allowed for SUPER_ADMIN and HOSPITAL_ADMIN
router.post(
  "/",
  authorize("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  staffController.createStaff,
);

// Listing & viewing allowed for admins, hospital manager, and department heads (scoped in service)
router.get(
  "/",
  authorize("SUPER_ADMIN", "HOSPITAL_ADMIN", "HOSPITAL_MANAGER", "DEPARTMENT_HEAD"),
  staffController.getAllStaff,
);
router.get(
  "/:id",
  authorize("SUPER_ADMIN", "HOSPITAL_ADMIN", "HOSPITAL_MANAGER", "DEPARTMENT_HEAD"),
  staffController.getStaffById,
);

router.patch(
  "/:id",
  authorize("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  staffController.updateStaff,
);

// Only SUPER_ADMIN can permanently terminate staff
router.delete(
  "/:id",
  authorize("SUPER_ADMIN"),
  staffController.deleteStaff,
);

module.exports = router;