import express from 'express';
import { registerVendor, getVendorProfile } from '../controllers/vendorController.js';
import { authenticateCognito } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', authenticateCognito, registerVendor);
router.get('/profile', authenticateCognito, getVendorProfile);

export default router; 