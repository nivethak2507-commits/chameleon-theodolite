/* ==========================================================================
   Chameleon Theodolite – Core Game Engine & UI Controller
   ========================================================================== */

(() => {
  const SAVE_KEY = 'chameleon_theodolite_save_v1';

  const canvas = document.getElementById('game-canvas');
  const renderer = new GameRenderer(canvas);
  const sound = new SoundEngine();

  // DOM References
  const ui = {
    hud: document.getElementById('game-hud'),
    stage: document.getElementById('game-stage'),
    hudLevelName: document.getElementById('hud-level-name'),
    hudDifficultyBadge: document.getElementById('hud-difficulty-badge'),
    hudProgressFill: document.getElementById('hud-progress-fill'),
    hudProgressText: document.getElementById('hud-progress-text'),
    hudScore: document.getElementById('hud-score'),
    hudTimerPill: document.getElementById('hud-timer-pill'),
    hudTimer: document.getElementById('hud-timer'),
    hudStationName: document.getElementById('hud-station-name'),
    hudStationCharge: document.getElementById('hud-station-charge'),
    hudAimAngle: document.getElementById('hud-aim-angle'),
    pigmentList: document.getElementById('pigment-list'),
    tutorialBanner: document.getElementById('tutorial-banner'),
    tutorialText: document.getElementById('tutorial-text'),
    feedbackBanner: document.getElementById('feedback-banner'),

    screenStart: document.getElementById('screen-start'),
    screenLevels: document.getElementById('screen-levels'),
    levelsGrid: document.getElementById('levels-grid'),
    modalPause: document.getElementById('modal-pause'),
    modalWin: document.getElementById('modal-win'),
    modalGameOver: document.getElementById('modal-gameover'),
    modalVictory: document.getElementById('modal-victory'),

    winSubtitle: document.getElementById('win-subtitle'),
    winScore: document.getElementById('win-score'),
    winTimeBonus: document.getElementById('win-time-bonus'),
    winTotalScore: document.getElementById('win-total-score'),
    btnNextLevel: document.getElementById('btn-next-level'),

    loseReason: document.getElementById('lose-reason'),
    loseProgress: document.getElementById('lose-progress'),
    loseScore: document.getElementById('lose-score'),

    victoryLevels: document.getElementById('victory-levels'),
    victoryScore: document.getElementById('victory-score'),

    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause')
  };

  // Persistent progression
  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedLevel) || 1)),
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
          bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {}
        };
      }
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
    return { unlockedLevel: 1, completedLevels: [], bestScores: {} };
  }

  function saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch (_) {
      // Ignore storage errors
    }
  }

  const saveData = loadProgress();

  // Game State
  const state = {
    status: 'menu', // 'menu' | 'playing' | 'paused' | 'won' | 'lost'
    levelIndex: 0,
    level: LEVELS[0],
    nodes: [],
    nodeMap: {},
    bridges: [],
    predatorEyes: [],
    activeNodeId: 'base',
    theodolitePos: { x: 160, y: 310 },
    theodoliteTargetPos: { x: 160, y: 310 },
    selectedPigment: 'emerald',
    aimAngle: -0.4,
    aimPreviewEnd: null,
    aimPreviewHitNode: null,
    timeLeft: 150,
    score: 0,
    totalCampaignScore: 0,
    streak: 0,
    beamFlash: null,
    nodeFeedback: {},
    particles: [],
    floatingTexts: [],
    shakeTimer: 0,
    shakeIntensity: 0,
    feedbackTimeout: null,
    keysPressed: new Set(),
    isDragging: false,
    dragStart: null,
    pendingSwitchNodeId: null
  };

  // ==================== SCREEN & MODAL NAVIGATION ====================

  function hideAllScreens() {
    ui.screenStart.classList.add('hidden');
    ui.screenLevels.classList.add('hidden');
    ui.modalPause.classList.add('hidden');
    ui.modalWin.classList.add('hidden');
    ui.modalGameOver.classList.add('hidden');
    ui.modalVictory.classList.add('hidden');
  }

  function showStartScreen() {
    state.status = 'menu';
    ui.hud.classList.add('hidden');
    ui.stage.classList.add('hidden');
    hideAllScreens();
    ui.screenStart.classList.remove('hidden');
  }

  function showLevelSelect() {
    state.status = 'menu';
    ui.hud.classList.add('hidden');
    ui.stage.classList.add('hidden');
    hideAllScreens();
    renderLevelCards();
    ui.screenLevels.classList.remove('hidden');
  }

  function renderLevelCards() {
    ui.levelsGrid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.number <= saveData.unlockedLevel;
      const completed = saveData.completedLevels.includes(lvl.number);
      const best = saveData.bestScores[lvl.number] || 0;
      const targetCount = lvl.nodes.filter((n) => !n.isOrigin).length;

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num">Level ${lvl.number}</span>
          <span class="badge ${lvl.difficultyClass}">${lvl.difficulty}</span>
        </div>
        <h3 class="level-name">${lvl.name}</h3>
        <p class="level-desc">${lvl.description}</p>
        <div class="level-meta">
          <span>Nodes: ${targetCount}</span>
          <span>Time: ${lvl.timeLimit}s</span>
          <span>${completed ? `Best: ${best}` : unlocked ? 'Ready' : '🔒 Locked'}</span>
        </div>
      `;

      const playBtn = document.createElement('button');
      playBtn.className = `btn ${unlocked ? 'btn-primary' : 'btn-ghost'}`;
      playBtn.disabled = !unlocked;
      playBtn.textContent = unlocked ? (completed ? '▶ Replay Level' : '▶ Play Level') : '🔒 Complete Previous Level';
      playBtn.addEventListener('click', () => startLevel(idx));

      card.appendChild(playBtn);
      ui.levelsGrid.appendChild(card);
    });
  }

  // ==================== LEVEL INITIALIZATION ====================

  function startLevel(index, carryCampaignScore = false) {
    const level = LEVELS[index];
    if (!level) return;

    if (!carryCampaignScore && index === 0) {
      state.totalCampaignScore = 0;
    }

    state.levelIndex = index;
    state.level = level;
    state.status = 'playing';

    state.nodes = level.nodes.map((n) => ({
      ...n,
      connected: Boolean(n.isOrigin)
    }));
    state.nodeMap = Object.fromEntries(state.nodes.map((n) => [n.id, n]));
    state.bridges = [];

    state.predatorEyes = level.predatorEyes.map((e) => ({
      ...e,
      x: (e.x1 + e.x2) * 0.5,
      y: (e.y1 + e.y2) * 0.5,
      t: e.phase || 0
    }));

    const origin = state.nodes.find((n) => n.isOrigin) || state.nodes[0];
    state.activeNodeId = origin.id;
    state.theodolitePos = { x: origin.x, y: origin.y };
    state.theodoliteTargetPos = { x: origin.x, y: origin.y };

    state.selectedPigment = level.availablePigments[0];
    state.aimAngle = -0.35;
    state.timeLeft = level.timeLimit;
    state.score = 0;
    state.streak = 0;
    state.beamFlash = null;
    state.nodeFeedback = {};
    state.particles = [];
    state.floatingTexts = [];
    state.shakeTimer = 0;
    state.keysPressed.clear();
    state.isDragging = false;

    hideAllScreens();
    ui.hud.classList.remove('hidden');
    ui.stage.classList.remove('hidden');
    ui.feedbackBanner.classList.add('hidden');

    renderPigmentButtons();
    updateHUD();
    updateTutorialBanner();
    computeAimPreview();
    canvas.focus();
  }

  function renderPigmentButtons() {
    ui.pigmentList.innerHTML = '';
    state.level.availablePigments.forEach((pid) => {
      const p = PIGMENTS[pid];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pigment-btn ${state.selectedPigment === pid ? 'active' : ''}`;
      btn.style.setProperty('--swatch-color', p.color);
      btn.innerHTML = `<span class="pigment-swatch"></span><span>${p.name}</span>`;
      btn.addEventListener('click', () => {
        if (state.status !== 'playing') return;
        selectPigment(pid);
      });
      ui.pigmentList.appendChild(btn);
    });
  }

  function selectPigment(pid) {
    if (!state.level.availablePigments.includes(pid)) return;
    state.selectedPigment = pid;
    sound.playPigmentShift();
    renderPigmentButtons();
  }

  function cyclePigment() {
    const list = state.level.availablePigments;
    const idx = list.indexOf(state.selectedPigment);
    const next = list[(idx + 1) % list.length];
    selectPigment(next);
    showFeedback(`Pigment shifted to ${PIGMENTS[next].name}`, 'info', 1300);
  }

  function updateTutorialBanner() {
    const steps = state.level.tutorialSteps || [];
    if (steps.length === 0) {
      ui.tutorialBanner.classList.add('hidden');
      return;
    }
    const connectedTargets = state.nodes.filter((n) => !n.isOrigin && n.connected).length;
    const stepText = steps[Math.min(connectedTargets, steps.length - 1)];
    ui.tutorialText.textContent = stepText;
    ui.tutorialBanner.classList.remove('hidden');
  }

  function updateHUD() {
    const lvl = state.level;
    ui.hudLevelName.textContent = `Level ${lvl.number}: ${lvl.name}`;
    ui.hudDifficultyBadge.textContent = lvl.difficulty.toUpperCase();
    ui.hudDifficultyBadge.className = `badge ${lvl.difficultyClass}`;

    const totalTargets = state.nodes.filter((n) => !n.isOrigin).length;
    const doneTargets = state.nodes.filter((n) => !n.isOrigin && n.connected).length;
    const pct = totalTargets > 0 ? Math.round((doneTargets / totalTargets) * 100) : 0;
    ui.hudProgressFill.style.width = `${pct}%`;
    ui.hudProgressText.textContent = `${doneTargets} / ${totalTargets}`;

    ui.hudScore.textContent = String(state.score);

    const secs = Math.max(0, Math.ceil(state.timeLeft));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    ui.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    ui.hudTimerPill.classList.toggle('timer-warning', secs <= 25 && secs > 10);
    ui.hudTimerPill.classList.toggle('timer-critical', secs <= 10);

    const activeNode = state.nodeMap[state.activeNodeId];
    if (activeNode) {
      ui.hudStationName.textContent = activeNode.label;
      ui.hudStationCharge.textContent = activeNode.charge === '+' ? '+ POSITIVE' : '− NEGATIVE';
      ui.hudStationCharge.className = `charge-chip ${activeNode.charge === '+' ? 'charge-plus' : 'charge-minus'}`;
    }

    const deg = ((Math.round((state.aimAngle * 180) / Math.PI) % 360) + 360) % 360;
    ui.hudAimAngle.textContent = `${deg}°`;
  }

  function showFeedback(message, kind = 'info', duration = 2200) {
    ui.feedbackBanner.textContent = message;
    ui.feedbackBanner.className = `feedback-banner feedback-${kind}`;
    ui.feedbackBanner.classList.remove('hidden');
    if (state.feedbackTimeout) clearTimeout(state.feedbackTimeout);
    state.feedbackTimeout = setTimeout(() => {
      ui.feedbackBanner.classList.add('hidden');
    }, duration);
  }

  // ==================== GEOMETRY & COLLISION DETECTION ====================

  function rayCircleHit(ox, oy, dx, dy, cx, cy, r, maxDist) {
    const fx = ox - cx;
    const fy = oy - cy;
    const proj = -(fx * dx + fy * dy);
    if (proj <= 0) return null;
    const px = fx + proj * dx;
    const py = fy + proj * dy;
    const distSq = px * px + py * py;
    if (distSq > r * r) return null;
    const t = proj - Math.sqrt(r * r - distSq);
    if (t > 2 && t <= maxDist) return t;
    return null;
  }

  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    const cx = ax + t * abx;
    const cy = ay + t * aby;
    return Math.hypot(px - cx, py - cy);
  }

  function castRay(ox, oy, angle, includePredators = true) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const maxDist = 1300;
    let closest = { type: 'edge', t: maxDist, obj: null };

    // Keep ray inside canvas boundaries if nothing else hits
    if (dx > 0.0001) {
      const tRight = (1000 - ox) / dx;
      if (tRight < closest.t) closest = { type: 'edge', t: tRight, obj: null };
    } else if (dx < -0.0001) {
      const tLeft = (0 - ox) / dx;
      if (tLeft < closest.t) closest = { type: 'edge', t: tLeft, obj: null };
    }
    if (dy > 0.0001) {
      const tBottom = (620 - oy) / dy;
      if (tBottom < closest.t) closest = { type: 'edge', t: tBottom, obj: null };
    } else if (dy < -0.0001) {
      const tTop = (0 - oy) / dy;
      if (tTop < closest.t) closest = { type: 'edge', t: tTop, obj: null };
    }

    // Obstacles
    for (const obs of state.level.obstacles) {
      const t = rayCircleHit(ox, oy, dx, dy, obs.x, obs.y, obs.r, closest.t);
      if (t !== null && t < closest.t) {
        closest = { type: 'obstacle', t, obj: obs };
      }
    }

    // Predator Eyes
    if (includePredators) {
      for (const eye of state.predatorEyes) {
        const t = rayCircleHit(ox, oy, dx, dy, eye.x, eye.y, eye.radius + 3, closest.t);
        if (t !== null && t < closest.t) {
          closest = { type: 'predator', t, obj: eye };
        }
      }
    }

    // Energy Nodes (excluding active station)
    for (const node of state.nodes) {
      if (node.id === state.activeNodeId) continue;
      const t = rayCircleHit(ox, oy, dx, dy, node.x, node.y, 24, closest.t);
      if (t !== null && t < closest.t) {
        closest = { type: 'node', t, obj: node };
      }
    }

    return {
      ...closest,
      endX: ox + dx * closest.t,
      endY: oy + dy * closest.t
    };
  }

  function computeAimPreview() {
    const pos = state.theodolitePos;
    const hit = castRay(pos.x, pos.y, state.aimAngle, false);
    state.aimPreviewEnd = { x: hit.endX, y: hit.endY };
    state.aimPreviewHitNode = hit.type === 'node' ? hit.obj : null;
  }

  function hasClearValidTargetFrom(sourceNode) {
    for (const target of state.nodes) {
      if (target.id === sourceNode.id || target.connected) continue;
      if (target.charge === sourceNode.charge) continue;
      const angle = Math.atan2(target.y - sourceNode.y, target.x - sourceNode.x);
      const hit = castRay(sourceNode.x, sourceNode.y, angle, false);
      if (hit.type === 'node' && hit.obj.id === target.id) {
        return true;
      }
    }
    return false;
  }

  function spawnParticles(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 145;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.2 + Math.random() * 2.8,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75
      });
    }
  }

  function addFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x,
      y: y - 18,
      text,
      color,
      life: 1.15,
      maxLife: 1.15
    });
  }

  function flashNode(nodeId, kind) {
    state.nodeFeedback[nodeId] = kind;
    setTimeout(() => {
      if (state.nodeFeedback[nodeId] === kind) {
        delete state.nodeFeedback[nodeId];
      }
    }, 450);
  }

  function triggerShake(intensity = 9, duration = 0.28) {
    state.shakeIntensity = intensity;
    state.shakeTimer = duration;
  }

  // ==================== FIRING & BRIDGE VALIDATION ====================

  function fireLaser() {
    if (state.status !== 'playing') return;
    const activeNode = state.nodeMap[state.activeNodeId];
    if (!activeNode) return;

    // Snap Theodolite to station center on fire
    state.theodolitePos.x = activeNode.x;
    state.theodolitePos.y = activeNode.y;

    sound.playFire();
    const hit = castRay(activeNode.x, activeNode.y, state.aimAngle, true);
    const currentPigment = PIGMENTS[state.selectedPigment];

    // 1. Predator Eye Hit
    if (hit.type === 'predator') {
      const eye = hit.obj;
      if (eye.active) {
        state.beamFlash = {
          x1: activeNode.x,
          y1: activeNode.y,
          x2: hit.endX,
          y2: hit.endY,
          color: '#ff4d5a',
          timer: 0.45,
          duration: 0.45
        };
        spawnParticles(hit.endX, hit.endY, '#ff4d5a', 26);
        sound.playPredatorHit();
        triggerShake(14, 0.35);
        endGameLost('Your laser struck an active camouflage Predator Eye!');
        return;
      } else {
        // Level 1 dormant eye warning (unlimited attempts, beginner-safe)
        state.beamFlash = {
          x1: activeNode.x,
          y1: activeNode.y,
          x2: hit.endX,
          y2: hit.endY,
          color: '#ffb830',
          timer: 0.28,
          duration: 0.28
        };
        spawnParticles(hit.endX, hit.endY, '#ffb830', 12);
        addFloatingText(hit.endX, hit.endY, 'DORMANT EYE!', '#ffd06b');
        showFeedback('Dormant Eye grazed! Active Predator Eyes in Levels 2 & 3 will end your run.', 'info', 2500);
        return;
      }
    }

    // 2. Obstacle Hit
    if (hit.type === 'obstacle') {
      state.beamFlash = {
        x1: activeNode.x,
        y1: activeNode.y,
        x2: hit.endX,
        y2: hit.endY,
        color: '#ff4d5a',
        timer: 0.26,
        duration: 0.26
      };
      spawnParticles(hit.endX, hit.endY, '#ff4d5a', 14);
      sound.playError();
      triggerShake(6, 0.18);
      addFloatingText(hit.endX, hit.endY, 'BLOCKED!', '#ff6e7a');
      showFeedback(`Laser blocked by ${hit.obj.label}! Find another node route.`, 'error');
      return;
    }

    // 3. Missed all nodes
    if (hit.type !== 'node' || !hit.obj) {
      state.beamFlash = {
        x1: activeNode.x,
        y1: activeNode.y,
        x2: hit.endX,
        y2: hit.endY,
        color: currentPigment.color,
        timer: 0.2,
        duration: 0.2
      };
      sound.playError();
      showFeedback('Missed! Aim directly at an energy node before firing.', 'info', 1600);
      return;
    }

    const targetNode = hit.obj;

    // 4. Same-charge rail conflict check (endpoints OR third collinear node grazing the rail)
    const sameChargeCollinear = state.nodes.some((other) => {
      if (other.id === activeNode.id || other.id === targetNode.id) return false;
      const dist = pointToSegmentDist(other.x, other.y, activeNode.x, activeNode.y, targetNode.x, targetNode.y);
      return dist <= 26 && (other.charge === activeNode.charge || other.charge === targetNode.charge);
    });

    if (targetNode.charge === activeNode.charge || sameChargeCollinear) {
      state.beamFlash = {
        x1: activeNode.x,
        y1: activeNode.y,
        x2: targetNode.x,
        y2: targetNode.y,
        color: '#ff4d5a',
        timer: 0.38,
        duration: 0.38
      };
      flashNode(activeNode.id, 'red');
      flashNode(targetNode.id, 'red');
      spawnParticles(targetNode.x, targetNode.y, '#ff4d5a', 20);
      sound.playError();
      triggerShake(10, 0.26);
      state.streak = 0;
      state.score = Math.max(0, state.score - 25);
      updateHUD();
      addFloatingText(targetNode.x, targetNode.y, 'SAME CHARGE CONFLICT!', '#ff6b78');
      showFeedback(
        `Invalid rail! Two (${activeNode.charge}) nodes cannot touch the same rail.`,
        'error',
        2600
      );
      return;
    }

    // 5. Already bridged check
    const alreadyBridged = state.bridges.some(
      (b) =>
        (b.fromId === activeNode.id && b.toId === targetNode.id) ||
        (b.fromId === targetNode.id && b.toId === activeNode.id)
    );
    if (alreadyBridged) {
      state.beamFlash = {
        x1: activeNode.x,
        y1: activeNode.y,
        x2: targetNode.x,
        y2: targetNode.y,
        color: currentPigment.color,
        timer: 0.22,
        duration: 0.22
      };
      showFeedback('Laser viaduct already connects these two nodes! Click any lit node to relocate.', 'info');
      return;
    }

    // 6. Colour match check
    if (state.selectedPigment !== targetNode.pigment) {
      const reqName = PIGMENTS[targetNode.pigment].name;
      state.beamFlash = {
        x1: activeNode.x,
        y1: activeNode.y,
        x2: targetNode.x,
        y2: targetNode.y,
        color: '#ff4d5a',
        timer: 0.32,
        duration: 0.32
      };
      flashNode(targetNode.id, 'red');
      spawnParticles(targetNode.x, targetNode.y, '#ff4d5a', 16);
      sound.playError();
      triggerShake(7, 0.2);
      state.streak = 0;
      addFloatingText(targetNode.x, targetNode.y, `NEED ${reqName.toUpperCase()}!`, '#ff7b86');
      showFeedback(`Colour mismatch! Press C to switch to ${reqName} before firing.`, 'error', 2300);
      return;
    }

    // 7. VALID CONNECTION!
    state.bridges.push({
      fromId: activeNode.id,
      toId: targetNode.id,
      pigment: state.selectedPigment
    });
    const newlyEnergized = !targetNode.connected;
    targetNode.connected = true;

    state.beamFlash = {
      x1: activeNode.x,
      y1: activeNode.y,
      x2: targetNode.x,
      y2: targetNode.y,
      color: '#2ee882',
      timer: 0.36,
      duration: 0.36
    };
    flashNode(activeNode.id, 'green');
    flashNode(targetNode.id, 'green');
    spawnParticles(targetNode.x, targetNode.y, '#2ee882', 24);
    sound.playSuccess();

    state.streak += 1;
    const pts = (newlyEnergized ? 250 : 100) + (state.streak - 1) * 50;
    state.score += pts;

    addFloatingText(targetNode.x, targetNode.y, `+${pts} BRIDGE LOCKED!`, '#6bffb0');
    showFeedback(`Bridge locked to ${targetNode.label}! (+${pts})`, 'success', 1800);

    updateTutorialBanner();

    // Check Win Condition
    const allConnected = state.nodes.every((n) => n.connected);
    if (allConnected) {
      updateHUD();
      completeCurrentLevel();
      return;
    }

    // Smart Theodolite auto-advance: move to targetNode if it has open connections,
    // otherwise move to the nearest energized node that still has open connections.
    if (hasClearValidTargetFrom(targetNode)) {
      moveTheodoliteTo(targetNode);
    } else {
      const energizedWithTargets = state.nodes
        .filter((n) => n.connected && hasClearValidTargetFrom(n))
        .sort(
          (a, b) =>
            Math.hypot(a.x - targetNode.x, a.y - targetNode.y) -
            Math.hypot(b.x - targetNode.x, b.y - targetNode.y)
        );
      if (energizedWithTargets.length > 0) {
        const nextStation = energizedWithTargets[0];
        moveTheodoliteTo(nextStation);
        showFeedback(
          `Branch complete! Theodolite relocated to ${nextStation.label}.`,
          'info',
          2200
        );
      } else {
        moveTheodoliteTo(targetNode);
      }
    }

    updateHUD();
  }

  function moveTheodoliteTo(node) {
    state.activeNodeId = node.id;
    state.theodoliteTargetPos = { x: node.x, y: node.y };
  }

  function cycleActiveStation() {
    if (state.status !== 'playing') return;
    const connected = state.nodes.filter((n) => n.connected);
    if (connected.length <= 1) return;
    const idx = connected.findIndex((n) => n.id === state.activeNodeId);
    const next = connected[(idx + 1) % connected.length];
    moveTheodoliteTo(next);
    sound.playPigmentShift();
    showFeedback(`Theodolite docked at ${next.label} (${next.charge})`, 'info', 1400);
    updateHUD();
  }

  // ==================== WIN / LOSE / PAUSE ====================

  function completeCurrentLevel() {
    state.status = 'won';
    sound.playLevelWin();

    const timeBonus = Math.max(0, Math.round(state.timeLeft * 12));
    const levelTotal = state.score + timeBonus;
    state.totalCampaignScore += levelTotal;

    const lvlNum = state.level.number;
    if (!saveData.completedLevels.includes(lvlNum)) {
      saveData.completedLevels.push(lvlNum);
    }
    if (lvlNum < LEVELS.length && saveData.unlockedLevel <= lvlNum) {
      saveData.unlockedLevel = lvlNum + 1;
    }
    saveData.bestScores[lvlNum] = Math.max(saveData.bestScores[lvlNum] || 0, levelTotal);
    saveProgress();

    if (state.levelIndex >= LEVELS.length - 1) {
      // Completed Level 3 -> Show Final Congratulations screen
      ui.victoryLevels.textContent = `${LEVELS.length} / ${LEVELS.length}`;
      ui.victoryScore.textContent = String(state.totalCampaignScore);
      ui.modalVictory.classList.remove('hidden');
    } else {
      ui.winSubtitle.textContent = `Level ${lvlNum} (${state.level.name}) complete! Level ${lvlNum + 1} is now unlocked.`;
      ui.winScore.textContent = String(state.score);
      ui.winTimeBonus.textContent = `+${timeBonus}`;
      ui.winTotalScore.textContent = String(levelTotal);
      ui.modalWin.classList.remove('hidden');
    }
  }

  function endGameLost(reason) {
    state.status = 'lost';
    const totalTargets = state.nodes.filter((n) => !n.isOrigin).length;
    const doneTargets = state.nodes.filter((n) => !n.isOrigin && n.connected).length;
    ui.loseReason.textContent = reason;
    ui.loseProgress.textContent = `${doneTargets} / ${totalTargets}`;
    ui.loseScore.textContent = String(state.score);
    ui.modalGameOver.classList.remove('hidden');
  }

  function togglePause() {
    if (state.status === 'playing') {
      state.status = 'paused';
      ui.btnPause.textContent = '▶ Resume';
      ui.modalPause.classList.remove('hidden');
    } else if (state.status === 'paused') {
      state.status = 'playing';
      ui.btnPause.textContent = '⏸ Pause';
      ui.modalPause.classList.add('hidden');
      canvas.focus();
    }
  }

  function restartCurrentLevel() {
    ui.btnPause.textContent = '⏸ Pause';
    startLevel(state.levelIndex, true);
  }

  // ==================== INPUT HANDLERS ====================

  function canvasCoordsFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = renderer.width / rect.width;
    const scaleY = renderer.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  canvas.addEventListener('mousedown', (e) => {
    if (state.status !== 'playing') return;
    canvas.focus();
    const pt = canvasCoordsFromEvent(e);
    state.isDragging = true;
    state.dragStart = pt;

    // Check if user clicked on an already-connected node to switch station
    const clickedNode = state.nodes.find(
      (n) => n.connected && n.id !== state.activeNodeId && Math.hypot(pt.x - n.x, pt.y - n.y) <= 26
    );
    state.pendingSwitchNodeId = clickedNode ? clickedNode.id : null;

    if (!clickedNode) {
      state.aimAngle = Math.atan2(pt.y - state.theodolitePos.y, pt.x - state.theodolitePos.x);
      computeAimPreview();
      updateHUD();
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!state.isDragging || state.status !== 'playing') return;
    const pt = canvasCoordsFromEvent(e);
    const moved = state.dragStart
      ? Math.hypot(pt.x - state.dragStart.x, pt.y - state.dragStart.y)
      : 99;
    if (moved >= 6) {
      state.pendingSwitchNodeId = null;
    }
    state.aimAngle = Math.atan2(pt.y - state.theodolitePos.y, pt.x - state.theodolitePos.x);
    computeAimPreview();
    updateHUD();
  });

  window.addEventListener('mouseup', () => {
    if (!state.isDragging) return;
    state.isDragging = false;
    if (state.status === 'playing' && state.pendingSwitchNodeId) {
      const target = state.nodeMap[state.pendingSwitchNodeId];
      if (target) {
        moveTheodoliteTo(target);
        sound.playPigmentShift();
        showFeedback(`Theodolite moved to ${target.label} (${target.charge})`, 'info', 1400);
        updateHUD();
      }
    }
    state.pendingSwitchNodeId = null;
    state.dragStart = null;
  });

  window.addEventListener('keydown', (e) => {
    const code = e.code;

    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code) &&
      (state.status === 'playing' || state.status === 'paused')
    ) {
      e.preventDefault();
    }

    if (code === 'KeyP' && !e.repeat && (state.status === 'playing' || state.status === 'paused')) {
      togglePause();
      return;
    }

    if (code === 'KeyR' && !e.repeat && ['playing', 'paused', 'lost', 'won'].includes(state.status)) {
      restartCurrentLevel();
      return;
    }

    if (state.status !== 'playing') return;

    if (code === 'KeyC' && !e.repeat) {
      cyclePigment();
      return;
    }

    if (code === 'Tab' && !e.repeat) {
      e.preventDefault();
      cycleActiveStation();
      return;
    }

    if (code === 'Space' && !e.repeat) {
      fireLaser();
      return;
    }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      state.keysPressed.add(code);
    }
  });

  window.addEventListener('keyup', (e) => {
    state.keysPressed.delete(e.code);
  });

  // UI Button Bindings
  document.getElementById('btn-start-game').addEventListener('click', () => startLevel(0, false));
  document.getElementById('btn-open-levels').addEventListener('click', showLevelSelect);
  document.getElementById('btn-back-start').addEventListener('click', showStartScreen);

  ui.btnPause.addEventListener('click', togglePause);
  document.getElementById('btn-restart').addEventListener('click', restartCurrentLevel);
  document.getElementById('btn-menu').addEventListener('click', showLevelSelect);
  document.getElementById('btn-fire-laser').addEventListener('click', fireLaser);

  ui.btnMute.addEventListener('click', () => {
    const muted = sound.toggleMute();
    ui.btnMute.textContent = muted ? '🔇' : '🔊';
  });

  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-pause-restart').addEventListener('click', restartCurrentLevel);
  document.getElementById('btn-pause-levels').addEventListener('click', showLevelSelect);

  ui.btnNextLevel.addEventListener('click', () => {
    if (state.levelIndex + 1 < LEVELS.length) {
      startLevel(state.levelIndex + 1, true);
    }
  });
  document.getElementById('btn-win-replay').addEventListener('click', restartCurrentLevel);
  document.getElementById('btn-win-levels').addEventListener('click', showLevelSelect);

  document.getElementById('btn-retry').addEventListener('click', restartCurrentLevel);
  document.getElementById('btn-lose-levels').addEventListener('click', showLevelSelect);

  document.getElementById('btn-victory-replay').addEventListener('click', () => startLevel(0, false));
  document.getElementById('btn-victory-levels').addEventListener('click', showLevelSelect);

  // ==================== MAIN GAME LOOP ====================

  let lastTimestamp = performance.now();
  let lastSecondTick = -1;

  function update(dt) {
    if (state.status !== 'playing') return;

    // Smoothly glide Theodolite toward target station
    state.theodolitePos.x += (state.theodoliteTargetPos.x - state.theodolitePos.x) * Math.min(1, dt * 14);
    state.theodolitePos.y += (state.theodoliteTargetPos.y - state.theodolitePos.y) * Math.min(1, dt * 14);

    // Keyboard rotation with Arrow keys (Shift = fine precision mode)
    const fine = state.keysPressed.has('ShiftLeft') || state.keysPressed.has('ShiftRight');
    const rotSpeed = fine ? 0.58 : 1.95;
    let rotDir = 0;
    if (state.keysPressed.has('ArrowLeft') || state.keysPressed.has('ArrowUp')) rotDir -= 1;
    if (state.keysPressed.has('ArrowRight') || state.keysPressed.has('ArrowDown')) rotDir += 1;

    if (rotDir !== 0) {
      state.aimAngle += rotDir * rotSpeed * dt;
      updateHUD();
    }

    // Move Predator Eyes smoothly along patrol segments
    for (const eye of state.predatorEyes) {
      eye.t += eye.speed * dt;
      const frac = 0.5 + 0.5 * Math.sin(eye.t);
      eye.x = eye.x1 + (eye.x2 - eye.x1) * frac;
      eye.y = eye.y1 + (eye.y2 - eye.y1) * frac;
    }

    // Update beam flash, particles, floating texts, and screen shake
    if (state.beamFlash) {
      state.beamFlash.timer -= dt;
      if (state.beamFlash.timer <= 0) state.beamFlash = null;
    }

    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    }

    state.particles = state.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      return p.life > 0;
    });

    state.floatingTexts = state.floatingTexts.filter((t) => {
      t.y -= 28 * dt;
      t.life -= dt;
      return t.life > 0;
    });

    // Countdown timer
    state.timeLeft -= dt;
    const currentWholeSec = Math.ceil(state.timeLeft);
    if (currentWholeSec !== lastSecondTick) {
      lastSecondTick = currentWholeSec;
      updateHUD();
    }

    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHUD();
      sound.playPredatorHit();
      endGameLost('Time expired before all chromatic laser viaducts were connected!');
      return;
    }

    computeAimPreview();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;

    if (state.status === 'playing') {
      update(dt);
    }

    if (state.status !== 'menu') {
      renderer.render(state, now / 1000);
    }

    requestAnimationFrame(frame);
  }

  showStartScreen();
  requestAnimationFrame(frame);
})();
