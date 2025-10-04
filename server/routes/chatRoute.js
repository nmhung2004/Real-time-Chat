import express from "express";
import { getUserChats, getMessages, sendMessage, ensureChat, getChatMedia } from "../controllers/chatController.js";
import { authenticateToken } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Get all chats for the authenticated user
router.get('/user', getUserChats);

// Get messages for a specific chat
router.get('/:chatId/messages', getMessages);

// Send a message (with image upload support)
router.post('/send', upload.single('image'), sendMessage);

// Ensure chat exists between users
router.post('/ensure-chat', ensureChat);

// Get chat media (images)
router.get('/:chatId/media', getChatMedia);

export default router;