export interface Employee {
  id: string;
  name: string;
  role: string;
}

export type ShiftType = 'OFF' | 'SHIFT_09_17' | 'SHIFT_09_21' | 'SHIFT_14_22';

export interface Location {
  id: string;
  name: string;
  type: ShiftType; // Artık doğrudan vardiya saatiyle eşleşiyor
  color: string; 
}

export interface Assignment {
  employeeId: string;
  date: string; // YYYY-MM-DD
  shiftType: ShiftType;
  locationId?: string; 
}

export enum ViewMode {
  WEEKLY = 'WEEKLY',
  DAILY = 'DAILY'
}