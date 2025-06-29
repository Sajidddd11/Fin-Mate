# Backend Integration Guide for Fin-Mate

This guide explains how to connect your existing backend with the Fin-Mate frontend application.

## 🚀 Quick Start

### 1. Environment Setup

1. Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

2. Update your backend API URL:

```env
VITE_API_BASE_URL=http://localhost:3001/api
```

### 2. Required Backend Endpoints

Your backend should implement these endpoints for full functionality:

#### Authentication

```
POST /api/auth/login
POST /api/auth/register
POST /api/auth/logout
POST /api/auth/refresh-token
GET  /api/auth/user-profile
PUT  /api/auth/user-profile
```

#### Dashboard

```
GET /api/dashboard/overview
GET /api/dashboard/recent-transactions
GET /api/dashboard/accounts-summary
```

#### Accounts

```
GET    /api/accounts
POST   /api/accounts
PUT    /api/accounts/:id
DELETE /api/accounts/:id
GET    /api/accounts/:id/balance
```

#### Transactions

```
GET    /api/transactions
POST   /api/transactions
PUT    /api/transactions/:id
DELETE /api/transactions/:id
POST   /api/transactions/import
GET    /api/transactions/export
```

#### Budgets

```
GET    /api/budgets
POST   /api/budgets
PUT    /api/budgets/:id
DELETE /api/budgets/:id
```

#### Goals

```
GET    /api/goals
POST   /api/goals
PUT    /api/goals/:id
DELETE /api/goals/:id
```

## 📡 API Response Formats

### Dashboard Overview Response

```json
{
  "totalBalance": 15420.5,
  "balanceChange": "+12.5%",
  "balanceChangeType": "positive",
  "monthlyIncome": 5200.0,
  "incomeChange": "+8.2%",
  "incomeChangeType": "positive",
  "monthlyExpenses": 3840.0,
  "expensesChange": "+15.3%",
  "expensesChangeType": "negative",
  "savingsRate": "26.2%",
  "savingsRateChange": "+2.1%",
  "savingsRateChangeType": "positive"
}
```

### Account Response

```json
{
  "id": "uuid",
  "name": "Checking Account",
  "type": "checking",
  "balance": {
    "current": 2580.75,
    "available": 2580.75
  },
  "institution": {
    "name": "Chase Bank"
  },
  "lastSyncAt": "2024-01-15T10:30:00Z",
  "isActive": true
}
```

### Transaction Response

```json
{
  "id": "uuid",
  "description": "Grocery Shopping",
  "amount": -125.5,
  "type": "expense",
  "category": {
    "primary": "Food & Dining",
    "secondary": "Groceries"
  },
  "date": "2024-01-15",
  "status": "completed",
  "accountId": "uuid"
}
```

## 🔐 Authentication Flow

### 1. Login Response

```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

### 2. Token Handling

The frontend automatically:

- Stores JWT token in localStorage
- Includes token in Authorization header: `Bearer <token>`
- Redirects to login on 401 responses
- Refreshes tokens when needed

## 🛠️ Backend Configuration

### CORS Setup

Your backend should allow these origins in development:

```javascript
// Express.js example
app.use(
  cors({
    origin: "http://localhost:5173", // Vite dev server
    credentials: true,
  }),
);
```

### Request/Response Headers

```javascript
// Required headers for API responses
res.setHeader("Content-Type", "application/json");
res.setHeader("Access-Control-Allow-Credentials", "true");
```

## 📝 Implementation Examples

### Express.js Route Example

```javascript
// Dashboard overview endpoint
app.get("/api/dashboard/overview", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Calculate overview data
    const overview = await calculateDashboardOverview(userId);

    res.json(overview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Middleware for JWT authentication
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ message: "Invalid token" });
    }
    req.user = user;
    next();
  });
}
```

### Transaction Creation Example

```javascript
app.post("/api/transactions", authenticateToken, async (req, res) => {
  try {
    const transaction = await Transaction.create({
      ...req.body,
      userId: req.user.id,
    });

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});
```

## 🔄 Real-time Updates (Optional)

### WebSocket Events

```javascript
// Socket.io events the frontend listens for
socket.emit("transaction:created", transactionData);
socket.emit("account:balance:changed", accountData);
socket.emit("budget:alert", budgetAlert);
```

## 🧪 Testing Your Integration

### 1. Test Authentication

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}'
```

### 2. Test Protected Endpoints

```bash
curl -X GET http://localhost:3001/api/dashboard/overview \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Frontend Integration Test

1. Update `.env.local` with your API URL
2. Start your backend server
3. Start the frontend: `npm run dev`
4. Check browser console for API calls

## 🚨 Error Handling

### Standard Error Response Format

```json
{
  "message": "Error description",
  "code": "ERROR_CODE",
  "details": {
    "field": "validation error details"
  }
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## 📊 Data Validation

### Transaction Schema Example

```javascript
const transactionSchema = {
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  type: { type: String, enum: ["income", "expense", "transfer"] },
  category: {
    primary: String,
    secondary: String,
  },
  date: { type: Date, required: true },
  accountId: { type: String, required: true },
};
```

## 🔧 Troubleshooting

### Common Issues

1. **CORS Errors**

   - Ensure your backend allows `http://localhost:5173`
   - Include credentials in CORS config

2. **Authentication Issues**

   - Check JWT token format
   - Verify token expiration
   - Ensure proper Authorization header

3. **API Response Format**

   - Frontend expects JSON responses
   - Check response structure matches examples

4. **Environment Variables**
   - Verify `VITE_API_BASE_URL` is correct
   - Restart dev server after changing env vars

### Debug Mode

Enable debug mode by setting:

```env
VITE_APP_ENVIRONMENT=development
```

## 📞 Support

If you need help integrating your backend:

1. Check the browser console for API errors
2. Verify your API endpoints match the required format
3. Test endpoints independently before frontend integration
4. Ensure proper CORS configuration

The frontend is designed to be backend-agnostic and should work with any REST API that implements the required endpoints and response formats.
