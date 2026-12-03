import React, { createContext, useContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { signInWithCustomToken, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { FirebaseService } from '../services/FirebaseService';
import { auth, db } from '../config/firebase';

// Privacy remediation: login = phone number + PIN, verified by the dashboard
// (/api/mobile-login), which returns a Firebase custom token. Every Firestore
// request then carries request.auth (uid = users document id, claim role), so
// the database no longer has to be world-readable.
const DASHBOARD_API_URL = Constants.expoConfig?.extra?.dashboardApiUrl || 'https://mekongfish.info';

const AuthContext = createContext();


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [selectedFisher, setSelectedFisher] = useState(null); // สำหรับนักวิจัยเลือกชาวประมง
  const [loading, setLoading] = useState(true);

  // Load user from AsyncStorage on app start
  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('currentUser');
      // The Firebase session (persisted by initializeAuth) must still be valid;
      // a profile left over from the phone-only login of version 1.0.8 is discarded.
      await auth.authStateReady();
      if (storedUser && auth.currentUser && JSON.parse(storedUser).id === auth.currentUser.uid) {
        setUser(JSON.parse(storedUser));
      } else if (storedUser) {
        await AsyncStorage.multiRemove(['currentUser', 'selectedFisher']);
      }

      // โหลดข้อมูลชาวประมงที่เลือก (ถ้ามี)
      const storedFisher = await AsyncStorage.getItem('selectedFisher');
      if (storedFisher) {
        setSelectedFisher(JSON.parse(storedFisher));
      }
    } catch (error) {
      console.error('Error loading stored user:', error);
    } finally {
      setLoading(false);
    }
  };

  // Login with phone number + PIN (dashboard verifies, returns a custom token)
  const loginWithPhoneNumber = async (phoneNumber, pin) => {
    try {
      setLoading(true);
      let formattedPhone = String(phoneNumber || '').replace(/[-\s]/g, '');
      if (!formattedPhone.startsWith('0')) formattedPhone = '0' + formattedPhone;

      let res;
      try {
        res = await fetch(`${DASHBOARD_API_URL}/api/mobile-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: formattedPhone, pin: String(pin || '') }),
        });
      } catch (networkError) {
        setLoading(false);
        Alert.alert('เชื่อมต่อไม่ได้', 'ต้องต่ออินเทอร์เน็ตเพื่อเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง');
        return { success: false, error: 'network' };
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success || !body.token) {
        setLoading(false);
        Alert.alert('เข้าสู่ระบบไม่สำเร็จ', body.error || 'เบอร์โทรศัพท์หรือรหัส PIN ไม่ถูกต้อง');
        return { success: false, error: body.error || 'login failed' };
      }

      await signInWithCustomToken(auth, body.token);
      const userData = body.user;          // own profile only; no phone number
      setUser(userData);
      await AsyncStorage.setItem('currentUser', JSON.stringify(userData));
      setLoading(false);
      Alert.alert('เข้าสู่ระบบสำเร็จ', `ยินดีต้อนรับ ${userData.name || ''}`);
      return { success: true, user: userData };
    } catch (error) {
      setLoading(false);
      console.error('Error logging in:', error);
      Alert.alert('เกิดข้อผิดพลาด', 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
      return { success: false, error: 'Login failed' };
    }
  };

  // Sign out
  const signOut = async () => {
    try {
      await firebaseSignOut(auth).catch(() => {});
      setUser(null);
      setSelectedFisher(null);
      await AsyncStorage.removeItem('currentUser');
      await AsyncStorage.removeItem('selectedFisher');
      Alert.alert('ออกจากระบบสำเร็จ', 'ขอบคุณที่ใช้บริการ');
    } catch (error) {
      console.error('Error signing out:', error);
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถออกจากระบบได้');
    }
  };

  // เลือกชาวประมง (สำหรับนักวิจัย)
  const selectFisher = async (fisher) => {
    try {
      setSelectedFisher(fisher);
      if (fisher) {
        await AsyncStorage.setItem('selectedFisher', JSON.stringify(fisher));
      } else {
        await AsyncStorage.removeItem('selectedFisher');
      }
      return { success: true };
    } catch (error) {
      console.error('Error selecting fisher:', error);
      return { success: false, error: error.message };
    }
  };

  // ล้างการเลือกชาวประมง
  const clearSelectedFisher = async () => {
    try {
      setSelectedFisher(null);
      await AsyncStorage.removeItem('selectedFisher');
      return { success: true };
    } catch (error) {
      console.error('Error clearing selected fisher:', error);
      return { success: false, error: error.message };
    }
  };

  // Get user profile from Firebase
  const refreshUserProfile = async () => {
    if (!user?.id || !auth.currentUser) return;
    try {
      const snap = await getDoc(doc(db, 'users', user.id));
      if (!snap.exists()) return { success: false, error: 'User not found' };
      const d = snap.data();
      const updatedUser = {
        ...user,
        name: d.name || user.name,
        role: d.role || user.role,
        fisherCode: d.fisherCode || user.fisherCode || null,
        village: d.village || '',
        district: d.district || '',
        province: d.province || '',
      };
      setUser(updatedUser);
      await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));
      return { success: true };
    } catch (error) {
      console.error('Error refreshing user profile:', error);
      return { success: false, error: error.message };
    }
  };

  // Update user profile
  const updateUserProfile = async (updates) => {
    if (!user?.id) return { success: false, error: 'User not authenticated' };
    
    try {
      const result = await FirebaseService.updateUser(user.id, updates);
      
      if (result.success) {
        // Update local user data
        const updatedUser = {
          ...user,
          ...updates,
          updatedAt: new Date().toISOString()
        };
        
        setUser(updatedUser);
        await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));
        
        return { success: true };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error updating user profile:', error);
      return { success: false, error: error.message };
    }
  };

  const value = {
    user,
    selectedFisher,
    loading,
    loginWithPhoneNumber,
    signOut,
    selectFisher,
    clearSelectedFisher,
    refreshUserProfile,
    updateUserProfile,
    isAuthenticated: !!user && !!auth.currentUser,
    isResearcher: user?.role === 'researcher',
    isFisher: user?.role === 'fisher'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}