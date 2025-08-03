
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
