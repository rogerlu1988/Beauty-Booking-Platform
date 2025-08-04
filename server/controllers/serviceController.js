
const Service = require('../models/Service');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all services with search and filtering
// @route   GET /api/services
// @access  Public
exports.getServices = asyncHandler(async (req, res, next) => {
  const {
    category,
    minPrice,
    maxPrice,
    minDuration,
    maxDuration,
    location,
    radius = 25,
    sort,
    page = 1,
    limit = 10
  } = req.query;

  // Build query
  let query = {};

  // Category filter
  if (category) {
    query.category = category;
  }

  // Price range filter
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = parseFloat(minPrice);
    if (maxPrice) query.price.$lte = parseFloat(maxPrice);
  }

  // Duration filter
  if (minDuration || maxDuration) {
    query.duration = {};
    if (minDuration) query.duration.$gte = parseInt(minDuration);
    if (maxDuration) query.duration.$lte = parseInt(maxDuration);
  }

  // Location-based filtering
  if (location) {
    const [lat, lng] = location.split(',').map(coord => parseFloat(coord.trim()));
    
    // Find providers within radius
    const providers = await User.find({
      role: 'service_provider',
      'location.coordinates': {
        $geoWithin: {
          $centerSphere: [[lng, lat], radius / 3963.2] // Convert miles to radians
        }
      }
    });

    query.provider = { $in: providers.map(p => p._id) };
  }

  // Only active services
  query.isActive = true;

  // Build sort
  let sortBy = {};
  if (sort) {
    const sortFields = sort.split(',').map(field => {
      const [key, order] = field.split(':');
      return { [key]: order === 'desc' ? -1 : 1 };
    });
    sortBy = Object.assign({}, ...sortFields);
  } else {
    sortBy = { createdAt: -1 };
  }

  // Pagination
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Service.countDocuments(query);

  const services = await Service.find(query)
    .populate({
      path: 'provider',
      select: 'name profileImage rating specialties location'
    })
    .sort(sortBy)
    .limit(limit * 1)
    .skip(startIndex);

  // Pagination result
  const pagination = {};
  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.status(200).json({
    success: true,
    count: services.length,
    total,
    pagination,
    data: services
  });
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
