import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../config';
import { authService } from '../services/api';

const AuthContext = createContext(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check if user is logged in (from AsyncStorage)
    const checkUser = async () => {
      try {
        console.log('Checking for stored user...');
        const storedUser = await AsyncStorage.getItem(STORAGE_KEYS.USER);
        if (storedUser) {
          console.log('Found stored user');
          setUser(JSON.parse(storedUser));
        } else {
          console.log('No stored user found');
        }
      } catch (err) {
        console.error('Error checking stored user:', err);
        await AsyncStorage.removeItem(STORAGE_KEYS.USER);
        await AsyncStorage.removeItem(STORAGE_KEYS.TOKEN);
      } finally {
        setLoading(false);
      }
    };
    
    checkUser();
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      console.log('Attempting login for:', email);
      
      const userData = await authService.login(email, password);
      console.log('Login successful, user data:', userData);
      
      // Save user data and token
      setUser(userData);
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
        await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, userData.token);
        console.log('User data saved to AsyncStorage');
      } catch (storageError) {
        console.error('Failed to save user data to AsyncStorage:', storageError);
      }
      
      return userData;
    } catch (err) {
      console.error('Login error:', err);
      const errorMessage = err.response?.data?.message || 'Failed to login. Please check your connection.';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    try {
      setLoading(true);
      setError(null);
      console.log('Attempting registration for:', email);
      
      const userData = await authService.register(name, email, password);
      console.log('Registration successful, user data:', userData);
      
      // Save user data and token
      setUser(userData);
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
        await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, userData.token);
        console.log('User data saved to AsyncStorage');
      } catch (storageError) {
        console.error('Failed to save user data to AsyncStorage:', storageError);
      }
      
      return userData;
    } catch (err) {
      console.error('Registration error:', err);
      const errorMessage = err.response?.data?.message || 'Failed to register. Please check your connection.';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      console.log('Logging out user');
      setUser(null);
      await AsyncStorage.removeItem(STORAGE_KEYS.USER);
      await AsyncStorage.removeItem(STORAGE_KEYS.TOKEN);
      console.log('User data cleared from AsyncStorage');
    } catch (err) {
      console.error('Error during logout:', err);
    }
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext; 