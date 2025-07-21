const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🔄 SMS Background Processing Test Script');

// Function to execute commands and log output
function runCommand(command, description) {
  console.log(`\n🚀 ${description}...`);
  try {
    const output = execSync(command, { encoding: 'utf-8' });
    console.log(`✅ ${description} completed successfully`);
    return output;
  } catch (error) {
    console.error(`❌ ${description} failed:`, error.message);
    return null;
  }
}

// Function to ask a question
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

// Main test function
async function runTest() {
  try {
    console.log('\n📱 Checking for connected devices...');
    const devices = runCommand('adb devices', 'Checking for connected devices');
    
    if (!devices || !devices.includes('device')) {
      console.error('❌ No devices connected. Please connect a device and try again.');
      return;
    }
    
    console.log('\n✅ Device found');
    
    // Build the app
    const buildApp = await askQuestion('\n🔄 Do you want to rebuild the app? (y/n): ');
    if (buildApp.toLowerCase() === 'y') {
      console.log('\n🔨 Building the app...');
      
      runCommand('npm run build', 'Building web app');
      runCommand('npx cap sync android', 'Syncing with Capacitor');
      
      // Change directory to android
      process.chdir('./android');
      
      // Run gradlew build
      runCommand('./gradlew assembleDebug', 'Building Android APK');
      
      // Check if APK was built
      const apkPath = path.join('app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
      if (fs.existsSync(apkPath)) {
        console.log(`\n✅ APK built successfully: ${apkPath}`);
        
        // Install APK
        runCommand('adb install -r app/build/outputs/apk/debug/app-debug.apk', 'Installing APK on device');
      }
      
      // Return to project root
      process.chdir('..');
    }
    
    // Test SMS processing
    console.log('\n📲 SMS Background Processing Test');
    console.log('\n📋 Test Steps:');
    console.log('1. Make sure you\'re logged in to the app');
    console.log('2. Configure bank senders in Settings > Bank SMS Settings');
    console.log('3. Force close the app (swipe away from recent apps)');
    console.log('4. Send a test SMS from a bank number');
    
    await askQuestion('\n⏸ Press Enter when you\'re ready to check the logs...');
    
    // Clear logcat
    runCommand('adb logcat -c', 'Clearing logcat');
    
    console.log('\n🔍 Monitoring logs for SMS processing...');
    console.log('(Press Ctrl+C to stop monitoring)');
    
    // Monitor logs
    execSync('adb logcat SmsBroadcastReceiver:D SmsProcessingService:D SmsReceiverPlugin:D *:S', { 
      stdio: 'inherit' 
    });
    
  } catch (error) {
    console.error('❌ Error running test:', error);
  } finally {
    rl.close();
  }
}

// Run the test
runTest(); 