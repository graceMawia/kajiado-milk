/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'herder' | 'manager' | 'consumer';
export type Language = 'en' | 'sw';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  village: string;
}

export interface MilkSupply {
  id: string;
  userId: string;
  farmerName: string;
  litres: number;
  collectionTime: string; // ISO String format
  village: string;
  notes: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface DemandRequest {
  id: string;
  litresNeeded: number;
  urgency: 'low' | 'medium' | 'high';
  status: 'Open' | 'Fulfilled' | 'Expired';
  village: string;
  notes?: string;
  createdAt: string;
}

export interface ConsumerOrder {
  id: string;
  consumerId: string;
  customerName: string;
  phoneNumber: string;
  litresRequested: number;
  supplyId: string; // Fulfilling supply
  status: 'reserved' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface SyncQueueItem {
  id: string;
  action: 'CREATE_SUPPLY' | 'UPDATE_SUPPLY' | 'DELETE_SUPPLY' | 'CREATE_DEMAND' | 'UPDATE_DEMAND' | 'CREATE_ORDER' | 'CANCEL_ORDER';
  payload: any;
  synced: boolean;
  timestamp: string;
}

export interface SmartAllocationResult {
  supplyId: string;
  farmerName: string;
  village: string;
  availableLitres: number;
  ageHours: number;
  urgencyState: 'fresh' | 'selling_soon' | 'spoiled';
  assignedLitres: number;
  demandId: string;
}
