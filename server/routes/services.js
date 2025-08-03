
const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/auth');

router
  .route('/')
  .get(serviceController.getServices)
  .post(protect, authorize('professional'), serviceController.createService);

router
  .route('/:id')
  .get(serviceController.getService)
  .put(protect, authorize('professional'), serviceController.updateService)
  .delete(protect, authorize('professional'), serviceController.deleteService);

router.get('/professional/:id', serviceController.getServicesByProfessional);

module.exports = router;
