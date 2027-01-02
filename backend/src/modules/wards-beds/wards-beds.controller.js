const asyncHandler = require('../../utils/asyncHandler');
const wardsBedsService = require('./wards-beds.service');

const getAllWardsBeds = asyncHandler(async (req, res) => {
  const { floor_id, ward_type, status } = req.query;
  const beds = await wardsBedsService.getAllWardsBeds({ floor_id, ward_type, status }, req.user);
  return res.status(200).json({
    success: true,
    message: 'Wards and beds fetched successfully',
    data: beds,
  });
});

const getWardBedById = asyncHandler(async (req, res) => {
  const bed = await wardsBedsService.getWardBedById(req.params.id, req.user);
  return res.status(200).json({
    success: true,
    message: 'Ward/Bed fetched successfully',
    data: bed,
  });
});

const createWardBed = asyncHandler(async (req, res) => {
  const bed = await wardsBedsService.createWardBed(req.body || {}, req.user.id);
  return res.status(201).json({
    success: true,
    message: 'Ward/Bed created successfully',
    data: bed,
  });
});

const updateWardBed = asyncHandler(async (req, res) => {
  const bed = await wardsBedsService.updateWardBed(req.params.id, req.body || {}, req.user);
  return res.status(200).json({
    success: true,
    message: 'Ward/Bed updated successfully',
    data: bed,
  });
});

const deleteWardBed = asyncHandler(async (req, res) => {
  await wardsBedsService.deleteWardBed(req.params.id, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'Ward/Bed deleted successfully',
  });
});

module.exports = {
  getAllWardsBeds,
  getWardBedById,
  createWardBed,
  updateWardBed,
  deleteWardBed,
};