import * as THREE from 'three';

export interface GameTextures {
  asphalt: THREE.CanvasTexture;
  marbleFloor: THREE.CanvasTexture;
  woodFloor: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  ddSign: THREE.CanvasTexture;
  ddRoofSign: THREE.CanvasTexture;
  ddBackdrop: THREE.CanvasTexture;
  mallSign: THREE.CanvasTexture;
  facadeWarm: THREE.CanvasTexture;
  facadeCoral: THREE.CanvasTexture;
  facadeTeal: THREE.CanvasTexture;
  rangoli: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeAsphalt(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#31353f';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 38 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(c, anisotropy, 6, 6);
}

function makeMarble(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2ece1';
  ctx.fillRect(0, 0, 512, 512);

  // subtle diagonal marble veins
  ctx.strokeStyle = 'rgba(180, 165, 140, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.3) * 90;
      y += (Math.random() - 0.3) * 90;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // warm gold-bordered tiles
  ctx.strokeStyle = 'rgba(170, 148, 114, 0.42)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  return finalizeTexture(c, anisotropy, 6, 4);
}

function makeWood(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const shade = 112 + ((row * 17) % 24);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade - 12}, ${shade - 38})`;
    ctx.fillRect(0, row * plankH, 256, plankH - 1);
    ctx.fillStyle = 'rgba(40,22,10,0.28)';
    ctx.fillRect(0, row * plankH + plankH - 1, 256, 1);
    for (let g = 0; g < 10; g++) {
      ctx.fillStyle = 'rgba(60,30,12,0.08)';
      ctx.fillRect(0, row * plankH + Math.random() * plankH, 256, 1.5);
    }
  }
  return finalizeTexture(c, anisotropy, 3, 3);
}

function makeConcrete(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9aa0a8';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    const v = 135 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.35)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  ctx.strokeStyle = 'rgba(80,85,95,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  return finalizeTexture(c, anisotropy, 4, 3);
}

function makeGrass(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e7c44';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 105 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${Math.floor(g * 0.62)},${g},${Math.floor(g * 0.5)},0.55)`;
    ctx.fillRect(x, y, 2, 5);
  }
  return finalizeTexture(c, anisotropy, 16, 16);
}

function makeSidewalk(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d3c9b8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#b4a792';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = 'rgba(130,115,96,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeTexture(c, anisotropy, 10, 10);
}

function drawShoeIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, 18);
  ctx.lineTo(44, 18);
  ctx.quadraticCurveTo(54, 10, 40, 0);
  ctx.lineTo(14, -10);
  ctx.lineTo(-4, -28);
  ctx.lineTo(-22, -22);
  ctx.lineTo(-26, -6);
  ctx.lineTo(-42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-40, 18, 86, 6);
  ctx.restore();
}

function makeDDSign(anisotropy: number, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#1e1320');
  grad.addColorStop(0.5, '#3b1526');
  grad.addColorStop(1, '#1e1320');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 996, 228);
  ctx.strokeStyle = 'rgba(250,204,21,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 972, 204);

  // Emblem
  drawShoeIcon(ctx, 118, 128, 1.35, '#facc15');
  drawShoeIcon(ctx, 906, 128, 1.35, '#facc15');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 72px Outfit, sans-serif';
  ctx.fillText('DD FOOTWEAR', 512, 108);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 32px Plus Jakarta Sans, sans-serif';
  ctx.fillText(subtitle, 512, 178);

  return finalizeTexture(c, anisotropy);
}

function makeDDBackdrop(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#261420';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 480, 224);

  ctx.fillStyle = '#facc15';
  ctx.font = '800 68px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DD', 256, 108);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 26px Plus Jakarta Sans, sans-serif';
  ctx.fillText('FOOTWEAR COMPANY', 256, 158);
  ctx.fillStyle = 'rgba(254,243,199,0.75)';
  ctx.font = '500 18px Plus Jakarta Sans, sans-serif';
  ctx.fillText('EST. INDIA · FLAGSHIP SHOWROOM', 256, 198);
  return finalizeTexture(c, anisotropy);
}

function makeMallSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 768, 192);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 744, 168);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff1f2';
  ctx.font = '800 64px Outfit, sans-serif';
  ctx.fillText('SUNRISE MALL', 384, 88);
  ctx.fillStyle = '#fda4af';
  ctx.font = '600 26px Plus Jakarta Sans, sans-serif';
  ctx.fillText('FASHION · DINING · CINEMA', 384, 142);
  return finalizeTexture(c, anisotropy);
}

function makeFacade(
  anisotropy: number,
  wallHex: string,
  trimHex: string,
  winHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal cornice bands
  ctx.fillStyle = trimHex;
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(0, y, 256, 12);
    // balconies & windows
    for (let x = 22; x < 240; x += 78) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 3, y + 32, 58, 70);
      ctx.fillStyle = winHex;
      ctx.fillRect(x, y + 35, 52, 64);
      // mullion
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(x + 25, y + 35, 2, 64);
      ctx.fillRect(x, y + 66, 52, 2);
      // balcony railing
      ctx.fillStyle = trimHex;
      ctx.fillRect(x - 6, y + 96, 64, 12);
    }
    ctx.fillStyle = trimHex;
  }
  return finalizeTexture(c, anisotropy);
}

function makeRangoli(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  const rings = [
    { r: 230, color: '#9f1239' },
    { r: 205, color: '#f59e0b' },
    { r: 175, color: '#fef3c7' },
  ];
  rings.forEach((ring) => {
    ctx.beginPath();
    ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.color;
    ctx.fill();
  });

  // 12 lotus petals
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, -55);
    ctx.quadraticCurveTo(42, -110, 0, -168);
    ctx.quadraticCurveTo(-42, -110, 0, -55);
    ctx.fillStyle = i % 2 === 0 ? '#e11d48' : '#d97706';
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#0f766e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();

  return finalizeTexture(c, anisotropy);
}

function makeContactShadow(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 12, 18, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 12, 18, 0.25)');
  grad.addColorStop(1, 'rgba(10, 12, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, anisotropy);
}

export function createGameTextures(maxAnisotropy: number): GameTextures {
  const aniso = Math.min(maxAnisotropy || 1, 8);
  const asphalt = makeAsphalt(aniso);
  const marbleFloor = makeMarble(aniso);
  const woodFloor = makeWood(aniso);
  const concrete = makeConcrete(aniso);
  const grass = makeGrass(aniso);
  const sidewalk = makeSidewalk(aniso);
  const ddSign = makeDDSign(aniso, 'COMPANY · FLAGSHIP SHOWROOM');
  const ddRoofSign = makeDDSign(aniso, 'FOOTWEAR · SNEAKERS · SANDALS · SLIPPERS');
  const ddBackdrop = makeDDBackdrop(aniso);
  const mallSign = makeMallSign(aniso);
  const facadeWarm = makeFacade(aniso, '#e8c49d', '#9a6b3e', '#5a7d9a');
  const facadeCoral = makeFacade(aniso, '#d98f79', '#f5ebe0', '#486a87');
  const facadeTeal = makeFacade(aniso, '#b8d0cc', '#496e6b', '#385872');
  const rangoli = makeRangoli(aniso);
  const contactShadow = makeContactShadow(aniso);

  const list = [
    asphalt,
    marbleFloor,
    woodFloor,
    concrete,
    grass,
    sidewalk,
    ddSign,
    ddRoofSign,
    ddBackdrop,
    mallSign,
    facadeWarm,
    facadeCoral,
    facadeTeal,
    rangoli,
    contactShadow,
  ];

  return {
    asphalt,
    marbleFloor,
    woodFloor,
    concrete,
    grass,
    sidewalk,
    ddSign,
    ddRoofSign,
    ddBackdrop,
    mallSign,
    facadeWarm,
    facadeCoral,
    facadeTeal,
    rangoli,
    contactShadow,
    dispose: () => {
      list.forEach((t) => t.dispose());
    },
  };
}
