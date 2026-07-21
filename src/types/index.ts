export interface Site {
  id: string;
  name: string;
  iconName: string; // e.g. 'construct-outline', 'business-outline', 'home-outline', 'hammer-outline'
  defaultDailySalary: number;
  defaultOvertimeRate: number;
  createdAt: string;
  userId?: string | null;
}


export interface Labor {
  id: string;
  name: string;
  phone: string;
  dailySalary: number;
  overtimeRate: number;
  upiId?: string;
  siteId?: string | null;
  createdAt: string;
  userId?: string | null;
}


export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'OFF';

export interface Attendance {
  id: string;
  date: string; // YYYY-MM-DD
  laborId: string;
  siteId: string;
  status: AttendanceStatus;
  overtimeHours: number;
  calculatedPay: number;
  userId?: string | null;
}


export type TransactionType = 'INCOME' | 'EXPENSE';

export interface Transaction {
  id: string;
  siteId?: string | null;
  laborId?: string | null;
  title: string;
  amount: number;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  createdAt: string;
}


export interface AttendanceSummary {
  presentCount: number;
  absentCount: number;
  halfDayCount: number;
  offCount: number;
  totalOtHours: number;
  totalPay: number;
}

export interface CashbookSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
}
