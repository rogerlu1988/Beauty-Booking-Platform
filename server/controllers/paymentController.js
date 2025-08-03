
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
