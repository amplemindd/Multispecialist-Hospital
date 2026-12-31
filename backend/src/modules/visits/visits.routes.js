const express = require("express");
const router = express.Router();
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const controller = require("./visits.controller");

router.post("/", authenticate, authorize("RECEPTIONIST"), controller.createVisit);
router.get("/", authenticate, authorize("RECEPTIONIST", "DOCTOR", "FLOOR_STAFF"), controller.getAllVisits);
// Static paths must come before "/:id".
router.get("/doctors", authenticate, authorize("RECEPTIONIST"), controller.getDoctors);
router.get("/available-beds", authenticate, authorize("RECEPTIONIST", "DOCTOR"), controller.getAvailableBeds);
router.get("/:id", authenticate, authorize("RECEPTIONIST", "DOCTOR", "FLOOR_STAFF"), controller.getVisitById);
router.patch("/:id", authenticate, authorize("RECEPTIONIST", "DOCTOR", "FLOOR_STAFF"), controller.updateVisit);

module.exports = router;
