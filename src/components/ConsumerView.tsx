/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Milk, ShoppingCart, CheckCircle2, XCircle, Clock, MapPin, Phone, User, Compass, HelpCircle } from 'lucide-react';
import { MilkSupply, ConsumerOrder, Language } from '../types';
import { getSpoilageInfo } from './HerderView';
import { translations } from '../lib/translations';

interface ConsumerViewProps {
  supplies: MilkSupply[];
  orders: ConsumerOrder[];
  onAddOrder: (order: Omit<ConsumerOrder, 'id' | 'createdAt' | 'status'>) => void;
  onCancelOrder: (id: string) => void;
  language: Language;
  currentUser: any;
}

export default function ConsumerView({
  supplies,
  orders,
  onAddOrder,
  onCancelOrder,
  language,
  currentUser,
}: ConsumerViewProps) {
  const t = translations[language];

  // Active supply targeted for reservation
  const [selectedSupply, setSelectedSupply] = useState<MilkSupply | null>(null);

  // Form states
  const [customerName, setCustomerName] = useState('Mary Wanjiku Mwangi');
  const [phoneNumber, setPhoneNumber] = useState('0712345678');
  const [litresRequested, setLitresRequested] = useState<number>(5);

  // Auto pre-populate user credentials
  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setPhoneNumber(currentUser.phone);
    }
  }, [currentUser]);

  // Filter out supplies that are accepted and not expired yet
  const availableSupplies = supplies
    .filter(s => s.status === 'accepted')
    .map(s => {
      const spoilage = getSpoilageInfo(s.collectionTime, language);
      return { ...s, spoilage };
    })
    .filter(s => s.spoilage.state !== 'expired');

  const handleCreateReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupply) return;
    if (!customerName || !phoneNumber || litresRequested <= 0) {
      alert('Kindly fill in your accurate name and M-PESA phone number!');
      return;
    }

    if (litresRequested > selectedSupply.litres) {
      alert(`Oops! You cannot request more than the total available volume (${selectedSupply.litres} Litres).`);
      return;
    }

    onAddOrder({
      consumerId: 'u-consumer1',
      customerName,
      phoneNumber,
      litresRequested,
      supplyId: selectedSupply.id
    });

    // Close the module drawer
    setSelectedSupply(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. FRESH MILK LISTINGS */}
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-base font-black text-amber-950 uppercase tracking-wide flex items-center gap-2">
            <Compass className="h-5 w-5 text-amber-600 animate-spin" style={{ animationDuration: '6s' }} />
            <span>Available Fresh Milk Listings</span>
          </h2>
          <p className="text-xs text-amber-700 font-medium">Click and book direct farm fresh milk before it decays over noon hours</p>
        </div>

        {availableSupplies.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-amber-100 shadow-sm text-center flex flex-col items-center justify-center">
            <p className="text-sm text-amber-700 font-medium italic">{t.noMilkAvailable}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {availableSupplies.map((supply) => (
              <div
                key={supply.id}
                className="bg-white hover:bg-amber-50/20 rounded-3xl p-5 border border-amber-100 shadow-sm transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    {/* Location Badge */}
                    <span className="inline-flex items-center gap-1 bg-amber-100/60 text-amber-950 text-xxs font-extrabold px-2.5 py-0.5 rounded-full mb-2">
                      <MapPin className="h-3 w-3 text-amber-600" />
                      <span>{supply.village}</span>
                    </span>

                    <h3 className="font-extrabold text-amber-950 text-sm tracking-tight leading-none mb-1">
                      {supply.farmerName}
                    </h3>
                    <p className="text-xxs text-amber-700 italic">
                      {supply.notes || 'Natural cow milk filtered with hygienic practices.'}
                    </p>
                  </div>

                  {/* Quantity Display */}
                  <div className="text-right shrink-0">
                    <p className="text-2xl font-black text-amber-950 font-mono leading-none">
                      {supply.litres} <span className="text-xs font-semibold">LTR</span>
                    </p>
                    <span className="text-xxs text-amber-800 font-bold uppercase tracking-wider block mt-0.5">
                      Available Stock
                    </span>
                  </div>
                </div>

                {/* Spoilage prediction feedback box */}
                <div className="flex items-center justify-between gap-2 bg-amber-50/40 p-2.5 rounded-2xl border border-amber-100 border-dashed my-3.5">
                  <span className="text-xxs font-black text-amber-900">DECAY PROGRESSOR:</span>
                  <span className={`text-xxs font-bold px-2 py-0.5 rounded ${supply.spoilage.colorClass}`}>
                    {supply.spoilage.countdown}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-amber-50 pt-3">
                  <span className="text-xxs text-amber-750 font-bold">
                    Milking log: {new Date(supply.collectionTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  
                  <button
                    onClick={() => {
                      setSelectedSupply(supply);
                      setLitresRequested(Math.min(5, supply.litres));
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>Reserve / Weka Akiba</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dynamic Modal Reservation Drawer */}
        {selectedSupply && (
          <div className="bg-amber-50 rounded-3xl p-5 border border-amber-200 mt-2">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-sm font-black text-amber-950 uppercase tracking-tight">
                ✍️ Book Reservation Ticket
              </h3>
              <button
                onClick={() => setSelectedSupply(null)}
                className="text-amber-800 hover:text-amber-950 font-bold text-xs bg-white px-2 py-1 rounded-full border border-amber-200"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleCreateReservation} className="flex flex-col gap-3">
              {/* Target batch detail */}
              <div className="bg-white p-3 rounded-xl border border-amber-150 text-xxs font-semibold text-amber-900 leading-snug">
                <span>MILK SOURCE: <strong className="text-amber-950">{selectedSupply.farmerName} ({selectedSupply.village})</strong></span>
                <span className="block mt-0.5">Maximum stock limit: <strong className="text-amber-950">{selectedSupply.litres} Litres</strong></span>
              </div>

              {/* Litres needed */}
              <div className="flex flex-col gap-1">
                <label className="text-xxs font-black text-amber-900 uppercase">
                  {t.litresRequested}
                </label>
                <input
                  type="number"
                  value={litresRequested}
                  onChange={(e) => setLitresRequested(Math.min(selectedSupply.litres, parseInt(e.target.value) || 1))}
                  className="px-3.5 py-2 bg-white border border-amber-200 rounded-xl text-xs font-bold text-amber-950"
                  min="1"
                  max={selectedSupply.litres}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {/* Customer name */}
                <div className="flex flex-col gap-1">
                  <label className="text-xxs font-black text-amber-900 uppercase flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>{t.customerName}</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="px-3.5 py-2 bg-white border border-amber-200 rounded-xl text-xs font-semibold text-amber-950"
                    placeholder="Mary Wanjiku"
                    required
                  />
                </div>

                {/* Phone number */}
                <div className="flex flex-col gap-1">
                  <label className="text-xxs font-black text-amber-900 uppercase flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    <span>{t.phoneNumber}</span>
                  </label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="px-3.5 py-2 bg-white border border-amber-200 rounded-xl text-xs font-semibold text-amber-950 font-mono"
                    placeholder="e.g. 0712345678"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm Reservation Order</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 2. ORDER TICKETS TRACKER */}
      <div className="bg-white rounded-3xl p-5 md:p-6 border border-amber-100 shadow-sm flex flex-col gap-4">
        <div>
          <h2 className="text-base font-black text-amber-950 uppercase tracking-wide flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-amber-600" />
            <span>{t.activeOrders}</span>
          </h2>
          <p className="text-xs text-amber-700 font-medium">Verify your active lockups and show checkout tickets to local shops</p>
        </div>

        <div className="flex flex-col gap-3.5 max-h-120 overflow-y-auto pr-1">
          {orders.length === 0 ? (
            <p className="text-xs text-amber-700 italic text-center py-8">No reservations processed under this phone number.</p>
          ) : (
            orders.map((order) => {
              const matchedSupply = supplies.find(s => s.id === order.supplyId);
              
              return (
                <div
                  key={order.id}
                  className={`p-4 rounded-2xl border flex flex-col justify-between transition-all ${
                    order.status === 'cancelled'
                      ? 'border-gray-150 bg-gray-50/50 opacity-60'
                      : order.status === 'completed'
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-amber-200 bg-amber-50/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5 mb-2">
                    <div>
                      {/* Ticket tag */}
                      <span className="inline-block bg-amber-100 text-amber-950 text-xxs font-mono font-bold px-2 py-0.5 rounded mb-1">
                        TICKET ID: #{order.id}
                      </span>
                      <h4 className="font-extrabold text-amber-950 text-sm leading-none">
                        {order.litresRequested} Ltr Reservation
                      </h4>
                      <p className="text-xxs text-amber-700 font-bold mt-1">
                        Locally Sourced: {matchedSupply ? matchedSupply.farmerName : 'Central Hub Allocator'}
                      </p>
                    </div>

                    {/* Status Badge */}
                    <span className={`text-xxs font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      order.status === 'reserved'
                        ? 'bg-amber-100 text-amber-805 border border-amber-205'
                        : order.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {order.status === 'reserved' ? 'Reserved' : order.status === 'completed' ? 'Picked Up' : 'Cancelled'}
                    </span>
                  </div>

                  {/* Customer details verification block */}
                  <div className="bg-white/80 p-2.5 rounded-xl border border-amber-100/50 text-xxs font-semibold text-amber-900 my-2.5">
                    <p className="flex items-center gap-1"><User className="h-3 w-3 text-amber-700" /> Buyer: {order.customerName}</p>
                    <p className="flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3 text-amber-700 font-mono" /> M-PESA: {order.phoneNumber}</p>
                  </div>

                  {/* Reservation cancel option */}
                  {order.status === 'reserved' && (
                    <div className="flex items-center justify-between border-t border-amber-50 pt-2.5 mt-1.5">
                      <span className="text-xxs text-amber-750 font-bold flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Pickup within 2 hours
                      </span>

                      <button
                        onClick={() => onCancelOrder(order.id)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xxs font-bold transition-all"
                      >
                        <XCircle className="h-3 w-3" />
                        <span>{t.cancelReservation}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Pickup Warning Footer Box */}
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-xxs leading-relaxed font-semibold text-amber-900 mt-2">
          <span>⚠️ PICKUP GUIDANCE:</span>
          <p className="mt-1">
            Always present your M-PESA payment number and Ticket ID to the shop keeper at the cooperative counter. Reserved milk is allocated on FIFO logic and cannot be held indefinitely.
          </p>
        </div>
      </div>
    </div>
  );
}
