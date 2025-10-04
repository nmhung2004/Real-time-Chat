import express from 'express';
import { getProfile, updateProfile, deleteProfile, getPublicProfiles } from '../controllers/profileController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Protected routes (authentication required)
router.get('/', authenticateToken, getProfile);
router.put('/', authenticateToken, updateProfile);
router.delete('/', authenticateToken, deleteProfile);

// Public routes (no authentication required)
router.get('/public', getPublicProfiles);

export default router;
