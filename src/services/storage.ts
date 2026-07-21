import AsyncStorage from '@react-native-async-storage/async-storage';
import { Site, Labor, Attendance, Transaction, AttendanceStatus } from '../types';
import { FirebaseStorageService } from './firebaseStorage';

const STORAGE_KEYS = {
  SITES: '@super_labour_sites',
  LABORS: '@super_labour_labors',
  ATTENDANCE: '@super_labour_attendance',
  TRANSACTIONS: '@super_labour_transactions',
  INITIALIZED: '@super_labour_initialized_v1',
};

// Initial Seed Data
const INITIAL_SITES: Site[] = [
  {
    id: 'site-1',
    name: 'Hostel Construction Site',
    iconName: 'business-outline',
    defaultDailySalary: 800,
    defaultOvertimeRate: 100,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'site-2',
    name: 'Skyline Apartment Renovation',
    iconName: 'home-outline',
    defaultDailySalary: 750,
    defaultOvertimeRate: 90,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'site-3',
    name: 'Roofing & Solar Project',
    iconName: 'hammer-outline',
    defaultDailySalary: 900,
    defaultOvertimeRate: 120,
    createdAt: new Date().toISOString(),
  },
];

const INITIAL_LABORS: Labor[] = [
  {
    id: 'labor-1',
    name: 'Rajesh Kumar',
    phone: '+919876543210',
    dailySalary: 800,
    overtimeRate: 100,
    upiId: 'rajesh@upi',
    siteId: 'site-1',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'labor-2',
    name: 'Amit Singh',
    phone: '+919812345678',
    dailySalary: 750,
    overtimeRate: 90,
    upiId: 'amitsingh@ybl',
    siteId: 'site-1',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'labor-3',
    name: 'Suresh Sharma',
    phone: '+919988776655',
    dailySalary: 750,
    overtimeRate: 90,
    upiId: 'suresh@paytm',
    siteId: 'site-2',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'labor-4',
    name: 'Vikram Patel',
    phone: '+919765432109',
    dailySalary: 900,
    overtimeRate: 120,
    upiId: 'vikram@okaxis',
    siteId: 'site-3',
    createdAt: new Date().toISOString(),
  },
];

export function calculatePay(
  status: AttendanceStatus,
  dailySalary: number,
  overtimeRate: number,
  overtimeHours: number
): number {
  let basePay = 0;
  if (status === 'PRESENT') {
    basePay = dailySalary;
  } else if (status === 'HALF_DAY') {
    basePay = dailySalary / 2;
  } else {
    basePay = 0;
  }
  const otPay = overtimeRate * Math.max(0, overtimeHours);
  return basePay + otPay;
}

export const StorageService = {
  async init() {
    const isInit = await AsyncStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!isInit) {
      await AsyncStorage.setItem(STORAGE_KEYS.SITES, JSON.stringify(INITIAL_SITES));
      await AsyncStorage.setItem(STORAGE_KEYS.LABORS, JSON.stringify(INITIAL_LABORS));
      
      const today = new Date().toISOString().split('T')[0];
      const initialAttendance: Attendance[] = [
        {
          id: 'att-1',
          date: today,
          laborId: 'labor-1',
          siteId: 'site-1',
          status: 'PRESENT',
          overtimeHours: 2,
          calculatedPay: calculatePay('PRESENT', 800, 100, 2),
        },
        {
          id: 'att-2',
          date: today,
          laborId: 'labor-2',
          siteId: 'site-1',
          status: 'PRESENT',
          overtimeHours: 0,
          calculatedPay: calculatePay('PRESENT', 750, 90, 0),
        },
        {
          id: 'att-3',
          date: today,
          laborId: 'labor-3',
          siteId: 'site-2',
          status: 'HALF_DAY',
          overtimeHours: 0,
          calculatedPay: calculatePay('HALF_DAY', 750, 90, 0),
        },
      ];
      await AsyncStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(initialAttendance));

      const initialTransactions: Transaction[] = [
        {
          id: 'tx-1',
          siteId: 'site-1',
          title: 'Advance Client Payment',
          amount: 25000,
          type: 'INCOME',
          date: today,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'tx-2',
          siteId: 'site-1',
          title: 'Cement & Sand Material Purchase',
          amount: 8500,
          type: 'EXPENSE',
          date: today,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'tx-3',
          siteId: 'site-2',
          title: 'Weekly Labor Wages Payout',
          amount: 5400,
          type: 'EXPENSE',
          date: today,
          createdAt: new Date().toISOString(),
        },
      ];
      await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(initialTransactions));

      await AsyncStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  },

  async getSites(userId?: string | null): Promise<Site[]> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SITES);
    let localSites: Site[] = data ? JSON.parse(data) : [];

    if (userId) {
      localSites = localSites.filter((s) => s.userId === userId || !s.userId);
    }

    // Asynchronously sync with Firebase Cloud Database
    FirebaseStorageService.fetchSites(userId)
      .then((remoteSites) => {
        if (remoteSites && remoteSites.length > 0) {
          const siteMap = new Map<string, Site>();
          remoteSites.forEach((s) => siteMap.set(s.id, s));
          localSites.forEach((s) => {
            if (!siteMap.has(s.id)) siteMap.set(s.id, s);
          });
          const merged = Array.from(siteMap.values());
          AsyncStorage.setItem(STORAGE_KEYS.SITES, JSON.stringify(merged));
        }
      })
      .catch((e) => console.log('Firestore site fetch fallback:', e));

    return localSites;
  },


  async saveSite(site: Site, userId?: string | null): Promise<Site[]> {
    const sites = await this.getSites(userId);
    const existingIndex = sites.findIndex((s) => s.id === site.id);
    if (existingIndex >= 0) {
      sites[existingIndex] = site;
    } else {
      sites.unshift(site);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.SITES, JSON.stringify(sites));

    // Sync to Firebase Cloud Storage/Firestore
    FirebaseStorageService.saveSite(site, userId);

    return sites;
  },

  async deleteSite(id: string, userId?: string | null): Promise<Site[]> {
    const sites = await this.getSites(userId);
    const filtered = sites.filter((s) => s.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.SITES, JSON.stringify(filtered));

    // Remove from Firebase Cloud Storage/Firestore
    FirebaseStorageService.deleteSite(id);

    return filtered;
  },


  async getLabors(userId?: string | null): Promise<Labor[]> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.LABORS);
    let localLabors: Labor[] = data ? JSON.parse(data) : [];

    if (userId) {
      localLabors = localLabors.filter((l) => l.userId === userId || !l.userId);
    }

    // Asynchronously sync with Firebase Cloud Database
    FirebaseStorageService.fetchLabors(userId)
      .then((remoteLabors) => {
        if (remoteLabors && remoteLabors.length > 0) {
          const laborMap = new Map<string, Labor>();
          remoteLabors.forEach((l) => laborMap.set(l.id, l));
          localLabors.forEach((l) => {
            if (!laborMap.has(l.id)) laborMap.set(l.id, l);
          });
          const merged = Array.from(laborMap.values());
          AsyncStorage.setItem(STORAGE_KEYS.LABORS, JSON.stringify(merged));
        }
      })
      .catch((e) => console.log('Firestore labor fetch fallback:', e));

    return localLabors;
  },

  async saveLabor(labor: Labor, userId?: string | null): Promise<Labor[]> {
    const labors = await this.getLabors(userId);
    const existingIndex = labors.findIndex((l) => l.id === labor.id);
    if (existingIndex >= 0) {
      labors[existingIndex] = labor;
    } else {
      labors.unshift(labor);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.LABORS, JSON.stringify(labors));

    // Sync to Firebase Cloud Storage/Firestore
    FirebaseStorageService.saveLabor(labor, userId);

    return labors;
  },

  async deleteLabor(id: string, userId?: string | null): Promise<Labor[]> {
    const labors = await this.getLabors(userId);
    const filtered = labors.filter((l) => l.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.LABORS, JSON.stringify(filtered));

    // Remove from Firebase Cloud Storage/Firestore
    FirebaseStorageService.deleteLabor(id);

    return filtered;
  },


  async getAttendance(userId?: string | null): Promise<Attendance[]> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    let localAttendance: Attendance[] = data ? JSON.parse(data) : [];

    if (userId) {
      localAttendance = localAttendance.filter((a) => a.userId === userId || !a.userId);
    }

    // Asynchronously sync with Firebase Cloud Database
    FirebaseStorageService.fetchAttendance(userId)
      .then((remoteRecords) => {
        if (remoteRecords && remoteRecords.length > 0) {
          const attMap = new Map<string, Attendance>();
          remoteRecords.forEach((r) => attMap.set(r.id, r));
          localAttendance.forEach((r) => {
            if (!attMap.has(r.id)) attMap.set(r.id, r);
          });
          const merged = Array.from(attMap.values());
          AsyncStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(merged));
        }
      })
      .catch((e) => console.log('Firestore attendance fetch fallback:', e));

    return localAttendance;
  },

  async saveAttendanceRecord(record: Attendance, userId?: string | null): Promise<Attendance[]> {
    const records = await this.getAttendance(userId);
    const existingIndex = records.findIndex(
      (r) => r.laborId === record.laborId && r.date === record.date
    );
    if (existingIndex >= 0) {
      records[existingIndex] = record;
    } else {
      records.push(record);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(records));

    // Sync to Firebase Cloud Storage/Firestore
    FirebaseStorageService.saveAttendance(record, userId);

    return records;
  },


  async getTransactions(): Promise<Transaction[]> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    return data ? JSON.parse(data) : [];
  },

  async saveTransaction(tx: Transaction): Promise<Transaction[]> {
    const transactions = await this.getTransactions();
    const existingIndex = transactions.findIndex((t) => t.id === tx.id);
    if (existingIndex >= 0) {
      transactions[existingIndex] = tx;
    } else {
      transactions.unshift(tx);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    return transactions;
  },

  async deleteTransaction(id: string): Promise<Transaction[]> {
    const transactions = await this.getTransactions();
    const filtered = transactions.filter((t) => t.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(filtered));
    return filtered;
  },

  async resetAllData(): Promise<void> {
    await AsyncStorage.clear();
    await this.init();
  },
};
