const express = require("express");
const router = express.Router();
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const controller = require("./visits.controller");

router.use(authenticate);

// Primary entry by RECEPTIONIST, backup by SUPER_ADMIN / HOSPITAL_ADMIN
router.post(
  "/",
  authorize("RECEPTIONIST", "SUPER_ADMIN", "HOSPITAL_ADMIN"),
  controller.createVisit
);

// Listing & viewing (service enforces department_id & floor_id scoping)
router.get(
  "/",
  authorize(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "HOSPITAL_MANAGER",
    "DEPARTMENT_HEAD",
    "FLOOR_MANAGER",
    "RECEPTIONIST",
    "DOCTOR",
    "FLOOR_STAFF",
    "BILLING_STAFF"
  ),
  controller.getAllVisits
);

// Static paths must come before "/:id"
router.get(
  "/doctors",
  authorize("SUPER_ADMIN", "HOSPITAL_ADMIN", "HOSPITAL_MANAGER", "DEPARTMENT_HEAD", "RECEPTIONIST"),
  controller.getDoctors
);

router.get(
  "/available-beds",
  authorize(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "HOSPITAL_MANAGER",
    "FLOOR_MANAGER",
    "RECEPTIONIST",
    "DOCTOR"
  ),
  controller.getAvailableBeds
);

router.get(
  "/:id",
  authorize(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "HOSPITAL_MANAGER",
    "DEPARTMENT_HEAD",
    "FLOOR_MANAGER",
    "RECEPTIONIST",
    "DOCTOR",
    "FLOOR_STAFF",
    "BILLING_STAFF"
  ),
  controller.getVisitById
);

router.patch(
  "/:id",
  authorize(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "HOSPITAL_MANAGER",
    "RECEPTIONIST",
    "DOCTOR",
    "FLOOR_MANAGER",
    "FLOOR_STAFF"
  ),
  controller.updateVisit
);

module.exports = router;