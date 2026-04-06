import express from 'express';
import { getUserProfile, updatePassword } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/profile', protect, getUserProfile);
router.put('/change-password', protect, updatePassword);

export default router;
