import React from 'react';
import { Check, X } from 'lucide-react';
import {
  FOOTWEAR_CATALOG,
  HAIR_COLORS,
  OUTFIT_SWATCHES,
  SKIN_TONES,
} from '../game/catalog';
import type { CharacterConfig, HairStyle, OutfitStyle } from '../game/types';

interface CustomizationModalProps {
  config: CharacterConfig;
  ownedShoeIds: string[];
  onChange: (next: CharacterConfig) => void;
  onClose: () => void;
}

const HAIR_STYLES: Array<{ id: HairStyle; label: string }> = [
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'long', label: 'Long Flow' },
  { id: 'bun', label: 'Gajra Bun' },
];

const OUTFIT_STYLES: Array<{ id: OutfitStyle; label: string }> = [
  { id: 'kurti', label: 'Modern Kurti' },
  { id: 'fusion', label: 'Indo-Western' },
  { id: 'street', label: 'City Chic' },
];

export const CustomizationModal: React.FC<CustomizationModalProps> = ({
  config,
  ownedShoeIds,
  onChange,
  onClose,
}) => {
  const ownedShoes = FOOTWEAR_CATALOG.filter((s) => ownedShoeIds.includes(s.id));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end p-4 pointer-events-none">
      <div className="fixed inset-0 bg-black/35 pointer-events-auto" onClick={onClose} />

      <div
        className="relative z-10 pointer-events-auto w-[min(92vw,340px)] max-h-[90vh] rounded-3xl border border-amber-400/40 text-stone-100 shadow-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: 'rgba(22, 18, 30, 0.96)' }}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div>
            <h2 className="font-display font-bold text-base text-amber-300">Customize Divyanshu</h2>
            <p className="text-[11px] text-stone-400">Changes appear live in 3D</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close customization"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sheet-scroll p-5 space-y-5">
          {/* Outfit Style */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">Outfit Style</div>
            <div className="grid grid-cols-3 gap-1.5">
              {OUTFIT_STYLES.map((st) => (
                <button
                  key={st.id}
                  onClick={() => onChange({ ...config, outfitStyle: st.id })}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors ${
                    config.outfitStyle === st.id
                      ? 'bg-amber-400 text-stone-950'
                      : 'bg-white/10 text-stone-200 hover:bg-white/15'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Top Color */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">Kurti / Top Color</div>
            <div className="flex flex-wrap gap-2">
              {OUTFIT_SWATCHES.map((sw) => (
                <button
                  key={sw.color}
                  onClick={() => onChange({ ...config, topColor: sw.color })}
                  title={sw.label}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer ${
                    config.topColor === sw.color ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: sw.color }}
                >
                  {config.topColor === sw.color && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              ))}
            </div>
          </div>

          {/* Dupatta / Accent Color */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">Dupatta / Sash Color</div>
            <div className="flex flex-wrap gap-2">
              {OUTFIT_SWATCHES.map((sw) => (
                <button
                  key={`d-${sw.color}`}
                  onClick={() => onChange({ ...config, dupattaColor: sw.color })}
                  title={sw.label}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer ${
                    config.dupattaColor === sw.color ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: sw.color }}
                >
                  {config.dupattaColor === sw.color && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Color */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">Bottom / Palazzo Color</div>
            <div className="flex flex-wrap gap-2">
              {OUTFIT_SWATCHES.map((sw) => (
                <button
                  key={`b-${sw.color}`}
                  onClick={() => onChange({ ...config, bottomColor: sw.color })}
                  title={sw.label}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer ${
                    config.bottomColor === sw.color ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: sw.color }}
                >
                  {config.bottomColor === sw.color && <Check className="w-4 h-4 text-stone-900 drop-shadow" />}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Style & Color */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">Hair Style</div>
            <div className="grid grid-cols-3 gap-1.5 mb-2.5">
              {HAIR_STYLES.map((hs) => (
                <button
                  key={hs.id}
                  onClick={() => onChange({ ...config, hairStyle: hs.id })}
                  className={`py-2 rounded-xl text-[11px] font-semibold cursor-pointer ${
                    config.hairStyle === hs.id
                      ? 'bg-amber-400 text-stone-950'
                      : 'bg-white/10 text-stone-200'
                  }`}
                >
                  {hs.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {HAIR_COLORS.map((hc) => (
                <button
                  key={hc.color}
                  onClick={() => onChange({ ...config, hairColor: hc.color })}
                  title={hc.label}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                    config.hairColor === hc.color ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hc.color }}
                />
              ))}
            </div>
          </div>

          {/* Skin Tone */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">Skin Tone</div>
            <div className="flex gap-2">
              {SKIN_TONES.map((st) => (
                <button
                  key={st.color}
                  onClick={() => onChange({ ...config, skinColor: st.color })}
                  title={st.label}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                    config.skinColor === st.color ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: st.color }}
                />
              ))}
            </div>
          </div>

          {/* Owned DD Footwear */}
          <div>
            <div className="text-xs font-semibold text-stone-300 mb-2">
              Wardrobe Footwear ({ownedShoes.length}/{FOOTWEAR_CATALOG.length})
            </div>
            <div className="space-y-1.5">
              {ownedShoes.map((sh) => {
                const equipped = config.equippedShoeId === sh.id;
                return (
                  <button
                    key={sh.id}
                    onClick={() => onChange({ ...config, equippedShoeId: sh.id })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left cursor-pointer ${
                      equipped
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded-md border border-white/30 shrink-0"
                        style={{ backgroundColor: sh.primaryColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{sh.name}</div>
                        <div className="text-[10px] text-stone-400 capitalize">{sh.category}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-amber-300">
                      {equipped ? 'Worn' : 'Wear'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-3.5 border-t border-white/10 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
