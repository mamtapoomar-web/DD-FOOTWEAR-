import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  MapPin,
  MessageSquare,
  Phone,
  PhoneOff,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { LANDMARK_MARKERS, PHONE_CONTACTS } from '../game/catalog';
import type { HudSnapshot, PhoneContact, PhoneThread, SavedPhoto } from '../game/types';

type PhoneApp = 'home' | 'contacts' | 'call' | 'messages' | 'map' | 'camera';

interface SmartphoneModalProps {
  hud: HudSnapshot;
  threads: PhoneThread[];
  photos: SavedPhoto[];
  onClose: () => void;
  onCapturePhoto: () => void;
  onDeletePhoto: (id: string) => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onClearWaypoint: () => void;
  onSendReply: (contactId: string, text: string) => void;
  onMarkThreadRead: (contactId: string) => void;
  onPlayRing: () => void;
}

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  hud,
  threads,
  photos,
  onClose,
  onCapturePhoto,
  onDeletePhoto,
  onSetWaypoint,
  onClearWaypoint,
  onSendReply,
  onMarkThreadRead,
  onPlayRing,
}) => {
  const [app, setApp] = useState<PhoneApp>('home');
  const [activeCall, setActiveCall] = useState<{ contact: PhoneContact; lineIdx: number; seconds: number } | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string>(threads[0]?.contactId ?? 'rajesh');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!activeCall) return;
    const t = window.setInterval(() => {
      setActiveCall((prev) =>
        prev
          ? {
              ...prev,
              seconds: prev.seconds + 1,
              lineIdx: Math.min(prev.contact.callLines.length - 1, Math.floor((prev.seconds + 1) / 3.5)),
            }
          : null,
      );
    }, 1000);
    return () => clearInterval(t);
  }, [activeCall]);

  const startCall = (contact: PhoneContact) => {
    onPlayRing();
    setActiveCall({ contact, lineIdx: 0, seconds: 0 });
    setApp('call');
  };

  const endCall = () => {
    setActiveCall(null);
    setApp('contacts');
  };

  const unreadTotal = threads.reduce((s, t) => s + t.unread, 0);
  const h = Math.floor(hud.gameTimeHours) % 24;
  const m = Math.floor((hud.gameTimeHours - Math.floor(hud.gameTimeHours)) * 60);
  const clockStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const currentThread = threads.find((t) => t.contactId === activeThreadId) ?? threads[0];
  const currentContact = PHONE_CONTACTS.find((c) => c.id === currentThread?.contactId);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end p-4 sm:p-6 pointer-events-none">
      {/* Subtle scrim so phone stands out cleanly without blocking the whole world */}
      <div className="fixed inset-0 bg-black/45 pointer-events-auto" onClick={onClose} />

      {/* Phone Chassis */}
      <div className="relative z-10 pointer-events-auto w-[min(92vw,310px)] h-[min(88vh,540px)] rounded-[32px] bg-stone-950 border-[5px] border-stone-700 shadow-[0_24px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden">
        {/* Top Status Bar */}
        <div className="flex items-center justify-between px-5 pt-2.5 pb-1.5 bg-stone-950 text-stone-200 text-[11px] font-mono-num shrink-0">
          <span>{clockStr}</span>
          <div className="w-16 h-3.5 rounded-full bg-stone-900 border border-stone-800" />
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <span>92%</span>
          </div>
        </div>

        {/* App Header Bar when not on home */}
        {app !== 'home' && app !== 'call' && (
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 bg-stone-900 shrink-0">
            <button
              onClick={() => setApp('home')}
              className="flex items-center gap-1 text-amber-300 text-xs font-semibold cursor-pointer px-1.5 py-1 rounded hover:bg-white/10"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Home</span>
            </button>
            <span className="font-display font-bold text-xs text-white capitalize">{app}</span>
            <button onClick={onClose} className="text-stone-400 hover:text-white p-1 cursor-pointer" aria-label="Close phone">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Screen Content */}
        <div className="flex-1 overflow-y-auto sheet-scroll bg-[#14121d] text-stone-100">
          {/* HOME SCREEN */}
          {app === 'home' && (
            <div className="h-full flex flex-col justify-between p-5 bg-gradient-to-b from-[#3b1526] via-[#1c162b] to-[#11131d]">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-4xl font-bold text-amber-100 font-mono-num">{clockStr}</div>
                  <div className="text-xs text-amber-200/80 mt-0.5">{hud.locationName}</div>
                  <div className="text-[11px] text-stone-300 capitalize mt-0.5">{hud.weather} · ₹{hud.coins.toLocaleString('en-IN')}</div>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-white/10 text-stone-200 flex items-center justify-center cursor-pointer"
                  aria-label="Close phone"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 my-auto">
                {[
                  { id: 'contacts' as const, label: 'Contacts', icon: Users, bg: 'bg-emerald-600' },
                  { id: 'call' as const, label: 'Call', icon: Phone, bg: 'bg-teal-600' },
                  { id: 'messages' as const, label: 'Messages', icon: MessageSquare, bg: 'bg-rose-600', badge: unreadTotal },
                  { id: 'map' as const, label: 'Map', icon: MapPin, bg: 'bg-amber-500' },
                  { id: 'camera' as const, label: 'Camera', icon: Camera, bg: 'bg-sky-600' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (item.id === 'call') {
                          setApp('contacts');
                        } else {
                          if (item.id === 'messages' && currentThread) onMarkThreadRead(currentThread.contactId);
                          setApp(item.id);
                        }
                      }}
                      className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                    >
                      <div className={`relative w-14 h-14 rounded-2xl ${item.bg} flex items-center justify-center shadow-lg`}>
                        <Icon className="w-6 h-6 text-white" />
                        {item.badge ? (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white text-rose-700 text-[10px] font-bold flex items-center justify-center">
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[11px] font-medium text-stone-200">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="text-center text-[10px] text-amber-200/70 font-display tracking-widest">
                DIVYANSHU · DD OS
              </div>
            </div>
          )}

          {/* CONTACTS & DIAL */}
          {app === 'contacts' && (
            <div className="divide-y divide-white/10">
              {PHONE_CONTACTS.map((c) => (
                <div key={c.id} className="flex items-center justify-between px-4 py-3 hover:bg-white/5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-display font-bold text-xs shrink-0"
                      style={{ backgroundColor: c.avatarColor }}
                    >
                      {c.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{c.name}</div>
                      <div className="text-[11px] text-stone-400 truncate">{c.role}</div>
                      <div className="text-[10px] font-mono-num text-stone-500">{c.phone}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => startCall(c)}
                    className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label={`Call ${c.name}`}
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* ACTIVE CALL SCREEN */}
          {app === 'call' && activeCall && (
            <div className="h-full flex flex-col items-center justify-between py-8 px-5 bg-gradient-to-b from-stone-900 to-stone-950 text-center">
              <div>
                <div className="text-xs text-emerald-400 font-mono-num mb-2">
                  Connected · {String(Math.floor(activeCall.seconds / 60)).padStart(2, '0')}:
                  {String(activeCall.seconds % 60).padStart(2, '0')}
                </div>
                <div
                  className="w-20 h-20 rounded-full mx-auto flex items-center justify-center text-2xl font-display font-bold text-white shadow-xl"
                  style={{ backgroundColor: activeCall.contact.avatarColor }}
                >
                  {activeCall.contact.initials}
                </div>
                <div className="font-display font-bold text-lg text-white mt-3">{activeCall.contact.name}</div>
                <div className="text-xs text-stone-400">{activeCall.contact.role}</div>
              </div>

              <div className="w-full p-3.5 rounded-2xl bg-white/8 border border-white/10 text-xs text-amber-100 leading-relaxed">
                “{activeCall.contact.callLines[activeCall.lineIdx]}”
              </div>

              <button
                onClick={endCall}
                className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg cursor-pointer"
                aria-label="End call"
              >
                <PhoneOff className="w-7 h-7" />
              </button>
            </div>
          )}

          {/* MESSAGES APP */}
          {app === 'messages' && (
            <div className="flex flex-col h-full">
              {/* Contact thread tabs */}
              <div className="flex gap-1.5 px-3 py-2 border-b border-white/10 overflow-x-auto shrink-0">
                {threads.map((t) => {
                  const ct = PHONE_CONTACTS.find((c) => c.id === t.contactId);
                  if (!ct) return null;
                  const active = t.contactId === activeThreadId;
                  return (
                    <button
                      key={t.contactId}
                      onClick={() => {
                        setActiveThreadId(t.contactId);
                        onMarkThreadRead(t.contactId);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'bg-amber-400 text-stone-950' : 'bg-white/10 text-stone-200'
                      }`}
                    >
                      {ct.name.split(' ')[0]}
                      {t.unread > 0 ? ` (${t.unread})` : ''}
                    </button>
                  );
                })}
              </div>

              {/* Chat bubbles */}
              <div className="flex-1 p-3 space-y-2.5 overflow-y-auto sheet-scroll">
                <div className="text-[10px] text-center text-stone-400">{currentContact?.name}</div>
                {currentThread?.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                        msg.sender === 'me'
                          ? 'bg-amber-400 text-stone-950 rounded-br-sm'
                          : 'bg-white/12 text-stone-100 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-stone-500 mt-0.5 font-mono-num">{msg.time}</span>
                  </div>
                ))}
              </div>

              {/* Quick replies */}
              {currentThread && (
                <div className="px-2.5 pb-1.5 flex gap-1.5 overflow-x-auto shrink-0">
                  {currentThread.quickReplies.map((qr) => (
                    <button
                      key={qr}
                      onClick={() => onSendReply(currentThread.contactId, qr)}
                      className="px-2.5 py-1 rounded-full border border-amber-400/40 text-[10px] text-amber-200 whitespace-nowrap shrink-0 hover:bg-amber-400/15 cursor-pointer"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              )}

              {/* Message input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim() || !currentThread) return;
                  onSendReply(currentThread.contactId, draft.trim());
                  setDraft('');
                }}
                className="flex items-center gap-1.5 p-2.5 border-t border-white/10 shrink-0"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 bg-white/10 text-xs text-white rounded-full px-3 py-2 outline-none placeholder:text-stone-400"
                />
                <button
                  type="submit"
                  className="w-8 h-8 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* INTERACTIVE GPS MAP */}
          {app === 'map' && (
            <div className="p-3.5 flex flex-col gap-3">
              <div className="text-[11px] text-stone-300">
                Tap any landmark to place a live golden GPS beam in the city.
              </div>
              <div className="relative w-full aspect-square rounded-2xl bg-[#18212b] border border-white/15 overflow-hidden">
                {/* Road grid lines */}
                <div className="absolute left-0 right-0 top-[50%] h-2.5 bg-slate-600/80 -translate-y-1/2" />
                <div className="absolute top-[46%] bottom-0 left-[50%] w-2.5 bg-slate-600/80 -translate-x-1/2" />
                <div className="absolute left-[14%] right-[14%] top-[78%] h-2 bg-slate-600/75" />

                {/* Landmarks */}
                {LANDMARK_MARKERS.map((lm) => {
                  const left = 50 + (lm.x / 145) * 48;
                  const top = 50 + (lm.z / 145) * 48;
                  const isTarget = hud.waypoint?.label === lm.label;
                  return (
                    <button
                      key={lm.id}
                      onClick={() => onSetWaypoint(lm.x, lm.z, lm.label)}
                      style={{ left: `${left}%`, top: `${top}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 ${
                          isTarget ? 'border-white scale-125' : 'border-stone-950'
                        }`}
                        style={{ backgroundColor: lm.color }}
                      />
                      <span className="mt-0.5 px-1 rounded text-[8px] font-bold bg-stone-950/85 text-white whitespace-nowrap">
                        {lm.label}
                      </span>
                    </button>
                  );
                })}

                {/* Cars */}
                {hud.cars.map((c) => (
                  <span
                    key={c.id}
                    className="absolute w-2.5 h-2.5 rounded-sm border border-white/70 -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${50 + (c.x / 145) * 48}%`,
                      top: `${50 + (c.z / 145) * 48}%`,
                      backgroundColor: c.color,
                    }}
                  />
                ))}

                {/* Player dot */}
                <span
                  className="absolute w-3.5 h-3.5 rounded-full bg-amber-300 border-2 border-stone-950 -translate-x-1/2 -translate-y-1/2 shadow"
                  style={{
                    left: `${50 + (hud.playerX / 145) * 48}%`,
                    top: `${50 + (hud.playerZ / 145) * 48}%`,
                  }}
                />
              </div>

              <div className="space-y-1.5">
                {LANDMARK_MARKERS.map((lm) => (
                  <button
                    key={lm.id}
                    onClick={() => onSetWaypoint(lm.x, lm.z, lm.label)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lm.color }} />
                      <span>{lm.label}</span>
                    </span>
                    <span className="text-[10px] text-amber-300 font-semibold">Set GPS</span>
                  </button>
                ))}
                {hud.waypoint && (
                  <button
                    onClick={onClearWaypoint}
                    className="w-full py-2 rounded-xl border border-rose-400/40 text-rose-200 text-xs font-semibold cursor-pointer"
                  >
                    Clear Active GPS
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CAMERA & GALLERY APP */}
          {app === 'camera' && (
            <div className="p-3.5 flex flex-col gap-3">
              <button
                onClick={onCapturePhoto}
                className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
              >
                <Camera className="w-5 h-5" />
                <span>Take City Photo</span>
              </button>

              <div className="text-[11px] text-stone-400">
                Gallery ({photos.length}) · Saved on this device
              </div>

              {photos.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-400 border border-dashed border-white/15 rounded-2xl">
                  Tap above to capture a live 3D snapshot of Divyanshu!
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {photos.map((p) => (
                    <div key={p.id} className="relative rounded-xl overflow-hidden border border-white/15 bg-black">
                      <img src={p.dataUrl} alt={p.location} className="w-full h-24 object-cover" />
                      <div className="px-1.5 py-1 text-[9px] text-stone-200 truncate">{p.location}</div>
                      <button
                        onClick={() => onDeletePhoto(p.id)}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-rose-300 flex items-center justify-center cursor-pointer"
                        aria-label="Delete photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Home Indicator */}
        <div className="py-2 bg-stone-950 flex justify-center shrink-0">
          <button
            onClick={() => setApp('home')}
            className="w-24 h-1.5 rounded-full bg-stone-500 hover:bg-amber-300 transition-colors cursor-pointer"
            aria-label="Phone home"
          />
        </div>
      </div>
    </div>
  );
};
