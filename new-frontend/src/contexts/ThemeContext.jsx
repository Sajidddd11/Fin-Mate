import React, { createContext, useContext, useEffect, useState } from "react";
import statusBarService from "@/services/statusBarService";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // Initialize with a function to avoid the theme flash on page load
  const [theme, setTheme] = useState(() => {
    // Try to get the theme from localStorage
    const savedTheme = localStorage.getItem("theme");
    
    if (savedTheme) {
      return savedTheme;
    }
    
    // If no theme in localStorage, check system preference
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    
    // Default to light theme
    return "light";
  });

  // Apply theme class to HTML element immediately on mount and when theme changes
  useEffect(() => {
    console.log('ThemeContext: Theme changed to:', theme);
    
    const root = window.document.documentElement;
    
    // Remove both classes first to ensure clean state
    root.classList.remove("light", "dark");
    
    // Add the current theme class
    root.classList.add(theme);
    
    // Save theme preference to localStorage
    localStorage.setItem("theme", theme);

    // Update status bar for Android
    console.log('ThemeContext: Updating status bar for theme:', theme);
    statusBarService.setStatusBarStyle(theme);
    
    // Retry status bar update after a short delay to ensure it's applied
    setTimeout(() => {
      console.log('ThemeContext: Retry - Updating status bar for theme:', theme);
      statusBarService.setStatusBarStyle(theme);
    }, 1000);
  }, [theme]);

  // Listen for system preference changes
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    
    const handleChange = () => {
      // Only change theme if user hasn't explicitly set a preference
      if (!localStorage.getItem("theme")) {
        setTheme(mediaQuery.matches ? "dark" : "light");
      }
    };
    
    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    } 
    // Safari < 14
    else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === "light" ? "dark" : "light";
      localStorage.setItem("theme", newTheme);
      return newTheme;
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}; 