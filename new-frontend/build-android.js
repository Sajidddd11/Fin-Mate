import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

// Helper function to log steps
const logStep = (step, message) => {
  console.log(`${colors.bright}${colors.blue}[${step}]${colors.reset} ${message}`);
};

// Helper function to log success
const logSuccess = (message) => {
  console.log(`${colors.bright}${colors.green}✓ ${message}${colors.reset}`);
};

// Helper function to log warnings
const logWarning = (message) => {
  console.log(`${colors.bright}${colors.yellow}⚠ ${message}${colors.reset}`);
};

// Helper function to execute commands
const execute = (command) => {
  try {
    execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    console.error(`Error executing command: ${command}`);
    console.error(error);
    return false;
  }
};

// Main build function
async function buildAndroid() {
  console.log(`\n${colors.bright}${colors.magenta}===== Building Fin-Mate Android App =====${colors.reset}\n`);
  
  // Step 1: Build the web app
  logStep(1, 'Building the web app...');
  if (!execute('npm run build')) {
    return;
  }
  logSuccess('Web app built successfully');
  
  // Step 2: Check if Android platform is already added
  const androidDirExists = fs.existsSync(path.join(__dirname, 'android'));
  
  if (!androidDirExists) {
    // Step 2a: Add Android platform
    logStep(2, 'Adding Android platform...');
    if (!execute('npx cap add android')) {
      return;
    }
    logSuccess('Android platform added successfully');
  } else {
    logWarning('Android platform already exists, skipping add step');
  }
  
  // Step 3: Set up app and notification icons
  logStep(3, 'Setting up Android icons...');
  if (!execute('node setup-android-icons-simple.js')) {
    logWarning('Icon setup failed, continuing with default icons');
  } else {
    logSuccess('Android icons set up successfully');
  }
  
  // Step 4: Sync web code to Android
  logStep(4, 'Syncing web code to Android...');
  if (!execute('npx cap sync android')) {
    return;
  }
  logSuccess('Web code synced to Android successfully');
  
  // Step 5: Update Android app name and package
  logStep(5, 'Updating Android app configuration...');
  
  // Step 6: Open Android Studio
  logStep(6, 'Opening Android Studio...');
  logWarning('If Android Studio doesn\'t open automatically, open it manually and open the "android" folder in this project');
  execute('npx cap open android');
  
  console.log(`\n${colors.bright}${colors.magenta}===== Build Process Complete =====${colors.reset}\n`);
  console.log(`${colors.cyan}Next steps:${colors.reset}`);
  console.log(`1. In Android Studio, wait for Gradle sync to complete`);
  console.log(`2. Connect your device or start an emulator`);
  console.log(`3. Click the "Run" button (green triangle) to build and run the app`);
  console.log(`4. For production release, use "Build > Generate Signed Bundle / APK"`);
}

// Run the build process
buildAndroid().catch(console.error); 