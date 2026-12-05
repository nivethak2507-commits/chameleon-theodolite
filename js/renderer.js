/* ==========================================================================
   Chameleon Theodolite – HTML5 Canvas Renderer
   ========================================================================== */

class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1000;
    this.height = 620;

    // Pre-generate static jungle canopy particles/fireflies & vine anchors
    this.fireflies = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 173 + 47) % 1000,
      y: (i * 97 + 31) % 620,
      r: 1.4 + (i % 3) * 0.8,
      speed: 0.4 + (i % 5) * 0.22,
      phase: i * 0.7,
      hue: i % 2 === 0 ? '#6effb8' : '#58ebff'
    }));

    this.vines = [
      { x: 75, len: 92, sw: 0.6 },
      { x: 215, len: 70, sw: 0.9 },
      { x: 390, len: 105, sw: 0.5 },
      { x: 540, len: 78, sw: 0.8 },
      { x: 730, len: 98, sw: 0.7 },
      { x: 915, len: 85, sw: 0.65 }
    ];
  }

  render(state, timeSec) {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);

    // Optional screen shake on error/hit
    if (state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.drawBackground(ctx, state.level, timeSec);
    this.drawChasms(ctx, state.level, timeSec);
    this.drawPlatformsUnderNodes(ctx, state);
    this.drawBridges(ctx, state, timeSec);
    this.drawSightline(ctx, state, timeSec);
    this.drawActiveBeamFlash(ctx, state);
    this.drawObstacles(ctx, state.level.obstacles, timeSec);
    this.drawPredatorEyes(ctx, state.predatorEyes, state.theodolitePos, timeSec);
    this.drawNodes(ctx, state, timeSec);
    this.drawTheodolite(ctx, state, timeSec);
    this.drawVinesAndFireflies(ctx, state.level, timeSec);
    this.drawParticles(ctx, state.particles);
    this.drawFloatingTexts(ctx, state.floatingTexts);

    ctx.restore();
  }

  drawBackground(ctx, level, timeSec) {
    const { theme } = level;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle distant chromatic foliage silhouettes
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = theme.cliffHighlight;
    for (let i = 0; i < 9; i++) {
      const cx = i * 135 + 40;
      const cy = 580 + Math.sin(i * 1.4 + timeSec * 0.25) * 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 78 + (i % 3) * 18, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  drawChasms(ctx, level, timeSec) {
    const { theme, chasmBands } = level;
    for (const band of chasmBands) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(band.x, band.y);
      ctx.lineTo(band.x + band.w, band.y);
      ctx.lineTo(band.x + band.w + band.tilt, band.y + band.h);
      ctx.lineTo(band.x + band.tilt, band.y + band.h);
      ctx.closePath();

      const cGrad = ctx.createLinearGradient(band.x, 0, band.x + band.w, this.height);
      cGrad.addColorStop(0, theme.chasmTop);
      cGrad.addColorStop(0.55, theme.chasmBottom);
      cGrad.addColorStop(1, '#020506');
      ctx.fillStyle = cGrad;
      ctx.fill();

      // Glowing chasm cliff rims
      ctx.strokeStyle = theme.cliffHighlight;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Subtle rising mist inside chasm
      const mistY = (timeSec * 24) % 160;
      const mistGrad = ctx.createLinearGradient(band.x, 0, band.x + band.w, 0);
      mistGrad.addColorStop(0, 'rgba(46, 232, 130, 0)');
      mistGrad.addColorStop(0.5, 'rgba(36, 224, 255, 0.08)');
      mistGrad.addColorStop(1, 'rgba(46, 232, 130, 0)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(band.x + 8, 120 + mistY, band.w - 16, 180);
      ctx.restore();
    }
  }

  drawPlatformsUnderNodes(ctx, state) {
    const { theme } = state.level;
    for (const node of state.nodes) {
      ctx.save();
      ctx.translate(node.x, node.y);

      // Stone cliff island beneath each node
      ctx.beginPath();
      ctx.ellipse(0, 8, 36, 24, 0, 0, Math.PI * 2);
      ctx.fillStyle = theme.cliffColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.cliffHighlight;
      ctx.stroke();

      ctx.restore();
    }
  }

  drawBridges(ctx, state, timeSec) {
    for (const bridge of state.bridges) {
      const a = state.nodeMap[bridge.fromId];
      const b = state.nodeMap[bridge.toId];
      const pigment = PIGMENTS[bridge.pigment];
      if (!a || !b || !pigment) continue;

      ctx.save();

      // Outer chromatic glow rail
      ctx.lineCap = 'round';
      ctx.shadowColor = pigment.color;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = pigment.glow;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Inner bright core viaduct
      ctx.shadowBlur = 6;
      ctx.strokeStyle = pigment.core;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Travelling energy pulse along the bridge
      const pulseT = (timeSec * 0.9) % 1;
      const px = a.x + (b.x - a.x) * pulseT;
      const py = a.y + (b.y - a.y) * pulseT;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawSightline(ctx, state, timeSec) {
    if (state.status !== 'playing') return;
    const pigment = PIGMENTS[state.selectedPigment];
    const start = state.theodolitePos;
    const end = state.aimPreviewEnd;
    if (!end) return;

    ctx.save();
    ctx.strokeStyle = pigment.color;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -timeSec * 42;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    // Subtle targeting reticle at aimed endpoint
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(end.x, end.y, state.aimPreviewHitNode ? 28 : 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawActiveBeamFlash(ctx, state) {
    if (!state.beamFlash || state.beamFlash.timer <= 0) return;
    const f = state.beamFlash;
    const alpha = Math.min(1, f.timer / f.duration);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 24;
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 11 * alpha + 2;
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y1);
    ctx.lineTo(f.x2, f.y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3 * alpha;
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y1);
    ctx.lineTo(f.x2, f.y2);
    ctx.stroke();
    ctx.restore();
  }

  drawObstacles(ctx, obstacles, timeSec) {
    for (const obs of obstacles) {
      ctx.save();
      ctx.translate(obs.x, obs.y);

      // Outer shadow
      ctx.beginPath();
      ctx.arc(0, 4, obs.r + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // Craggy stone octagon
      ctx.beginPath();
      const sides = 8;
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2 + 0.2;
        const rad = obs.r * (i % 2 === 0 ? 1 : 0.9);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const stoneGrad = ctx.createRadialGradient(-obs.r * 0.3, -obs.r * 0.3, 4, 0, 0, obs.r);
      stoneGrad.addColorStop(0, '#4f645e');
      stoneGrad.addColorStop(0.65, '#2b3b37');
      stoneGrad.addColorStop(1, '#16201d');
      ctx.fillStyle = stoneGrad;
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#6c8d82';
      ctx.stroke();

      // Mossy cap & carved rune
      ctx.strokeStyle = `rgba(94, 232, 165, ${0.28 + Math.sin(timeSec * 2 + obs.x) * 0.12})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, obs.r * 0.42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  drawPredatorEyes(ctx, eyes, theodolitePos, timeSec) {
    for (const eye of eyes) {
      ctx.save();
      ctx.translate(eye.x, eye.y);

      // Subtle patrol track dashed guide
      ctx.save();
      ctx.translate(-eye.x, -eye.y);
      ctx.strokeStyle = eye.active ? 'rgba(255, 77, 90, 0.22)' : 'rgba(140, 180, 160, 0.15)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(eye.x1, eye.y1);
      ctx.lineTo(eye.x2, eye.y2);
      ctx.stroke();
      ctx.restore();

      // Camouflage shimmer alpha
      const camoAlpha = eye.active
        ? 0.68 + Math.sin(timeSec * 3.1 + eye.phase) * 0.24
        : 0.7;
      ctx.globalAlpha = camoAlpha;

      // Danger zone halo for active predator eyes
      if (eye.active) {
        const pulseR = eye.radius + 7 + Math.sin(timeSec * 5 + eye.phase) * 3;
        ctx.beginPath();
        ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 58, 82, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 85, 102, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Camouflage leaf/scale socket
      ctx.beginPath();
      ctx.ellipse(0, 0, eye.radius * 1.18, eye.radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fillStyle = eye.active ? '#1d3c2b' : '#1b2b24';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = eye.active ? '#418b5a' : '#3d584b';
      ctx.stroke();

      if (eye.active) {
        // Sclera / glowing predator iris
        ctx.beginPath();
        ctx.ellipse(0, 0, eye.radius * 0.86, eye.radius * 0.56, 0, 0, Math.PI * 2);
        const irisGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, eye.radius);
        irisGrad.addColorStop(0, '#ffe47a');
        irisGrad.addColorStop(0.55, '#ff5938');
        irisGrad.addColorStop(1, '#7a0a1b');
        ctx.fillStyle = irisGrad;
        ctx.fill();

        // Slit pupil tracking the Theodolite
        const lookAngle = Math.atan2(theodolitePos.y - eye.y, theodolitePos.x - eye.x);
        const px = Math.cos(lookAngle) * 4;
        const py = Math.sin(lookAngle) * 2.5;
        ctx.beginPath();
        ctx.ellipse(px, py, 3.6, eye.radius * 0.44, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#090205';
        ctx.fill();

        // Specular glint
        ctx.beginPath();
        ctx.arc(px - 3, py - 4, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fill();
      } else {
        // Dormant / sleeping eye in Level 1
        ctx.strokeStyle = '#7ea892';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-eye.radius * 0.7, 2);
        ctx.quadraticCurveTo(0, 10, eye.radius * 0.7, 2);
        ctx.stroke();

        ctx.font = '700 10px "Segoe UI", sans-serif';
        ctx.fillStyle = '#99c9b2';
        ctx.textAlign = 'center';
        ctx.fillText('DORMANT', 0, eye.radius + 14);
      }

      ctx.restore();
    }
  }

  drawNodes(ctx, state, timeSec) {
    for (const node of state.nodes) {
      const pigment = PIGMENTS[node.pigment];
      const isActiveStation = state.activeNodeId === node.id;
      const isTargeted = state.aimPreviewHitNode && state.aimPreviewHitNode.id === node.id;
      const isFlashGreen = state.nodeFeedback[node.id] === 'green';
      const isFlashRed = state.nodeFeedback[node.id] === 'red';

      ctx.save();
      ctx.translate(node.x, node.y);

      // Outer halo when energized or targeted
      if (node.connected || isTargeted || isFlashGreen || isFlashRed) {
        const haloColor = isFlashRed
          ? 'rgba(255, 77, 90, 0.85)'
          : isFlashGreen
            ? 'rgba(46, 232, 130, 0.85)'
            : pigment.glow;
        ctx.beginPath();
        ctx.arc(0, 0, 28 + Math.sin(timeSec * 4 + node.x) * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = haloColor;
        ctx.lineWidth = isTargeted || isFlashRed || isFlashGreen ? 3.5 : 2;
        ctx.stroke();
      }

      // Rotating dashed ring on unconnected nodes to invite connection
      if (!node.connected) {
        ctx.save();
        ctx.rotate(timeSec * 0.9);
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = pigment.color;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Main crystal orb body
      const r = 19;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const orbGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, r);
      orbGrad.addColorStop(0, pigment.core);
      orbGrad.addColorStop(0.55, pigment.color);
      orbGrad.addColorStop(1, '#091a16');
      ctx.fillStyle = orbGrad;
      ctx.shadowColor = pigment.color;
      ctx.shadowBlur = node.connected ? 20 : 10;
      ctx.fill();

      ctx.lineWidth = isActiveStation ? 3.5 : 2;
      ctx.strokeStyle = isActiveStation ? '#ffffff' : pigment.core;
      ctx.stroke();

      // Charge symbol (+ or -) badge on top-right of node
      ctx.shadowBlur = 0;
      const badgeX = 16;
      const badgeY = -16;
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, 10, 0, Math.PI * 2);
      ctx.fillStyle = node.charge === '+' ? '#ffb830' : '#24e0ff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#071412';
      ctx.stroke();

      ctx.font = '900 14px "Segoe UI", sans-serif';
      ctx.fillStyle = '#051410';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.charge === '+' ? '+' : '−', badgeX, badgeY + 0.5);

      // Node label & pigment name below node
      ctx.font = '700 11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#e7fff5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `${node.label} • ${pigment.name}`,
        0,
        25
      );

      ctx.restore();
    }
  }

  drawTheodolite(ctx, state, timeSec) {
    const pos = state.theodolitePos;
    const pigment = PIGMENTS[state.selectedPigment];

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Subtle pulsing turret ring
    ctx.beginPath();
    ctx.arc(0, 0, 29 + Math.sin(timeSec * 5) * 1.8, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Rotate turret barrel toward aimAngle
    ctx.rotate(state.aimAngle);

    // Chameleon crest fins (back)
    ctx.fillStyle = '#1fa866';
    ctx.strokeStyle = '#8efac3';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-16, -9);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-16, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass optical barrel
    ctx.fillStyle = '#d4a64a';
    ctx.strokeStyle = '#fff0c4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-6, -6, 30, 12, 4);
    ctx.fill();
    ctx.stroke();

    // Glowing pigment lens tip
    ctx.beginPath();
    ctx.arc(24, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = pigment.color;
    ctx.shadowColor = pigment.color;
    ctx.shadowBlur = 14;
    ctx.fill();

    // Central chameleon pigment core dome
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = pigment.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#071412';
    ctx.stroke();

    ctx.restore();
  }

  drawVinesAndFireflies(ctx, level, timeSec) {
    // Hanging jungle vines along top border
    ctx.save();
    ctx.strokeStyle = level.theme.vineColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const v of this.vines) {
      const sway = Math.sin(timeSec * v.sw + v.x * 0.02) * 10;
      ctx.beginPath();
      ctx.moveTo(v.x, 0);
      ctx.quadraticCurveTo(v.x + sway * 0.5, v.len * 0.5, v.x + sway, v.len);
      ctx.stroke();

      // Leaves on vine
      ctx.fillStyle = level.theme.cliffHighlight;
      for (let t = 0.35; t <= 0.9; t += 0.28) {
        const lx = v.x + sway * t;
        const ly = v.len * t;
        ctx.beginPath();
        ctx.ellipse(lx + 5, ly, 6, 3, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Ambient floating fireflies
    ctx.save();
    for (const f of this.fireflies) {
      const fx = (f.x + Math.sin(timeSec * f.speed + f.phase) * 24 + 1000) % 1000;
      const fy = (f.y + Math.cos(timeSec * f.speed * 0.8 + f.phase) * 18 + 620) % 620;
      ctx.globalAlpha = 0.25 + 0.35 * Math.sin(timeSec * 2.5 + f.phase);
      ctx.fillStyle = f.hue;
      ctx.beginPath();
      ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFloatingTexts(ctx, texts) {
    for (const t of texts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t.life / t.maxLife);
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#04120e';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
