import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Site, Labor, Attendance, Transaction, AttendanceStatus } from '../types';
import { StorageService, calculatePay } from '../services/storage';
import { auth, onAuthStateChanged, firebaseSignOut } from '../services/firebase';

export interface UserSession {
  uid: string;
  displayName: string | null;
  email: string | null;
  phone?: string | null;
  role?: string | null;
  companyName?: string | null;
  photoURL?: string | null;
  avatarBg?: string | null;
  isGuest?: boolean;
}

interface AppContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isGuestUser: boolean;
  sites: Site[];
  labors: Labor[];
  attendance: Attendance[];
  transactions: Transaction[];
  selectedDate: string; // YYYY-MM-DD
  isLoading: boolean;
  setUserSession: (user: UserSession | null) => Promise<void>;
  updateProfile: (updatedFields: Partial<UserSession>) => Promise<void>;
  linkGoogleAccount: (googleUser: Omit<UserSession, 'isGuest'>) => Promise<void>;
  logout: () => Promise<void>;
  setSelectedDate: (date: string) => void;
  addOrUpdateSite: (site: Omit<Site, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  deleteSite: (id: string) => Promise<void>;
  addOrUpdateLabor: (labor: Omit<Labor, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  deleteLabor: (id: string) => Promise<void>;
  updateAttendance: (
    laborId: string,
    siteId: string,
    status: AttendanceStatus,
    overtimeHours: number,
    laborSalary: number,
    laborOtRate: number
  ) => Promise<void>;
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  resetData: () => Promise<void>;
}

const AUTH_STORAGE_KEY = '@super_labour_user_session';
const LOGGED_OUT_STORAGE_KEY = '@super_labour_logged_out';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<UserSession | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [labors, setLabors] = useState<Labor[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize auth session
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const isLoggedOut = await AsyncStorage.getItem(LOGGED_OUT_STORAGE_KEY);
        if (isLoggedOut === 'true') {
          if (isMounted) setUserState(null);
          return;
        }
        const storedUser = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        if (storedUser && isMounted) {
          setUserState(JSON.parse(storedUser));
        }
      } catch (e) {
        console.error('Failed to load user session', e);
      }
    };
    initAuth();

    // Firebase Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) return;

      const isLoggedOut = await AsyncStorage.getItem(LOGGED_OUT_STORAGE_KEY);
      if (isLoggedOut === 'true') {
        setUserState(null);
        return;
      }

      if (firebaseUser) {
        setUserState((prev) => {
          const userObj: UserSession = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || prev?.displayName || 'Supervisor',
            email: firebaseUser.email || prev?.email || 'supervisor@superlabour.com',
            photoURL: firebaseUser.photoURL || prev?.photoURL || null,
            phone: prev?.phone || null,
            role: prev?.role || 'Site Supervisor',
            companyName: prev?.companyName || null,
            avatarBg: prev?.avatarBg || '#0284C7',
            isGuest: firebaseUser.isAnonymous ? (prev?.isGuest ?? false) : false,
          };
          AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userObj)).catch((err) =>
            console.error('Failed to persist firebase auth state', err)
          );
          return userObj;
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const setUserSession = async (newUser: UserSession | null) => {
    setUserState(newUser);
    if (newUser) {
      await AsyncStorage.removeItem(LOGGED_OUT_STORAGE_KEY);
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    } else {
      await AsyncStorage.setItem(LOGGED_OUT_STORAGE_KEY, 'true');
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const updateProfile = async (updatedFields: Partial<UserSession>) => {
    setUserState((prev) => {
      const base = prev || {
        uid: 'user-guest-id',
        displayName: 'Guest Supervisor',
        email: 'guest@superlabour.local',
        isGuest: true,
      };
      const updated: UserSession = { ...base, ...updatedFields };
      AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated)).catch((err) =>
        console.error('Failed to persist profile', err)
      );
      return updated;
    });
  };

  const linkGoogleAccount = async (googleUser: Omit<UserSession, 'isGuest'>) => {
    const linkedUser: UserSession = {
      uid: googleUser.uid,
      displayName: googleUser.displayName || 'Verified Supervisor',
      email: googleUser.email || 'supervisor@gmail.com',
      phone: googleUser.phone || user?.phone || null,
      role: googleUser.role || user?.role || 'Site Supervisor',
      companyName: googleUser.companyName || user?.companyName || null,
      photoURL: googleUser.photoURL || user?.photoURL || null,
      avatarBg: googleUser.avatarBg || user?.avatarBg || '#0284C7',
      isGuest: false,
    };
    setUserState(linkedUser);
    await AsyncStorage.removeItem(LOGGED_OUT_STORAGE_KEY);
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(linkedUser));
  };

  const logout = async () => {
    setUserState(null);
    try {
      await AsyncStorage.setItem(LOGGED_OUT_STORAGE_KEY, 'true');
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch (e) {
      console.error('Sign out error:', e);
    } finally {
      setUserState(null);
      await AsyncStorage.setItem(LOGGED_OUT_STORAGE_KEY, 'true');
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const loadData = async (uid?: string | null) => {
    setIsLoading(true);
    await StorageService.init();
    const [fetchedSites, fetchedLabors, fetchedAttendance, fetchedTransactions] =
      await Promise.all([
        StorageService.getSites(uid || user?.uid),
        StorageService.getLabors(uid || user?.uid),
        StorageService.getAttendance(uid || user?.uid),
        StorageService.getTransactions(),
      ]);
    setSites(fetchedSites);
    setLabors(fetchedLabors);
    setAttendance(fetchedAttendance);
    setTransactions(fetchedTransactions);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData(user?.uid);
  }, [user?.uid]);

  const addOrUpdateSite = async (
    siteData: Omit<Site, 'id' | 'createdAt'> & { id?: string }
  ) => {
    const newSite: Site = {
      id: siteData.id || `site-${Date.now()}`,
      name: siteData.name,
      iconName: siteData.iconName,
      defaultDailySalary: Number(siteData.defaultDailySalary) || 0,
      defaultOvertimeRate: Number(siteData.defaultOvertimeRate) || 0,
      createdAt: new Date().toISOString(),
      userId: user?.uid || null,
    };

    const updated = await StorageService.saveSite(newSite, user?.uid);
    setSites(updated);
  };

  const deleteSite = async (id: string) => {
    const updated = await StorageService.deleteSite(id, user?.uid);
    setSites(updated);
  };


  const addOrUpdateLabor = async (
    laborData: Omit<Labor, 'id' | 'createdAt'> & { id?: string }
  ) => {
    const newLabor: Labor = {
      id: laborData.id || `labor-${Date.now()}`,
      name: laborData.name,
      phone: laborData.phone,
      dailySalary: Number(laborData.dailySalary) || 0,
      overtimeRate: Number(laborData.overtimeRate) || 0,
      upiId: laborData.upiId,
      siteId: laborData.siteId,
      createdAt: new Date().toISOString(),
      userId: user?.uid || null,
    };
    const updated = await StorageService.saveLabor(newLabor, user?.uid);
    setLabors(updated);
  };

  const deleteLabor = async (id: string) => {
    const updated = await StorageService.deleteLabor(id, user?.uid);
    setLabors(updated);
  };


  const updateAttendance = async (
    laborId: string,
    siteId: string,
    status: AttendanceStatus,
    overtimeHours: number,
    laborSalary: number,
    laborOtRate: number
  ) => {
    const calculatedPay = calculatePay(status, laborSalary, laborOtRate, overtimeHours);
    const newRecord: Attendance = {
      id: `att-${selectedDate}-${laborId}`,
      date: selectedDate,
      laborId,
      siteId,
      status,
      overtimeHours,
      calculatedPay,
      userId: user?.uid || null,
    };
    const updated = await StorageService.saveAttendanceRecord(newRecord, user?.uid);
    setAttendance(updated);
  };


  const addTransaction = async (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      siteId: txData.siteId,
      title: txData.title,
      amount: Number(txData.amount) || 0,
      type: txData.type,
      date: txData.date || selectedDate,
      createdAt: new Date().toISOString(),
    };
    const updated = await StorageService.saveTransaction(newTx);
    setTransactions(updated);
  };

  const deleteTransaction = async (id: string) => {
    const updated = await StorageService.deleteTransaction(id);
    setTransactions(updated);
  };

  const resetData = async () => {
    await StorageService.resetAllData();
    await loadData();
  };

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isGuestUser: user?.isGuest ?? false,
        setUserSession,
        updateProfile,
        linkGoogleAccount,
        logout,
        sites,
        labors,
        attendance,
        transactions,
        selectedDate,
        isLoading,
        setSelectedDate,
        addOrUpdateSite,
        deleteSite,
        addOrUpdateLabor,
        deleteLabor,
        updateAttendance,
        addTransaction,
        deleteTransaction,
        resetData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppContextProvider');
  }
  return context;
};
