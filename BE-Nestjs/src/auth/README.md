# Authentication System

This authentication system provides JWT-based authentication with support for multiple OAuth providers.

## Features

- JWT token-based authentication
- Password hashing with bcrypt
- Support for multiple OAuth providers (LOCAL, GOOGLE, GITHUB, FACEBOOK, MICROSOFT)
- Protected routes with guards
- User profile management

## API Endpoints

### Authentication
- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login with email and password
- `GET /auth/profile` - Get current user profile (protected)
- `GET /auth/me` - Get current user details (protected)

### Users
- `GET /users` - Get all users (protected)
- `GET /users/me` - Get current user details (protected)
- `GET /users/:id` - Get user by ID (protected)
- `PATCH /users/:id` - Update user (protected)
- `DELETE /users/:id` - Delete user (protected)

## Usage

### Register a new user
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

### Access protected routes
```bash
curl -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Environment Variables

Add to your `.env` file:
```
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
```




