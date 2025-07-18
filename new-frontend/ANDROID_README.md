# Fin-Mate Android App

This document provides instructions for building and running the Fin-Mate Android app using Capacitor.

## Prerequisites

Before you begin, make sure you have the following installed:

1. **Node.js** (v14 or later)
2. **npm** (v6 or later)
3. **Android Studio** (latest version)
4. **Android SDK** (API level 21+)
5. **Java Development Kit (JDK)** (version 11+)

## Setup Android Development Environment

1. **Install Android Studio**:
   - Download and install from [developer.android.com/studio](https://developer.android.com/studio)
   - During installation, make sure to select:
     - Android SDK
     - Android SDK Platform
     - Android Virtual Device (AVD)

2. **Configure Android SDK**:
   - Open Android Studio
   - Go to Tools > SDK Manager
   - Install Android SDK Platform 30 (or newer)
   - Install Android SDK Build-Tools 30.0.3 (or newer)

3. **Set Environment Variables**:
   - Set `ANDROID_HOME` to your Android SDK location
     - Windows: Usually `C:\Users\USERNAME\AppData\Local\Android\Sdk`
     - macOS: Usually `~/Library/Android/sdk`
     - Linux: Usually `~/Android/Sdk`
   - Add platform-tools to your PATH:
     - Windows: `%ANDROID_HOME%\platform-tools`
     - macOS/Linux: `$ANDROID_HOME/platform-tools`

## Building the Android App

### Automatic Build

Run the automated build script:

```bash
npm run build:android
```

This script will:
1. Build the web app
2. Add the Android platform (if not already added)
3. Sync the web code to Android
4. Open Android Studio

### Manual Build

If you prefer to build manually:

1. **Build the web app**:
   ```bash
   npm run build
   ```

2. **Add Android platform** (if not already added):
   ```bash
   npx cap add android
   ```

3. **Sync web code to Android**:
   ```bash
   npx cap sync android
   ```

4. **Open Android Studio**:
   ```bash
   npx cap open android
   ```

## Running the App

### On a Physical Device

1. Enable Developer Options and USB Debugging on your Android device
2. Connect your device to your computer via USB
3. In Android Studio, select your device from the dropdown menu
4. Click the "Run" button (green triangle)

### On an Emulator

1. In Android Studio, go to Tools > AVD Manager
2. Create a new Virtual Device if you don't have one
3. Select your virtual device from the dropdown menu
4. Click the "Run" button (green triangle)

## Troubleshooting

### Common Issues

1. **Gradle Sync Failed**:
   - Check your internet connection
   - Make sure you have the latest Android Studio and SDK tools
   - Try File > Invalidate Caches / Restart

2. **App crashes on startup**:
   - Check the logcat output in Android Studio for specific errors
   - Verify that all required permissions are properly configured

3. **White screen after splash**:
   - This is often a web content loading issue
   - Check for JavaScript errors in the Android Studio logcat

4. **Camera not working**:
   - Verify that camera permissions are properly configured
   - Check that the device has a camera

## Creating a Release Build

To create a release APK or App Bundle:

1. In Android Studio, go to Build > Generate Signed Bundle / APK
2. Choose APK or App Bundle based on your distribution needs
3. Create a new keystore or use an existing one
4. Fill in the required information
5. Choose release build variant
6. Click "Finish" to generate the release build

## Additional Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Android Developer Documentation](https://developer.android.com/docs) 