const express = require('express');
const {
  getAllCategories,
  getCategoryById,
  createCategory,
} = require('../controllers/category.controller');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.post('/', authenticate, requireRole('ADMIN'), createCategory);

module.exports = router;
