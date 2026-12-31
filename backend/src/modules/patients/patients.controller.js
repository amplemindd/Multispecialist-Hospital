const patientsService = require("./patients.service");
const {
  createPatientSchema, updatePatientSchema, listPatientsSchema, patientIdSchema,
} = require("./patients.validation");
const asyncHandler = require("../../utils/asyncHandler");
const { sendResponse } = require("../../utils/apiResponse");
const AppError = require("../../utils/AppError");

const validate = (schema, input) => {
  const validation = schema.safeParse(input);
  if (!validation.success) {
    throw new AppError("Validation failed", 400,
      validation.error.issues.map((issue) => ({
        field: issue.path.join("."), message: issue.message,
      })),
    );
  }
  return validation.data;
};

const createPatient = asyncHandler(async (req, res) => {
  const data = validate(createPatientSchema, req.body);
  const patient = await patientsService.createPatient(data, req.user, req.ip);
  return sendResponse(res, 201, "Patient registered successfully", patient);
});

const getAllPatients = asyncHandler(async (req, res) => {
  const filters = validate(listPatientsSchema, req.query);
  const result = await patientsService.getAllPatients(filters, req.user);
  return sendResponse(res, 200, "Patients retrieved successfully", result);
});

const getPatientById = asyncHandler(async (req, res) => {
  const { id } = validate(patientIdSchema, req.params);
  const result = await patientsService.getPatientById(id, req.user);
  return sendResponse(res, 200, "Patient retrieved successfully", result);
});

const updatePatient = asyncHandler(async (req, res) => {
  const { id } = validate(patientIdSchema, req.params);
  const data = validate(updatePatientSchema, req.body);
  const result = await patientsService.updatePatient(id, data, req.user, req.ip);
  return sendResponse(res, 200, "Patient updated successfully", result);
});

module.exports = { createPatient, getAllPatients, getPatientById, updatePatient };
