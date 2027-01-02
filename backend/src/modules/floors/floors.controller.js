const asyncHandler = require('../../utils/asyncHandler');
const floorsService = require('./floors.service');

const getAllFloors = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const floors = await floorsService.getAllFloors({ status }, req.user);
  return res.status(200).json({
    success: true,
    message: 'Floors fetched successfully',
    data: floors,
  });
});

const getFloorById = asyncHandler(async (req, res) => {
  const floor = await floorsService.getFloorById(req.params.id, req.user);
  return res.status(200).json({
    success: true,
    message: 'Floor fetched successfully',
    data: floor,
  });
});

const createFloor = asyncHandler(async (req, res) => {
  const floor = await floorsService.createFloor(req.body || {}, req.user.id);
  return res.status(201).json({
    success: true,
    message: 'Floor created successfully',
    data: floor,
  });
});

const updateFloor = asyncHandler(async (req, res) => {
  const floor = await floorsService.updateFloor(req.params.id, req.body || {}, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'Floor updated successfully',
    data: floor,
  });
});

const deleteFloor = asyncHandler(async (req, res) => {
  await floorsService.deleteFloor(req.params.id, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'Floor deleted successfully',
  });
});

module.exports = {
  getAllFloors,
  getFloorById,
  createFloor,
  updateFloor,
  deleteFloor,
};