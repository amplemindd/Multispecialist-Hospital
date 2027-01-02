const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const wardsBedsController = require('./wards-beds.controller');

router.use(authenticate);

router.get('/', wardsBedsController.getAllWardsBeds);
router.get('/:id', wardsBedsController.getWardBedById);

router.post('/', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), wardsBedsController.createWardBed);
router.patch(
  '/:id',
  authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_MANAGER', 'FLOOR_MANAGER', 'FLOOR_STAFF'),
  wardsBedsController.updateWardBed
);
router.delete('/:id', authorize('SUPER_ADMIN'), wardsBedsController.deleteWardBed);

module.exports = router;