const express = require("express");
const router = express.Router();

const patientsController = require("./patients.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

// Front desk registers patients; doctors can retrieve assigned patients.
// The service enforces doctor-specific visit scope for both GET endpoints.
router.post("/", authenticate, authorize("RECEPTIONIST"), patientsController.createPatient);
router.get("/", authenticate, authorize("RECEPTIONIST", "DOCTOR"), patientsController.getAllPatients);
router.get("/:id", authenticate, authorize("RECEPTIONIST", "DOCTOR"), patientsController.getPatientById);

router.patch("/:id", authenticate, authorize("RECEPTIONIST"), patientsController.updatePatient);

module.exports = router;
