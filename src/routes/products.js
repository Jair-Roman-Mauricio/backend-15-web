const express = require('express');
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/product.controller');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.post('/', authenticate, requireRole('ADMIN'), createProduct);
router.put('/:id', authenticate, requireRole('ADMIN'), updateProduct);
router.delete('/:id', authenticate, requireRole('ADMIN'), deleteProduct);

module.exports = router;
