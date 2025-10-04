# Chat Realtime Backend

## Environment Variables

Create a `.env` file in the server directory with the following variables:

```
# Database
MONGODB_URI=mongodb://localhost:27017

# JWT Secret (change this to a secure random string in production)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Port
PORT=5000
```

## API Endpoints

### Authentication Routes

- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (requires authentication)
- `POST /api/auth/logout` - Logout user (requires authentication)

### Request/Response Examples

#### Signup
```json
POST /api/auth/signup
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Login
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Response Format
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user_id",
      "username": "johndoe",
      "email": "john@example.com",
      "avatar": "",
      "isOnline": true
    },
    "token": "jwt_token_here"
  }
}
```

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file with the variables above

3. Start the server:
```bash
npm run server
```

## MVC Structure

- **Models**: `models/User.js` - User schema and methods
- **Controllers**: `controllers/authController.js` - Authentication logic
- **Routes**: `routes/authRoute.js` - API endpoints
- **Middleware**: `middleware/auth.js` - JWT authentication middleware
