/**
 * GM CAR PARKING SIMULATOR — Procedural High-Res Texture & Thumbnail Generators
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  const cache = new Map();

  function createPlateTexture(region = '01', number = 'A 777 AA') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    // Metallic white plate base
    ctx.fillStyle = '#f2f4f8';
    ctx.fillRect(0, 0, 512, 128);

    // Outer black border
    ctx.strokeStyle = '#14171f';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);

    // Region divider
    ctx.fillStyle = '#14171f';
    ctx.fillRect(102, 4, 4, 120);

    // Region code (01 = Tashkent, 60 = Andijan, etc.)
    ctx.fillStyle = '#0e1118';
    ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((region || '01').toUpperCase().slice(0, 2), 54, 68);

    // UZ Flag strip on right
    ctx.fillStyle = '#0099b5';
    ctx.fillRect(438, 12, 58, 22);
    ctx.fillStyle = '#ce1126';
    ctx.fillRect(438, 34, 58, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(438, 39, 58, 18);
    ctx.fillStyle = '#ce1126';
    ctx.fillRect(438, 57, 58, 5);
    ctx.fillStyle = '#1eb53a';
    ctx.fillRect(438, 62, 58, 22);

    ctx.fillStyle = '#007ea7';
    ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText('UZ', 467, 105);

    // Main plate number
    ctx.fillStyle = '#0e1118';
    ctx.font = 'bold 62px "Consolas", "Segoe UI", monospace';
    ctx.fillText((number || 'A 777 AA').toUpperCase().slice(0, 9), 270, 68);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createDashboardTexture() {
    if (cache.has('dash')) return cache.get('dash');
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0b0d13';
    ctx.fillRect(0, 0, 512, 192);

    // Left Tachometer & Right Speedometer dials
    [130, 382].forEach((cx, idx) => {
      ctx.beginPath();
      ctx.arc(cx, 96, 72, 0, Math.PI * 2);
      ctx.fillStyle = '#121621';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#d4af37';
      ctx.stroke();

      for (let i = 0; i <= 10; i++) {
        const ang = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
        const x1 = cx + Math.cos(ang) * 52;
        const y1 = 96 + Math.sin(ang) * 52;
        const x2 = cx + Math.cos(ang) * 64;
        const y2 = 96 + Math.sin(ang) * 64;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = i >= 8 && idx === 0 ? '#e5484d' : '#f5d061';
        ctx.stroke();
      }
      // Needle
      ctx.beginPath();
      ctx.moveTo(cx, 96);
      ctx.lineTo(cx - 34, 126);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ff4d4f';
      ctx.stroke();
    });

    // Center info display
    ctx.fillStyle = '#182235';
    ctx.fillRect(216, 42, 80, 108);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(216, 42, 80, 108);
    ctx.fillStyle = '#f5d061';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GM', 256, 74);
    ctx.fillStyle = '#30c48d';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('READY', 256, 108);

    const tex = new THREE.CanvasTexture(canvas);
    cache.set('dash', tex);
    return tex;
  }

  function createAsphaltTexture() {
    if (cache.has('asphalt')) return cache.get('asphalt');
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#252830';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 30 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(45, 45);
    cache.set('asphalt', tex);
    return tex;
  }

  function createGlassBuildingTexture(tint = '#1b2b42') {
    const key = 'glass_' + tint;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#12161f';
    ctx.fillRect(0, 0, 256, 512);

    for (let y = 12; y < 500; y += 28) {
      for (let x = 10; x < 246; x += 28) {
        const lit = Math.random() > 0.35;
        ctx.fillStyle = lit ? tint : '#1a1f2b';
        ctx.fillRect(x, y, 20, 20);
        if (lit && Math.random() > 0.65) {
          ctx.fillStyle = 'rgba(245, 208, 97, 0.25)';
          ctx.fillRect(x + 2, y + 2, 16, 16);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    cache.set(key, tex);
    return tex;
  }

  function createMahallaTexture() {
    if (cache.has('mahalla')) return cache.get('mahalla');
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#c8a87e';
    ctx.fillRect(0, 0, 256, 256);

    // Decorative Uzbek plaster & brick bands
    ctx.fillStyle = '#b38c5e';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 4);
    }
    ctx.fillStyle = '#1c6d7d';
    ctx.fillRect(0, 24, 256, 12);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 36, 256, 4);

    // Arched windows
    [48, 168].forEach((wx) => {
      ctx.fillStyle = '#2d241b';
      ctx.fillRect(wx, 110, 40, 64);
      ctx.beginPath();
      ctx.arc(wx + 20, 110, 20, Math.PI, 0);
      ctx.fill();
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    cache.set('mahalla', tex);
    return tex;
  }

  function createChorsuDomeTexture() {
    if (cache.has('chorsu')) return cache.get('chorsu');
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0d7e99';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#f5d061';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.fillStyle = '#15b2d3';
    for (let y = 8; y < 256; y += 32) {
      for (let x = 8; x < 256; x += 32) {
        ctx.fillRect(x, y, 16, 16);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    cache.set('chorsu', tex);
    return tex;
  }

  function createSignTexture(title, subtitle, bg = '#101218', accent = '#d4af37') {
    const key = `sign_${title}_${subtitle}_${bg}`;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 148);

    ctx.fillStyle = accent;
    ctx.font = 'bold 42px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 76);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, 256, 120);

    const tex = new THREE.CanvasTexture(canvas);
    cache.set(key, tex);
    return tex;
  }

  function createCarThumbnail(car, colorHex) {
    const paint = colorHex || car.defaultColor;
    const key = `thumb_${car.id}_${paint}`;
    if (cache.has(key)) return cache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 110;
    const ctx = canvas.getContext('2d');

    // Studio background
    const grad = ctx.createRadialGradient(120, 68, 12, 120, 65, 130);
    grad.addColorStop(0, '#2a3042');
    grad.addColorStop(1, '#0d0f15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 240, 110);

    // Floor reflection line
    ctx.fillStyle = 'rgba(212, 175, 55, 0.28)';
    ctx.fillRect(18, 86, 204, 2);

    const arch = car.archetype;
    ctx.fillStyle = paint;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    if (arch === 'supercar' || arch === 'muscle') {
      ctx.moveTo(28, 72);
      ctx.lineTo(36, 55);
      ctx.lineTo(84, 48);
      ctx.lineTo(122, 34);
      ctx.lineTo(175, 36);
      ctx.lineTo(208, 52);
      ctx.lineTo(212, 72);
    } else if (arch === 'suv_full' || arch === 'crossover') {
      ctx.moveTo(28, 72);
      ctx.lineTo(32, 48);
      ctx.lineTo(74, 44);
      ctx.lineTo(94, 26);
      ctx.lineTo(192, 26);
      ctx.lineTo(206, 52);
      ctx.lineTo(208, 72);
    } else if (arch === 'microvan') {
      ctx.moveTo(42, 72);
      ctx.lineTo(46, 28);
      ctx.lineTo(192, 24);
      ctx.lineTo(198, 72);
    } else if (arch === 'minitruck' || arch === 'pickup') {
      ctx.moveTo(24, 72);
      ctx.lineTo(28, 48);
      ctx.lineTo(72, 44);
      ctx.lineTo(92, 26);
      ctx.lineTo(146, 26);
      ctx.lineTo(148, 48);
      ctx.lineTo(214, 48);
      ctx.lineTo(214, 72);
    } else if (arch === 'hatch_micro') {
      ctx.moveTo(42, 72);
      ctx.lineTo(46, 50);
      ctx.lineTo(78, 46);
      ctx.lineTo(100, 30);
      ctx.lineTo(176, 30);
      ctx.lineTo(196, 56);
      ctx.lineTo(198, 72);
    } else {
      // Sedan
      ctx.moveTo(28, 72);
      ctx.lineTo(33, 52);
      ctx.lineTo(78, 46);
      ctx.lineTo(106, 30);
      ctx.lineTo(168, 30);
      ctx.lineTo(194, 48);
      ctx.lineTo(210, 54);
      ctx.lineTo(210, 72);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Windows silhouette
    ctx.fillStyle = '#0e131d';
    ctx.beginPath();
    if (arch === 'microvan') {
      ctx.fillRect(54, 34, 42, 20);
      ctx.fillRect(102, 34, 80, 20);
    } else if (arch === 'pickup' || arch === 'minitruck') {
      ctx.fillRect(86, 32, 54, 16);
    } else {
      ctx.moveTo(86, 46);
      ctx.lineTo(108, 33);
      ctx.lineTo(164, 33);
      ctx.lineTo(182, 46);
      ctx.closePath();
      ctx.fill();
    }

    // Wheels
    [68, 174].forEach((wx) => {
      ctx.beginPath();
      ctx.arc(wx, 73, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#0d0f13';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx, 73, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#d4af37';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx, 73, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#20242c';
      ctx.fill();
    });

    // Headlight glow accent
    ctx.fillStyle = '#f5f8ff';
    ctx.fillRect(30, 54, 8, 4);

    const url = canvas.toDataURL('image/png');
    cache.set(key, url);
    return url;
  }

  window.GMSim.Textures = {
    createPlateTexture,
    createDashboardTexture,
    createAsphaltTexture,
    createGlassBuildingTexture,
    createMahallaTexture,
    createChorsuDomeTexture,
    createSignTexture,
    createCarThumbnail
  };
})();
