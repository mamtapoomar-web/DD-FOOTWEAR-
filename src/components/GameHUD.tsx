import React, { useEffect, useRef, useState } from 'react';
import {
  Car,
  CloudRain,
  Compass,
  Hand,
  Pause,
  Shirt,
  Smartphone,
  Sun,
  Sunset,
  Moon,
  Volume2,
  VolumeX,
  Wind,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Zap,
  Bell,
} from 'lucide-react';
import { LANDMARK_MARKERS } from '../game/catalog';
import type { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  unreadMessages: number;
  onJoystickMove: (x: number, y: number) => void;
  onRunToggle: (running: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
  onToggleCar: () => void;
  onDriveInput: (patch: { gas?: boolean; brake?: boolean; steerLeft?: boolean; steerRight?: boolean }) => void;
  onHorn: () => void;
  onRotateCamera: (dx: number, dy: number) => void;
  onOpenPhone: () => void;
  onOpenCustomize: () => void;
  onCycleWeather: () => void;
  onCycleTime: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleCameraMode: () => void;
}

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  unreadMessages,
  onJoystickMove,
  onRunToggle,
  onJump,
  onInteract,
  onToggleCar,
  onDriveInput,
  onHorn,
  onRotateCamera,
  onOpenPhone,
  onOpenCustomize,
  onCycleWeather,
  onCycleTime,
  onToggleMute,
  onPause,
  onToggleCameraMode,
}) => {
  const [runActive, setRunActive] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const camPointerId = useRef<number | null>(null);
  const camLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const miniRef = useRef<HTMLCanvasElement | null>(null);

  // Draw crisp live minimap canvas
  useEffect(() => {
    const canvas = miniRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 96;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#18212b';
    ctx.fillRect(0, 0, size, size);

    const toMini = (wx: number, wz: number) => ({
      x: size / 2 + (wx / 145) * (size / 2),
      y: size / 2 + (wz / 145) * (size / 2),
    });

    // Roads
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const ew1 = toMini(-88, 0);
    const ew2 = toMini(88, 0);
    ctx.moveTo(ew1.x, ew1.y);
    ctx.lineTo(ew2.x, ew2.y);
    const ns1 = toMini(0, -6);
    const ns2 = toMini(0, 88);
    ctx.moveTo(ns1.x, ns1.y);
    ctx.lineTo(ns2.x, ns2.y);
    const s1 = toMini(-72, 58);
    const s2 = toMini(72, 58);
    ctx.moveTo(s1.x, s1.y);
    ctx.lineTo(s2.x, s2.y);
    ctx.stroke();

    // Landmarks
    LANDMARK_MARKERS.forEach((m) => {
      const p = toMini(m.x, m.z);
      ctx.fillStyle = m.color;
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    });

    // Waypoint
    if (hud.waypoint) {
      const wp = toMini(hud.waypoint.x, hud.waypoint.z);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cars
    hud.cars.forEach((c) => {
      const p = toMini(c.x, c.z);
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player heading chevron
    const pl = toMini(hud.playerX, hud.playerZ);
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [hud.playerX, hud.playerZ, hud.playerYaw, hud.cars, hud.waypoint]);

  // Joystick handlers
  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxR, -dy / maxR);
  };

  const handleJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  // Camera drag handlers (center open viewport)
  const handleCamDown = (e: React.PointerEvent) => {
    camPointerId.current = e.pointerId;
    camLastPos.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleCamMove = (e: React.PointerEvent) => {
    if (camPointerId.current !== e.pointerId) return;
    const dx = e.clientX - camLastPos.current.x;
    const dy = e.clientY - camLastPos.current.y;
    camLastPos.current = { x: e.clientX, y: e.clientY };
    onRotateCamera(dx * 0.0065, dy * 0.0045);
  };

  const handleCamUp = (e: React.PointerEvent) => {
    if (camPointerId.current !== e.pointerId) return;
    camPointerId.current = null;
  };

  const TimeIcon =
    hud.timePreset === 'night'
      ? Moon
      : hud.timePreset === 'sunset'
        ? Sunset
        : Sun;
  const WeatherIcon =
    hud.weather === 'rain' ? CloudRain : hud.weather === 'breeze' ? Wind : Sun;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Camera Drag Surface covering unobstructed center viewport */}
      <div
        className="absolute inset-0 pointer-events-auto cursor-grab active:cursor-grabbing"
        onPointerDown={handleCamDown}
        onPointerMove={handleCamMove}
        onPointerUp={handleCamUp}
        onPointerCancel={handleCamUp}
        aria-label="Drag to rotate camera"
      />

      {/* TOP-LEFT: Location, Clock, Weather, Balance */}
      <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none max-w-[52vw]">
        <div
          className="px-3.5 py-2 rounded-xl border border-amber-400/35 text-stone-50"
          style={{ backgroundColor: 'rgba(20, 18, 28, 0.82)' }}
        >
          <div className="font-display font-bold text-sm tracking-wide text-amber-300 leading-tight truncate">
            {hud.locationName}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-stone-200 mt-0.5 font-mono-num">
            <span>{formatClock(hud.gameTimeHours)}</span>
            <span className="text-stone-400">·</span>
            <span className="capitalize">{hud.weather}</span>
            <span className="text-stone-400">·</span>
            <span className="text-amber-300 font-bold">₹{hud.coins.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Driving Speedometer Strip */}
        {hud.isDriving && (
          <div
            className="flex items-center gap-3 px-3.5 py-1.5 rounded-xl border border-white/15 text-stone-50 w-fit"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
          >
            <div>
              <span className="font-mono-num font-bold text-xl leading-none text-amber-300">
                {hud.speedKmh}
              </span>
              <span className="text-[10px] text-stone-300 ml-1">km/h</span>
            </div>
            <div className="h-5 w-px bg-white/15" />
            <div className="text-[11px] text-stone-300">
              <span className="font-mono-num font-bold text-white mr-1">G{hud.gear}</span>
              <span>{hud.activeCarName}</span>
            </div>
          </div>
        )}

        {/* Active Waypoint indicator */}
        {hud.waypoint && (
          <div
            className="flex items-center gap-2 px-3 py-1 rounded-lg border border-amber-400/40 text-xs text-amber-200 w-fit"
            style={{ backgroundColor: 'rgba(20, 18, 28, 0.82)' }}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[140px]">{hud.waypoint.label}</span>
            <span className="font-mono-num text-amber-300 font-bold">{hud.waypointDistance}m</span>
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Quick Action Bar + Compact Minimap */}
      <div className="absolute top-3 right-3 flex items-start gap-2 pointer-events-auto">
        <div
          className="flex items-center gap-1 p-1 rounded-xl border border-white/15"
          style={{ backgroundColor: 'rgba(20, 18, 28, 0.82)' }}
        >
          <button
            onClick={onOpenCustomize}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-amber-200 hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
            title="Customize Divyanshu"
            aria-label="Customize character"
          >
            <Shirt className="w-5 h-5" />
          </button>
          <button
            onClick={onCycleTime}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-stone-100 hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
            title={`Time: ${hud.timePreset}`}
            aria-label="Cycle day and night"
          >
            <TimeIcon className="w-5 h-5" />
          </button>
          <button
            onClick={onCycleWeather}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-sky-300 hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
            title={`Weather: ${hud.weather}`}
            aria-label="Cycle weather"
          >
            <WeatherIcon className="w-5 h-5" />
          </button>
          <button
            onClick={onToggleCameraMode}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-stone-200 hover:bg-white/10 active:scale-95 transition-transform cursor-pointer text-[11px] font-display font-bold"
            title="Camera distance"
            aria-label="Switch camera view"
          >
            {hud.fpsMode === 'chase' ? '1X' : 'FAR'}
          </button>
          <button
            onClick={onToggleMute}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-stone-100 hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
            title="Mute audio"
            aria-label="Toggle audio"
          >
            {muted ? <VolumeX className="w-5 h-5 text-rose-300" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={onPause}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-stone-100 hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
            title="Pause"
            aria-label="Pause game"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>

        {/* Live Minimap (hidden on ultra-narrow viewports) */}
        <div
          className="hidden sm:block rounded-xl overflow-hidden border border-amber-400/40 shadow-lg"
          style={{ backgroundColor: '#18212b' }}
        >
          <canvas ref={miniRef} width={96} height={96} className="block w-[84px] h-[84px]" />
        </div>
      </div>

      {/* TOAST MESSAGE */}
      {hud.toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 pointer-events-none z-30">
          <div
            className="px-4 py-1.5 rounded-full border border-amber-400/45 text-xs font-medium text-amber-100 whitespace-nowrap shadow-md"
            style={{ backgroundColor: 'rgba(20, 18, 28, 0.9)' }}
          >
            {hud.toast}
          </div>
        </div>
      )}

      {/* NPC DIALOG BANNER */}
      {hud.npcDialog && (
        <div className="absolute bottom-36 left-1/2 -translate-x-1/2 w-[min(90vw,460px)] pointer-events-none z-30">
          <div
            className="px-4 py-3 rounded-2xl border border-amber-400/45 shadow-xl"
            style={{ backgroundColor: 'rgba(28, 18, 28, 0.94)' }}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-display font-bold text-sm text-amber-300">{hud.npcDialog.name}</span>
              <span className="text-[11px] text-stone-300">{hud.npcDialog.role}</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-100 leading-relaxed">{hud.npcDialog.line}</p>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Joystick (on foot) OR Steering Buttons (driving) */}
      <div className="absolute bottom-4 left-4 pointer-events-auto">
        {hud.isDriving ? (
          <div className="flex items-center gap-3">
            <button
              onPointerDown={() => onDriveInput({ steerLeft: true })}
              onPointerUp={() => onDriveInput({ steerLeft: false })}
              onPointerLeave={() => onDriveInput({ steerLeft: false })}
              onPointerCancel={() => onDriveInput({ steerLeft: false })}
              className="w-16 h-16 rounded-2xl border border-white/25 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(20, 18, 28, 0.78)' }}
              aria-label="Steer left"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>
            <button
              onPointerDown={() => onDriveInput({ steerRight: true })}
              onPointerUp={() => onDriveInput({ steerRight: false })}
              onPointerLeave={() => onDriveInput({ steerRight: false })}
              onPointerCancel={() => onDriveInput({ steerRight: false })}
              className="w-16 h-16 rounded-2xl border border-white/25 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(20, 18, 28, 0.78)' }}
              aria-label="Steer right"
            >
              <ChevronRight className="w-8 h-8" />
            </button>
          </div>
        ) : (
          <div
            ref={joyBaseRef}
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            className="relative w-28 h-28 rounded-full border-2 border-amber-300/45 flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'rgba(20, 18, 28, 0.52)' }}
            aria-label="Movement joystick"
          >
            <div className="w-12 h-12 rounded-full border border-white/20" />
            <div
              className="absolute w-12 h-12 rounded-full bg-amber-400 border-2 border-amber-100 shadow-lg pointer-events-none"
              style={{
                transform: `translate(${knob.x}px, ${knob.y}px)`,
              }}
            />
          </div>
        )}
      </div>

      {/* BOTTOM-RIGHT: Action Buttons */}
      <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2.5 pointer-events-auto">
        {/* Contextual Prompt Button (Shoes / Seats / Staff NPCs) */}
        {!hud.isDriving && hud.nearbyPrompt && (
          <button
            onClick={onInteract}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-sm shadow-lg active:scale-95 transition-transform cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            <span>
              {hud.nearbyPrompt.actionLabel} · {hud.nearbyPrompt.label}
            </span>
          </button>
        )}

        {/* Stand up button if sitting and somehow prompt is gone */}
        {!hud.isDriving && hud.isSitting && !hud.nearbyPrompt && (
          <button
            onClick={onInteract}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-amber-400 text-stone-950 font-display font-bold text-sm shadow-lg cursor-pointer"
          >
            <span>Stand Up</span>
          </button>
        )}

        {/* Driving pedals OR On-foot controls */}
        {hud.isDriving ? (
          <div className="flex items-end gap-2.5">
            <button
              onClick={onHorn}
              className="w-12 h-12 rounded-full border border-white/25 text-amber-200 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(20, 18, 28, 0.8)' }}
              aria-label="Horn"
              title="Horn"
            >
              <Bell className="w-5 h-5" />
            </button>
            <button
              onClick={onOpenPhone}
              className="relative w-12 h-12 rounded-full border border-white/25 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(20, 18, 28, 0.8)' }}
              aria-label="Open smartphone"
            >
              <Smartphone className="w-5 h-5" />
              {unreadMessages > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadMessages}
                </span>
              )}
            </button>
            <button
              onClick={onToggleCar}
              className="w-12 h-12 rounded-full border border-amber-400/60 bg-amber-400 text-stone-950 flex items-center justify-center font-bold text-[10px] active:scale-95 transition-transform cursor-pointer"
              aria-label="Exit car"
              title="Exit car"
            >
              <Car className="w-5 h-5" />
            </button>
            <button
              onPointerDown={() => onDriveInput({ brake: true })}
              onPointerUp={() => onDriveInput({ brake: false })}
              onPointerLeave={() => onDriveInput({ brake: false })}
              onPointerCancel={() => onDriveInput({ brake: false })}
              className="w-16 h-16 rounded-2xl border border-rose-400/60 text-rose-100 font-display font-bold text-xs flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(136, 19, 55, 0.88)' }}
              aria-label="Brake or reverse"
            >
              BRAKE
            </button>
            <button
              onPointerDown={() => onDriveInput({ gas: true })}
              onPointerUp={() => onDriveInput({ gas: false })}
              onPointerLeave={() => onDriveInput({ gas: false })}
              onPointerCancel={() => onDriveInput({ gas: false })}
              className="w-16 h-20 rounded-2xl border border-emerald-400/60 text-emerald-50 font-display font-bold text-xs flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(6, 95, 70, 0.9)' }}
              aria-label="Accelerate"
            >
              GAS
            </button>
          </div>
        ) : (
          <div className="flex items-end gap-2.5">
            {/* Smartphone button */}
            <button
              onClick={onOpenPhone}
              className="relative w-13 h-13 rounded-full border border-white/25 text-white flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer shadow-lg"
              style={{ backgroundColor: 'rgba(20, 18, 28, 0.82)' }}
              aria-label="Open smartphone"
              title="Smartphone"
            >
              <Smartphone className="w-5 h-5 text-amber-300" />
              <span className="text-[9px] font-semibold mt-0.5 text-stone-200">Phone</span>
              {unreadMessages > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadMessages}
                </span>
              )}
            </button>

            {/* Car Enter button (prominent when nearby) */}
            {hud.nearbyCar && (
              <button
                onClick={onToggleCar}
                className="w-14 h-14 rounded-full bg-amber-400 border-2 border-amber-100 text-stone-950 flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer shadow-lg"
                aria-label={`Enter ${hud.nearbyCar.name}`}
              >
                <Car className="w-5 h-5" />
                <span className="text-[9px] font-bold">Drive</span>
              </button>
            )}

            {/* Run Toggle */}
            <button
              onClick={() => {
                const next = !runActive;
                setRunActive(next);
                onRunToggle(next);
              }}
              className={`w-13 h-13 rounded-full border flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer shadow-lg ${
                runActive
                  ? 'bg-amber-400 border-amber-100 text-stone-950'
                  : 'border-white/25 text-white'
              }`}
              style={runActive ? undefined : { backgroundColor: 'rgba(20, 18, 28, 0.82)' }}
              aria-label="Toggle run"
            >
              <Zap className="w-5 h-5" />
              <span className="text-[9px] font-semibold">Run</span>
            </button>

            {/* Jump Button */}
            <button
              onPointerDown={onJump}
              className="w-16 h-16 rounded-full border-2 border-amber-300/70 text-amber-50 flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer shadow-xl"
              style={{ backgroundColor: 'rgba(76, 22, 40, 0.9)' }}
              aria-label="Jump"
            >
              <ArrowUp className="w-6 h-6" />
              <span className="text-[10px] font-display font-bold">JUMP</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
