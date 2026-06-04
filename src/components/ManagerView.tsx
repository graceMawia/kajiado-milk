/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Check, X, ShieldAlert, Award, AlertCircle, ShoppingBag, Clock, MapPin, Sparkles } from 'lucide-react';
import { MilkSupply, DemandRequest, Language } from '../types';
import { getSpoilageInfo } from './HerderView';
import { translations } from '../lib/translations';

interface ManagerViewProps {
  supplies: MilkSupply[];
  demands: DemandRequest[];
  onAddDemand: (demand: Omit<DemandRequest, 'id' | 'createdAt'>) => void;
  onEditDemand: (demand: DemandRequest) => void;
  onEditSupply: (supply: MilkSupply) => void;
  language: Language;
}

export default function ManagerView({
  supplies,
  demands,
  onAddDemand,
  onEditDemand,
  onEditSupply,
  language,
}: ManagerViewProps) {
  const t = translations[language];

  // Forms states
  const [litresNeeded, setLitresNeeded] = useState<number>(30);
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [village, setVillage] = useState('Bisil Plains');
  const [notes, setNotes] = useState('');

  const handleCreateDemand = (e: React.FormEvent) => {
    e.preventDefault();
    if (litresNeeded <= 0 || !village) {
      alert('Please fill correct values!');
      return;
    }

    onAddDemand({
      litresNeeded,
      urgency,
      status: 'Open',
      village,
      notes
    });

    // Reset notes
    setNotes('');
  };

  const handleApproveSupply = (supply: MilkSupply) => {
    onEditSupply({
      ...supply,
      status: 'accepted'
    });
  };

  const handleRejectSupply = (supply: MilkSupply) => {
    onEditSupply({
      ...supply,
      status: 'rejected'
    });
  };

  // --------------------------------------------------
  // ALGORITHM: Smart FIFO (First-In-First-Out) Allocator
  // --------------------------------------------------
  const computeFIFOAllocations = () => {
    // 1. Get all accepted physical milk supplies that are not expired yet
    const safeSupplies = supplies
      .filter(s => s.status === 'accepted')
      .map(s => {
        const spoilage = getSpoilageInfo(s.collectionTime, language);
        return {
          ...s,
          spoilage,
          ageHours: (Date.now() - new Date(s.collectionTime).getTime()) / (60 * 60 * 1000)
        };
      })
      .filter(s => s.spoilage.state !== 'expired')
      // Sort descending by age: oldest safe milk first (highest age)
      .sort((a, b) => b.ageHours - a.ageHours);

    // 2. Get all open demand requests sorted by urgency (high first) and creation date
    const openDemands = demands
      .filter(d => d.status === 'Open')
      .map(d => ({ ...d }))
      .sort((a, b) => {
        const urgencyWeight = { high: 3, medium: 2, low: 1 };
        return urgencyWeight[b.urgency] - urgencyWeight[a.urgency];
      });

    const allocations: {
      supplyId: string;
      farmerName: string;
      village: string;
      litresUsed: number;
      demandId: string;
      demandVillage: string;
      targetLitres: number;
    }[] = [];

    // Track original litres remaining for allocation
    const supplyCapacity = safeSupplies.map(s => ({ id: s.id, farmerName: s.farmerName, village: s.village, remaining: s.litres }));
    
    // Perform matching
    for (const demand of openDemands) {
      let needed = demand.litresNeeded;
      
      for (const supply of supplyCapacity) {
        if (needed <= 0) break;
        if (supply.remaining <= 0) continue;

        const allocatedSales = Math.min(needed, supply.remaining);
        supply.remaining -= allocatedSales;
        needed -= allocatedSales;

        allocations.push({
          supplyId: supply.id,
          farmerName: supply.farmerName,
          village: supply.village,
          litresUsed: allocatedSales,
          demandId: demand.id,
          demandVillage: demand.village,
          targetLitres: demand.litresNeeded
        });
      }
    }

    return { allocations, safeSuppliesSorted: safeSupplies };
  };

  const { allocations, safeSuppliesSorted } = computeFIFOAllocations();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. SHORTAGE DEMAND CREATOR */}
      <div className="bg-white rounded-3xl p-5 border border-amber-100 shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="text-base font-black text-amber-950 uppercase tracking-wide flex items-center gap-2 mb-1.5">
            <ShoppingBag className="h-5 w-5 text-amber-600" />
            <span>{t.demandTitle}</span>
          </h2>
          <p className="text-xs text-amber-700 font-medium mb-4">
            Alert county herdsmen of required dairy shipments immediately
          </p>

          <form onSubmit={handleCreateDemand} className="flex flex-col gap-3.5">
            {/* Volume required */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-black text-amber-900 uppercase">
                {language === 'en' ? 'Litres Shortage' : 'Lita za dharura'}
              </label>
              <input
                type="number"
                value={litresNeeded}
                onChange={(e) => setLitresNeeded(parseInt(e.target.value) || 0)}
                className="px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-semibold text-amber-950 focus:outline-none"
                min="5"
                max="5000"
                required
              />
            </div>

            {/* Village dropdown */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-black text-amber-900 uppercase">
                {t.village}
              </label>
              <select
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-semibold text-amber-950 focus:outline-none"
              >
                <option value="Bisil Plains">Bisil Plains</option>
                <option value="Enkorika Hills">Enkorika Hills</option>
                <option value="Namanga Border">Namanga Border</option>
                <option value="Kajiado Town">Kajiado Town</option>
                <option value="Isinya Wards">Isinya Wards</option>
              </select>
            </div>

            {/* Urgency */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-black text-amber-900 uppercase">
                {t.urgency}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'low', label: t.lowUrgency, colorClass: 'border-amber-150 text-amber-805 hover:bg-amber-50' },
                  { value: 'medium', label: t.mediumUrgency, colorClass: 'border-amber-300 text-amber-900 hover:bg-amber-50' },
                  { value: 'high', label: t.highUrgency, colorClass: 'border-red-300 text-red-900 hover:bg-red-50' }
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setUrgency(item.value as any)}
                    className={`px-2 py-2 border rounded-xl text-xxs font-black tracking-tight uppercase text-center transition-all ${
                      urgency === item.value 
                        ? 'bg-amber-950 text-amber-50 border-amber-950 shadow-sm'
                        : item.colorClass
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-black text-amber-900 uppercase">
                {language === 'en' ? 'Shortage Context' : 'Maelezo ya Uhaba'}
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="px-3.5 py-2 bg-amber-50/40 border border-amber-200 rounded-xl text-sm font-medium text-amber-950 focus:outline-none placeholder:text-amber-500"
                placeholder="Specific shop coordinates, pickup timeline..."
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow"
            >
              <Plus className="h-4 w-4" />
              <span>{t.addDemand}</span>
            </button>
          </form>
        </div>
      </div>

      {/* 2. INCOMING QUALITY INSPECTOR (Accept/Reject milk supply) */}
      <div className="bg-white rounded-3xl p-5 border border-amber-100 shadow-sm flex flex-col gap-4">
        <div>
          <h2 className="text-base font-black text-amber-950 uppercase tracking-wide flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            <span>Inspection & Intake</span>
          </h2>
          <p className="text-xs text-amber-700 font-medium">Verify herder quality logs before adding to FIFO distribution pools</p>
        </div>

        <div className="flex flex-col gap-3.5 max-h-120 overflow-y-auto pr-1">
          {supplies.length === 0 ? (
            <p className="text-xs text-amber-700 italic text-center py-6">No herder registers submitted.</p>
          ) : (
            supplies.map((supply) => {
              const b = getSpoilageInfo(supply.collectionTime, language);
              return (
                <div
                  key={supply.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    supply.status === 'accepted'
                      ? 'border-emerald-250 bg-emerald-50/30'
                      : supply.status === 'rejected'
                      ? 'border-red-200 bg-red-50/30'
                      : 'border-amber-200 bg-amber-50/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5 mb-2">
                    <div>
                      <h4 className="font-bold text-amber-950 text-xs">{supply.farmerName}</h4>
                      <p className="text-xxs text-amber-700 font-bold flex items-center gap-1">
                        <MapPin className="h-2.5 w-2.5" />
                        <span>{supply.village}</span>
                      </p>
                    </div>
                    {/* Size tag */}
                    <span className="bg-amber-100 border border-amber-200 text-amber-950 px-2 py-0.5 rounded-lg text-xxs font-black font-mono">
                      {supply.litres} L
                    </span>
                  </div>

                  {/* Spoilage feedback indicator line */}
                  <div className="flex items-center justify-between text-xxs font-black mb-2.5 p-1 rounded bg-white">
                    <span className="text-amber-900 tracking-wider">TEMP DECAY COUNTER:</span>
                    <span className={b.textClass}>{b.countdown}</span>
                  </div>

                  {/* Actions for Pending or state correction */}
                  <div className="flex items-center justify-between gap-2 border-t border-amber-100 pt-2.5 mt-1">
                    <span className="text-xxs text-amber-750 font-bold tracking-tight">
                      Current Status: <strong className="uppercase">{supply.status}</strong>
                    </span>

                    <div className="flex items-center gap-1">
                      {supply.status !== 'accepted' && (
                        <button
                          onClick={() => handleApproveSupply(supply)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xxs font-bold transition-all"
                          title="Approve / Mark Clean"
                        >
                          <Check className="h-3 w-3" />
                          <span>Approve</span>
                        </button>
                      )}
                      {supply.status !== 'rejected' && (
                        <button
                          onClick={() => handleRejectSupply(supply)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xxs font-bold transition-all"
                          title="Mark Rejected / Sourced"
                        >
                          <X className="h-3 w-3" />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. FIFO COOPERATIVE ALLOCATION ENGINE (Matching output summary) */}
      <div className="bg-amber-950 text-amber-50 rounded-3xl p-5 md:p-6 shadow-md border border-amber-900 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5 text-amber-200">
            <Sparkles className="h-5 w-5 text-amber-400 animate-pulse" />
            <span className="text-xs font-black tracking-widest uppercase">{t.matchingEngine}</span>
          </div>
          <h3 className="text-sm font-black text-white uppercase tracking-tight mb-2.5">
            {t.recommendedMatch}
          </h3>
          <p className="text-xxs text-amber-250 leading-relaxed font-semibold mb-4 border-b border-amber-900/60 pb-3">
            {t.matchingExplanation}
          </p>

          <div className="flex flex-col gap-3 max-h-85 overflow-y-auto pr-1">
            {allocations.length === 0 ? (
              <div className="bg-amber-900/30 rounded-2xl p-4 text-center border border-amber-900">
                <AlertCircle className="h-5 w-5 text-amber-300 mx-auto mb-1.5" />
                <p className="text-xxs text-amber-200 font-semibold italic">
                  Ensure you have: 1. Approved batches under 'Inspection' AND 2. Created shortage notices under 'Milk Demand'.
                </p>
              </div>
            ) : (
              allocations.map((alloc, idx) => (
                <div
                  key={idx}
                  className="bg-amber-900/40 p-3 rounded-2xl border border-amber-800/80 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-xxs font-extrabold tracking-wide text-amber-200">
                    <span className="bg-amber-800 text-white px-2 py-0.5 rounded font-mono uppercase">
                      MATCH #{idx + 1} (FIFO PROMPT)
                    </span>
                    <span className="text-white font-mono">{alloc.litresUsed} Litres Allocated</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1 bg-amber-950/40 p-2 rounded-xl text-xx text-amber-100">
                    <div>
                      <span className="block text-xxs font-black uppercase text-amber-400">SOURCE HERDER:</span>
                      <span className="font-extrabold block text-white truncate">{alloc.farmerName}</span>
                      <span className="text-xxs">{alloc.village}</span>
                    </div>
                    <div className="border-l border-amber-900/50 pl-2">
                      <span className="block text-xxs font-black uppercase text-amber-400">DESTINATION SHOP:</span>
                      <span className="font-extrabold block text-white truncate">{alloc.demandVillage}</span>
                      <span className="text-xxs">Cooperative Center</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Informative algorithm summary statistics */}
        <div className="bg-amber-900 p-3 rounded-xl mt-4 border border-amber-800/50 text-xxs text-amber-200 font-semibold leading-relaxed">
          <span className="text-amber-400 font-bold uppercase block mb-0.5">FIFO LOGIC SUMMARY:</span>
          <span>
            Allocating {allocations.length} distinct logistics matches. Loaded {safeSuppliesSorted.length} safe batches in queuing queue. Older milk prioritized first to ensure zero spoilage at target destination centers.
          </span>
        </div>
      </div>
    </div>
  );
}
