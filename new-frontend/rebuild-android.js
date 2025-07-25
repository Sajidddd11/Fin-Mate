import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔄 Starting Android rebuild process...');

// Function to execute commands and log output
function runCommand(command, description) {
  console.log(`\n🚀 ${description}...`);
  try {
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ ${description} completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ ${description} failed:`, error.message);
    return false;
  }
}

// Build the web app
if (!runCommand('npm run build', 'Building web app')) {
  process.exit(1);
}

// Set up Android icons
if (!runCommand('node setup-android-icons-simple.js', 'Setting up Android icons')) {
  console.log('⚠️ Icon setup failed, continuing with existing icons');
}

// Sync with Capacitor
if (!runCommand('npx cap sync android', 'Syncing with Capacitor')) {
  process.exit(1);
}

// Build Android app
console.log('\n🔨 Building Android app...');
try {
  // Change directory to android
  process.chdir('./android');
  
  // Run gradlew build
  if (!runCommand('./gradlew assembleDebug', 'Building Android APK')) {
    process.exit(1);
  }
  
  // Check if APK was built
  const apkPath = path.join('app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  if (fs.existsSync(apkPath)) {
    console.log(`\n✅ APK built successfully: ${apkPath}`);
    
    // Get APK size
    const stats = fs.statSync(apkPath);
    const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`📦 APK size: ${fileSizeInMB} MB`);
    
    // Copy APK to project root for easier access
    const destPath = path.join('..', 'finmate-debug.apk');
    fs.copyFileSync(apkPath, destPath);
    console.log(`📋 APK copied to: ${destPath}`);
    
    // Install APK if a device is connected
    console.log('\n📱 Checking for connected devices...');
    const devices = execSync('adb devices').toString();
    if (devices.split('\n').length > 2) {
      console.log('📱 Device found, installing APK...');
      if (runCommand('adb install -r app/build/outputs/apk/debug/app-debug.apk', 'Installing APK on device')) {
        console.log('\n🎉 App installed successfully on device!');
      }
    } else {
      console.log('❗ No devices connected. Connect a device and run: adb install -r app/build/outputs/apk/debug/app-debug.apk');
    }
  } else {
    console.error(`❌ APK not found at: ${apkPath}`);
    process.exit(1);
  }
  
  // Return to project root
  process.chdir('..');
  
} catch (error) {
  console.error('❌ Error building Android app:', error.message);
  process.exit(1);
}

console.log('\n✅ Android rebuild process completed'); 