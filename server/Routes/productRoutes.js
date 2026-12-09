const express = require('express');
const router = express.Router();
const productController = require('../Controllers/productController');
const AdminAuth = require('../middleware/adminAuth');
const multer = require('multer');


const storage = multer.memoryStorage();

// Multer instance — cap size and restrict to images
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5MB
  fileFilter: (_req, file, cb) =>
    cb(null, /^image\/(jpe?g|png|webp|gif)$/.test(file.mimetype)),
});


// ✅ Create product (admin only)
router.post('/create', AdminAuth, upload.single('prodImage'), productController.createProduct);

// ✅ Get all products
router.get('/getall', productController.getAllProducts);
// ✅ Get product by ID
router.get('/get/:id', productController.getProductById);
// ✅ Update product (admin only)
router.put('/update/:id', AdminAuth, upload.single('prodImage'), productController.updateProduct);
// ✅ Delete product (admin only)
router.delete('/delete/:id', AdminAuth, productController.deleteProduct);
// ✅ Get featured products
router.get('/featured', productController.getFeaturedProducts);
module.exports = router;
