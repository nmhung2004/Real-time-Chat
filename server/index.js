import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './config/db.js';
import authRoute from './routes/authRoute.js';
import profileRoute from './routes/profileRoute.js';
import imageRoute from './routes/imageRoute.js';
import userRoute from './routes/userRoute.js';
import chatRoute from './routes/chatRoute.js';
import { authenticateToken } from './middleware/auth.js';
import jwt from 'jsonwebtoken';
import User from './models/User.js';

const app = express();
const server = createServer(app);

// Socket.IO setup with CORS
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", // Vite default port
        methods: ["GET", "POST"],
        credentials: true
    }
});

//connect to database
await connectDB()

//Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

//Routes
app.get('/', (req, res) => {
    res.send('API is running...');
});

// Add logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

app.use('/api/auth', authRoute);
app.use('/api/profile', profileRoute);
app.use('/api/image', imageRoute);
app.use('/api/users', userRoute);
app.use('/api/chat', chatRoute);

// Socket.IO authentication middleware
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const user = await User.findById(decoded.userId);
        
        if (!user) {
            return next(new Error('User not found'));
        }

        socket.userId = user._id.toString();
        socket.user = user;
        next();
    } catch (error) {
        next(new Error('Authentication error'));
    }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`User ${socket.user.username} connected with socket ${socket.id}`);

    // Join user to their personal room
    socket.join(socket.userId);

    // Update user online status and notify all users
    User.findByIdAndUpdate(socket.userId, { isOnline: true, lastSeen: null }, { new: true })
        .then(updatedUser => {
            // Emit user connected event to all users
            io.emit('user-connected', {
                userId: socket.userId,
                username: socket.user.username,
                isOnline: true
            });
            
            // Emit online status update
            io.emit('user-online-status', {
                userId: socket.userId,
                isOnline: true,
                lastSeen: null
            });
        })
        .catch(error => {
            console.error('Error updating user online status:', error);
        });

    // Handle joining a chat room
    socket.on('join-chat', (chatId) => {
        socket.join(chatId);
        console.log(`User ${socket.user.username} joined chat ${chatId}`);
    });

    // Handle leaving a chat room
    socket.on('leave-chat', (chatId) => {
        socket.leave(chatId);
        console.log(`User ${socket.user.username} left chat ${chatId}`);
    });

    // Handle sending messages
    socket.on('send-message', async (data) => {
        try {
            const { chatId, text, image } = data;
            
            // Emit message to all users in the chat room
            io.to(chatId).emit('receive-message', {
                chatId,
                text,
                image,
                senderId: socket.userId,
                sender: {
                    _id: socket.user._id,
                    username: socket.user.username,
                    avatar: socket.user.avatar,
                    fullName: socket.user.profile?.fullName || socket.user.username
                },
                timestamp: new Date()
            });

            console.log(`Message sent in chat ${chatId} by ${socket.user.username}`);
        } catch (error) {
            console.error('Error sending message:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    // Handle user typing
    socket.on('typing', (data) => {
        socket.to(data.chatId).emit('user-typing', {
            userId: socket.userId,
            username: socket.user.username,
            isTyping: data.isTyping
        });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        console.log(`User ${socket.user.username} disconnected`);
        
        // Update user offline status and notify all users
        User.findByIdAndUpdate(socket.userId, { 
            isOnline: false, 
            lastSeen: new Date() 
        }, { new: true })
        .then(updatedUser => {
            // Emit user disconnected event to all users
            io.emit('user-disconnected', {
                userId: socket.userId,
                username: socket.user.username,
                isOnline: false,
                lastSeen: new Date()
            });
            
            // Emit online status update
            io.emit('user-online-status', {
                userId: socket.userId,
                isOnline: false,
                lastSeen: new Date()
            });
        })
        .catch(error => {
            console.error('Error updating user offline status:', error);
        });
    });
});

//Port listening
const PORT = process.env.PORT || 5000

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});