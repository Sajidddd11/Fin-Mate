# Fin-Mate Frontend

A modern, responsive frontend for the Fin-Mate personal finance management system.

## Features

- User authentication
- Account management
- Transaction tracking
- Financial dashboard
- Responsive design for mobile and desktop

## Tech Stack

- React 18
- Vite
- TailwindCSS
- shadcn/ui components
- React Query for data fetching
- React Router for navigation

## Setup

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file:

```bash
cp .env.example .env
```

4. Update the API URL in the `.env` file to point to your backend:

```
VITE_API_BASE_URL=http://localhost:5000/api
```

## Development

Run the development server:

```bash
npm run dev
```

Run both frontend and backend together:

```bash
npm run start:all
```

## Backend Integration

This frontend connects to the existing Fin-Mate backend. For detailed information about the integration, see [BACKEND_INTEGRATION_GUIDE.md](./BACKEND_INTEGRATION_GUIDE.md).

## Building for Production

Build the project:

```bash
npm run build
```

Preview the build:

```bash
npm run preview
```

## Feature Flags

You can enable/disable certain features using the environment variables:

```
VITE_ENABLE_BUDGETS=true|false
VITE_ENABLE_GOALS=true|false
VITE_ENABLE_ANALYTICS=true|false
``` 