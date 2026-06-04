/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Milk, Languages, Wifi, WifiOff, Download, UserCheck, AlertTriangle, LogOut } from 'lucide-react';
import { UserRole, Language } from '../types';
import { translations } from '../lib/translations';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  isOnline: boolean;
  onOnlineToggle: () => void;
  pendingSyncCount: number;
  currentUser: { name: string; phone: string; role: UserRole; village: string } | null;
  onLogout: () => void;
}

export default function Header({
  currentRole,
  onRoleChange,
  language,
  onLanguageChange,
  isOnline,
  onOnlineToggle,
  pendingSyncCount,
  currentUser,
  onLogout,
}: HeaderProps) {
  const t = translations[language];
  const [showInstallBanner, setShowInstallBanner] = useState(true);

  return (
    <div id="app-header-container" className="w-full flex flex-col bg-amber-50 border-b border-amber-100">
      {/* Network Alert Banner */}
      {!isOnline && (
        <div id="offline-network-banner" className="bg-orange-600 text-white px-4 py-2 text-xs md:text-sm font-medium flex items-center justify-between shadow-inner animate-pulse">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t.offlineBanner}</span>
          </div>
          <span className="bg-orange-850 px-2.5 py-0.5 rounded text-xxs font-mono shrink-0 uppercase tracking-wider ml-2">
            {pendingSyncCount} Saved
          </span>
        </div>
      )}

      {/* Main Header Row */}
      <header id="main-app-header" className="max-w-7xl w-full mx-auto px-4 py-3 md:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Logo and Brand */}
        <div className="flex items-center gap-3">
          <div className="bg-amber-600 text-white p-2.5 rounded-2xl shadow-md border border-amber-500/20 hover:scale-105 transition-transform">
            <Milk className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-black text-amber-950 tracking-tight leading-none">
                {t.title}
              </h1>
              <span className="bg-amber-100 text-amber-850 text-xxs font-bold px-2 py-0.5 rounded-full border border-amber-200">
                v1.2.0-PWA
              </span>
            </div>
            <p className="text-xs text-amber-800 font-medium tracking-wide mt-1">
              {t.subtitle} — Kajiado County Co-operative
            </p>
          </div>
        </div>

        {/* Toolbar & Actions */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          {/* Authenticated User Badge */}
          {currentUser && (
            <div id="authenticated-user-badge-header" className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-950 text-amber-50 rounded-xl shadow-sm border border-amber-900">
              <div className="bg-amber-600 text-white font-black text-xs w-5.5 h-5.5 rounded-full flex items-center justify-center shrink-0 uppercase select-none">
                {currentUser.name.trim().charAt(0) || 'U'}
              </div>
              <div className="flex flex-col text-left shrink-0 max-w-[120px]">
                <span className="text-[11px] font-black tracking-tight leading-none truncate">{currentUser.name}</span>
                <span className="text-[9px] text-amber-300 font-bold leading-none mt-0.5 uppercase tracking-wide">
                  {currentUser.role === 'herder' ? '🌾 Mfugaji' : currentUser.role === 'manager' ? '🏪 Msimamizi' : '🥛 Mteja'}
                </span>
              </div>
              <button
                id="header-logout-trigger"
                onClick={onLogout}
                className="ml-1.5 p-1 text-amber-400 hover:text-red-300 transition-colors rounded hover:bg-amber-900"
                title={language === 'en' ? 'Sign Out / Switch Account' : 'Toka Akaunti Hii'}
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          )}

          {/* Language Switch */}
          <button
            id="lang-switch-btn"
            onClick={() => onLanguageChange(language === 'en' ? 'sw' : 'en')}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-amber-100 text-amber-950 rounded-xl border border-amber-200 text-xs font-bold transition-all shadow-sm"
            title={t.langLabel}
          >
            <Languages className="h-4 w-4" />
            <span>{language === 'en' ? 'SW' : 'EN'}</span>
          </button>

          {/* Simulated Offline Switcher (Extremely powerful feedback for demo testing!) */}
          <button
            id="network-simulator-btn"
            onClick={onOnlineToggle}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all shadow-sm ${
              isOnline
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
            }`}
            title="Toggle Network connectivity standard simulation"
          >
            {isOnline ? (
              <>
                <Wifi className="h-4 w-4 text-emerald-600" />
                <span>{t.online}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-red-600 animate-bounce" />
                <span className="text-red-700">{t.offline}</span>
              </>
            )}
          </button>

          {/* Quick Mock Android Installation CTA */}
          {showInstallBanner && (
            <button
              id="mock-install-btn"
              onClick={() => alert('Maziwa Alert installation: Dynamic Android service worker registered. App icon added successfully onto your simulated device home screen.')}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow transition-all hover:shadow-md hover:scale-102"
              title={t.installPrompt}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.installBtn}</span>
            </button>
          )}
        </div>
      </header>

      {/* Role Switcher Portal - Rich, visual selector centered above main workflows */}
      <div id="role-portal-bar" className="w-full bg-white border-t border-amber-150/60 shadow-sm py-2">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-amber-700" />
            <span className="text-xs font-bold text-amber-900 tracking-wide uppercase">
              {t.roleLabel}:
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <button
              onClick={() => onRoleChange('herder')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all border ${
                currentRole === 'herder'
                  ? 'bg-amber-950 text-amber-50 border-amber-950 shadow-sm'
                  : 'bg-amber-50/50 hover:bg-amber-100 text-amber-900 border-amber-200/50'
              }`}
            >
              🌾 {t.herder}
            </button>
            <button
              onClick={() => onRoleChange('manager')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all border ${
                currentRole === 'manager'
                  ? 'bg-amber-950 text-amber-50 border-amber-950 shadow-sm'
                  : 'bg-amber-50/50 hover:bg-amber-100 text-amber-900 border-amber-200/50'
              }`}
            >
              🏪 {t.manager}
            </button>
            <button
              onClick={() => onRoleChange('consumer')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all border ${
                currentRole === 'consumer'
                  ? 'bg-amber-950 text-amber-50 border-amber-950 shadow-sm'
                  : 'bg-amber-50/50 hover:bg-amber-100 text-amber-900 border-amber-200/50'
              }`}
            >
              🥛 {t.consumer}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
