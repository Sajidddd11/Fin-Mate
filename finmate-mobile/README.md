# FinMate Mobile App

A React Native mobile application for personal finance management built with Expo.

## Features

- User authentication
- Account management
- Transaction tracking
- Financial dashboard
- Bank SMS integration

## Setup Instructions

1. Install dependencies:
   ```
   npm install
   ```

2. Create a `.env` file in the root directory with the following variable:
   ```
   EXPO_PUBLIC_API_URL=http://your-api-url:5000/api
   ```

3. Start the development server:
   ```
   npm start
   ```

4. Use Expo Go app on your mobile device to scan the QR code, or press 'a' to open in an Android emulator or 'i' for iOS simulator.

## Environment Configuration

The app uses environment variables to manage configuration across different environments:

- `EXPO_PUBLIC_API_URL`: The base URL for the API server

All environment variables are centralized in the `src/config/index.js` file, which uses utility functions from `src/utils/env.js` to safely access them.

To change the API URL, you only need to update the `.env` file, and the changes will be applied throughout the application.

## Project Structure

- `src/components/` - Reusable UI components
- `src/contexts/` - React context providers
- `src/pages/` - Screen components
- `src/services/` - API services
- `src/config/` - Configuration settings
- `src/utils/` - Utility functions

## Dependencies

- React Native
- Expo
- React Navigation
- React Native Paper
- Formik & Yup
- Axios

## Building for Production

When building for production, make sure to set the correct environment variables:

```bash
# For Android
eas build --platform android --profile production

# For iOS
eas build --platform ios --profile production
```

## Developer

Developed by Sajid Shahriar Islam