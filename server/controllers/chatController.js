import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

// Get all chats for a user
export const getUserChats = async (req, res) => {
    try {
        const userId = req.userId;
        const chats = await Chat.find({ userId: { $in: [userId] } })
            .populate('userId', '-password')
            .sort({ lastMessageAt: -1 });
        
        res.json({ success: true, chats });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get messages for a specific chat
export const getMessages = async (req, res) => {
    try {
        const { chatId } = req.params;
        const messages = await Message.find({ chatId })
            .populate('senderId', '-password')
            .sort({ createdAt: 1 });
        res.json({ success: true, messages });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Send a new message
export const sendMessage = async (req, res) => {
    try {
        const { chatId, text } = req.body;
        const senderId = req.userId;
        const imageFile = req.file;

        if (!chatId || (!text && !imageFile)) {
            return res.status(400).json({ 
                success: false, 
                message: "ChatId and either text or image are required" 
            });
        }

        // Determine message type
        let messageType = 'text';
        let imageUrl = null;
        
        if (imageFile && text) {
            messageType = 'mixed';
        } else if (imageFile) {
            messageType = 'image';
        }

        // Handle image upload if present
        if (imageFile) {
            // For now, we'll store the image as base64 in the database
            // In production, you'd want to upload to a cloud service like Cloudinary
            const base64Image = imageFile.buffer.toString('base64');
            const mimeType = imageFile.mimetype;
            imageUrl = `data:${mimeType};base64,${base64Image}`;
        }

        const newMessage = new Message({
            chatId,
            senderId,
            text: text || '',
            image: imageUrl,
            messageType,
        });

        await newMessage.save();

        // Update chat with last message
        const lastMessageText = text || (imageFile ? '📷 Image' : '');
        await Chat.findByIdAndUpdate(chatId, {
            lastMessage: lastMessageText,
            lastMessageAt: new Date(),
        });

        // Populate sender info for response
        const populatedMessage = await Message.findById(newMessage._id)
            .populate('senderId', '-password');

        res.json({ success: true, message: populatedMessage });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Ensure chat exists between two users
export const ensureChat = async (req, res) => {
    try {
        const { userId } = req.body;
        const currentUserId = req.userId;

        console.log('ensureChat called with:', { userId, currentUserId });

        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                message: "UserId is required" 
            });
        }

        if (userId === currentUserId) {
            return res.status(400).json({ 
                success: false, 
                message: "Cannot chat with yourself" 
            });
        }

        // Check if chat already exists - using $all with ObjectIds
        let chat = await Chat.findOne({
            userId: { $all: [currentUserId, userId] }
        });

        console.log('Existing chat found:', chat);

        if (!chat) {
            // Create new chat
            console.log('Creating new chat...');
            chat = await Chat.create({
                userId: [currentUserId, userId],
                lastMessage: "",
                lastMessageAt: new Date(),
            });
            console.log('New chat created:', chat);
        }

        // Populate user info
        const populatedChat = await Chat.findById(chat._id)
            .populate('userId', '-password');

        console.log('Populated chat:', populatedChat);

        res.json({ success: true, chat: populatedChat });
    } catch (error) {
        console.error('Error in ensureChat:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get chat media (images)
export const getChatMedia = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.userId;

        // Verify user is part of this chat
        const chat = await Chat.findOne({
            _id: chatId,
            userId: { $in: [userId] }
        });

        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found or access denied'
            });
        }

        // Get messages with images from this chat
        const messages = await Message.find({
            chatId: chatId,
            image: { $exists: true, $ne: null }
        })
        .select('image createdAt senderId')
        .populate('senderId', 'username')
        .sort({ createdAt: -1 });

        // Format media data
        const mediaFiles = messages.map(message => ({
            id: message._id,
            url: message.image,
            timestamp: message.createdAt,
            sender: {
                username: message.senderId.username,
                _id: message.senderId._id
            }
        }));

        res.json({
            success: true,
            data: {
                media: mediaFiles
            }
        });

    } catch (error) {
        console.error('Error getting chat media:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};
