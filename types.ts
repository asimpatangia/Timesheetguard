
export enum UserRole {
  GUARD = 'GUARD',
  ADMIN = 'ADMIN'
}

export enum ReportStatus {
  OPEN = 'OPEN',
  IN_REVIEW = 'IN_REVIEW',
  CLOSED = 'CLOSED'
}

export interface User {
  id: string;
  name: string;
  username: string;
  password?: string; // Added for management purposes
  role: UserRole;
  assignedTowerId: string | null;
}

export interface Tower {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number; // in meters
}

export interface AttendanceLog {
  id: string;
  userId: string;
  towerId: string;
  checkInTime: number;
  checkOutTime?: number;
  checkInLat: number;
  checkInLong: number;
  checkOutLat?: number;
  checkOutLong?: number;
  autoCheckoutFlag: boolean;
}

export interface IncidentReport {
  id: string;
  userId: string;
  towerId: string;
  timestamp: number;
  location: {
    lat: number;
    lng: number;
  };
  voiceFileUrl?: string;
  videoFileUrl?: string;
  transcriptionText: string;
  comment: string;
  status: ReportStatus;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}
