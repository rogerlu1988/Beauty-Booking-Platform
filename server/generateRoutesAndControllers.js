// server/generateRoutesAndControllers.js
const fs = require('fs');

const routes = [
  {
    name: 'auth',
    content: `
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', protect, authController.getMe);
router.put('/updatedetails', protect, authController.updateDetails);
router.put('/updatepassword', protect, authController.updatePassword);

module.exports = router;
`
  },
  {
    name: 'users',
    content: `
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, authorize('admin'), userController.getUsers);
router.get('/professionals', userController.getProfessionals);
router.get('/:id', userController.getUser);
router.put('/:id', protect, userController.updateUser);
router.put('/:id/image', protect, userController.uploadImage);

module.exports = router;
`
  },
  {
    name: 'services',
    content: `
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
`
  },
  {
    name: 'bookings',
    content: `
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
`
  },
  {
    name: 'payments',
    content: `
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.post('/create-payment-intent', protect, paymentController.createPaymentIntent);
router.post('/confirm', protect, paymentController.confirmPayment);
router.get('/:id', protect, paymentController.getPayment);

module.exports = router;
`
  }
];

const controllers = [
  {
    name: 'authController',
    content: `
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const sendEmail = require('../utils/sendEmail');
const asyncHandler = require('../middleware/async');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, phone } = req.body;

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role,
    phone
  });

  sendTokenResponse(user, 200, res);
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  // Validate email & password
  if (!email || !password) {
    return next(new ErrorResponse('Please provide an email and password', 400));
  }

  // Check for user
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Check if password matches
  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  sendTokenResponse(user, 200, res);
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user details
// @route   PUT /api/auth/updatedetails
// @access  Private
exports.updateDetails = asyncHandler(async (req, res, next) => {
  const fieldsToUpdate = {
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone,
    bio: req.body.bio,
    address: req.body.address
  };

  const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update password
// @route   PUT /api/auth/updatepassword
// @access  Private
exports.updatePassword = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('+password');

  // Check current password
  if (!(await user.matchPassword(req.body.currentPassword))) {
    return next(new ErrorResponse('Password is incorrect', 401));
  }

  user.password = req.body.newPassword;
  await user.save();

  sendTokenResponse(user, 200, res);
});

// Create token and send in response
const sendTokenResponse = (user, statusCode, res) => {
  const token = user.getSignedJwtToken();

  res.status(statusCode).json({
    success: true,
    token
  });
};
`
  },
  {
    name: 'userController',
    content: `
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
exports.getUsers = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get all professionals
// @route   GET /api/users/professionals
// @access  Public
exports.getProfessionals = asyncHandler(async (req, res, next) => {
  const professionals = await User.find({ role: 'professional' }).select('-password');

  res.status(200).json({
    success: true,
    count: professionals.length,
    data: professionals
  });
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
exports.getUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
exports.updateUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Upload user image
// @route   PUT /api/users/:id/image
// @access  Private
exports.uploadImage = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  if (!req.files) {
    return next(new ErrorResponse('Please upload a file', 400));
  }

  const file = req.files.file;

  // Make sure the image is a photo
  if (!file.mimetype.startsWith('image')) {
    return next(new ErrorResponse('Please upload an image file', 400));
  }

  // Check file size
  if (file.size > process.env.MAX_FILE_UPLOAD) {
    return next(new ErrorResponse('Please upload an image less than 1MB', 400));
  }

  // Create custom filename
  file.name = \`photo_\${user._id}\${path.parse(file.name).ext}\`;

  file.mv(\`\${process.env.FILE_UPLOAD_PATH}/\${file.name}\`, async err => {
    if (err) {
      console.error(err);
      return next(new ErrorResponse('Problem with file upload', 500));
    }

    await User.findByIdAndUpdate(req.params.id, { profileImage: file.name });

    res.status(200).json({
      success: true,
      data: file.name
    });
  });
});
`
  },
  {
    name: 'serviceController',
    content: `
const Service = require('../models/Service');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all services
// @route   GET /api/services
// @access  Public
exports.getServices = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get single service
// @route   GET /api/services/:id
// @access  Public
exports.getService = asyncHandler(async (req, res, next) => {
  const service = await Service.findById(req.params.id).populate({
    path: 'professional',
    select: 'name email phone profileImage'
  });

  if (!service) {
    return next(new ErrorResponse('Service not found', 404));
  }

  res.status(200).json({
    success: true,
    data: service
  });
});

// @desc    Get services by professional
// @route   GET /api/services/professional/:id
// @access  Public
exports.getServicesByProfessional = asyncHandler(async (req, res, next) => {
  const services = await Service.find({ professional: req.params.id });

  res.status(200).json({
    success: true,
    count: services.length,
    data: services
  });
});

// @desc    Create new service
// @route   POST /api/services
// @access  Private/Professional
exports.createService = asyncHandler(async (req, res, next) => {
  // Add professional to req.body
  req.body.professional = req.user.id;

  const service = await Service.create(req.body);

  res.status(201).json({
    success: true,
    data: service
  });
});

// @desc    Update service
// @route   PUT /api/services/:id
// @access  Private/Professional
exports.updateService = asyncHandler(async (req, res, next) => {
  let service = await Service.findById(req.params.id);

  if (!service) {
    return next(new ErrorResponse('Service not found', 404));
  }

  // Make sure user is service owner
  if (service.professional.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to update this service', 401));
  }

  service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: service
  });
});

// @desc    Delete service
// @route   DELETE /api/services/:id
// @access  Private/Professional
exports.deleteService = asyncHandler(async (req, res, next) => {
  const service = await Service.findById(req.params.id);

  if (!service) {
    return next(new ErrorResponse('Service not found', 404));
  }

  // Make sure user is service owner
  if (service.professional.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to delete this service', 401));
  }

  await service.remove();

  res.status(200).json({
    success: true,
    data: {}
  });
});
`
  },
  {
    name: 'bookingController',
    content: `
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private
exports.getBookings = asyncHandler(async (req, res, next) => {
  res.status(200).json(res.advancedResults);
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
exports.getBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate({
      path: 'customer',
      select: 'name email phone'
    })
    .populate({
      path: 'professional',
      select: 'name email phone'
    })
    .populate({
      path: 'service',
      select: 'name price duration'
    });

  if (!booking) {
    return next(new ErrorResponse('Booking not found', 404));
  }

  res.status(200).json({
    success: true,
    data: booking
  });
});

// @desc    Get bookings by professional
// @route   GET /api/bookings/professional/:id
// @access  Private
exports.getBookingsByProfessional = asyncHandler(async (req, res, next) => {
  const bookings = await Booking.find({ professional: req.params.id })
    .populate({
      path: 'customer',
      select: 'name email phone'
    })
    .populate({
      path: 'service',
      select: 'name price duration'
    });

  res.status(200).json({
    success: true,
    count: bookings.length,
    data: bookings
  });
});

// @desc    Get bookings by customer
// @route   GET /api/bookings/customer/:id
// @access  Private
exports.getBookingsByCustomer = asyncHandler(async (req, res, next) => {
  const bookings = await Booking.find({ customer: req.params.id })
    .populate({
      path: 'professional',
      select: 'name email phone profileImage'
    })
    .populate({
      path: 'service',
      select: 'name price duration'
    });

  res.status(200).json({
    success: true,
    count: bookings.length,
    data: bookings
  });
});

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private
exports.createBooking = asyncHandler(async (req, res, next) => {
  // Add customer to req.body
  req.body.customer = req.user.id;

  const service = await Service.findById(req.body.service);

  if (!service) {
    return next(new ErrorResponse('Service not found', 404));
  }

  // Set professional from service
  req.body.professional = service.professional;

  // Set price from service
  req.body.totalPrice = service.price;

  const booking = await Booking.create(req.body);

  // Emit real-time notification to professional
  req.app.get('io').to(service.professional.toString()).emit('newBooking', {
    message: 'You have a new booking request',
    booking
  });

  res.status(201).json({
    success: true,
    data: booking
  });
});

// @desc    Update booking
// @route   PUT /api/bookings/:id
// @access  Private
exports.updateBooking = asyncHandler(async (req, res, next) => {
  let booking = await Booking.findById(req.params.id);

  if (!booking) {
    return next(new ErrorResponse('Booking not found', 404));
  }

  // Make sure user is booking owner or professional
  if (
    booking.customer.toString() !== req.user.id &&
    booking.professional.toString() !== req.user.id &&
    req.user.role !== 'admin'
  ) {
    return next(new ErrorResponse('Not authorized to update this booking', 401));
  }

  booking = await Booking.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  // Emit real-time notification
  const recipient = booking.customer.toString() === req.user.id 
    ? booking.professional.toString() 
    : booking.customer.toString();
    
  req.app.get('io').to(recipient).emit('bookingUpdated', {
    message: 'Your booking has been updated',
    booking
  });

  res.status(200).json({
    success: true,
    data: booking
  });
});

// @desc    Delete booking
// @route   DELETE /api/bookings/:id
// @access  Private
exports.deleteBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return next(new ErrorResponse('Booking not found', 404));
  }

  // Make sure user is booking owner or professional
  if (
    booking.customer.toString() !== req.user.id &&
    booking.professional.toString() !== req.user.id &&
    req.user.role !== 'admin'
  ) {
    return next(new ErrorResponse('Not authorized to delete this booking', 401));
  }

  await booking.remove();

  // Emit real-time notification
  const recipient = booking.customer.toString() === req.user.id 
    ? booking.professional.toString() 
    : booking.customer.toString();
    
  req.app.get('io').to(recipient).emit('bookingCancelled', {
    message: 'A booking has been cancelled',
    booking
  });

  res.status(200).json({
    success: true,
    data: {}
  });
});
`
  },
  {
    name: 'paymentController',
    content: `
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Create payment intent
// @route   POST /api/payments/create-payment-intent
// @access  Private
exports.createPaymentIntent = asyncHandler(async (req, res, next) => {
  const { bookingId } = req.body;

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return next(new ErrorResponse('Booking not found', 404));
  }

  // Make sure user is booking owner
  if (booking.customer.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to pay for this booking', 401));
  }

  // Create payment intent with Stripe
  const paymentIntent = await stripe.paymentIntents.create({
    amount: booking.totalPrice * 100, // Amount in cents
    currency: 'usd',
    metadata: {
      bookingId: booking._id.toString()
    }
  });

  res.status(200).json({
    success: true,
    clientSecret: paymentIntent.client_secret
  });
});

// @desc    Confirm payment
// @route   POST /api/payments/confirm
// @access  Private
exports.confirmPayment = asyncHandler(async (req, res, next) => {
  const { paymentIntentId, bookingId } = req.body;

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return next(new ErrorResponse('Booking not found', 404));
  }

  // Make sure user is booking owner
  if (booking.customer.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to confirm payment for this booking', 401));
  }

  // Retrieve payment intent from Stripe
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  if (paymentIntent.status !== 'succeeded') {
    return next(new ErrorResponse('Payment not successful', 400));
  }

  // Create payment record
  const payment = await Payment.create({
    booking: bookingId,
    amount: booking.totalPrice,
    paymentMethod: 'card',
    transactionId: paymentIntent.id,
    status: 'completed'
  });

  // Update booking payment status
  booking.paymentStatus = 'paid';
  booking.status = 'confirmed';
  await booking.save();

  // Emit real-time notification to professional
  req.app.get('io').to(booking.professional.toString()).emit('paymentConfirmed', {
    message: 'Payment has been confirmed for your booking',
    booking
  });

  res.status(200).json({
    success: true,
    data: payment
  });
});

// @desc    Get payment
// @route   GET /api/payments/:id
// @access  Private
exports.getPayment = asyncHandler(async (req, res, next) => {
  const payment = await Payment.findById(req.params.id).populate({
    path: 'booking',
    populate: [
      { path: 'customer', select: 'name email' },
      { path: 'professional', select: 'name email' },
      { path: 'service', select: 'name price' }
    ]
  });

  if (!payment) {
    return next(new ErrorResponse('Payment not found', 404));
  }

  // Make sure user is part of the booking
  if (
    payment.booking.customer.toString() !== req.user.id &&
    payment.booking.professional.toString() !== req.user.id &&
    req.user.role !== 'admin'
  ) {
    return next(new ErrorResponse('Not authorized to access this payment', 401));
  }

  res.status(200).json({
    success: true,
    data: payment
  });
});
`
  }
];

// Create routes
routes.forEach(route => {
  fs.writeFileSync(`routes/${route.name}.js`, route.content);
});

// Create controllers
controllers.forEach(controller => {
  fs.writeFileSync(`controllers/${controller.name}.js`, controller.content);
});

console.log('All routes and controllers generated successfully!');