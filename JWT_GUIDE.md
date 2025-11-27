# JWT Authentication Guide

## Overview
Your API now uses JWT (JSON Web Tokens) for authentication. Tokens are issued during login/signup and must be sent with subsequent requests to protected endpoints.

---

## 🔑 How to Use JWT Tokens

### 1. **Login & Get Token**
Send a POST request to `/api/login`:

```bash
POST /api/login
Content-Type: application/json

{
  "email": "garcia.nancy@masterapplabs.com",
  "password": "Innv0@t10n",
  "clientKey": "users1key"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1001,
    "FirstName": "Nancy",
    "LastName": "Garcia",
    "Email": "garcia.nancy@masterapplabs.com",
    "client_key": "users1key",
    ...
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "message": "Login successful"
}
```

### 2. **Send Token in Protected Routes**
For any protected endpoint, include the token in the `Authorization` header:

```bash
GET /api/users/users1key
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Or without the "Bearer " prefix:
```bash
GET /api/users/users1key
Authorization: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. **Token Verification**
If the token is valid, the request proceeds. If invalid or expired:

```json
{
  "success": false,
  "error": "Invalid or expired token"
}
```

---

## 📍 Protected Endpoints

These endpoints now require a valid JWT token:

- ✅ `GET /api/users` - Get all users
- ✅ `GET /api/users/:clientKey` - Get users by client key

### Example with cURL:
```bash
curl -X GET http://localhost:5050/api/users/users1key \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🛡️ Public Endpoints (No Token Required)

These endpoints remain public:

- ✅ `POST /api/login` - Login to get token
- ✅ `POST /api/signup` - Register new user
- ✅ `GET /api/client-master` - Get all clients
- ✅ `GET /api/check-email/:email` - Check if email exists
- ✅ `GET /api/health` - Health check

---

## ⏱️ Token Configuration

**Token Expiration:** 24 hours (configured in `.env`)
- `JWT_EXPIRATION=24h`

**Secret Key:** Store securely in `.env`
- `JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_12345`

⚠️ **IMPORTANT:** Change the JWT secret in production!

---

## 💻 Frontend Integration Example (React)

### Store Token After Login:
```javascript
const response = await fetch('http://localhost:5050/api/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password',
    clientKey: 'users1key'
  })
});

const data = await response.json();
if (data.success) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}
```

### Use Token in Protected Requests:
```javascript
const token = localStorage.getItem('token');

const response = await fetch('http://localhost:5050/api/users/users1key', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
```

### Handle Token Expiration:
```javascript
if (!response.ok && response.status === 401) {
  // Token expired or invalid - redirect to login
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}
```

---

## 🧪 Testing with Postman

1. **Login** to get token:
   - Method: POST
   - URL: `http://localhost:5050/api/login`
   - Body (JSON):
     ```json
     {
       "email": "garcia.nancy@masterapplabs.com",
       "password": "Innv0@t10n",
       "clientKey": "users1key"
     }
     ```

2. **Copy the token** from response

3. **Use in next request**:
   - Method: GET
   - URL: `http://localhost:5050/api/users/users1key`
   - Headers Tab:
     - Key: `Authorization`
     - Value: `Bearer PASTE_YOUR_TOKEN_HERE`

---

## ✅ Summary

- ✨ Tokens issued on login/signup
- 🔐 Token validates user identity
- ⏰ Tokens expire after 24 hours
- 🚀 Easy to integrate with frontend
- 📱 Works with React, Vue, Angular, etc.

All changes have been made correctly! Your API is now JWT-protected! 🎉