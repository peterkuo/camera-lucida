'use strict';

// Built-in procedural geometric drawing studies (zero external images, 100% offline).
const LucidaPresets = (() => {
  const list = [
    { id: 'still-life', w: 720, h: 720 },
    { id: 'vase', w: 680, h: 820 },
    { id: 'archway', w: 760, h: 720 },
    { id: 'portrait', w: 680, h: 800 },
    { id: 'grid', w: 720, h: 720 }
  ];

  function drawBackdrop(ctx, w, h) {
    ctx.fillStyle = '#f8f5ee';
    ctx.fillRect(0, 0, w, h);
  }

  function renderStillLife(ctx, w, h) {
    drawBackdrop(ctx, w, h);

    // Table plane
    const horizon = h * 0.62;
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizon);
    wallGrad.addColorStop(0, '#ded9ce');
    wallGrad.addColorStop(1, '#ede9df');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, horizon);

    const tableGrad = ctx.createLinearGradient(0, horizon, 0, h);
    tableGrad.addColorStop(0, '#e9e3d7');
    tableGrad.addColorStop(1, '#d3cab9');
    ctx.fillStyle = tableGrad;
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.strokeStyle = '#6f695d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(w, horizon);
    ctx.stroke();

    // Cast shadows
    ctx.fillStyle = 'rgba(42, 39, 34, 0.28)';
    ctx.beginPath();
    ctx.ellipse(470, 520, 128, 30, 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(155, 515);
    ctx.lineTo(315, 558);
    ctx.lineTo(410, 518);
    ctx.lineTo(255, 480);
    ctx.closePath();
    ctx.fill();

    // Perspective cylinder (left back)
    const cx = 195, cyTop = 205, cyBot = 468, rx = 62, ry = 20;
    const cylGrad = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    cylGrad.addColorStop(0, '#6a655c');
    cylGrad.addColorStop(0.28, '#f0ece2');
    cylGrad.addColorStop(0.55, '#c9c2b4');
    cylGrad.addColorStop(1, '#4c4841');
    ctx.fillStyle = cylGrad;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cyTop);
    ctx.lineTo(cx - rx, cyBot);
    ctx.ellipse(cx, cyBot, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, cyTop);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e6e0d4';
    ctx.beginPath();
    ctx.ellipse(cx, cyTop, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d3932';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cube (center-left front)
    ctx.fillStyle = '#e8e2d6'; // top face
    ctx.beginPath();
    ctx.moveTo(270, 360);
    ctx.lineTo(356, 336);
    ctx.lineTo(415, 376);
    ctx.lineTo(324, 405);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#39352e';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#b9b2a4'; // left face
    ctx.beginPath();
    ctx.moveTo(270, 360);
    ctx.lineTo(324, 405);
    ctx.lineTo(324, 540);
    ctx.lineTo(270, 492);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5c574e'; // right shadow face
    ctx.beginPath();
    ctx.moveTo(324, 405);
    ctx.lineTo(415, 376);
    ctx.lineTo(415, 505);
    ctx.lineTo(324, 540);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sphere (right front)
    const sx = 468, sy = 425, sr = 98;
    const sphereGrad = ctx.createRadialGradient(sx - 34, sy - 38, 12, sx, sy, sr);
    sphereGrad.addColorStop(0, '#fcfaf4');
    sphereGrad.addColorStop(0.42, '#d5cec0');
    sphereGrad.addColorStop(0.76, '#625c53');
    sphereGrad.addColorStop(0.92, '#413d36');
    sphereGrad.addColorStop(1, '#7a7368'); // subtle reflected light
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38342d';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function renderVase(ctx, w, h) {
    drawBackdrop(ctx, w, h);

    // Table edge
    ctx.fillStyle = '#e5dfd3';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.strokeStyle = '#5c574d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.lineTo(w, h * 0.78);
    ctx.stroke();

    // Shadow
    ctx.fillStyle = 'rgba(40, 38, 33, 0.24)';
    ctx.beginPath();
    ctx.ellipse(w * 0.54, h * 0.80, 120, 22, 0.03, 0, Math.PI * 2);
    ctx.fill();

    // Botanical stems & eucalyptus leaves
    ctx.strokeStyle = '#3e4d3e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const stems = [
      [w * 0.5, 340, w * 0.34, 150, w * 0.26, 80],
      [w * 0.5, 340, w * 0.52, 175, w * 0.56, 65],
      [w * 0.5, 340, w * 0.68, 200, w * 0.77, 130]
    ];
    for (const [x0, y0, cx, cy, x1, y1] of stems) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    }

    const leaves = [
      [255, 210, -0.7, 36, 17], [295, 165, -0.1, 32, 16], [202, 130, -0.9, 34, 16],
      [212, 85, -0.2, 28, 13], [358, 220, 0.6, 36, 17], [344, 155, -0.6, 34, 16],
      [382, 108, 0.5, 30, 14], [435, 250, 0.7, 38, 18], [488, 195, -0.2, 34, 16],
      [518, 150, 0.6, 30, 14], [420, 180, -0.5, 28, 14]
    ];
    for (const [lx, ly, ang, rx, ry] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.fillStyle = '#6f7e6c';
      ctx.strokeStyle = '#2c352b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Center symmetry construction line
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(130, 120, 100, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 300);
    ctx.lineTo(w / 2, 680);
    ctx.stroke();
    ctx.restore();

    // Classical amphora handles
    ctx.strokeStyle = '#38342e';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + dir * 48, 365);
      ctx.bezierCurveTo(
        w / 2 + dir * 135, 340,
        w / 2 + dir * 145, 470,
        w / 2 + dir * 92, 500
      );
      ctx.stroke();
      ctx.strokeStyle = '#d3cbbd';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#38342e';
      ctx.lineWidth = 14;
    }

    // Vase body
    ctx.beginPath();
    ctx.moveTo(w / 2 - 58, 326);
    ctx.bezierCurveTo(w / 2 - 42, 365, w / 2 - 46, 405, w / 2 - 110, 468);
    ctx.bezierCurveTo(w / 2 - 150, 515, w / 2 - 102, 610, w / 2 - 64, 652);
    ctx.lineTo(w / 2 + 64, 652);
    ctx.bezierCurveTo(w / 2 + 102, 610, w / 2 + 150, 515, w / 2 + 110, 468);
    ctx.bezierCurveTo(w / 2 + 46, 405, w / 2 + 42, 365, w / 2 + 58, 326);
    ctx.closePath();

    const vaseGrad = ctx.createLinearGradient(w / 2 - 135, 0, w / 2 + 135, 0);
    vaseGrad.addColorStop(0, '#5a544b');
    vaseGrad.addColorStop(0.28, '#f1ece2');
    vaseGrad.addColorStop(0.62, '#c8bfb0');
    vaseGrad.addColorStop(1, '#3e3a33');
    ctx.fillStyle = vaseGrad;
    ctx.fill();
    ctx.strokeStyle = '#2d2923';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Rim ellipse
    ctx.fillStyle = '#605a50';
    ctx.beginPath();
    ctx.ellipse(w / 2, 326, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Decorative collar bands
    ctx.strokeStyle = '#47423a';
    ctx.lineWidth = 2;
    for (const by of [445, 462, 585]) {
      const half = by === 585 ? 88 : 98;
      ctx.beginPath();
      ctx.ellipse(w / 2, by, half, 12, 0, 0.08, Math.PI - 0.08);
      ctx.stroke();
    }
  }

  function renderArchway(ctx, w, h) {
    drawBackdrop(ctx, w, h);
    const vpX = w / 2;
    const vpY = h * 0.52;

    // Sky background behind arch
    const sky = ctx.createLinearGradient(0, 0, 0, vpY + 80);
    sky.addColorStop(0, '#e3e8eb');
    sky.addColorStop(1, '#f4f0e7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle perspective rays toward vanishing point
    ctx.strokeStyle = 'rgba(130, 120, 102, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const bx = (w / 6) * i;
      ctx.beginPath();
      ctx.moveTo(vpX, vpY);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }

    // Horizon line
    ctx.strokeStyle = '#6c665c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, vpY);
    ctx.lineTo(w, vpY);
    ctx.stroke();

    // Floor stone rows
    ctx.strokeStyle = '#8b8478';
    for (const fy of [420, 465, 520, 590, 675]) {
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(w, fy);
      ctx.stroke();
    }

    // Outer stone wall with arched opening cutout using even-odd rule
    ctx.fillStyle = '#c8c0b2';
    ctx.strokeStyle = '#2f2c27';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.rect(72, 62, w - 144, h - 122);
    ctx.moveTo(222, h - 60);
    ctx.lineTo(222, 300);
    ctx.arc(vpX, 300, 158, Math.PI, 0, false);
    ctx.lineTo(w - 222, h - 60);
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.stroke();

    // Inner depth barrel vault (dark stone shading)
    ctx.fillStyle = '#736c61';
    ctx.beginPath();
    ctx.arc(vpX, 300, 158, Math.PI, 0, false);
    ctx.lineTo(vpX + 112, 315);
    ctx.arc(vpX, 315, 112, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner doorway frame
    ctx.strokeStyle = '#332f29';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(vpX - 112, 540);
    ctx.lineTo(vpX - 112, 315);
    ctx.arc(vpX, 315, 112, Math.PI, 0, false);
    ctx.lineTo(vpX + 112, 540);
    ctx.stroke();

    // Masonry arch voussoirs (keystones)
    const count = 13;
    for (let i = 0; i <= count; i++) {
      const a = Math.PI + (Math.PI * i) / count;
      ctx.beginPath();
      ctx.moveTo(vpX + Math.cos(a) * 158, 300 + Math.sin(a) * 158);
      ctx.lineTo(vpX + Math.cos(a) * 204, 300 + Math.sin(a) * 204);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(vpX, 300, 204, Math.PI, 0, false);
    ctx.stroke();

    // Side pilaster vertical grooves
    for (const px of [125, 175, w - 175, w - 125]) {
      ctx.beginPath();
      ctx.moveTo(px, 62);
      ctx.lineTo(px, h - 60);
      ctx.stroke();
    }

    // Steps inside arch
    for (let s = 0; s < 3; s++) {
      const y = 518 + s * 22;
      const hw = 112 + s * 16;
      ctx.fillStyle = s % 2 === 0 ? '#dbd5c9' : '#bfb8aa';
      ctx.fillRect(vpX - hw, y, hw * 2, 22);
      ctx.strokeRect(vpX - hw, y, hw * 2, 22);
    }
  }

  function renderPortrait(ctx, w, h) {
    drawBackdrop(ctx, w, h);
    const cx = w / 2;
    const cy = 315;
    const r = 175;

    // Loomis outer cranium circle
    ctx.strokeStyle = '#332f28';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Side plane flattening ellipses (slight three-quarter study)
    ctx.strokeStyle = '#5c5548';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx - 128, cy + 4, 42, 118, 0.04, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 128, cy + 4, 42, 118, -0.04, 0, Math.PI * 2);
    ctx.stroke();

    // Jaw and chin construction
    ctx.strokeStyle = '#2d2a24';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - 160, cy + 72);
    ctx.lineTo(cx - 128, 520);
    ctx.quadraticCurveTo(cx - 95, 622, cx, 642);
    ctx.quadraticCurveTo(cx + 95, 622, cx + 128, 520);
    ctx.lineTo(cx + 160, cy + 72);
    ctx.stroke();

    // Neck cylinder
    ctx.strokeStyle = '#524c41';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 82, 600);
    ctx.lineTo(cx - 96, 755);
    ctx.moveTo(cx + 82, 600);
    ctx.lineTo(cx + 96, 755);
    ctx.stroke();

    // Proportion horizontal thirds: hairline, brow, nose base, chin
    ctx.strokeStyle = '#8b6a35';
    ctx.lineWidth = 1.8;
    const guides = [
      [140, 112], // hairline
      [315, 192], // brow line
      [482, 146], // nose base
      [542, 116], // lip line
      [642, 72]   // chin
    ];
    for (const [gy, hw] of guides) {
      ctx.beginPath();
      ctx.moveTo(cx - hw, gy);
      ctx.lineTo(cx + hw, gy);
      ctx.stroke();
    }

    // Center vertical plumb line
    ctx.beginPath();
    ctx.moveTo(cx, 70);
    ctx.lineTo(cx, 750);
    ctx.stroke();

    // Eye socket guideline
    ctx.strokeStyle = '#474239';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 135, 354);
    ctx.lineTo(cx + 135, 354);
    ctx.stroke();

    // Subtle geometric eye & nose wedges
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 68, 354, 34, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + dir * 68, 354, 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Nose wedge
    ctx.beginPath();
    ctx.moveTo(cx - 16, 315);
    ctx.lineTo(cx - 32, 472);
    ctx.lineTo(cx, 488);
    ctx.lineTo(cx + 32, 472);
    ctx.lineTo(cx + 16, 315);
    ctx.stroke();

    // Mouth bow
    ctx.beginPath();
    ctx.moveTo(cx - 54, 542);
    ctx.quadraticCurveTo(cx, 532, cx + 54, 542);
    ctx.quadraticCurveTo(cx, 560, cx - 54, 542);
    ctx.stroke();

    // Ear placement arcs (between brow and nose base)
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 168, 400, 20, 74, dir * 0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function renderGrid(ctx, w, h) {
    drawBackdrop(ctx, w, h);
    const pad = 48;
    const gw = w - pad * 2;
    const gh = h - pad * 2;

    // Fine 12x12 grid
    ctx.strokeStyle = '#c5bfb1';
    ctx.lineWidth = 1.1;
    for (let i = 0; i <= 12; i++) {
      const x = pad + (gw * i) / 12;
      const y = pad + (gh * i) / 12;
      ctx.beginPath();
      ctx.moveTo(x, pad);
      ctx.lineTo(x, pad + gh);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(pad + gw, y);
      ctx.stroke();
    }

    // Rule of thirds bold lines
    ctx.strokeStyle = '#5c5548';
    ctx.lineWidth = 2.2;
    for (const k of [1, 2]) {
      const x = pad + (gw * k) / 3;
      const y = pad + (gh * k) / 3;
      ctx.beginPath();
      ctx.moveTo(x, pad);
      ctx.lineTo(x, pad + gh);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(pad + gw, y);
      ctx.stroke();
    }

    // Diagonals
    ctx.strokeStyle = '#8b6a35';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad + gw, pad + gh);
    ctx.moveTo(pad + gw, pad);
    ctx.lineTo(pad, pad + gh);
    ctx.stroke();

    // Inscribed golden circle and frame
    ctx.strokeStyle = '#2d2a24';
    ctx.lineWidth = 2.8;
    ctx.strokeRect(pad, pad, gw, gh);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(gw, gh) * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Center crosshair
    ctx.strokeStyle = '#8b6a35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 28, h / 2);
    ctx.lineTo(w / 2 + 28, h / 2);
    ctx.moveTo(w / 2, h / 2 - 28);
    ctx.lineTo(w / 2, h / 2 + 28);
    ctx.stroke();
  }

  function renderPreset(id) {
    const meta = list.find(item => item.id === id) || list[0];
    const canvas = document.createElement('canvas');
    canvas.width = meta.w;
    canvas.height = meta.h;
    const ctx = canvas.getContext('2d');
    if (meta.id === 'vase') renderVase(ctx, meta.w, meta.h);
    else if (meta.id === 'archway') renderArchway(ctx, meta.w, meta.h);
    else if (meta.id === 'portrait') renderPortrait(ctx, meta.w, meta.h);
    else if (meta.id === 'grid') renderGrid(ctx, meta.w, meta.h);
    else renderStillLife(ctx, meta.w, meta.h);
    return canvas;
  }

  return { list, renderPreset };
})();
