import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from '@capacitor/core';
import App from "./App.jsx";
import "./index.css";

// Initialize app
const initApp = () => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
};

// Check if running in Capacitor environment
if (Capacitor.isNativePlatform()) {
  // Wait for device ready event when running on native
  document.addEventListener('deviceready', initApp, false);
} else {
  // Web environment - initialize immediately
  initApp();
}
