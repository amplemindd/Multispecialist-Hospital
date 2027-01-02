const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const wardsBedsController = require('./wards-beds.controller');

router.use(authenticate);

// Authenticated users can view wards/beds (service enforces floor scoping for FLOOR_MANAGER / FLOOR_STAFF)
router.get('/', wardsBedsController.getAllWardsBeds);
router.get('/:id', wardsBedsController.getWardBedById);

// SUPER_ADMIN and HOSPITAL_ADMIN can create wards/beds
router.post(
  '/',
  authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'),
  wardsBedsController.createWardBed
);

// Status updates allowed for operations & floor roles; full edits restricted to admins in service
router.patch(
  '/:id',
  authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_MANAGER', 'FLOOR_MANAGER', 'FLOOR_STAFF'),
  wardsBedsController.updateWardBed
);

// Only SUPER_ADMIN can permanently delete a ward/bed
router.delete('/:id', authorize('SUPER_ADMIN'), wardsBedsController.deleteWardBed);

module.exports = router;