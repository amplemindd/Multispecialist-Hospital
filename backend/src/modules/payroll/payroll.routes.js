const express = require("express");
const router = express.Router();

const payrollController = require("./payroll.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

// Self-service comes before the dynamic :id route.
// Service derives the staff_id from the authenticated user.
router.get("/my-slips", authenticate, payrollController.getMySlips);

// Administrative operations are Super Admin only.
router.post("/generate", authenticate, authorize("SUPER_ADMIN"), payrollController.generatePayroll);
router.get("/", authenticate, authorize("SUPER_ADMIN"), payrollController.getAllPayroll);
router.get("/:id", authenticate, authorize("SUPER_ADMIN"), payrollController.getPayrollById);
router.patch("/:id/pay", authenticate, authorize("SUPER_ADMIN"), payrollController.markPaid);

module.exports = router;
