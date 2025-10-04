# 💬 Real-Time Chat Application

A full-stack real-time chat application with modern features including user authentication, real-time messaging, image sharing, online status, and more.

## 🌟 Features

- **🔐 Authentication**: JWT-based user authentication with protected routes
- **💬 Real-Time Chat**: Socket.IO powered real-time messaging
- **📸 Image Sharing**: Upload and share images with zoom functionality
- **👥 User Management**: Search users, online status, profile management
- **🎨 Modern UI**: Responsive design with Tailwind CSS
- **📱 Mobile Friendly**: Works on all device sizes

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- MongoDB
- npm or yarn

### Installation

1. **Clone the repository:**
```bash
git clone <your-repo-url>
cd Chat-realtime
```

2. **Install dependencies:**
```bash
# Backend
cd server
npm install

# Frontend
cd ../Chat-realtime
npm install
```

3. **Set up environment:**
Create `server/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your-secret-key
PORT=5000
```

4. **Start the application:**
```bash
# Terminal 1 - Backend
cd server
npm run server

# Terminal 2 - Frontend
cd Chat-realtime
npm run dev
```

5. **Access the app:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📁 Project Structure

```
Chat-realtime/
├── Chat-realtime/          # Frontend React app
│   ├── components/         # React components
│   ├── context/           # React contexts
│   ├── pages/             # Page components
│   ├── utils/             # Utility functions
│   └── assets/            # Static assets
├── server/                # Backend Node.js app
│   ├── controllers/       # Route controllers
│   ├── middleware/        # Custom middleware
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   └── utils/            # Server utilities
└── README.md              # This file
```

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Socket.IO Client** - Real-time communication
- **React Router** - Navigation

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **Multer** - File uploads

## 📱 Features Overview

### Authentication System
- User registration and login
- JWT token authentication
- Protected routes
- Auto-login on page refresh
- Secure logout

### Real-Time Chat
- Instant messaging with Socket.IO
- Message history persistence
- Typing indicators
- Online/offline status
- Message role detection

### Media Sharing
- Image upload and sharing
- Image preview and zoom
- Media gallery
- Multiple format support

### User Interface
- Responsive design
- Conditional rendering
- Loading states
- Error handling
- Modern UI components

## 🔧 API Documentation

### Authentication Endpoints
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/logout` - User logout

### Chat Endpoints
- `GET /api/chat/user` - Get user's chats
- `GET /api/chat/:chatId/messages` - Get chat messages
- `POST /api/chat/send` - Send message
- `POST /api/chat/ensure-chat` - Create/ensure chat
- `GET /api/chat/:chatId/media` - Get chat media

### User Endpoints
- `GET /api/users` - Get all users
- `GET /api/users/search` - Search users
- `GET /api/users/:userId` - Get specific user

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB Atlas
2. Configure environment variables
3. Deploy to Heroku, Railway, or Vercel

### Frontend Deployment
1. Build: `npm run build`
2. Deploy to Netlify, Vercel, or GitHub Pages

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🔮 Future Enhancements

- Group chat functionality
- File sharing (documents, videos)
- Message reactions and replies
- Push notifications
- Dark mode theme
- Message encryption
- Voice messages
- Video calls

## 🐛 Known Issues

- Duplicate schema index warnings (non-critical)
- Port conflicts if 5000 is in use

## 📞 Support

For support, email your-email@example.com or create an issue.

---

**Built with ❤️ using React, Node.js, and Socket.IO**
