import * as THREE from 'three';

export interface ProceduralTextures {
  basaltColor: THREE.CanvasTexture;
  basaltRoughness: THREE.CanvasTexture;
  deckColor: THREE.CanvasTexture;
  deckEmissive: THREE.CanvasTexture;
  metalColor: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  holoPanel: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Midnight basalt rock albedo + roughness
  const [bCanvas, bCtx] = makeCanvas(512);
  bCtx.fillStyle = '#0c1428';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 12 + Math.random() * 68;
    const h = 4 + Math.random() * 20;
    const shade = 14 + Math.floor(Math.random() * 24);
    bCtx.fillStyle = `rgba(${shade}, ${shade + 10}, ${shade + 32}, 0.24)`;
    bCtx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 18; i++) {
    bCtx.strokeStyle = i % 3 === 0 ? 'rgba(40, 123, 255, 0.14)' : 'rgba(101, 199, 255, 0.08)';
    bCtx.lineWidth = 1;
    bCtx.beginPath();
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    bCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 90;
      cy += (Math.random() - 0.5) * 70;
      bCtx.lineTo(cx, cy);
    }
    bCtx.stroke();
  }
  const basaltColor = new THREE.CanvasTexture(bCanvas);
  basaltColor.colorSpace = THREE.SRGBColorSpace;
  basaltColor.wrapS = THREE.RepeatWrapping;
  basaltColor.wrapT = THREE.RepeatWrapping;
  basaltColor.repeat.set(2, 2);
  basaltColor.anisotropy = maxAnisotropy;

  // Roughness map (linear)
  const [rCanvas, rCtx] = makeCanvas(256);
  rCtx.fillStyle = '#bcbcbc';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    const v = 135 + Math.floor(Math.random() * 95);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 34, 4 + Math.random() * 14);
  }
  const basaltRoughness = new THREE.CanvasTexture(rCanvas);
  basaltRoughness.wrapS = THREE.RepeatWrapping;
  basaltRoughness.wrapT = THREE.RepeatWrapping;
  basaltRoughness.repeat.set(2, 2);

  // 2. Architectural island top deck (radial stone tiles + fine circuit traces)
  const [dCanvas, dCtx] = makeCanvas(1024);
  const cx = 512;
  const cy = 512;
  const radGrad = dCtx.createRadialGradient(cx, cy, 40, cx, cy, 512);
  radGrad.addColorStop(0, '#16284d');
  radGrad.addColorStop(0.45, '#0f1c36');
  radGrad.addColorStop(1, '#091124');
  dCtx.fillStyle = radGrad;
  dCtx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric rings
  const ringRadii = [90, 165, 250, 340, 425, 488];
  dCtx.strokeStyle = 'rgba(101, 199, 255, 0.14)';
  dCtx.lineWidth = 2;
  ringRadii.forEach((r, idx) => {
    dCtx.beginPath();
    dCtx.arc(cx, cy, r, 0, Math.PI * 2);
    dCtx.stroke();
    if (idx === 2 || idx === 4) {
      dCtx.save();
      dCtx.setLineDash([10, 14]);
      dCtx.strokeStyle = 'rgba(40, 123, 255, 0.18)';
      dCtx.beginPath();
      dCtx.arc(cx, cy, r + 14, 0, Math.PI * 2);
      dCtx.stroke();
      dCtx.restore();
    }
  });

  // Radial panel seams
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dCtx.strokeStyle = i % 2 === 0 ? 'rgba(101, 199, 255, 0.11)' : 'rgba(20, 36, 71, 0.7)';
    dCtx.lineWidth = i % 2 === 0 ? 1.5 : 2;
    dCtx.beginPath();
    dCtx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    dCtx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
    dCtx.stroke();
  }
  const deckColor = new THREE.CanvasTexture(dCanvas);
  deckColor.colorSpace = THREE.SRGBColorSpace;
  deckColor.anisotropy = maxAnisotropy;

  // Emissive deck trace map (illuminates more as the beacon activates)
  const [deCanvas, deCtx] = makeCanvas(1024);
  deCtx.fillStyle = '#000000';
  deCtx.fillRect(0, 0, 1024, 1024);
  deCtx.strokeStyle = '#287BFF';
  deCtx.lineWidth = 3;
  [120, 250, 425].forEach((r) => {
    deCtx.beginPath();
    deCtx.arc(cx, cy, r, 0, Math.PI * 2);
    deCtx.stroke();
  });
  deCtx.strokeStyle = '#65C7FF';
  deCtx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    deCtx.beginPath();
    deCtx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    deCtx.lineTo(cx + Math.cos(a) * 435, cy + Math.sin(a) * 435);
    deCtx.stroke();
  }
  const deckEmissive = new THREE.CanvasTexture(deCanvas);
  deckEmissive.colorSpace = THREE.SRGBColorSpace;
  deckEmissive.anisotropy = maxAnisotropy;

  // 3. Brushed dark anodized navy metal
  const [mCanvas, mCtx] = makeCanvas(256);
  mCtx.fillStyle = '#142447';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const alpha = 0.04 + Math.random() * 0.09;
    mCtx.fillStyle = Math.random() > 0.5 ? `rgba(101,199,255,${alpha})` : `rgba(5,8,17,${alpha})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const metalColor = new THREE.CanvasTexture(mCanvas);
  metalColor.colorSpace = THREE.SRGBColorSpace;
  metalColor.wrapS = THREE.RepeatWrapping;
  metalColor.wrapT = THREE.RepeatWrapping;
  metalColor.anisotropy = maxAnisotropy;

  // 4. Soft radial glow sprite for particles / stars / orbs
  const [gCanvas, gCtx] = makeCanvas(128);
  const gGrad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gGrad.addColorStop(0.2, 'rgba(155, 224, 255, 0.9)');
  gGrad.addColorStop(0.5, 'rgba(40, 123, 255, 0.35)');
  gGrad.addColorStop(1, 'rgba(40, 123, 255, 0)');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(gCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 5. Contact shadow gradient
  const [sCanvas, sCtx] = makeCanvas(128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(2, 5, 12, 0.65)');
  sGrad.addColorStop(0.55, 'rgba(2, 5, 12, 0.25)');
  sGrad.addColorStop(1, 'rgba(2, 5, 12, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sCanvas);

  // 6. Holographic panel fine grid / scanline texture
  const [hCanvas, hCtx] = makeCanvas(256);
  hCtx.fillStyle = 'rgba(20, 62, 138, 0.32)';
  hCtx.fillRect(0, 0, 256, 256);
  hCtx.strokeStyle = 'rgba(101, 199, 255, 0.55)';
  hCtx.lineWidth = 4;
  hCtx.strokeRect(4, 4, 248, 248);
  hCtx.strokeStyle = 'rgba(101, 199, 255, 0.16)';
  hCtx.lineWidth = 1;
  for (let i = 32; i < 256; i += 32) {
    hCtx.beginPath();
    hCtx.moveTo(0, i);
    hCtx.lineTo(256, i);
    hCtx.stroke();
    hCtx.beginPath();
    hCtx.moveTo(i, 0);
    hCtx.lineTo(i, 256);
    hCtx.stroke();
  }
  // Minimal abstract interface bars on holographic panel
  hCtx.fillStyle = 'rgba(101, 199, 255, 0.62)';
  hCtx.fillRect(28, 36, 110, 8);
  hCtx.fillStyle = 'rgba(245, 247, 255, 0.32)';
  hCtx.fillRect(28, 62, 188, 5);
  hCtx.fillRect(28, 78, 152, 5);
  hCtx.fillRect(28, 94, 172, 5);
  hCtx.fillStyle = 'rgba(40, 123, 255, 0.45)';
  hCtx.fillRect(28, 128, 86, 64);
  hCtx.fillRect(130, 128, 96, 28);
  hCtx.fillRect(130, 166, 96, 26);

  const holoPanel = new THREE.CanvasTexture(hCanvas);
  holoPanel.colorSpace = THREE.SRGBColorSpace;
  holoPanel.anisotropy = maxAnisotropy;

  return {
    basaltColor,
    basaltRoughness,
    deckColor,
    deckEmissive,
    metalColor,
    glowSprite,
    contactShadow,
    holoPanel,
    dispose: () => {
      basaltColor.dispose();
      basaltRoughness.dispose();
      deckColor.dispose();
      deckEmissive.dispose();
      metalColor.dispose();
      glowSprite.dispose();
      contactShadow.dispose();
      holoPanel.dispose();
    },
  };
}
