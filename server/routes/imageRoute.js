import express from 'express';
import { uploadImage, deleteProfileImage } from '../controllers/imageController.js';
import { authenticateToken } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Upload image route
router.post('/upload', authenticateToken, upload.single('image'), uploadImage);

// Delete image route
router.delete('/delete', authenticateToken, deleteProfileImage);

export default router;
