import express from 'express';
import { getAllUsers, getUserById, updateOnlineStatus, searchUsers } from '../controllers/userController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all users (for chat list)
router.get('/', authenticateToken, getAllUsers);

// Search users (must come before /:userId route)
router.get('/search', authenticateToken, searchUsers);

// Update online status
router.put('/status', authenticateToken, updateOnlineStatus);

// Get user by ID (must come after /search route)
router.get('/:userId', authenticateToken, getUserById);

export default router;
