import React from 'react';
import { Check, ShoppingBag, X } from 'lucide-react';
import type { FootwearItem } from '../game/types';

interface FootwearModalProps {
  item: FootwearItem;
  owned: boolean;
  equipped: boolean;
  coins: number;
  onBuy: (item: FootwearItem) => void;
  onEquip: (shoeId: string) => void;
  onClose: () => void;
}

export const FootwearModal: React.FC<FootwearModalProps> = ({
  item,
  owned,
  equipped,
  coins,
  onBuy,
  onEquip,
  onClose,
}) => {
  const canAfford = coins >= item.price;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/55" onClick={onClose} />
      <div
        className="relative z-10 w-[min(92vw,380px)] rounded-3xl border border-amber-400/45 text-stone-100 shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'rgba(26, 18, 28, 0.97)' }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <div className="text-[10px] font-semibold tracking-widest uppercase text-amber-300">
              DD Footwear Company · {item.category}
            </div>
            <h3 className="font-display font-bold text-lg text-white leading-tight">{item.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Color swatch preview card */}
          <div
            className="h-24 rounded-2xl border border-white/15 flex items-center justify-center gap-4"
            style={{
              background: `linear-gradient(135deg, ${item.primaryColor} 0%, ${item.accentColor} 100%)`,
            }}
          >
            <div className="px-4 py-1.5 rounded-full bg-stone-950/75 text-amber-200 font-mono-num font-bold text-sm">
              {item.price === 0 ? 'Signature Free' : `₹${item.price.toLocaleString('en-IN')}`}
            </div>
          </div>

          <p className="text-xs text-stone-300 leading-relaxed">{item.description}</p>

          {/* Comfort & Style bars */}
          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-[11px] text-stone-300 mb-1">
                <span>Comfort</span>
                <span className="font-mono-num text-amber-300">{item.comfort}/100</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${item.comfort}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-stone-300 mb-1">
                <span>Style</span>
                <span className="font-mono-num text-amber-300">{item.style}/100</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-amber-400 rounded-full" style={{ width: `${item.style}%` }} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-stone-400 pt-1">
            <span>Wallet balance</span>
            <span className="font-mono-num font-bold text-amber-300">₹{coins.toLocaleString('en-IN')}</span>
          </div>

          {owned ? (
            <button
              onClick={() => onEquip(item.id)}
              disabled={equipped}
              className={`w-full py-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                equipped
                  ? 'bg-emerald-700/60 text-emerald-100 cursor-default'
                  : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{equipped ? 'Currently Wearing' : 'Wear This Pair'}</span>
            </button>
          ) : (
            <button
              onClick={() => onBuy(item)}
              disabled={!canAfford}
              className={`w-full py-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                canAfford
                  ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                  : 'bg-white/10 text-stone-400 cursor-not-allowed'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {canAfford
                  ? `Buy & Wear · ₹${item.price.toLocaleString('en-IN')}`
                  : 'Not Enough Balance'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
