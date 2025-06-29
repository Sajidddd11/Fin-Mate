# Backend Integration Guide

This document explains how the new frontend connects to the existing backend.

## Setup

1. Create a `.env` file in the `new-frontend` directory by copying `.env.example`:

```bash
cp .env.example .env
```

2. Update the API URL in the `.env` file to point to your backend:

```
VITE_API_BASE_URL=http://localhost:5000/api
```

## Running the Application

You can run both the frontend and backend together using:

```bash
npm run start:all
```

Or run them separately:

```bash
# Run just the frontend
npm run dev

# Run just the backend (from the backend directory)
cd ../backend && npm run dev
```

## Implemented Features

The following features are connected to the backend:

1. **Authentication**
   - Login
   - Registration
   - Token management

2. **Accounts**
   - List accounts
   - Create account
   - Update account
   - Delete account

3. **Transactions**
   - List transactions
   - Create transaction
   - Update transaction
   - Delete transaction

4. **Dashboard**
   - Overview (total balance, income, expenses)
   - Recent transactions
   - Account summary

## Mock Features

The following features use mock data as they are not yet implemented in the backend:

1. **Budgets**
2. **Goals**
3. **Analytics**

## Adding New Backend Endpoints

To implement the mock features with real data, you'll need to:

1. Add the corresponding endpoints to the backend
2. Update the API services in `src/services/api.js`
3. Enable the feature flags in the `.env` file

## Feature Flags

You can enable/disable certain features using the environment variables:

```
VITE_ENABLE_BUDGETS=true|false
VITE_ENABLE_GOALS=true|false
VITE_ENABLE_ANALYTICS=true|false
```

## Data Format

The frontend expects the following data formats:

### Accounts

```json
{
  "id": "uuid",
  "name": "Account Name",
  "type": "checking|savings|credit|investment",
  "balance": 1000.00,
  "is_bank_account": true|false,
  "bank_name": "Bank Name",
  "account_number": "xxxx1234",
  "card_number": "xxxx5678"
}
```

### Transactions

```json
{
  "id": "uuid",
  "type": "income|expense|transfer",
  "amount": 100.00,
  "description": "Transaction description",
  "category": "food",
  "date": "2023-01-01",
  "from_account_id": "uuid",
  "to_account_id": "uuid",
  "from_account": { "id": "uuid", "name": "Account Name" },
  "to_account": { "id": "uuid", "name": "Account Name" }
}
```

## Authentication Flow

1. User logs in via `/auth/login` or registers via `/auth/register`
2. Backend returns a JWT token
3. Frontend stores the token in localStorage
4. Token is included in subsequent API requests in the Authorization header 