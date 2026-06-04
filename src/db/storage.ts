/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MilkSupply, DemandRequest, ConsumerOrder, SyncQueueItem, UserRole } from '../types';

// Let's create realistic initial data seed for Kajiado Milk Hub
const INITIAL_SUPPLIES: MilkSupply[] = [
  {
    id: 's-1',
    userId: 'u-herder1',
    farmerName: 'Leshankwet Ole Naiguran',
    litres: 24,
    collectionTime: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString(), // 2.5 hours ago
    village: 'Enkorika Hills',
    notes: 'Kajiado Red Cow breed. Cows graze on Acacia pastures. High butterfat volume.',
    status: 'accepted'
  },
  {
    id: 's-2',
    userId: 'u-herder2',
    farmerName: 'Simaloi Naiputak',
    litres: 12,
    collectionTime: new Date(Date.now() - 4.5 * 60 * 60 * 1000).toISOString(), // 4.5 hours ago
    village: 'Bisil Plains',
    notes: 'Morning milking batch. Fully filtered. Standard metal can.',
    status: 'accepted'
  },
  {
    id: 's-3',
    userId: 'u-herder1',
    farmerName: 'Leshankwet Ole Naiguran',
    litres: 45,
    collectionTime: new Date(Date.now() - 0.5 * 60 * 60 * 1000).toISOString(), // 30 mins ago
    village: 'Enkorika Hills',
    notes: 'Afternoon grazing milking batch. Clean steel container.',
    status: 'pending'
  },
  {
    id: 's-4',
    userId: 'u-herder3',
    farmerName: 'Saruni Lenolkulal',
    litres: 18,
    collectionTime: new Date(Date.now() - 5.8 * 60 * 60 * 1000).toISOString(), // nearly spoiled 5.8 hours ago
    village: 'Namanga Border',
    notes: 'Cows fed with organic alfalfa. Mildly sweet taste.',
    status: 'accepted'
  }
];

const INITIAL_DEMANDS: DemandRequest[] = [
  {
    id: 'd-1',
    litresNeeded: 35,
    urgency: 'high',
    status: 'Open',
    village: 'Enkorika Hills',
    notes: 'Urgent need for local pre-school lunch milk delivery program.',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'd-2',
    litresNeeded: 60,
    urgency: 'medium',
    status: 'Open',
    village: 'Bisil Plains',
    notes: 'Weekly milk shop stock replenishment.',
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'd-3',
    litresNeeded: 15,
    urgency: 'low',
    status: 'Open',
    village: 'Kajiado Town',
    notes: 'Local bakery reservation for scone baking.',
    createdAt: new Date().toISOString()
  }
];

const INITIAL_ORDERS: ConsumerOrder[] = [
  {
    id: 'o-1',
    consumerId: 'u-consumer1',
    customerName: 'Mary Wanjiku Mwangi',
    phoneNumber: '0712345678',
    litresRequested: 5,
    supplyId: 's-1',
    status: 'reserved',
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'o-2',
    consumerId: 'u-consumer1',
    customerName: 'Mary Wanjiku Mwangi',
    phoneNumber: '0712345678',
    litresRequested: 10,
    supplyId: 's-2',
    status: 'completed',
    createdAt: new Date(Date.now() - 3.5 * 60 * 60 * 1000).toISOString()
  }
];

// Helper to load localStorage safely
function getStored<T>(key: string, orDefaults: T): T {
  try {
    const val = localStorage.getItem(key);
    if (!val) return orDefaults;
    return JSON.parse(val);
  } catch (e) {
    return orDefaults;
  }
}

function setStored<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Local storage unavailable for key: ', key, e);
  }
}

// Simulated Central DB Keys
const REMOTE_SUPPLIES_KEY = 'm_alert_remote_supplies';
const REMOTE_DEMANDS_KEY = 'm_alert_remote_demands';
const REMOTE_ORDERS_KEY = 'm_alert_remote_orders';

// Simulated Client IndexedDB Keys
const LOCAL_SUPPLIES_KEY = 'm_alert_local_supplies';
const LOCAL_DEMANDS_KEY = 'm_alert_local_demands';
const LOCAL_ORDERS_KEY = 'm_alert_local_orders';
const SYNC_QUEUE_KEY = 'm_alert_sync_queue';

// Initialize stores on load if blank
export function initializeDatabases() {
  if (!localStorage.getItem(REMOTE_SUPPLIES_KEY)) {
    setStored(REMOTE_SUPPLIES_KEY, INITIAL_SUPPLIES);
    setStored(LOCAL_SUPPLIES_KEY, INITIAL_SUPPLIES);
  }
  if (!localStorage.getItem(REMOTE_DEMANDS_KEY)) {
    setStored(REMOTE_DEMANDS_KEY, INITIAL_DEMANDS);
    setStored(LOCAL_DEMANDS_KEY, INITIAL_DEMANDS);
  }
  if (!localStorage.getItem(REMOTE_ORDERS_KEY)) {
    setStored(REMOTE_ORDERS_KEY, INITIAL_ORDERS);
    setStored(LOCAL_ORDERS_KEY, INITIAL_ORDERS);
  }
  if (!localStorage.getItem(SYNC_QUEUE_KEY)) {
    setStored(SYNC_QUEUE_KEY, []);
  }
}

// Clear all local states for clean reset if needed by user
export function resetStoredToDefaults() {
  localStorage.removeItem(REMOTE_SUPPLIES_KEY);
  localStorage.removeItem(LOCAL_SUPPLIES_KEY);
  localStorage.removeItem(REMOTE_DEMANDS_KEY);
  localStorage.removeItem(LOCAL_DEMANDS_KEY);
  localStorage.removeItem(REMOTE_ORDERS_KEY);
  localStorage.removeItem(LOCAL_ORDERS_KEY);
  localStorage.removeItem(SYNC_QUEUE_KEY);
  initializeDatabases();
}

// ----------------------------------------
// SYNC ENGINE ACTIONS
// ----------------------------------------

export function getSyncQueue(): SyncQueueItem[] {
  return getStored<SyncQueueItem[]>(SYNC_QUEUE_KEY, []);
}

export function addToSyncQueue(action: SyncQueueItem['action'], payload: any): void {
  const queue = getSyncQueue();
  const newItem: SyncQueueItem = {
    id: 'sy-' + Math.random().toString(36).substr(2, 9),
    action,
    payload,
    synced: false,
    timestamp: new Date().toISOString()
  };
  queue.push(newItem);
  setStored(SYNC_QUEUE_KEY, queue);
}

export function clearSyncQueue(): void {
  setStored(SYNC_QUEUE_KEY, []);
}

// ----------------------------------------
// READ / WRITE INTERFACES (Offline Aware)
// ----------------------------------------

// SUPPLY SERVICES
export function getSupplies(isOnline: boolean): MilkSupply[] {
  initializeDatabases();
  return isOnline 
    ? getStored<MilkSupply[]>(REMOTE_SUPPLIES_KEY, [])
    : getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
}

export function addSupply(supply: Omit<MilkSupply, 'id'>, isOnline: boolean): MilkSupply {
  const newSupply: MilkSupply = {
    ...supply,
    id: 's-' + Math.random().toString(36).substr(2, 9),
  };

  if (isOnline) {
    // Save to Remote immediately
    const remote = getStored<MilkSupply[]>(REMOTE_SUPPLIES_KEY, []);
    remote.unshift(newSupply);
    setStored(REMOTE_SUPPLIES_KEY, remote);

    // Also mirror to Local indexdb
    const local = getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
    local.unshift(newSupply);
    setStored(LOCAL_SUPPLIES_KEY, local);
  } else {
    // Offline mode: save locally and add to sync queue
    const local = getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
    local.unshift(newSupply);
    setStored(LOCAL_SUPPLIES_KEY, local);

    addToSyncQueue('CREATE_SUPPLY', newSupply);
  }

  return newSupply;
}

export function editSupply(supply: MilkSupply, isOnline: boolean): void {
  if (isOnline) {
    const remote = getStored<MilkSupply[]>(REMOTE_SUPPLIES_KEY, []);
    const idxR = remote.findIndex(s => s.id === supply.id);
    if (idxR !== -1) remote[idxR] = supply;
    setStored(REMOTE_SUPPLIES_KEY, remote);

    const local = getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
    const idxL = local.findIndex(s => s.id === supply.id);
    if (idxL !== -1) local[idxL] = supply;
    setStored(LOCAL_SUPPLIES_KEY, local);
  } else {
    // Offline edit
    const local = getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
    const idx = local.findIndex(s => s.id === supply.id);
    if (idx !== -1) local[idx] = supply;
    setStored(LOCAL_SUPPLIES_KEY, local);

    addToSyncQueue('UPDATE_SUPPLY', supply);
  }
}

export function deleteSupply(id: string, isOnline: boolean): void {
  if (isOnline) {
    let remote = getStored<MilkSupply[]>(REMOTE_SUPPLIES_KEY, []);
    remote = remote.filter(s => s.id !== id);
    setStored(REMOTE_SUPPLIES_KEY, remote);

    let local = getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
    local = local.filter(s => s.id !== id);
    setStored(LOCAL_SUPPLIES_KEY, local);
  } else {
    let local = getStored<MilkSupply[]>(LOCAL_SUPPLIES_KEY, []);
    local = local.filter(s => s.id !== id);
    setStored(LOCAL_SUPPLIES_KEY, local);

    addToSyncQueue('DELETE_SUPPLY', { id });
  }
}

// DEMAND SERVICES
export function getDemands(isOnline: boolean): DemandRequest[] {
  initializeDatabases();
  return isOnline
    ? getStored<DemandRequest[]>(REMOTE_DEMANDS_KEY, [])
    : getStored<DemandRequest[]>(LOCAL_DEMANDS_KEY, []);
}

export function addDemand(demand: Omit<DemandRequest, 'id' | 'createdAt'>, isOnline: boolean): DemandRequest {
  const newDemand: DemandRequest = {
    ...demand,
    id: 'd-' + Math.random().toString(36).substr(2, 9),
    createdAt: new Date().toISOString()
  };

  if (isOnline) {
    const remote = getStored<DemandRequest[]>(REMOTE_DEMANDS_KEY, []);
    remote.unshift(newDemand);
    setStored(REMOTE_DEMANDS_KEY, remote);

    const local = getStored<DemandRequest[]>(LOCAL_DEMANDS_KEY, []);
    local.unshift(newDemand);
    setStored(LOCAL_DEMANDS_KEY, local);
  } else {
    const local = getStored<DemandRequest[]>(LOCAL_DEMANDS_KEY, []);
    local.unshift(newDemand);
    setStored(LOCAL_DEMANDS_KEY, local);

    addToSyncQueue('CREATE_DEMAND', newDemand);
  }

  return newDemand;
}

export function editDemand(demand: DemandRequest, isOnline: boolean): void {
  if (isOnline) {
    const remote = getStored<DemandRequest[]>(REMOTE_DEMANDS_KEY, []);
    const idxR = remote.findIndex(d => d.id === demand.id);
    if (idxR !== -1) remote[idxR] = demand;
    setStored(REMOTE_DEMANDS_KEY, remote);

    const local = getStored<DemandRequest[]>(LOCAL_DEMANDS_KEY, []);
    const idxL = local.findIndex(d => d.id === demand.id);
    if (idxL !== -1) local[idxL] = demand;
    setStored(LOCAL_DEMANDS_KEY, local);
  } else {
    const local = getStored<DemandRequest[]>(LOCAL_DEMANDS_KEY, []);
    const idx = local.findIndex(d => d.id === demand.id);
    if (idx !== -1) local[idx] = demand;
    setStored(LOCAL_DEMANDS_KEY, local);

    addToSyncQueue('UPDATE_DEMAND', demand);
  }
}

// ORDER SERVICES
export function getOrders(isOnline: boolean): ConsumerOrder[] {
  initializeDatabases();
  return isOnline
    ? getStored<ConsumerOrder[]>(REMOTE_ORDERS_KEY, [])
    : getStored<ConsumerOrder[]>(LOCAL_ORDERS_KEY, []);
}

export function addOrder(order: Omit<ConsumerOrder, 'id' | 'createdAt' | 'status'>, isOnline: boolean): ConsumerOrder {
  const newOrder: ConsumerOrder = {
    ...order,
    id: 'o-' + Math.random().toString(36).substr(2, 9),
    status: 'reserved',
    createdAt: new Date().toISOString()
  };

  if (isOnline) {
    const remote = getStored<ConsumerOrder[]>(REMOTE_ORDERS_KEY, []);
    remote.unshift(newOrder);
    setStored(REMOTE_ORDERS_KEY, remote);

    const local = getStored<ConsumerOrder[]>(LOCAL_ORDERS_KEY, []);
    local.unshift(newOrder);
    setStored(LOCAL_ORDERS_KEY, local);

    // When ordered, we may want to update the associated supply or decrease local available count in full state
  } else {
    // Offline queueing
    const local = getStored<ConsumerOrder[]>(LOCAL_ORDERS_KEY, []);
    local.unshift(newOrder);
    setStored(LOCAL_ORDERS_KEY, local);

    addToSyncQueue('CREATE_ORDER', newOrder);
  }

  return newOrder;
}

export function cancelOrder(id: string, isOnline: boolean): void {
  if (isOnline) {
    const remote = getStored<ConsumerOrder[]>(REMOTE_ORDERS_KEY, []);
    const idxR = remote.findIndex(o => o.id === id);
    if (idxR !== -1) {
      remote[idxR].status = 'cancelled';
      setStored(REMOTE_ORDERS_KEY, remote);
    }

    const local = getStored<ConsumerOrder[]>(LOCAL_ORDERS_KEY, []);
    const idxL = local.findIndex(o => o.id === id);
    if (idxL !== -1) {
      local[idxL].status = 'cancelled';
      setStored(LOCAL_ORDERS_KEY, local);
    }
  } else {
    const local = getStored<ConsumerOrder[]>(LOCAL_ORDERS_KEY, []);
    const idx = local.findIndex(o => o.id === id);
    if (idx !== -1) {
      local[idx].status = 'cancelled';
      setStored(LOCAL_ORDERS_KEY, local);
    }

    addToSyncQueue('CANCEL_ORDER', { id });
  }
}

// ----------------------------------------
// REMOTE SYNC EXECUTION
// ----------------------------------------
export async function executeBackgroundSync(): Promise<number> {
  // Let's load the sync queue
  const queue = getSyncQueue();
  if (queue.length === 0) return 0;

  // Read remote databases
  const remoteSupplies = getStored<MilkSupply[]>(REMOTE_SUPPLIES_KEY, []);
  const remoteDemands = getStored<DemandRequest[]>(REMOTE_DEMANDS_KEY, []);
  const remoteOrders = getStored<ConsumerOrder[]>(REMOTE_ORDERS_KEY, []);

  // Process item by item
  for (const item of queue) {
    switch (item.action) {
      case 'CREATE_SUPPLY': {
        const payload = item.payload as MilkSupply;
        if (!remoteSupplies.some(s => s.id === payload.id)) {
          remoteSupplies.unshift(payload);
        }
        break;
      }
      case 'UPDATE_SUPPLY': {
        const payload = item.payload as MilkSupply;
        const idx = remoteSupplies.findIndex(s => s.id === payload.id);
        if (idx !== -1) {
          remoteSupplies[idx] = payload;
        } else {
          remoteSupplies.unshift(payload); // fallback
        }
        break;
      }
      case 'DELETE_SUPPLY': {
        const payload = item.payload as { id: string };
        const idx = remoteSupplies.findIndex(s => s.id === payload.id);
        if (idx !== -1) {
          remoteSupplies.splice(idx, 1);
        }
        break;
      }
      case 'CREATE_DEMAND': {
        const payload = item.payload as DemandRequest;
        if (!remoteDemands.some(d => d.id === payload.id)) {
          remoteDemands.unshift(payload);
        }
        break;
      }
      case 'UPDATE_DEMAND': {
        const payload = item.payload as DemandRequest;
        const idx = remoteDemands.findIndex(d => d.id === payload.id);
        if (idx !== -1) {
          remoteDemands[idx] = payload;
        }
        break;
      }
      case 'CREATE_ORDER': {
        const payload = item.payload as ConsumerOrder;
        if (!remoteOrders.some(o => o.id === payload.id)) {
          remoteOrders.unshift(payload);
        }
        break;
      }
      case 'CANCEL_ORDER': {
        const payload = item.payload as { id: string };
        const idx = remoteOrders.findIndex(o => o.id === payload.id);
        if (idx !== -1) {
          remoteOrders[idx].status = 'cancelled';
        }
        break;
      }
    }
  }

  // Update remote states back to local storage
  setStored(REMOTE_SUPPLIES_KEY, remoteSupplies);
  setStored(REMOTE_DEMANDS_KEY, remoteDemands);
  setStored(REMOTE_ORDERS_KEY, remoteOrders);

  // Synchronize local database to remote mirror so they are aligned
  setStored(LOCAL_SUPPLIES_KEY, remoteSupplies);
  setStored(LOCAL_DEMANDS_KEY, remoteDemands);
  setStored(LOCAL_ORDERS_KEY, remoteOrders);

  const syncedCount = queue.length;
  clearSyncQueue();
  return syncedCount;
}
