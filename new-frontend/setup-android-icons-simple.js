import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Setting up Android icons from public/icon.png (Simple Version)...');

// Paths
const sourceIconPath = path.join(__dirname, 'public', 'icon.png');
const androidResPath = path.join(__dirname, 'android', 'app', 'src', 'main', 'res');

// Check if source icon exists
if (!fs.existsSync(sourceIconPath)) {
  console.error('Error: public/icon.png not found!');
  process.exit(1);
}

// Define icon directories
const iconDirs = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi'
];

// Define notification icon directories
const notificationIconDirs = [
  'drawable-mdpi',
  'drawable-hdpi',
  'drawable-xhdpi',
  'drawable-xxhdpi',
  'drawable-xxxhdpi'
];

// Create app icons
console.log('Copying app icons...');
iconDirs.forEach((folder) => {
  const targetDir = path.join(androidResPath, folder);
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  
  // Copy icon
  const targetPath = path.join(targetDir, 'ic_launcher.png');
  fs.copyFileSync(sourceIconPath, targetPath);
  console.log(`Copied ${folder}/ic_launcher.png`);
  
  // Also copy for round icon
  const roundTargetPath = path.join(targetDir, 'ic_launcher_round.png');
  fs.copyFileSync(sourceIconPath, roundTargetPath);
  console.log(`Copied ${folder}/ic_launcher_round.png`);
  
  // Copy for foreground icon
  const foregroundTargetPath = path.join(targetDir, 'ic_launcher_foreground.png');
  fs.copyFileSync(sourceIconPath, foregroundTargetPath);
  console.log(`Copied ${folder}/ic_launcher_foreground.png`);
});

// Copy notification icons (using the same icon)
console.log('Copying notification icons...');
notificationIconDirs.forEach((folder) => {
  const targetDir = path.join(androidResPath, folder);
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  
  // Copy notification icon
  const targetPath = path.join(targetDir, 'notification_icon.png');
  fs.copyFileSync(sourceIconPath, targetPath);
  console.log(`Copied ${folder}/notification_icon.png`);
});

// Create XML files for adaptive icons if they don't exist
console.log('Creating XML files for adaptive icons...');

// Create background color resource file
const backgroundColorPath = path.join(androidResPath, 'values', 'ic_launcher_background.xml');
if (!fs.existsSync(path.dirname(backgroundColorPath))) {
  fs.mkdirSync(path.dirname(backgroundColorPath), { recursive: true });
}
const backgroundColor = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#FFFFFF</color>
</resources>`;
fs.writeFileSync(backgroundColorPath, backgroundColor, 'utf8');
console.log('Created values/ic_launcher_background.xml');

// Create adaptive icon XML files
const adaptiveDirPath = path.join(androidResPath, 'mipmap-anydpi-v26');
if (!fs.existsSync(adaptiveDirPath)) {
  fs.mkdirSync(adaptiveDirPath, { recursive: true });
}

const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>`;

fs.writeFileSync(path.join(adaptiveDirPath, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
console.log('Created mipmap-anydpi-v26/ic_launcher.xml');

fs.writeFileSync(path.join(adaptiveDirPath, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');
console.log('Created mipmap-anydpi-v26/ic_launcher_round.xml');

// Update Android manifest to use the notification icon
console.log('Updating capacitor.config.ts...');
const capacitorConfigPath = path.join(__dirname, 'capacitor.config.ts');

try {
  let configContent = fs.readFileSync(capacitorConfigPath, 'utf8');
  
  // Check if plugins section exists
  if (configContent.includes('plugins:')) {
    // Check if LocalNotifications plugin is already configured
    if (!configContent.includes('LocalNotifications:')) {
      // Add LocalNotifications plugin configuration
      const pluginsSection = configContent.indexOf('plugins:');
      const pluginsSectionEnd = configContent.indexOf('}', pluginsSection);
      const indent = '    ';
      
      const notificationConfig = `${indent}LocalNotifications: {\n${indent}  smallIcon: "notification_icon",\n${indent}  iconColor: "#488AFF"\n${indent}},\n`;
      
      configContent = configContent.slice(0, pluginsSectionEnd) + notificationConfig + configContent.slice(pluginsSectionEnd);
    } else {
      // Update existing LocalNotifications configuration
      const localNotificationsSection = configContent.indexOf('LocalNotifications:');
      const sectionEnd = configContent.indexOf('},', localNotificationsSection);
      
      const startOfSection = configContent.slice(0, localNotificationsSection);
      const endOfSection = configContent.slice(sectionEnd + 2);
      
      const updatedSection = 'LocalNotifications: {\n    smallIcon: "notification_icon",\n    iconColor: "#488AFF"\n  },';
      
      configContent = startOfSection + updatedSection + endOfSection;
    }
    
    fs.writeFileSync(capacitorConfigPath, configContent, 'utf8');
    console.log('Updated capacitor.config.ts with notification icon configuration');
  } else {
    console.error('Error: Could not find plugins section in capacitor.config.ts');
  }
} catch (error) {
  console.error('Error updating capacitor.config.ts:', error.message);
}

console.log('\nAndroid icons setup complete!');
console.log('\nTo apply these changes, run:');
console.log('npm run cap:sync');
console.log('npm run cap:open:android'); 