// src/app/domain/device.model.ts

export type DeviceStatus = 'online' | 'offline' | 'maintenance';

export interface Device {
  id: string;
  name: string;
  serial: string;
  status: DeviceStatus;
  battery: number;
  lastSeen: string;
  locationId: string;
  locationName: string; // The field we mapped in the backend
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
