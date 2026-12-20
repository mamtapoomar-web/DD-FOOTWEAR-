import React from 'react';
import { Cloud, CloudOff, Home, LogOut, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { TimePreset, WeatherMode } from '../game/types';

interface PauseModalProps {
  timePreset: TimePreset;
  weather: WeatherMode;
  autoTimeCycle: boolean;
  muted: boolean;
  cloudUserName: string | null;
  cloudSyncText: string;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onManualCloudSave: () => void;
  onResume: () => void;
  onSetTime: (preset: TimePreset) => void;
  onSetWeather: (mode: WeatherMode) => void;
  onToggleAutoTime: (enabled: boolean) => void;
  onToggleMute: () => void;
  onRespawn: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  timePreset,
  weather,
  autoTimeCycle,
  muted,
  cloudUserName,
  cloudSyncText,
  onGoogleSignIn,
  onGoogleSignOut,
  onManualCloudSave,
  onResume,
  onSetTime,
  onSetWeather,
  onToggleAutoTime,
  onToggleMute,
  onRespawn,
  onTitle,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={onResume} />
      <div
        className="relative z-10 w-[min(92vw,390px)] max-h-[92vh] overflow-y-auto sheet-scroll rounded-3xl border border-amber-400/40 text-stone-100 shadow-2xl p-6 space-y-5"
        style={{ backgroundColor: 'rgba(22, 18, 30, 0.97)' }}
      >
        <div className="text-center">
          <div className="text-[11px] text-amber-300 tracking-[0.2em] uppercase font-display font-semibold">
            DD Footwear World
          </div>
          <h2 className="font-display font-bold text-2xl text-white mt-0.5">Paused</h2>
        </div>

        {/* Cloud Save / Google Account */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {cloudUserName ? (
                <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <CloudOff className="w-4 h-4 text-stone-400 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {cloudUserName ? cloudUserName : 'Cloud Save'}
                </div>
                <div className="text-[10px] text-stone-400 truncate">{cloudSyncText}</div>
              </div>
            </div>
            {cloudUserName ? (
              <button
                onClick={onGoogleSignOut}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 cursor-pointer shrink-0"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          {cloudUserName ? (
            <button
              onClick={onManualCloudSave}
              className="w-full py-2 rounded-xl bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Sync Progress Now
            </button>
          ) : (
            <button
              onClick={onGoogleSignIn}
              className="w-full py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-950 text-xs font-semibold cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>

        {/* Time of Day */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-stone-300">Time of Day</span>
            <button
              onClick={() => onToggleAutoTime(!autoTimeCycle)}
              className="text-[11px] font-semibold text-amber-300 cursor-pointer"
            >
              Auto Cycle: {autoTimeCycle ? 'On' : 'Off'}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['morning', 'afternoon', 'sunset', 'night'] as TimePreset[]).map((tp) => (
              <button
                key={tp}
                onClick={() => onSetTime(tp)}
                className={`py-2 rounded-xl text-[11px] font-semibold capitalize cursor-pointer ${
                  timePreset === tp ? 'bg-amber-400 text-stone-950' : 'bg-white/10 text-stone-200'
                }`}
              >
                {tp}
              </button>
            ))}
          </div>
        </div>

        {/* Weather */}
        <div>
          <div className="text-xs font-semibold text-stone-300 mb-2">Weather</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['clear', 'breeze', 'rain'] as WeatherMode[]).map((w) => (
              <button
                key={w}
                onClick={() => onSetWeather(w)}
                className={`py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                  weather === w ? 'bg-sky-400 text-stone-950' : 'bg-white/10 text-stone-200'
                }`}
              >
                {w === 'breeze' ? 'Golden Breeze' : w}
              </button>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-2 pt-1">
          <button
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-stone-950" />
            <span>Resume Game</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={onToggleMute}
              className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex flex-col items-center gap-1 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4" />}
              <span>{muted ? 'Unmute' : 'Sound'}</span>
            </button>
            <button
              onClick={() => {
                onRespawn();
                onResume();
              }}
              className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex flex-col items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-300" />
              <span>Showroom</span>
            </button>
            <button
              onClick={onTitle}
              className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex flex-col items-center gap-1 cursor-pointer"
            >
              <Home className="w-4 h-4 text-stone-200" />
              <span>Title</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
