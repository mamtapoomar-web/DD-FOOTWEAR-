import React from 'react';
import { Play } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between px-6 py-8 pointer-events-none select-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(16,14,26,0.52) 0%, rgba(16,14,26,0.12) 45%, rgba(16,14,26,0.72) 100%)',
      }}
    >
      {/* Top quiet brand marker */}
      <div className="w-full max-w-5xl flex items-center justify-between">
        <span className="font-display text-xs tracking-[0.22em] text-amber-200/90 font-semibold uppercase">
          DD Footwear Company · Open World
        </span>
      </div>

      {/* Bespoke inline SVG Title Lockup */}
      <div className="flex flex-col items-center text-center gap-5 pointer-events-auto my-auto">
        <svg
          viewBox="0 0 640 160"
          className="w-[min(86vw,560px)] h-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          aria-label="DIVYANSHU DD FOOTWEAR WORLD"
        >
          <defs>
            <linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="52%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="ivoryTitle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e7e5e4" />
            </linearGradient>
          </defs>

          {/* Ornamental crest line */}
          <line x1="120" y1="22" x2="275" y2="22" stroke="#eab308" strokeWidth="2" strokeOpacity="0.8" />
          <circle cx="320" cy="22" r="5" fill="#facc15" />
          <line x1="365" y1="22" x2="520" y2="22" stroke="#eab308" strokeWidth="2" strokeOpacity="0.8" />

          {/* Main hero name */}
          <text
            x="320"
            y="92"
            textAnchor="middle"
            fontFamily="Outfit, sans-serif"
            fontWeight="800"
            fontSize="74"
            letterSpacing="6"
            fill="url(#ivoryTitle)"
          >
            DIVYANSHU
          </text>

          {/* Subtitle ribbon */}
          <rect x="128" y="108" width="384" height="36" rx="18" fill="#4c1628" stroke="#eab308" strokeWidth="2" />
          <text
            x="320"
            y="132"
            textAnchor="middle"
            fontFamily="Outfit, sans-serif"
            fontWeight="700"
            fontSize="19"
            letterSpacing="3.5"
            fill="url(#goldTitle)"
          >
            DD FOOTWEAR WORLD
          </text>
        </svg>

        <button
          onClick={onStart}
          className="group flex items-center gap-3 px-10 py-3.5 rounded-full font-display font-bold text-lg tracking-wider text-stone-950 bg-amber-400 hover:bg-amber-300 active:scale-95 transition-transform shadow-[0_8px_28px_rgba(234,179,8,0.45)] cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
        >
          <Play className="w-5 h-5 fill-stone-950" />
          <span>PLAY</span>
        </button>
      </div>

      {/* Single flat control-hint line */}
      <div className="text-xs sm:text-sm text-stone-200/90 font-medium tracking-wide text-center">
        Joystick / WASD Move · Drag Rotate · Jump · E Interact · F Car · Mobile Friendly
      </div>
    </div>
  );
};
