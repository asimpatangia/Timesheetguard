
import { Tower, User, UserRole } from './types';

export const MOCK_TOWERS: Tower[] = [
  { id: 'TOW-001', name: 'Downtown Central Node', latitude: 40.7128, longitude: -74.0060, radius: 200 },
  { id: 'TOW-002', name: 'Harbor View Tower', latitude: 40.7000, longitude: -74.0150, radius: 200 },
  { id: 'TOW-003', name: 'West Side Industrial', latitude: 40.7200, longitude: -74.0300, radius: 200 }
];

export const MOCK_USERS: User[] = [
  { id: 'U-001', name: 'John Doe', username: 'guard1', password: 'tower123', role: UserRole.GUARD, assignedTowerId: 'TOW-001' },
  { id: 'U-002', name: 'Jane Smith', username: 'admin1', password: 'tower123', role: UserRole.ADMIN, assignedTowerId: null },
];

export const GEOFENCE_RADIUS_METERS = 200;
export const LOCATION_CHECK_INTERVAL_MS = 10000; // 10 seconds
