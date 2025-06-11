# Finmate Backend

Express.js backend for the Finmate personal finance management application.

## Setup

1. Install dependencies:
```
npm install
```

2. Set up environment variables:
```
cp .env.example .env
```

3. Update the `.env` file with your Supabase credentials and JWT secret.

4. Run the development server:
```
npm run dev
```

## Available Scripts

- `npm run dev` - Run development server with nodemon
- `npm start` - Run server without auto-restart

## Developer

Developed by Sajid Shahriar Islam 

## API Documentation

The API provides endpoints for:

- User authentication (register, login)
- Account management (create, read, update, delete)
- Transaction management (create, read, delete)

## Postman Collection

A Postman collection is included for easy API testing:

1. Import `Finmate.postman_collection.json` into Postman
2. Import `Finmate.postman_environment.json` as an environment
3. Select the "Finmate Local" environment
4. Use the collection to test the API endpoints

### Using the Collection

1. First, use the Register or Login request to get an authentication token
2. The token will be automatically set in the environment variables
3. Create accounts and then use them for transactions
4. The collection includes examples for all API endpoints

## Database Schema

The database includes tables for:

- Users
- Accounts
- Transactions

Row-level security policies are implemented to ensure data isolation between users. 