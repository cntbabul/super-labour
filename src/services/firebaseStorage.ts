import { Site, Labor, Attendance } from '../types';
import { db, doc, setDoc, getDocs, deleteDoc, collection, query, where } from './firebase';

const SITES_COLLECTION = 'sites';
const LABORS_COLLECTION = 'labors';
const ATTENDANCE_COLLECTION = 'attendance';


export const FirebaseStorageService = {
  /**
   * Save or update a site document in Firebase Firestore.
   */
  async saveSite(site: Site, userId?: string | null): Promise<void> {
    try {
      const siteRef = doc(db, SITES_COLLECTION, site.id);
      const payload: Record<string, any> = {
        ...site,
        updatedAt: new Date().toISOString(),
      };
      if (userId) {
        payload.userId = userId;
      }
      await setDoc(siteRef, payload, { merge: true });
    } catch (error) {
      console.warn('Firebase Storage: Failed to save site to Firestore (offline fallback active):', error);
    }
  },

  /**
   * Delete a site document from Firebase Firestore.
   */
  async deleteSite(siteId: string): Promise<void> {
    try {
      const siteRef = doc(db, SITES_COLLECTION, siteId);
      await deleteDoc(siteRef);
    } catch (error) {
      console.warn('Firebase Storage: Failed to delete site from Firestore:', error);
    }
  },

  /**
   * Fetch sites from Firebase Firestore.
   */
  async fetchSites(userId?: string | null): Promise<Site[]> {
    try {
      const sitesCollection = collection(db, SITES_COLLECTION);
      const q = userId ? query(sitesCollection, where('userId', '==', userId)) : sitesCollection;
      const snapshot = await getDocs(q);
      const sites: Site[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        sites.push({
          id: docSnap.id,
          name: data.name || 'Work Site',
          iconName: data.iconName || 'business-outline',
          defaultDailySalary: Number(data.defaultDailySalary) || 0,
          defaultOvertimeRate: Number(data.defaultOvertimeRate) || 0,
          createdAt: data.createdAt || new Date().toISOString(),
          userId: data.userId || userId || null,
        });
      });
      return sites;
    } catch (error) {
      console.warn('Firebase Storage: Failed to fetch sites from Firestore:', error);
      return [];
    }
  },

  /**
   * Save or update a labor document in Firebase Firestore under user & site.
   */
  async saveLabor(labor: Labor, userId?: string | null): Promise<void> {
    try {
      const laborRef = doc(db, LABORS_COLLECTION, labor.id);
      const payload: Record<string, any> = {
        ...labor,
        updatedAt: new Date().toISOString(),
      };
      if (userId) {
        payload.userId = userId;
      }
      await setDoc(laborRef, payload, { merge: true });
    } catch (error) {
      console.warn('Firebase Storage: Failed to save labor to Firestore (offline fallback active):', error);
    }
  },

  /**
   * Delete a labor document from Firebase Firestore.
   */
  async deleteLabor(laborId: string): Promise<void> {
    try {
      const laborRef = doc(db, LABORS_COLLECTION, laborId);
      await deleteDoc(laborRef);
    } catch (error) {
      console.warn('Firebase Storage: Failed to delete labor from Firestore:', error);
    }
  },

  /**
   * Fetch labors from Firebase Firestore, filtered by user and optionally by siteId.
   */
  async fetchLabors(userId?: string | null, siteId?: string | null): Promise<Labor[]> {
    try {
      const laborsCollection = collection(db, LABORS_COLLECTION);
      let q = userId ? query(laborsCollection, where('userId', '==', userId)) : laborsCollection;
      if (siteId) {
        q = query(q, where('siteId', '==', siteId));
      }
      const snapshot = await getDocs(q);
      const labors: Labor[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        labors.push({
          id: docSnap.id,
          name: data.name || 'Worker',
          phone: data.phone || '',
          dailySalary: Number(data.dailySalary) || 0,
          overtimeRate: Number(data.overtimeRate) || 0,
          upiId: data.upiId || '',
          siteId: data.siteId || null,
          createdAt: data.createdAt || new Date().toISOString(),
          userId: data.userId || userId || null,
        });
      });
      return labors;
    } catch (error) {
      console.warn('Firebase Storage: Failed to fetch labors from Firestore:', error);
      return [];
    }
  },

  /**
   * Save or update an attendance record in Firebase Firestore.
   */
  async saveAttendance(attendance: Attendance, userId?: string | null): Promise<void> {
    try {
      const attRef = doc(db, ATTENDANCE_COLLECTION, attendance.id);
      const payload: Record<string, any> = {
        ...attendance,
        updatedAt: new Date().toISOString(),
      };
      if (userId) {
        payload.userId = userId;
      }
      await setDoc(attRef, payload, { merge: true });
    } catch (error) {
      console.warn('Firebase Storage: Failed to save attendance to Firestore:', error);
    }
  },

  /**
   * Delete an attendance record from Firebase Firestore.
   */
  async deleteAttendance(attendanceId: string): Promise<void> {
    try {
      const attRef = doc(db, ATTENDANCE_COLLECTION, attendanceId);
      await deleteDoc(attRef);
    } catch (error) {
      console.warn('Firebase Storage: Failed to delete attendance from Firestore:', error);
    }
  },

  /**
   * Fetch attendance records from Firebase Firestore filtered by userId.
   */
  async fetchAttendance(userId?: string | null): Promise<Attendance[]> {
    try {
      const attCollection = collection(db, ATTENDANCE_COLLECTION);
      const q = userId ? query(attCollection, where('userId', '==', userId)) : attCollection;
      const snapshot = await getDocs(q);
      const records: Attendance[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        records.push({
          id: docSnap.id,
          date: data.date,
          laborId: data.laborId,
          siteId: data.siteId,
          status: data.status,
          overtimeHours: Number(data.overtimeHours) || 0,
          calculatedPay: Number(data.calculatedPay) || 0,
          userId: data.userId || userId || null,
        });
      });
      return records;
    } catch (error) {
      console.warn('Firebase Storage: Failed to fetch attendance from Firestore:', error);
      return [];
    }
  },
};


