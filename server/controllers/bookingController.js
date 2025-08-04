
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

// @desc    Create new booking with Stripe payment
// @route   POST /api/bookings
// @access  Private
exports.createBooking = asyncHandler(async (req, res, next) => {
  const { service, date, startTime, endTime, location, specialRequests } = req.body;

  // Validate service exists
  const serviceData = await Service.findById(service).populate('provider');
  if (!serviceData) {
    return next(new ErrorResponse('Service not found', 404));
  }

  // Check if provider is available at this time
  const existingBooking = await Booking.findOne({
    provider: serviceData.provider._id,
    date: new Date(date),
    startTime,
    status: { $in: ['pending', 'confirmed', 'in_progress'] }
  });

  if (existingBooking) {
    return next(new ErrorResponse('Time slot is not available', 400));
  }

  // Create Stripe payment intent
  const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(serviceData.price * 100), // Convert to cents
    currency: 'usd',
    metadata: {
      serviceId: service,
      clientId: req.user.id,
      providerId: serviceData.provider._id.toString()
    }
  });

  // Create booking
  const bookingData = {
    client: req.user.id,
    provider: serviceData.provider._id,
    service,
    date: new Date(date),
    startTime,
    endTime,
    totalPrice: serviceData.price,
    specialRequests,
    stripePaymentIntentId: paymentIntent.id
  };

  // Add location if provided
  if (location) {
    bookingData.location = location;
  }

  const booking = await Booking.create(bookingData);

  // Populate booking details
  await booking.populate([
    { path: 'client', select: 'name email profileImage' },
    { path: 'provider', select: 'name profileImage rating location' },
    { path: 'service', select: 'name price duration category' }
  ]);

  res.status(201).json({
    success: true,
    data: booking,
    clientSecret: paymentIntent.client_secret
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
