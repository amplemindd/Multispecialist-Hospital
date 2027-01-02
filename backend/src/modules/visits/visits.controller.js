const service = require("./visits.service");
const schemas = require("./visits.validation");
const asyncHandler = require("../../utils/asyncHandler");
const { sendResponse } = require("../../utils/apiResponse");
const AppError = require("../../utils/AppError");

const parse = (schema, value) => {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(
      "Validation failed",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }
  return parsed.data;
};

const createVisit = asyncHandler(async (req, res) =>
  sendResponse(
    res,
    201,
    "Visit registered successfully",
    await service.createVisit(parse(schemas.createVisitSchema, req.body), req.user, req.ip)
  )
);

const getAllVisits = asyncHandler(async (req, res) =>
  sendResponse(
    res,
    200,
    "Visits retrieved successfully",
    await service.getAllVisits(parse(schemas.listVisitsSchema, req.query), req.user)
  )
);

const getVisitById = asyncHandler(async (req, res) =>
  sendResponse(
    res,
    200,
    "Visit retrieved successfully",
    await service.getVisitById(parse(schemas.idSchema, req.params).id, req.user)
  )
);

const updateVisit = asyncHandler(async (req, res) => {
  const id = parse(schemas.idSchema, req.params).id;
  const schema = {
    SUPER_ADMIN: schemas.receptionistPatchSchema,
    HOSPITAL_ADMIN: schemas.receptionistPatchSchema,
    HOSPITAL_MANAGER: schemas.receptionistPatchSchema,
    RECEPTIONIST: schemas.receptionistPatchSchema,
    DOCTOR: schemas.doctorPatchSchema,
    FLOOR_MANAGER: schemas.floorPatchSchema,
    FLOOR_STAFF: schemas.floorPatchSchema,
  }[req.user.role];

  if (!schema) throw new AppError("Visit updates forbidden", 403);

  return sendResponse(
    res,
    200,
    "Visit updated successfully",
    await service.updateVisit(id, parse(schema, req.body), req.user, req.ip)
  );
});

const getDoctors = asyncHandler(async (req, res) =>
  sendResponse(
    res,
    200,
    "Active doctors retrieved successfully",
    await service.getDoctors(parse(schemas.doctorsQuerySchema, req.query))
  )
);

const getAvailableBeds = asyncHandler(async (req, res) =>
  sendResponse(
    res,
    200,
    "Available beds retrieved successfully",
    await service.getAvailableBeds(parse(schemas.bedsQuerySchema, req.query))
  )
);

module.exports = {
  createVisit,
  getAllVisits,
  getVisitById,
  updateVisit,
  getDoctors,
  getAvailableBeds,
};