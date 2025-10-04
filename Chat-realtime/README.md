# 💬 Real-Time Chat Application

A full-stack real-time chat application built with React, Node.js, Express, MongoDB, and Socket.IO. Features include user authentication, real-time messaging, image sharing, online status, and more.

## ✨ Features

### 🔐 **Authentication System**
- User registration and login
- JWT-based authentication
- Protected routes
- Auto-login on page refresh
- Secure logout with server-side status update

### 💬 **Real-Time Chat**
- Real-time messaging with Socket.IO
- Message history persistence
- Typing indicators
- Online/offline status
- Message role discrimination (sender/receiver)

### 📸 **Media Sharing**
- Image upload and sharing
- Image preview before sending
- Image zoom functionality
- Media gallery in chat info
- Support for multiple image formats (PNG, JPG, JPEG, GIF, WebP)

### 👥 **User Management**
- User search functionality
- Real-time online status updates
- User profile information
- Online users sorted to top of list

### 🎨 **User Interface**
- Responsive design with Tailwind CSS
- Clean, modern interface
- Conditional rendering based on user selection
- Image zoom modal with keyboard support
- Loading states and error handling

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB
- npm or yarn

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd Chat-realtime
```

2. **Install backend dependencies:**
```bash
cd server
npm install
```

3. **Install frontend dependencies:**
```bash
cd ../Chat-realtime
npm install
```

4. **Set up environment variables:**
Create a `.env` file in the `server` directory:
```env
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your-jwt-secret-key
PORT=5000
```

5. **Start MongoDB:**
Make sure MongoDB is running on your system.

### Running the Application

1. **Start the backend server:**
```bash
cd server
npm run server
```

2. **Start the frontend (in a new terminal):**
```bash
cd Chat-realtime
npm run dev
```

3. **Access the application:**
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`

## 📁 Project Structure

```
Chat-realtime/
├── components/
│   ├── ChatBox/           # Main chat interface
│   ├── ChatInfo/          # User info and media gallery
│   ├── ChatList/          # User list with search
│   └── ProtectedRoute.jsx # Route protection
├── context/
│   ├── AuthContext.jsx    # Authentication context
│   └── SocketContext.jsx  # Socket.IO context
├── pages/
│   ├── ChatRoom.jsx       # Main chat room page
│   ├── Login.jsx          # Login/Signup page
│   └── Profile.jsx        # User profile page
├── utils/
│   ├── APIRoutes.js       # API endpoint configuration
│   ├── authUtils.js       # Authentication utilities
│   └── requestLimiter.js  # API request limiting
└── assets/                # Static assets

server/
├── controllers/           # Business logic
├── middleware/           # Authentication & upload middleware
├── models/              # Database models
├── routes/              # API routes
└── utils/               # Server utilities
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User authentication
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/logout` - User logout

### Users
- `GET /api/users` - Get all users
- `GET /api/users/search` - Search users
- `GET /api/users/:userId` - Get specific user

### Chat
- `GET /api/chat/user` - Get user's chats
- `GET /api/chat/:chatId/messages` - Get chat messages
- `POST /api/chat/send` - Send message (with image support)
- `POST /api/chat/ensure-chat` - Create/ensure chat exists
- `GET /api/chat/:chatId/media` - Get chat media files

## 🎯 Key Features Explained

### Real-Time Messaging
- Uses Socket.IO for real-time communication
- Messages are stored in MongoDB for persistence
- Real-time typing indicators
- Automatic message role detection (sender/receiver)

### Image Sharing
- Multer middleware for file uploads
- Base64 encoding for image storage
- Image preview before sending
- Click-to-zoom functionality
- Media gallery in chat info

### Online Status
- Real-time online/offline status updates
- Users sorted by online status
- Connection status indicators
- Automatic status updates on connect/disconnect

### Search Functionality
- Real-time user search
- Debounced search input
- Search results with user information
- Loading states and error handling

## 🛠️ Technologies Used

### Frontend
- React 18
- Vite
- Tailwind CSS
- Socket.IO Client
- React Router

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Socket.IO
- JWT Authentication
- Multer (file uploads)

## 📱 Usage

1. **Sign up/Login**: Create an account or login with existing credentials
2. **Select a user**: Click on any user from the list to start chatting
3. **Send messages**: Type and send text messages or upload images
4. **View media**: Check the media gallery in the chat info panel
5. **Search users**: Use the search bar to find specific users
6. **Logout**: Use the logout button in the chat info panel

## 🔒 Security Features

- JWT token authentication
- Protected API routes
- Input validation and sanitization
- File upload restrictions (image types only)
- Request rate limiting
- Secure logout with server-side status update

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB Atlas or local MongoDB
2. Configure environment variables
3. Deploy to platforms like Heroku, Railway, or Vercel

### Frontend Deployment
1. Build the project: `npm run build`
2. Deploy to platforms like Netlify, Vercel, or GitHub Pages

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🐛 Known Issues

- Duplicate schema index warnings (Mongoose) - non-critical
- Port conflicts may occur if port 5000 is in use

## 🔮 Future Enhancements

- Group chat functionality
- File sharing (documents, videos)
- Message reactions and replies
- Push notifications
- Dark mode theme
- Message encryption
- Voice messages
- Video calls integration

---

**Built with ❤️ using React, Node.js, and Socket.IO**