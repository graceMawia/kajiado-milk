/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Save, Calendar, Clock, MapPin, Notebook, MessageSquare, AlertTriangle, ShieldCheck, Check } from 'lucide-react';
import { MilkSupply, Language, UserRole } from '../types';
import { translations } from '../lib/translations';

interface HerderViewProps {
  supplies: MilkSupply[];
  onAddSupply: (supply: Omit<MilkSupply, 'id'>) => void;
  onEditSupply: (supply: MilkSupply) => void;
  onDeleteSupply: (id: string) => void;
  language: Language;
  currentUser: { name: string; phone: string; role: UserRole; village: string } | null;
}

// Spoilage calculation helper
export interface SpoilageInfo {
  state: 'fresh' | 'selling_soon' | 'spoiled' | 'expired';
  labelEn: string;
  labelSw: string;
  colorClass: string;
  bgColorClass: string;
  textClass: string;
  countdown: string;
}

export function getSpoilageInfo(collectionTimeStr: string, language: Language): SpoilageInfo {
  const collectionDate = new Date(collectionTimeStr);
  const now = new Date();
  
  // Expiry is 6 hours (6 * 60 * 60 * 1000)
  const totalDuration = 6 * 60 * 60 * 1000;
  const elapsed = now.getTime() - collectionDate.getTime();
  const remaining = totalDuration - elapsed;

  if (remaining <= 0) {
    return {
      state: 'expired',
      labelEn: 'Expired / Safe Disposal Needed',
      labelSw: 'Imeharibika / Mwaga Salama',
      colorClass: 'bg-red-800 text-white',
      bgColorClass: 'bg-red-50 border-red-200',
      textClass: 'text-red-900',
      countdown: language === 'en' ? 'Expired (Discard)' : 'Imeharibika (Mwaga)'
    };
  }

  // Calculate remaining hours and minutes
  const remHrs = Math.floor(remaining / (60 * 60 * 1000));
  const remMins = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  const countdownStr = language === 'en' 
    ? `Expires in ${remHrs}h ${remMins}m`
    : `Inaharibika baada ya s ${remHrs} na d ${remMins}`;

  const elapsedHours = elapsed / (60 * 60 * 1000);

  if (elapsedHours < 3) {
    return {
      state: 'fresh',
      labelEn: '🟢 Fresh (No spoil hazard)',
      labelSw: '🟢 Maziwa Mapya kabisa (Hakuna Hatari)',
      colorClass: 'bg-emerald-600 text-white',
      bgColorClass: 'bg-emerald-50 border-emerald-150',
      textClass: 'text-emerald-900',
      countdown: countdownStr
    };
  } else if (elapsedHours < 5) {
    return {
      state: 'selling_soon',
      labelEn: '🟡 Selling Soon (Prioritized FIFO)',
      labelSw: '🟡 Kuuzwa Hariri (Linganisha Haraka)',
      colorClass: 'bg-amber-500 text-amber-950',
      bgColorClass: 'bg-amber-50 border-amber-250',
      textClass: 'text-amber-950',
      countdown: countdownStr
    };
  } else {
    return {
      state: 'spoiled',
      labelEn: '🔴 Spoilage Risk (Critical heat level)',
      labelSw: '🔴 Hatari Juu ya Kuharibika (Joto kali)',
      colorClass: 'bg-red-600 text-white animate-pulse',
      bgColorClass: 'bg-red-100 border-red-300',
      textClass: 'text-red-800',
      countdown: countdownStr
    };
  }
}

export default function HerderView({
  supplies,
  onAddSupply,
  onEditSupply,
  onDeleteSupply,
  language,
  currentUser,
}: HerderViewProps) {
  const t = translations[language];

  // Form states
  const [litres, setLitres] = useState<number>(15);
  const [village, setVillage] = useState('Bisil Plains');
  const [farmerName, setFarmerName] = useState('Leshankwet Ole Naiguran');
  const [notes, setNotes] = useState('');
  const [collectionTime, setCollectionTime] = useState(new Date().toISOString().substring(0, 16));

  // Edit states
  const [editingId, setEditingId] = useState<string | null>(null);

  // Auto pre-populate herder credentials
  useEffect(() => {
    if (currentUser) {
      setFarmerName(currentUser.name);
      setVillage(currentUser.village);
    }
  }, [currentUser]);

  // Quick refresh clock to update countdown states dynamically
  const [, setClock] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 15000); // 15s refresh
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerName.trim() || litres <= 0 || !village.trim()) {
      alert(language === 'en' ? 'Please fill in all required fields!' : 'Tafadhali jaza nafasi zote zinazohitajika!');
      return;
    }

    const payload = {
      userId: 'u-herder1', // default demo user
      farmerName,
      litres,
      collectionTime: new Date(collectionTime).toISOString(),
      village,
      notes,
      status: 'pending' as const
    };

    if (editingId) {
      onEditSupply({ id: editingId, ...payload });
      setEditingId(null);
    } else {
      onAddSupply(payload);
    }

    // Reset notes
    setNotes('');
  };

  const startEdit = (supply: MilkSupply) => {
    setEditingId(supply.id);
    setFarmerName(supply.farmerName);
    setLitres(supply.litres);
    setVillage(supply.village);
    setNotes(supply.notes || '');
    // format ISO to local date datetime-local
    const dt = new Date(supply.collectionTime);
    dt.setMinutes(dt.getMinutes() - dt.getTimezoneOffset());
    setCollectionTime(dt.toISOString().substring(0, 16));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form Card */}
      <div className="bg-white rounded-3xl p-5 md:p-6 border border-amber-100 shadow-sm flex flex-col">
        <h2 className="text-base font-black text-amber-950 uppercase tracking-wide flex items-center gap-2 mb-4">
          <Plus className="h-5 w-5 text-amber-600" />
          <span>{editingId ? t.editSupply : t.addSupply}</span>
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Farmer Name input */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-amber-900 tracking-wide uppercase">
              {t.farmerName} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              className="px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-medium text-amber-950 focus:outline-none focus:border-amber-500"
              placeholder="e.g. Samuel Lenolkulal"
              required
            />
          </div>

          {/* Litres slider & input (tactile feedback) */}
          <div className="flex flex-col gap-1.5 bg-amber-50/20 p-3 rounded-2xl border border-amber-100">
            <label className="text-xs font-bold text-amber-900 tracking-wide uppercase flex justify-between">
              <span>{language === 'en' ? 'Milk Quantity' : 'Kiasi cha Maziwa'} <span className="text-red-500">*</span></span>
              <span className="text-sm font-black text-amber-950 font-mono">{litres} {language === 'en' ? 'Litres' : 'Lita'}</span>
            </label>
            <input
              type="range"
              min="1"
              max="150"
              value={litres}
              onChange={(e) => setLitres(parseInt(e.target.value))}
              className="w-full h-2 bg-amber-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
            />
            <div className="flex justify-between text-xxs font-extrabold text-amber-700 font-mono">
              <span>1 Ltr</span>
              <span>50 Ltr</span>
              <span>100 Ltr</span>
              <span>150 Ltr+</span>
            </div>
          </div>

          {/* Village Selector */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-amber-900 tracking-wide uppercase">
              {t.village} <span className="text-red-500">*</span>
            </label>
            <select
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-semibold text-amber-950 focus:outline-none focus:border-amber-500"
            >
              <option value="Bisil Plains">Bisil Plains (Kajiado Central)</option>
              <option value="Enkorika Hills">Enkorika Hills (Mashuuru)</option>
              <option value="Namanga Border">Namanga Border (Kajiado South)</option>
              <option value="Kajiado Town">Kajiado Town (Metro Center)</option>
              <option value="Isinya Wards">Isinya Wards (Kajiado East)</option>
            </select>
          </div>

          {/* Collection Time Picker */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-amber-900 tracking-wide uppercase">
              {t.collectionTime} <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={collectionTime}
              onChange={(e) => setCollectionTime(e.target.value)}
              className="px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-medium text-amber-950 focus:outline-none focus:border-amber-500 font-mono"
              required
            />
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-amber-900 tracking-wide uppercase">
              {t.notes}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-medium text-amber-950 focus:outline-none focus:border-amber-500"
              placeholder={language === 'en' ? 'Cow feed type, container detail...' : 'Aina ya chakula, aina ya chombo...'}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 mt-2">
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black uppercase shadow tracking-wider transition-all"
            >
              <Save className="h-4 w-4" />
              <span>{editingId ? t.save : t.addSupply}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setNotes('');
                }}
                className="px-4 py-3 bg-amber-100 text-amber-800 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-amber-250 transition-all"
              >
                {t.cancel}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Supplies Listing */}
      <div className="lg:col-span-2 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-amber-950 uppercase tracking-wide">
              {t.allSupplies}
            </h2>
            <p className="text-xs text-amber-700 font-medium">Click and edit any registered batch to modify metrics offline</p>
          </div>
          <span className="bg-amber-100 text-amber-900 font-mono font-bold text-xs px-3 py-1 rounded-full border border-amber-200">
            {supplies.length} Batches
          </span>
        </div>

        {supplies.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-amber-100 shadow-sm text-center flex flex-col items-center justify-center">
            <p className="text-sm text-amber-700 font-medium italic">{t.noSupplies}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {supplies.map((supply) => {
              const b = getSpoilageInfo(supply.collectionTime, language);
              const customId = supply.id.startsWith('s-temp-') || supply.id.length > 8; // queued locally if randomized decimal 
              
              return (
                <div
                  key={supply.id}
                  className={`bg-white rounded-3xl p-5 border shadow-sm transition-all flex flex-col justify-between ${
                    b.state === 'expired' ? 'border-red-200 opacity-65' : 'border-amber-100 hover:border-amber-300'
                  }`}
                >
                  <div>
                    {/* Header: Farmer & Status */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="font-extrabold text-amber-950 tracking-tight leading-snug">
                          {supply.farmerName}
                        </h3>
                        <p className="text-xxs text-amber-700 uppercase tracking-widest flex items-center gap-1 font-bold">
                          <MapPin className="h-3 w-3 text-amber-600" />
                          <span>{supply.village}</span>
                        </p>
                      </div>

                      {/* Network Sync label helper */}
                      {customId && (
                        <span className="bg-orange-100 text-orange-850 px-2.5 py-0.5 rounded text-xxs font-mono shrink-0 uppercase font-black tracking-wider animate-pulse border border-orange-200">
                          Offline Store
                        </span>
                      )}
                    </div>

                    {/* Volume Circle display */}
                    <div className="flex items-center gap-3.5 my-3 pointer-events-none">
                      <div className="bg-gradient-to-br from-amber-100 to-amber-200 rounded-2xl w-14 h-14 flex flex-col items-center justify-center border border-amber-250 shadow-inner">
                        <span className="text-lg font-black text-amber-950 font-mono">{supply.litres}</span>
                        <span className="text-xxs tracking-wider uppercase font-extrabold text-amber-800 leading-none">Ltrs</span>
                      </div>

                      {/* Expiry Badge */}
                      <div className={`p-2.5 rounded-xl border flex-1 text-xs font-semibold ${b.bgColorClass} ${b.textClass}`}>
                        <div className="flex items-center gap-1 mb-0.5">
                          <Clock className="h-3.5 w-3.5" />
                          <span className="font-extrabold">{b.countdown}</span>
                        </div>
                        <span className="text-xxs leading-relaxed font-medium block">
                          {language === 'en' ? b.labelEn : b.labelSw}
                        </span>
                      </div>
                    </div>

                    {/* Metadata line */}
                    <div className="flex flex-col gap-1 text-xxs font-semibold text-amber-900 border-t border-amber-50 pt-2.5 mt-2">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-amber-600" />
                        <span>{language === 'en' ? 'Collected' : 'Ilikamuliwa'}: {new Date(supply.collectionTime).toLocaleString()}</span>
                      </div>
                      {supply.notes && (
                        <div className="flex items-start gap-1">
                          <MessageSquare className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
                          <span className="italic line-clamp-1">"{supply.notes}"</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center justify-between border-t border-amber-50 pt-3 mt-3">
                    {/* Status bubble */}
                    <span className={`text-xxs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                      supply.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-150'
                        : supply.status === 'rejected'
                        ? 'bg-red-50 text-red-800 border border-red-150'
                        : 'bg-amber-50 text-amber-800 border border-amber-150'
                    }`}>
                      {supply.status === 'accepted' ? t.acceptedStatus : supply.status === 'rejected' ? t.rejectedStatus : t.pendingStatus}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(supply)}
                        className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-950 rounded-xl border border-amber-150 transition-all hover:scale-105"
                        title={t.editSupply}
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteSupply(supply.id)}
                        className="p-2 bg-red-50 hover:bg-red-100 text-red-800 rounded-xl border border-red-150 transition-all hover:scale-105"
                        title={t.deleteSupply}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
