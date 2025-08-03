
const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');

router
  .route('/')
  .get(protect, bookingController.getBookings)
  .post(protect, bookingController.createBooking);

router
  .route('/:id')
  .get(protect, bookingController.getBooking)
  .put(protect, bookingController.updateBooking)
  .delete(protect, bookingController.deleteBooking);

router.get('/professional/:id', protect, bookingController.getBookingsByProfessional);
router.get('/customer/:id', protect, bookingController.getBookingsByCustomer);

module.exports = router;
