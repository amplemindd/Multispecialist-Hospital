const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const floorsController = require('./floors.controller');

// Authenticated users can view floors
router.use(authenticate);

router.get('/', floorsController.getAllFloors);
router.get('/:id', floorsController.getFloorById);

router.post('/', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), floorsController.createFloor);
router.patch('/:id', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), floorsController.updateFloor);
router.delete('/:id', authorize('SUPER_ADMIN'), floorsController.deleteFloor);

module.exports = router;