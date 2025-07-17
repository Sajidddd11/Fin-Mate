import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Setting up SMS Receiver plugin...');

// Path to the plugin
const pluginPath = path.join(__dirname, 'android', 'capacitor-sms-receiver');

// Check if the plugin directory exists
if (!fs.existsSync(pluginPath)) {
  console.error('Plugin directory not found:', pluginPath);
  process.exit(1);
}

try {
  // Install plugin dependencies
  console.log('Installing plugin dependencies...');
  execSync('npm install', { cwd: pluginPath, stdio: 'inherit' });

  // Link the plugin to the main project
  console.log('Linking plugin to main project...');
  execSync('npm link', { cwd: pluginPath, stdio: 'inherit' });
  execSync('npm link capacitor-sms-receiver', { cwd: __dirname, stdio: 'inherit' });

  // Sync Capacitor
  console.log('Syncing Capacitor...');
  execSync('npx cap sync android', { cwd: __dirname, stdio: 'inherit' });

  console.log('Plugin setup complete!');
} catch (error) {
  console.error('Error setting up plugin:', error);
  process.exit(1);
} 