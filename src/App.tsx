/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserRole, Language, MilkSupply, DemandRequest, ConsumerOrder, SyncQueueItem } from './types';
import Header from './components/Header';
import DashboardAnalytics from './components/DashboardAnalytics';
import HerderView from './components/HerderView';
import ManagerView from './components/ManagerView';
import ConsumerView from './components/ConsumerView';
import LoginView from './components/LoginView';
import { translations } from './lib/translations';
import { 
  getSupplies, 
  getDemands, 
  getOrders, 
  getSyncQueue, 
  addSupply, 
  editSupply, 
  deleteSupply, 
  addDemand, 
  editDemand, 
  addOrder, 
  cancelOrder, 
  executeBackgroundSync,
  resetStoredToDefaults,
  initializeDatabases
} from './db/storage';
import { Info, Wifi, Loader2, Sparkles, Milk, Check } from 'lucide-react';

export default function App() {
  // Global View Settings
  const [language, setLanguage] = useState<Language>('en');
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Authenticated User Session (mfugaji/herder, msimamizi/manager, mteja/consumer)
  const [currentUser, setCurrentUser] = useState<{ name: string; phone: string; role: UserRole; village: string } | null>(() => {
    const saved = localStorage.getItem('maziwa_currentUser');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Global role state handles the active rendering module
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem('maziwa_currentUser');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        if (u && u.role) return u.role;
      } catch (e) {}
    }
    return 'manager';
  });

  // Database States
  const [supplies, setSupplies] = useState<MilkSupply[]>([]);
  const [demands, setDemands] = useState<DemandRequest[]>([]);
  const [orders, setOrders] = useState<ConsumerOrder[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);

  // Simulation Feedback States
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initialize DB and load states
  useEffect(() => {
    initializeDatabases();
    refreshLocalStates();
  }, [isOnline]);

  const refreshLocalStates = () => {
    setSupplies(getSupplies(isOnline));
    setDemands(getDemands(isOnline));
    setOrders(getOrders(isOnline));
    setSyncQueue(getSyncQueue());
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // --------------------------------------------------
  // MUTATION WORKFLOW TRIGGERS
  // --------------------------------------------------

  const handleAddSupply = (supply: Omit<MilkSupply, 'id'>) => {
    addSupply(supply, isOnline);
    refreshLocalStates();
    showToast(language === 'en' 
      ? 'Milk batch registered successfully!' 
      : 'Uzalishaji wa maziwa umesajiliwa salama!');
  };

  const handleEditSupply = (supply: MilkSupply) => {
    editSupply(supply, isOnline);
    refreshLocalStates();
    showToast(language === 'en' 
      ? 'Milk batch record updated!' 
      : 'Taarifa za maziwa zimesasishwa!');
  };

  const handleDeleteSupply = (id: string) => {
    deleteSupply(id, isOnline);
    refreshLocalStates();
    showToast(language === 'en' 
      ? 'Milk record deleted!' 
      : 'Taarifa ya maziwa imefutwa!');
  };

  const handleAddDemand = (demand: Omit<DemandRequest, 'id' | 'createdAt'>) => {
    addDemand(demand, isOnline);
    refreshLocalStates();
    showToast(language === 'en' 
      ? 'Shortage demand request posted successfully!' 
      : 'Ombi la maziwa limechapishwa salama!');
  };

  const handleEditDemand = (demand: DemandRequest) => {
    editDemand(demand, isOnline);
    refreshLocalStates();
    showToast('Demand updated successfully!');
  };

  const handleAddOrder = (order: Omit<ConsumerOrder, 'id' | 'createdAt' | 'status'>) => {
    addOrder(order, isOnline);
    refreshLocalStates();
    showToast(language === 'en' 
      ? 'Milk reserved! Keep your ticket code for retail pickup.' 
      : 'Maziwa yamewekwa akiba! Hifadhi risiti kwa ajili ya ununuzi.');
  };

  const handleCancelOrder = (id: string) => {
    cancelOrder(id, isOnline);
    refreshLocalStates();
    showToast(language === 'en' 
      ? 'Reservation cancelled!' 
      : 'Akiba yako ya maziwa imeghairiwa!');
  };

  // Simulated Sync Trigger Event
  const triggerSynchronizer = async () => {
    if (!isOnline) {
      alert(language === 'en'
        ? 'Cannot synchronize while offline! Toggle connectivity back to online first.'
        : 'Inashindwa kuoanisha ukiwa nje ya mtandao! Washa mtandao kwanza.');
      return;
    }

    const queueItems = getSyncQueue();
    if (queueItems.length === 0) {
      showToast(language === 'en' ? 'Sync Check: No items queued.' : 'Uoanishaji: Hakuna data za kuoanisha.');
      return;
    }

    setIsSyncing(true);
    // Simulate minor network delay as data pushes to central servers
    setTimeout(async () => {
      const count = await executeBackgroundSync();
      setIsSyncing(false);
      refreshLocalStates();
      showToast(language === 'en' 
        ? `Successfully synced ${count} pending actions to Supabase server!`
        : `Mabadiliko ${count} yameoanishwa salama kwenye seva kuu ya maziwa!`);
    }, 1500);
  };

  // Automatic sync invocation when transition to online occurs
  const handleOnlineToggle = () => {
    const nextOnlineState = !isOnline;
    setIsOnline(nextOnlineState);
    if (nextOnlineState) {
      // Auto trigger sync if there are pending queued local items
      const queueItems = getSyncQueue();
      if (queueItems.length > 0) {
        setIsSyncing(true);
        setTimeout(async () => {
          const count = await executeBackgroundSync();
          setIsSyncing(false);
          refreshLocalStates();
          showToast(language === 'en' 
            ? `Network Auto-Restored: Swiped and synced ${count} local herder updates directly to Supabase!`
            : `Mtandao Umerudi: Umesafirisha na kuoanisha matendo ${count} ya mfugaji moja kwa moja kwenye seva!`);
        }, 1800);
      }
    }
  };

  const handleReset = () => {
    if (confirm(language === 'en' ? 'Are you sure you want to clear simulated local databases?' : 'Je, una uhakika wa kufuta data zote zilizoandikwa?')) {
      resetStoredToDefaults();
      refreshLocalStates();
      showToast('Database reset to rural Kajiado defaults.');
    }
  };

  const handleLoginSuccess = (user: { name: string; phone: string; role: UserRole; village: string }) => {
    setCurrentUser(user);
    setCurrentRole(user.role);
    localStorage.setItem('maziwa_currentUser', JSON.stringify(user));
    showToast(language === 'en'
      ? `Welcome, ${user.name}! Accessing ${user.role === 'herder' ? 'Mfugaji' : user.role === 'manager' ? 'Msimamizi' : 'Mteja'} Workspace.`
      : `Habari, ${user.name}! Umeingia kama ${user.role === 'herder' ? 'Mfugaji' : user.role === 'manager' ? 'Msimamizi' : 'Mteja'}.`
    );
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('maziwa_currentUser');
    showToast(language === 'en' ? 'Signed out successfully.' : 'Umetoka kwenye mfumo kwa usalama.');
  };

  const t = translations[language];

  return (
    <div id="maziwa-alert-app" className="min-h-screen bg-slate-50 flex flex-col antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div 
          id="toast-notification-banner" 
          className="fixed bottom-5 right-5 z-55 max-w-sm bg-gradient-to-r from-amber-700 to-amber-950 text-white rounded-2xl p-4 shadow-xl border border-amber-600/20 flex items-center gap-3 animate-bounce"
        >
          <div className="bg-amber-600 p-2 rounded-xl">
            <Sparkles className="h-5 w-5 text-amber-100" />
          </div>
          <p className="text-xs font-bold leading-tight select-none">
            {toastMessage}
          </p>
        </div>
      )}

      {/* Syncing Overlay Loader overlay */}
      {isSyncing && (
        <div id="full-syncing-overlay" className="fixed inset-0 bg-amber-950/80 z-50 flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl text-center flex flex-col items-center">
            <Loader2 className="h-10 w-10 text-amber-600 animate-spin mb-4" />
            <h3 className="text-lg font-black text-amber-950 uppercase tracking-tight mb-2">
              {language === 'en' ? 'COOPERATIVE NETWORK SYNCING' : 'UOANISHAJI WA KIZU CHA MAZIWA'}
            </h3>
            <p className="text-xs text-amber-800 leading-relaxed font-semibold">
              {language === 'en' 
                ? 'Broadcasting offline telemetry data to Kajiado central database mockups. Merging First-In-First-Out matrices...' 
                : 'Tunasafirisha kumbukumbu ya maziwa kwenye seva ya wilaya. Kulinganisha maziwa ya zamani kwanza...'}
            </p>
          </div>
        </div>
      )}

      {/* Embedded Header component */}
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        language={language}
        onLanguageChange={setLanguage}
        isOnline={isOnline}
        onOnlineToggle={handleOnlineToggle}
        pendingSyncCount={syncQueue.length}
        currentUser={currentUser}
        onLogout={handleLogout}
      />
 
      {/* Main Grid Content Area */}
      <main id="app-main-content-scroller" className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 md:py-8 flex flex-col gap-8">
        {!currentUser ? (
          <LoginView language={language} onLoginSuccess={handleLoginSuccess} />
        ) : (
          <>
            {/* Dynamic Context Header depending on selected portal role */}
            <div className="bg-white border border-amber-100 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-50 p-3 rounded-2xl border border-amber-100 pointer-events-none">
                  <span className="text-xl">
                    {currentRole === 'herder' ? '🌾' : currentRole === 'manager' ? '🏪' : '🥛'}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-amber-950 tracking-tight flex items-center gap-2">
                    <span>{currentRole === 'herder' ? t.herder : currentRole === 'manager' ? t.manager : t.consumer} Portal</span>
                    <span className="bg-emerald-50 text-emerald-800 text-xxs font-bold px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wider">
                      Active Terminal
                    </span>
                  </h2>
                  <p className="text-xs text-amber-800 mt-0.5">
                    {currentRole === 'herder' 
                      ? 'Input milking times and track fresh batch dispatching lists.' 
                      : currentRole === 'manager' 
                      ? 'Coordinate incoming herder milk supplies, evaluate quality markers, and schedule pickups.' 
                      : 'Browse safe farm-fresh milk reserves and place instant pickup reservations.'}
                  </p>
                </div>
              </div>

              <div className="text-xxs font-semibold bg-amber-50/50 p-2.5 rounded-xl border border-amber-100/50 text-amber-900 leading-snug">
                <span><strong>COOPERATIVE LOCAL TIME:</strong> 2026-06-04 — 09:37 PM (Kajiado Standard)</span>
                <span className="block mt-0.5"><strong>OFFLINE BUFFER QUEUE:</strong> {syncQueue.length} unsynced changes pending</span>
              </div>
            </div>

            {/* Dynamic Portal View Render */}
            {currentRole === 'herder' && (
              <HerderView
                supplies={supplies}
                onAddSupply={handleAddSupply}
                onEditSupply={handleEditSupply}
                onDeleteSupply={handleDeleteSupply}
                language={language}
                currentUser={currentUser}
              />
            )}

            {currentRole === 'manager' && (
              <ManagerView
                supplies={supplies}
                demands={demands}
                onAddDemand={handleAddDemand}
                onEditDemand={handleEditDemand}
                onEditSupply={handleEditSupply}
                language={language}
              />
            )}

            {currentRole === 'consumer' && (
              <ConsumerView
                supplies={supplies}
                orders={orders}
                onAddOrder={handleAddOrder}
                onCancelOrder={handleCancelOrder}
                language={language}
                currentUser={currentUser}
              />
            )}

            {/* Embedded Weekly Trend & Spoilage Prevention Metrics Panel */}
            <section id="cooperative-analytics-grid-bento">
              <DashboardAnalytics
                supplies={supplies}
                demands={demands}
                orders={orders}
                language={language}
              />
            </section>
          </>
        )}
      </main>

      {/* Safe Bottom Footer */}
      <footer className="bg-amber-950 text-amber-100/60 border-t border-amber-900/50 py-6 text-center select-none">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between text-xs font-mono gap-3">
          <p>© 2026 Kajiado Co-operative Dairy Society Ltd. — Maziwa Alert PWA Initiative.</p>
          <div className="flex items-center gap-3">
            <span className="bg-amber-900 px-2.5 py-1 rounded text-white font-sans font-bold">Namanga • Bisil • Enkorika</span>
            <span className="text-amber-500 font-bold">W3C Access ATAG V2</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
