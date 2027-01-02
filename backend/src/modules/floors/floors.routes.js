const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const floorsController = require('./floors.controller');

// Authenticated users can view floors (service handles scoping for FLOOR_MANAGER / FLOOR_STAFF)
router.use(authenticate);

router.get('/', floorsController.getAllFloors);
router.get('/:id', floorsController.getFloorById);

// SUPER_ADMIN and HOSPITAL_ADMIN can create & update floors (including assigning manager_staff_id)
router.post('/', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), floorsController.createFloor);
router.patch('/:id', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), floorsController.updateFloor);

// Only SUPER_ADMIN can permanently delete a floor
router.delete('/:id', authorize('SUPER_ADMIN'), floorsController.deleteFloor);

module.exports = router;