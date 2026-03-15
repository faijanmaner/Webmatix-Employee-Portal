export type UserRole = 'CEO' | 'HR' | 'Employee';

export interface UserProfile {
  uid: string;
  employeeId: string;
  name: string;
  role: UserRole;
  dateOfJoining: string;
  officeNumber: string;
  personalNumber: string;
  officeEmail: string;
  personalEmail: string;
  address: string;
  profilePhoto: string;
  salary?: number;
  permissions: string[];
}

export interface AttendanceRecord {
  id?: string;
  userId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  breaks: { start: string; end?: string }[];
  isOutsideOffice: boolean;
  location?: { lat: number; lng: number };
  status: 'pending' | 'approved' | 'rejected';
  workingHours?: number;
  isHalfDay?: boolean;
}

export interface Task {
  id?: string;
  title: string;
  description: string;
  assignees: string[];
  primaryResponsibility: string;
  secondaryResponsibility: string;
  finalResponsibility: string;
  deadline: string;
  status: 'scheduled' | 'completed' | 'delayed';
  completedAt?: string;
  delayReason?: string;
  createdBy: string;
}

export interface LeaveRequest {
  id?: string;
  userId: string;
  date: string;
  type: 'Half Day' | 'Full Day';
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  isPaid?: boolean;
}

export interface DailyReport {
  id?: string;
  userId: string;
  date: string;
  workSummary: string;
  tasksCompleted: string;
  issuesFaced: string;
  nextPlan: string;
}

export interface Holiday {
  id?: string;
  date: string;
  name: string;
}

export interface FieldVisit {
  id?: string;
  userId: string;
  clientName: string;
  reason: string;
  notes: string;
  arrival?: { time: string; lat: number; lng: number; photo: string };
  exit?: { time: string; lat: number; lng: number; photo: string };
  returnToOffice?: { time: string; lat: number; lng: number; photo: string };
}

export interface GlobalSettings {
  lunchBreak: { start: string; end: string };
  ceoRoleName: string;
  officeGeofence: { lat: number; lng: number; radius: number };
}
