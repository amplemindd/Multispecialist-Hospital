const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const floorsController = require('./floors.controller');

// Authenticated users can view floors
router.use(authenticate);

router.get('/', floorsController.getAllFloors);
router.get('/:id', floorsController.getFloorById);

// Only SUPER_ADMIN can create, update, or delete floors
router.post('/', authorize('SUPER_ADMIN'), floorsController.createFloor);
router.patch('/:id', authorize('SUPER_ADMIN'), floorsController.updateFloor);
router.delete('/:id', authorize('SUPER_ADMIN'), floorsController.deleteFloor);

module.exports = router;