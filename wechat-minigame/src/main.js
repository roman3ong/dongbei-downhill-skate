'use strict';

const { createPlatform } = require('./platform');
const { initWorld } = require('./world');
const { createUI2D } = require('./ui2d');

function startMiniGame() {
  const platform = createPlatform();
  platform.initShare();

  const canvas = platform.createMainCanvas();
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: false })
          || canvas.getContext('experimental-webgl');
  if (!gl) {
    console.error('[DongbeiSkate] WebGL unavailable');
    return;
  }

  let win = platform.getWindowInfo();
  const uiCanvas = platform.createOffscreenCanvas(
    Math.round(win.width * win.dpr),
    Math.round(win.height * win.dpr)
  );
  const uiCtx = uiCanvas.getContext('2d');

  const W3 = initWorld(platform, canvas, gl);
  const {
    BOARDS, SKILLS, LEVELS, save, persistSave,
    Sound, M4, skyProg, skyLoc, skyQuadBuf, mainProg, loc,
    Models, Track, drawMesh, drawUIOverlay,
    _mA, _mB, _mC, _mD, _projMat, _viewMat
  } = W3;

  const ui2d = createUI2D(platform);

  const Input = { left: false, right: false, tuck: false, brake: false, drift: false, skill: false, jump: false };
  const State = {
    screen: 'menu', // 'menu' | 'garage' | 'countdown' | 'playing' | 'finished'
    paused: false,
    pauseReason: '',
    helpOpen: false,
    mode: 'race',   // 'race' | 'time' | 'endless'
    levelIdx: 0,
    vhs: true,
    time: 0,
    countdown: 0,
    countdownText: '',
    finishS: 0,
    endlessTimer: 45,
    endlessLap: 1,
    endlessDist: 0,
    endlessCheckpoints: 0,
    camPos: [0, 345, -8],
    camLook: [0, 340, 10],
    camFov: 62,
    camShake: 0,
    player: null,
    rivals: [],
    traffic: [],
    pickups: [],
    particles: [],
    skidMarks: [],
    callouts: [],
    toast: null,
    bendAlert: { show: false, title: '' },
    roulette: null,
    resultSummary: null,
    // Menu & 3D Garage Showcase state
    menuScrollX: 0,
    garageTab: 'boards',
    garageScrollY: 0,
    garagePreviewBoard: save.equippedBoard || 'slipper',
    garagePreviewSkill: save.equippedSkill || 'none',
    garageAngle: 0.45,
    garageDragging: false,
    // Time Attack Ghost state
    ghostRec: [],
    ghostRecTimer: 0,
    ghostActive: null,
    ghostDeltaSec: null
  };

  function getBoardDef(id) { return BOARDS.find(b => b.id === id) || BOARDS[0]; }
  function getSkillDef(id) { return SKILLS.find(s => s.id === id) || SKILLS[0]; }

  function showToast(text, durSec = 2.4) {
    State.toast = { text, timer: durSec };
  }

  function addCallout(text) {
    State.callouts.push({ text, life: 1.35, maxLife: 1.35 });
    if (State.callouts.length > 5) State.callouts.shift();
  }

  function clearInputs() {
    Input.left = Input.right = Input.tuck = Input.brake = Input.drift = Input.skill = Input.jump = false;
  }

  function evalMissions() {
    const p = State.player;
    const lvl = LEVELS[State.levelIdx] || LEVELS[0];
    const m = lvl.missions || { coins: 10, score: 1800, grindOrTrick: 2 };
    const stunts = p ? (p.grindCount + p.trickCount) : 0;
    const items = [
      { label: `🪙 吃金币 ≥ ${m.coins} 个`, done: p ? p.runCoins >= m.coins : false, cur: p ? p.runCoins : 0, target: m.coins },
      { label: `🔥 特技得分 ≥ ${m.score}`, done: p ? p.score >= m.score : false, cur: p ? p.score : 0, target: m.score },
      { label: `⚡ 滑轨/360°特技 ≥ ${m.grindOrTrick} 次`, done: stunts >= m.grindOrTrick, cur: stunts, target: m.grindOrTrick }
    ];
    return { items, stars: items.filter(it => it.done).length };
  }

  function wrap180(deg) {
    let r = ((deg % 360) + 360) % 360;
    if (r > 180) r -= 360;
    return r;
  }

  function sampleGhostAt(ghost, t) {
    if (!ghost || !ghost.samples || ghost.samples.length < 2) return null;
    const step = ghost.step || 0.25;
    const f = Math.max(0, t / step);
    const i = Math.min(ghost.samples.length - 2, Math.floor(f));
    const u = Math.min(1, Math.max(0, f - i));
    const a = ghost.samples[i], b = ghost.samples[i + 1];
    return {
      s: a[0] + (b[0] - a[0]) * u,
      d: a[1] + (b[1] - a[1]) * u,
      yOff: a[2] + (b[2] - a[2]) * u,
      drift: a[3] + (b[3] - a[3]) * u,
      finished: t >= ghost.time
    };
  }

  function ghostTimeAtS(ghost, s) {
    if (!ghost || !ghost.samples || ghost.samples.length < 2) return null;
    const arr = ghost.samples;
    const step = ghost.step || 0.25;
    if (s <= arr[0][0]) return 0;
    for (let i = 0; i < arr.length - 1; i++) {
      if (s <= arr[i + 1][0]) {
        const span = Math.max(0.01, arr[i + 1][0] - arr[i][0]);
        return (i + (s - arr[i][0]) / span) * step;
      }
    }
    return ghost.time;
  }

  function emitParticles(x, y, z, col, count, spread = 1.6, vyBase = 1.6, life = 0.55, grav = 4.5, sizeBase = 0.16) {
    for (let i = 0; i < count; i++) {
      if (State.particles.length > 200) State.particles.shift();
      State.particles.push({
        x: x + (Math.random() - 0.5) * 0.4,
        y: y + Math.random() * 0.2,
        z: z + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * spread * 1.8,
        vy: vyBase + Math.random() * 1.2,
        vz: (Math.random() - 0.5) * spread * 1.8,
        col, life, maxLife: life, grav,
        size: sizeBase + Math.random() * 0.24
      });
    }
  }

  function emitSkidMark(s, d, yaw, col, alpha = 0.52) {
    const wp = Track.worldPos(s, d, 0.04);
    if (State.skidMarks.length >= 90) State.skidMarks.shift();
    State.skidMarks.push({
      s, x: wp.x, y: wp.y, z: wp.z,
      yaw, pitch: Math.atan(-wp.pt.slope), roll: -wp.pt.bank,
      col, alpha, life: 4.5, maxLife: 4.5
    });
  }

  function pauseGame(reason) {
    if (State.paused || (State.screen !== 'playing' && State.screen !== 'countdown')) return;
    State.paused = true;
    State.pauseReason = reason || '点击下方按钮继续滑行';
    clearInputs();
    Sound.setPaused(true);
  }

  function resumeGame() {
    if (!State.paused) return;
    State.paused = false;
    clearInputs();
    Sound.setPaused(false);
  }

  function showMenu() {
    State.paused = false;
    State.helpOpen = false;
    State.screen = 'menu';
    State.countdownText = '';
    State.roulette = null;
    clearInputs();
    Sound.setPaused(false);
    Track.build(State.levelIdx);
  }

  function showGarage() {
    State.paused = false;
    State.helpOpen = false;
    State.screen = 'garage';
    State.garagePreviewBoard = save.equippedBoard;
    State.garagePreviewSkill = save.equippedSkill;
    State.countdownText = '';
    State.roulette = null;
    clearInputs();
    Sound.setPaused(false);
    Track.build(State.levelIdx);
  }

  let lastCountdownNum = 4;

  function spawnRun() {
    const lvl = LEVELS[State.levelIdx] || LEVELS[0];
    Track.build(State.levelIdx);
    Track.finishS = Track.totalLen - 48;
    const bDef = getBoardDef(save.equippedBoard);
    const sDef = getSkillDef(save.equippedSkill);

    State.paused = false;
    State.helpOpen = false;
    State.time = 0;
    State.countdown = 2.6;
    State.countdownText = '3';
    lastCountdownNum = 4;
    State.screen = 'countdown';
    State.camShake = 0;
    State.endlessTimer = 45.0;
    State.endlessLap = 1;
    State.endlessDist = 0;
    State.endlessCheckpoints = 0;
    State.particles = [];
    State.skidMarks = [];
    State.callouts = [];
    State.roulette = null;
    State.bendAlert = { show: false, title: '' };
    clearInputs();
    Sound.init();
    Sound.setPaused(false);
    Sound.resetBGM();
    for (const z of Track.zones) z.cooldown = 0;
    for (const rl of Track.rails) rl.hit = false;
    for (const cp of Track.checkpoints) cp.passedLap = -1;

    State.ghostRec = [];
    State.ghostRecTimer = 0;
    State.ghostActive = (State.mode === 'time' && save.ghosts && save.ghosts[State.levelIdx]) ? save.ghosts[State.levelIdx] : null;
    State.ghostDeltaSec = null;

    State.player = {
      s: 12, d: 2.0, yOff: 0, vy: 0, speed: 0, latVel: 0, steerVis: 0,
      driftActive: false, driftDir: 0, driftAngle: 0, driftDistFt: 0, driftPts: 0, skidTimer: 0, tuckAmt: 0,
      jumpBuffer: 0, onRamp: false, rampPitch: 0,
      grindingRail: null, grindDist: 0, grindPts: 0, grindSparkTimer: 0, grindCount: 0, trickCount: 0,
      airTime: 0, airSpinVel: 0, airSpinDeg: 0, airSpinRad: 0, airFlipVel: 0, airFlipDeg: 0, airFlipRad: 0,
      landRecoverSpin: 0, landRecoverFlip: 0, stumbleTimer: 0, airTrickPts: 0, airTrickLabel: '',
      landBoostTimer: 0, padBoostTimer: 0, onIce: false,
      score: 0, runCoins: 0, runBoxes: 0, coinStreak: 0, coinStreakTimer: 0,
      combo: 1, comboTimer: 0, topSpeedMph: 0, maxDriftFt: 0,
      energy: 0, skillTimer: 0, skillActive: null,
      crashTimer: 0, invulnTimer: 0, crashSpin: 0,
      board: bDef, skill: sDef
    };

    State.rivals = [];
    if (State.mode === 'race') {
      const paceMul = lvl.aiPace;
      const rivalPool = [
        { name: '王大哥·红龙虾',  mesh: 'rival_lobster', rider: 'rider_ride', d: 1.8, s: 26, pace: 0.92 * paceMul },
        { name: '赵大叔·大章鱼',  mesh: 'rival_octopus', rider: 'rider_coat', d: -1.8, s: 42, pace: 0.96 * paceMul },
        { name: '李大爷·剑龙',    mesh: 'rival_dino',    rider: 'rider_ride', d: 1.6, s: 58, pace: 1.01 * paceMul },
        { name: '街坊团·冒烟长凳', mesh: 'rival_bench',   rider: null, d: -2.0, s: 74, pace: 0.98 * paceMul },
        {
          name: save.equippedBoard === 'penguin' ? '孙大爷·铁井盖' : '张大妈·大企鹅',
          mesh: save.equippedBoard === 'penguin' ? 'rival_manhole' : 'board_penguin',
          rider: save.equippedBoard === 'penguin' ? 'rider_handsback' : 'rider_auntie',
          d: 0.8, s: 90, pace: 1.05 * paceMul
        }
      ];
      rivalPool.forEach((r, idx) => {
        State.rivals.push({ ...r, speed: 14, targetD: r.d, passed: false, bobPhase: idx * 1.3, flung: 0, flungY: 0, flungVy: 0, flungSpin: 0 });
      });
    }

    State.traffic = [];
    const types = ['traffic_truck', 'traffic_car', 'traffic_trike'];
    for (let s = 135; s < Track.finishS - 85; s += lvl.trafficStep + Math.random() * 52) {
      const kind = types[Math.floor(Math.random() * types.length)];
      const oncoming = Math.random() < 0.80;
      State.traffic.push({
        s, d: oncoming ? (-2.75 + (Math.random() - 0.5) * 0.45) : (2.75 + (Math.random() - 0.5) * 0.4),
        speed: oncoming ? -(11 + Math.random() * 6 + State.levelIdx * 1.8) : (12 + Math.random() * 5),
        kind, nearMissed: false, flung: false, fx: 0, fy: 0, fz: 0, vx: 0, vy: 0, vz: 0, spin: 0
      });
    }

    State.pickups = [];
    let pPhase = 0;
    for (const rmp of Track.ramps) {
      for (let c = 0; c < 5; c++) {
        const arcH = 1.9 + Math.sin((c / 4) * Math.PI) * 2.5;
        State.pickups.push({ type: 'coin', s: rmp.s + rmp.len + 4.5 + c * 6.5, d: rmp.d, yOff: arcH, collected: false, phase: (pPhase += 0.5) });
      }
    }
    for (const rl of Track.rails) {
      for (let c = 0; c < 4; c++) {
        State.pickups.push({ type: 'coin', s: rl.s + 4.5 + c * ((rl.len - 9) / 3), d: rl.d, yOff: rl.height + 0.85, collected: false, phase: (pPhase += 0.55) });
      }
    }
    for (let s = 68; s < Track.finishS - 90; s += 92) {
      if (Track.ramps.some(r => Math.abs(r.s - s) < 28)) continue;
      const pt = Track.sample(s);
      const laneD = Math.abs(pt.k) > 0.008 ? (pt.k > 0 ? -2.2 : 2.2) : ((Math.floor(s / 92) % 2 === 0) ? 2.1 : -1.8);
      for (let c = 0; c < 5; c++) {
        State.pickups.push({ type: 'coin', s: s + c * 7.5, d: laneD + Math.sin(c * 0.5) * 0.35, yOff: 0.70, collected: false, phase: (pPhase += 0.6) });
      }
    }
    for (let s = 155; s < Track.finishS - 110; s += 190) {
      State.pickups.push({ type: 'box', s, d: (Math.floor(s / 190) % 2 === 0) ? 0.3 : -1.8, yOff: 0.82, collected: false, phase: (pPhase += 1.1) });
    }

    const wp = Track.worldPos(State.player.s, State.player.d, 0);
    State.camPos = [wp.x - wp.pt.fx * 6.5, wp.y + 3.0, wp.z - wp.pt.fz * 6.5];
    State.camLook = [wp.x + wp.pt.fx * 10, wp.y + 1.2, wp.z + wp.pt.fz * 10];
  }

  function triggerCrash(reason) {
    const p = State.player;
    if (p.crashTimer > 0 || p.invulnTimer > 0) return;
    p.crashTimer = p.board.id === 'slipper' ? 0.85 : 1.05;
    p.invulnTimer = 2.4;
    p.crashSpin = 0;
    p.speed *= 0.35;
    p.driftActive = false; p.driftDistFt = 0; p.driftPts = 0;
    p.grindingRail = null; p.grindDist = 0; p.grindPts = 0;
    p.airSpinVel = 0; p.airSpinDeg = 0; p.airSpinRad = 0;
    p.airFlipVel = 0; p.airFlipDeg = 0; p.airFlipRad = 0;
    p.landRecoverSpin = 0; p.landRecoverFlip = 0;
    p.combo = 1; p.comboTimer = 0;
    State.camShake = 0.7;
    Sound.playCrash();
    platform.vibrate('medium');
    addCallout(reason);
    const wp = Track.worldPos(p.s, p.d, 0.5);
    emitParticles(wp.x, wp.y, wp.z, [1.0, 0.55, 0.18], 14, 4.5, 4.2, 0.75);
  }

  const RANDOM_ULT_IDS = ['rocket_flame', 'beer_foam', 'plastic_bag', 'goose_charge', 'harvest_magnet'];
  let lastSkillHintAt = 0;

  function triggerSkillEffect(skillId, fromGiftBox = false, fromRandomUlt = false) {
    const p = State.player;
    const def = getSkillDef(skillId);
    p.skillActive = skillId;
    p.skillTimer = def.duration || 3.6;
    const prefix = fromGiftBox ? '🎁 礼盒开出：' : (fromRandomUlt ? '🎲 随机大招：' : '');
    platform.vibrate('light');
    if (skillId === 'rocket_flame') {
      Sound.playRocketRoar(); addCallout(`${prefix}🔥 冲天大火箭点火喷火加速！`); State.camShake = 0.42;
      const wp = Track.worldPos(p.s, p.d, p.yOff + 0.6);
      emitParticles(wp.x, wp.y, wp.z, [1.0, 0.45, 0.08], 14, 3.2, 2.2, 0.5, 1.0, 0.28);
    } else if (skillId === 'beer_foam') {
      Sound.playBeerPop(); addCallout(`${prefix}🍺 老雪花开瓶！泡沫零减速超漂！`); State.camShake = 0.22;
    } else if (skillId === 'plastic_bag') {
      Sound.playBagWhoosh(); p.vy = 10.2; p.yOff = Math.max(p.yOff, 0.4); addCallout(`${prefix}🛍️ 塑料袋起飞滑翔！`);
    } else if (skillId === 'goose_charge') {
      Sound.playGooseHonk(); addCallout(`${prefix}🪿 东北大白鹅护体无敌冲锋！`); State.camShake = 0.28;
    } else if (skillId === 'harvest_magnet') {
      Sound.playScoreChime(1.3); addCallout(`${prefix}🍠 红薯白菜磁铁吸金 ×2.5分！`);
    }
  }

  function activateSkill() {
    const p = State.player;
    if (!p || State.paused) return;
    const nowTs = platform.now();
    if (State.screen === 'countdown') {
      if (nowTs - lastSkillHintAt > 450) {
        lastSkillHintAt = nowTs;
        Sound.playRouletteTick(1);
        addCallout('⏳ 发车倒计时结束后即可攒能量放大招！');
      }
      return;
    }
    if (State.screen !== 'playing') return;
    if (p.crashTimer > 0) {
      if (nowTs - lastSkillHintAt > 450) {
        lastSkillHintAt = nowTs;
        Sound.playRouletteTick(0);
        addCallout('💥 摔车起身稳住后再放大招！');
      }
      return;
    }
    if (p.skillTimer > 0 && p.skillActive) {
      if (nowTs - lastSkillHintAt > 450) {
        lastSkillHintAt = nowTs;
        const activeDef = getSkillDef(p.skillActive);
        Sound.playRouletteTick(2);
        addCallout(`⚡ ${activeDef.short}释放中（剩余 ${p.skillTimer.toFixed(1)}s）`);
      }
      return;
    }
    if (p.energy < 100) {
      if (nowTs - lastSkillHintAt > 420) {
        lastSkillHintAt = nowTs;
        Sound.playRouletteTick(1);
        platform.vibrate('light');
        addCallout(`⚡ 大招充能 ${Math.floor(p.energy)}% · 吃金币/漂移/腾空攒满即放！`);
      }
      return;
    }
    p.energy = 0;
    if (p.skill.id === 'none') {
      const picked = RANDOM_ULT_IDS[Math.floor(Math.random() * RANDOM_ULT_IDS.length)];
      triggerSkillEffect(picked, false, true);
    } else {
      triggerSkillEffect(p.skill.id, false, false);
    }
  }

  const ROULETTE_POOL = [
    { id: 'rocket_flame', icon: '🔥', label: '冲天大火箭' },
    { id: 'beer_foam', icon: '🍺', label: '老雪花超漂' },
    { id: 'plastic_bag', icon: '🛍️', label: '塑料袋滑翔' },
    { id: 'goose_charge', icon: '🪿', label: '大白鹅冲锋' },
    { id: 'harvest_magnet', icon: '🍠', label: '磁铁吸金' },
    { id: 'red_envelope', icon: '🧧', label: '供销社大红包' }
  ];

  function openMysteryGiftBox() {
    const p = State.player;
    p.runBoxes++;
    Sound.playGiftBox();
    const wp = Track.worldPos(p.s, p.d, p.yOff + 0.9);
    emitParticles(wp.x, wp.y, wp.z, [1.0, 0.28, 0.22], 9, 3.8, 3.8, 0.65);
    emitParticles(wp.x, wp.y, wp.z, [1.0, 0.86, 0.25], 9, 3.8, 4.2, 0.65);
    const roll = Math.random();
    const target = roll < 0.24 ? ROULETTE_POOL[0] : roll < 0.42 ? ROULETTE_POOL[1] : roll < 0.58 ? ROULETTE_POOL[2] : roll < 0.72 ? ROULETTE_POOL[3] : roll < 0.84 ? ROULETTE_POOL[4] : ROULETTE_POOL[5];
    State.roulette = { timer: 0.48, tick: 0, step: 0, target, locked: false, displayIcon: '🎁', displayText: '礼盒开启中...' };
  }

  function getPlayerRank() {
    if (State.mode !== 'race' || !State.player) return 1;
    let rank = 1;
    for (const r of State.rivals) if (r.s > State.player.s) rank++;
    return rank;
  }

  function finishRun() {
    State.screen = 'finished';
    State.paused = false;
    State.roulette = null;
    Sound.updateContinuous(0, false, false, false);
    Sound.playFinish();

    const p = State.player;
    const lvl = LEVELS[State.levelIdx] || LEVELS[0];
    if (p.driftActive && p.driftDistFt > 10) { p.score += Math.round(p.driftPts); if (p.driftDistFt > p.maxDriftFt) p.maxDriftFt = Math.round(p.driftDistFt); }
    if (p.grindingRail && p.grindPts > 0) { p.score += Math.round(p.grindPts); p.grindingRail = null; }
    if (p.airTrickPts > 0) { p.score += p.airTrickPts; p.airTrickPts = 0; }

    const isEndless = State.mode === 'endless';
    const rank = getPlayerRank();
    const cleared = isEndless ? (State.endlessCheckpoints >= 2 || State.endlessDist >= 1200) : (State.mode === 'race' ? (rank <= lvl.clearRank) : (State.time <= lvl.clearTime));
    const rankBonus = isEndless ? (State.endlessCheckpoints * 80 + (State.endlessLap - 1) * 200) : (State.mode === 'race' ? [500, 350, 220, 140, 90, 60][rank - 1] : 200);
    const clearBonus = cleared ? lvl.clearBonus : 0;
    const coinCash = p.runCoins * 15;

    const mRes = evalMissions();
    if (!save.levelStars) save.levelStars = {};
    const prevStars = save.levelStars[State.levelIdx] || 0;
    const newlyEarnedStars = Math.max(0, mRes.stars - prevStars);
    if (mRes.stars > prevStars) save.levelStars[State.levelIdx] = mRes.stars;
    const starBonus = newlyEarnedStars * 120;

    const earned = Math.max(180, Math.round(p.score * 0.4) + rankBonus + clearBonus + coinCash + starBonus);
    save.coins += earned;

    let unlockedNext = false;
    if (cleared && State.levelIdx + 1 < LEVELS.length && !save.unlockedLevels.includes(State.levelIdx + 1)) {
      save.unlockedLevels.push(State.levelIdx + 1);
      unlockedNext = true;
    }

    if (!save.levelBest) save.levelBest = {};
    if (!save.ghosts) save.ghosts = {};
    const pbKey = `${State.mode}_${State.levelIdx}`;
    let isNewPB = false;
    if (isEndless) {
      const distM = Math.round(State.endlessDist);
      if (p.score > (save.endlessBestScore || 0)) { save.endlessBestScore = p.score; isNewPB = true; }
      if (distM > (save.endlessBestDist || 0)) { save.endlessBestDist = distM; isNewPB = true; }
    } else if (!save.levelBest[pbKey] || State.time < save.levelBest[pbKey]) {
      save.levelBest[pbKey] = +State.time.toFixed(1);
      isNewPB = true;
      if (State.mode === 'time' && State.ghostRec.length >= 4) {
        State.ghostRec.push([+p.s.toFixed(1), +p.d.toFixed(2), +p.yOff.toFixed(2), +p.driftAngle.toFixed(2)]);
        save.ghosts[State.levelIdx] = { time: +State.time.toFixed(2), boardId: p.board.id, pose: p.board.pose, step: 0.25, samples: State.ghostRec };
      }
    }
    if (p.score > save.bestScore) save.bestScore = p.score;
    persistSave();

    const canNext = State.levelIdx + 1 < LEVELS.length && save.unlockedLevels.includes(State.levelIdx + 1);
    const msgs = [];
    if (newlyEarnedStars > 0) msgs.push(`⭐ 新点亮 ${newlyEarnedStars} 星！额外 +${starBonus} 粮票`);
    if (unlockedNext) msgs.push(`🎉 新关卡已解锁：【${LEVELS[State.levelIdx + 1].name}】！`);
    if (State.mode === 'time' && isNewPB) msgs.push(`👻 已存档幽灵车纪录（${save.levelBest[pbKey]}s）`);

    State.resultSummary = {
      headline: isEndless
        ? `🔥 无尽滑行 ${(State.endlessDist / 1000).toFixed(2)} km${isNewPB ? '（新纪录！）' : ''}`
        : (cleared
            ? (State.mode === 'race' ? (rank === 1 ? `🏆 ${lvl.shortName}冠军！` : `✅ 通关 · 第 ${rank} 名`) : `✅ 通关 ${lvl.shortName}`)
            : `${lvl.shortName} 完赛（未达过关线）`),
      sub: `${lvl.name} ｜ ${p.board.rider}·${p.board.name}`,
      stars: mRes.stars,
      missions: mRes.items,
      stats: [
        { lbl: isEndless ? '生存距离' : '完赛时间', val: isEndless ? `${(State.endlessDist / 1000).toFixed(2)}km` : `${State.time.toFixed(1)}s` },
        { lbl: isEndless ? '圈数/检查点' : (State.mode === 'race' ? '本局名次' : '本关最快'), val: isEndless ? `L${State.endlessLap} · ${State.endlessCheckpoints}门` : (State.mode === 'race' ? `第 ${rank} 名` : `${save.levelBest[pbKey]}s`) },
        { lbl: '特技总分', val: p.score.toLocaleString() },
        { lbl: '最高时速', val: `${p.topSpeedMph} mph` },
        { lbl: '金币 / 滑轨', val: `🪙${p.runCoins} / ⚡${p.grindCount}` },
        { lbl: '本局入账', val: `+${earned}` }
      ],
      tipText: msgs.join(' · '),
      canNext,
      nextName: canNext ? LEVELS[State.levelIdx + 1].shortName : ''
    };
  }

  function updateCamera(dt) {
    const p = State.player;
    if (!p) return;
    const wp = Track.worldPos(p.s, p.d, p.yOff);
    const pt = wp.pt;
    const mph = p.speed * 2.237;
    const targetFov = 58 + Math.min(20, (mph / 88) * 16) + (p.skillActive === 'rocket_flame' ? 14 : 0) + (p.padBoostTimer > 0 ? 7 : 0) + (p.grindingRail ? 5 : 0);
    State.camFov += (targetFov - State.camFov) * Math.min(1, dt * 6.5);
    const airPull = Math.min(2.8, p.yOff * 0.48);
    const camBack = 5.4 - p.tuckAmt * 0.62 + (p.skillActive === 'plastic_bag' ? 2.4 : 0) + (p.skillActive === 'rocket_flame' ? 1.1 : 0) + airPull;
    const camHeight = 2.42 - p.tuckAmt * 0.40 + (p.skillActive === 'plastic_bag' ? 1.3 : 0) + airPull * 0.32;
    const driftSideShift = -p.driftAngle * 1.45;
    const desiredPos = [wp.x - pt.fx * camBack + pt.rx * driftSideShift, wp.y + camHeight, wp.z - pt.fz * camBack + pt.rz * driftSideShift];
    const desiredLook = [wp.x + pt.fx * 14 + pt.rx * (p.steerVis * 1.2), wp.y + 1.12, wp.z + pt.fz * 14 + pt.rz * (p.steerVis * 1.2)];
    const sm = Math.min(1, dt * 11);
    for (let i = 0; i < 3; i++) {
      State.camPos[i] += (desiredPos[i] - State.camPos[i]) * sm;
      State.camLook[i] += (desiredLook[i] - State.camLook[i]) * sm;
    }
    if (p.skillActive === 'rocket_flame') State.camShake = Math.max(State.camShake, 0.14);
    if (State.camShake > 0) {
      State.camShake = Math.max(0, State.camShake - dt * 1.8);
      State.camPos[0] += (Math.random() - 0.5) * State.camShake * 0.7;
      State.camPos[1] += (Math.random() - 0.5) * State.camShake * 0.5;
    }
  }

  function updateGame(dt) {
    if (State.toast) {
      State.toast.timer -= dt;
      if (State.toast.timer <= 0) State.toast = null;
    }
    for (let i = State.callouts.length - 1; i >= 0; i--) {
      State.callouts[i].life -= dt;
      if (State.callouts[i].life <= 0) State.callouts.splice(i, 1);
    }

    if (State.paused) {
      Sound.updateContinuous(0, false, false, false);
      return;
    }

    if (State.screen === 'garage') {
      if (!State.garageDragging) State.garageAngle += dt * 0.65;
      const stageWp = Track.worldPos(72, 0.2, 0);
      const isPortrait = win.height > win.width;
      const dist = isPortrait ? 7.6 : 7.0;
      const camAng = stageWp.pt.yaw + 0.55;
      State.camPos = [stageWp.x + Math.sin(camAng) * dist, stageWp.y + (isPortrait ? 1.85 : 1.65), stageWp.z + Math.cos(camAng) * dist];
      State.camLook = [stageWp.x, stageWp.y - (isPortrait ? 1.28 : 0.16), stageWp.z];
      State.camFov += ((isPortrait ? 48 : 50) - State.camFov) * Math.min(1, dt * 8);
      Sound.updateContinuous(0, false, false, false);
      return;
    }

    if (State.screen === 'countdown') {
      State.countdown -= dt;
      const n = Math.ceil(State.countdown);
      if (n !== lastCountdownNum) {
        lastCountdownNum = n;
        State.countdownText = n >= 1 ? String(n) : '滑！GO!';
        Sound.playCountdown(n < 1);
      }
      if (State.countdown <= -0.25) {
        State.countdownText = '';
        State.screen = 'playing';
        State.player.speed = 13.0;
        lastCountdownNum = 4;
      }
      updateCamera(dt);
      return;
    }

    if (State.screen !== 'playing') {
      const t = platform.now() * 0.00028;
      const previewS = (t * 85) % Math.max(100, Track.totalLen - 180) + 40;
      const wp = Track.worldPos(previewS, 1.5, 0);
      State.camPos = [wp.x - wp.pt.fx * 9 + wp.pt.rx * Math.sin(t * 2) * 2, wp.y + 4.4, wp.z - wp.pt.fz * 9];
      State.camLook = [wp.x + wp.pt.fx * 22, wp.y + 1.6, wp.z + wp.pt.fz * 22];
      State.camFov += (62 - State.camFov) * Math.min(1, dt * 6);
      Sound.updateContinuous(0, false, false, false);
      return;
    }

    State.time += dt;
    const p = State.player;
    const lvl = LEVELS[State.levelIdx] || LEVELS[0];
    const pt = Track.sample(p.s);

    // Gift Box Roulette
    if (State.roulette) {
      const r = State.roulette;
      r.timer -= dt; r.tick -= dt;
      if (!r.locked && r.timer > 0) {
        if (r.tick <= 0) {
          r.tick = 0.075;
          const item = ROULETTE_POOL[r.step % ROULETTE_POOL.length];
          r.displayIcon = item.icon;
          r.displayText = `盲盒抽取：${item.label}`;
          Sound.playRouletteTick(r.step % 5);
          r.step++;
        }
      } else if (!r.locked) {
        r.locked = true; r.timer = 0.65;
        r.displayIcon = r.target.icon;
        r.displayText = `抽中：${r.target.label}！`;
        if (r.target.id === 'red_envelope') {
          p.runCoins += 8; p.score += 240; p.energy = 100;
          Sound.playScoreChime(1.35);
          addCallout('🎁 供销社大红包 +240 & 满能量！');
        } else {
          triggerSkillEffect(r.target.id, true);
        }
      } else if (r.timer <= 0) {
        State.roulette = null;
      }
    }

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.landBoostTimer > 0) p.landBoostTimer = Math.max(0, p.landBoostTimer - dt);
    if (p.padBoostTimer > 0) p.padBoostTimer = Math.max(0, p.padBoostTimer - dt);
    if (p.stumbleTimer > 0) p.stumbleTimer = Math.max(0, p.stumbleTimer - dt);
    if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    if (Input.jump) { p.jumpBuffer = 0.22; Input.jump = false; }

    const recDecay = Math.exp(-11.5 * dt);
    p.landRecoverSpin *= recDecay;
    p.landRecoverFlip *= recDecay;
    if (Math.abs(p.landRecoverSpin) < 0.004) p.landRecoverSpin = 0;
    if (Math.abs(p.landRecoverFlip) < 0.004) p.landRecoverFlip = 0;

    if (p.coinStreakTimer > 0) { p.coinStreakTimer -= dt; if (p.coinStreakTimer <= 0) p.coinStreak = 0; }
    if (p.comboTimer > 0) { p.comboTimer -= dt; if (p.comboTimer <= 0) p.combo = 1; }
    if (p.skillTimer > 0) { p.skillTimer -= dt; if (p.skillTimer <= 0) { p.skillTimer = 0; p.skillActive = null; } }
    if (Input.skill) { activateSkill(); Input.skill = false; }

    const isRocketFlame = p.skillActive === 'rocket_flame';
    const isBeerFoam = p.skillActive === 'beer_foam';
    const isGliding = p.skillActive === 'plastic_bag';
    const isGoose = p.skillActive === 'goose_charge';
    const isMagnet = p.skillActive === 'harvest_magnet';

    // Road Surface Zones (Ice / Steam / Boost)
    p.onIce = false;
    for (const z of Track.zones) {
      if (z.cooldown > 0) z.cooldown = Math.max(0, z.cooldown - dt);
      if (p.yOff < 0.55 && !p.grindingRail && p.s >= z.s && p.s <= z.s + z.len && Math.abs(p.d - z.d) < z.width * 0.55) {
        if (z.type === 'ice') {
          p.onIce = true;
          if (z.cooldown <= 0) { z.cooldown = 2.6; Sound.playIceSlide(); addCallout('❄️ 冰面打滑区！漂移得分 ×1.5！'); }
          if (Math.random() < 0.45) { const iwp = Track.worldPos(p.s, p.d, 0.14); emitParticles(iwp.x, iwp.y, iwp.z, [0.76, 0.94, 1.0], 1, 1.1, 0.9, 0.35, 2.8, 0.16); }
        } else if (z.type === 'steam' && z.cooldown <= 0) {
          z.cooldown = 2.4; p.vy = 17.6 * (p.board.jumpBonus || 1.0); p.yOff = Math.max(p.yOff, 0.38); p.latVel = 0; p.driftActive = false;
          p.score += Math.round(140 * p.combo); p.energy = Math.min(100, p.energy + 16); State.camShake = Math.max(State.camShake, 0.30);
          Sound.playSteamLaunch(); platform.vibrate('light'); addCallout('♨️ 工业蒸汽井喷射腾空！快接 360° 旋转！');
          const swp = Track.worldPos(p.s, p.d, 0.35); emitParticles(swp.x, swp.y, swp.z, [0.92, 0.96, 1.0], 12, 2.6, 5.2, 0.65, -1.2, 0.34);
        } else if (z.type === 'boost' && z.cooldown <= 0) {
          z.cooldown = 2.0; p.padBoostTimer = 1.25; p.speed += 6.5; p.score += Math.round(120 * p.combo); p.energy = Math.min(100, p.energy + 14);
          State.camShake = Math.max(State.camShake, 0.24); Sound.playBoostPad();
          addCallout(lvl.sceneType === 'icefestival' ? '❄️ 极光水晶加速带！+120' : (lvl.sceneType === 'neonviaduct' ? '⚡ 霓虹加速带！+120' : '🌞 夕阳冲刺带！+120'));
          const bwp = Track.worldPos(p.s, p.d, 0.35); emitParticles(bwp.x, bwp.y, bwp.z, [0.22, 0.95, 1.0], 10, 3.0, 2.2, 0.45);
        }
      }
    }

    if (p.crashTimer > 0) {
      p.crashTimer -= dt; p.crashSpin += dt * 11;
      p.d += (1.2 - p.d) * Math.min(1, dt * 4.5);
      p.speed = Math.max(8, p.speed * (1 - dt * 1.5));
      p.s += p.speed * dt;
      p.yOff = Math.max(0, Math.sin(p.crashTimer * Math.PI) * 1.8);
      if (p.crashTimer <= 0) { p.yOff = 0; p.speed = Math.max(14, p.speed); }
    } else {
      const grinding = !!p.grindingRail;
      const jumpAirborne = (p.yOff > 0.15 || p.vy > 0) && !p.onRamp && !isGliding && !grinding;
      const airborne = jumpAirborne || isGliding;
      const tucking = Input.tuck && !Input.drift && !airborne && !grinding;
      p.tuckAmt += ((tucking ? 1 : 0) - p.tuckAmt) * Math.min(1, dt * 7);

      const lapSpeedBonus = State.mode === 'endless' ? Math.min(18, (State.endlessLap - 1) * 4.5) : 0;
      const levelSpeedBonus = Math.min(16, State.levelIdx * 3.5) + lapSpeedBonus;
      const rocketSynergy = (p.board.id === 'rocket' && isRocketFlame) ? 1.25 : 1.0;
      const maxSpdMs = (p.board.maxSpeed + levelSpeedBonus + (tucking ? 11 : 0) + ((p.board.tuckFlame && tucking) ? 8 : 0) + (isRocketFlame ? 32 * rocketSynergy : 0) + (isGoose ? 13 : 0) + (p.landBoostTimer > 0 ? 10 : 0) + (p.padBoostTimer > 0 ? 13 : 0) + (grinding ? 7 : 0)) / 2.237;
      const slopeGravity = Math.abs(pt.slope) * 44 * p.board.accel;
      const tuckBoost = tucking ? (5.8 * (p.board.tuckAccel || 1.0)) : 0;
      const skillPush = isRocketFlame ? (25.0 * rocketSynergy) : (isGoose ? 11.5 : 0);
      const landPush = (p.landBoostTimer > 0 ? 8.5 : 0) + (p.padBoostTimer > 0 ? 14.0 : 0) + (grinding ? 6.0 : 0);
      const brakeForce = (Input.brake && !airborne && !grinding) ? (p.onIce ? 8.0 : 16.0) : 0;
      const drag = (p.speed * p.speed) * (tucking ? 0.0044 : 0.0064) * (p.board.aeroDragMul || 1.0);

      const steerInput = (Input.right ? 1 : 0) - (Input.left ? 1 : 0);
      const wantDrift = Input.drift && p.speed > 11 && !airborne && !grinding;

      if (wantDrift) {
        if (!p.driftActive) { p.driftActive = true; p.driftDir = steerInput !== 0 ? steerInput : (pt.k >= 0 ? -1 : 1); p.driftDistFt = 0; p.driftPts = 0; }
        else if (steerInput !== 0 && Math.abs(p.driftAngle) < 0.25) p.driftDir = steerInput;
        const targetAng = (p.driftDir * (p.onIce ? 0.85 : 0.70)) + steerInput * 0.22;
        p.driftAngle += (targetAng - p.driftAngle) * Math.min(1, dt * (p.onIce ? 5.2 : 7.5));
        const driftSlowMul = isBeerFoam ? 0.0 : ((p.board.driftDrag !== undefined ? p.board.driftDrag : 1.0) * (p.onIce ? 0.45 : 1.0));
        p.speed -= (2.8 + Math.abs(p.driftAngle) * 3.4) * driftSlowMul * dt;
        const ftGain = p.speed * dt * 3.281;
        p.driftDistFt += ftGain;
        p.driftPts += ftGain * 2.4 * p.board.driftScoreMul * p.combo * (isMagnet ? 2.5 : 1.0) * (isBeerFoam ? 2.0 : 1.0) * (p.onIce ? 1.5 : 1.0);
        p.energy = Math.min(100, p.energy + dt * 16.5);
        p.skidTimer -= dt;
        if (p.skidTimer <= 0) {
          p.skidTimer = 0.04;
          const skidCol = isBeerFoam ? [0.95, 0.99, 1.0] : ((lvl.sceneType === 'snowtown' || lvl.sceneType === 'icefestival') ? [0.58, 0.78, 0.96] : [0.08, 0.07, 0.07]);
          emitSkidMark(p.s - 0.35, p.d, pt.yaw - p.driftAngle * 0.65, skidCol, isBeerFoam ? 0.68 : 0.52);
        }
        const wp = Track.worldPos(p.s, p.d, 0.12);
        if (isBeerFoam) emitParticles(wp.x, wp.y, wp.z, [0.96, 0.98, 1.0], 2, 1.1, 0.9, 0.45, 3.0, 0.24);
        else if (Math.random() < 0.6) emitParticles(wp.x, wp.y, wp.z, (p.onIce || lvl.sceneType === 'icefestival') ? [0.80, 0.96, 1.0] : [0.92, 0.88, 0.82], 1, 0.7, 0.7, 0.42);
      } else {
        if (p.driftActive) {
          if (p.driftDistFt >= 25) {
            const banked = Math.round(p.driftPts);
            p.score += banked;
            if (p.driftDistFt > p.maxDriftFt) p.maxDriftFt = Math.round(p.driftDistFt);
            p.combo = Math.min(8, +(p.combo + 0.5).toFixed(1));
            p.comboTimer = 4.5;
            p.speed = Math.min(maxSpdMs + 4, p.speed + Math.min(7.5, p.driftDistFt * 0.045 * (p.board.exitBoost || 1.0) * (isBeerFoam ? 1.8 : 1.0)));
            addCallout(`${isBeerFoam ? '🍺 泡沫超漂' : (p.onIce ? '❄️ 冰面神漂' : '丝滑漂移')} ${Math.round(p.driftDistFt)} ft +${banked}`);
            Sound.playScoreChime(1.0 + p.combo * 0.06);
          }
          p.driftActive = false; p.driftDistFt = 0; p.driftPts = 0;
        }
        p.driftAngle *= Math.max(0, 1 - dt * 9.5);
      }

      p.speed = Math.max(7.5, Math.min(maxSpdMs, p.speed + (slopeGravity + tuckBoost + skillPush + landPush - drag - brakeForce) * dt));

      if (isRocketFlame || (p.board.tuckFlame && tucking)) {
        const wp = Track.worldPos(p.s - 1.15, p.d, p.yOff + (isRocketFlame ? 0.95 : 0.38));
        emitParticles(wp.x, wp.y, wp.z, [1.0, 0.56, 0.10], isRocketFlame ? 3 : 2, 0.85, 0.4, 0.32, 0.5, isRocketFlame ? 0.26 : 0.18);
      }

      const gripFactor = p.board.grip * (isMagnet ? 1.38 : 1.0) * (p.onIce ? 0.54 : (lvl.sceneType === 'icefestival' ? 0.86 : 1.0));
      if (grinding) {
        p.d += (p.grindingRail.d - p.d) * Math.min(1, dt * 18);
        p.latVel = 0;
        p.steerVis += (steerInput * 0.65 - p.steerVis) * Math.min(1, dt * 10);
      } else if (jumpAirborne) {
        p.latVel = 0;
        p.steerVis *= Math.max(0, 1 - dt * 10);
      } else {
        const steerPower = (isGliding ? 9.2 : (p.driftActive ? 15.2 : 11.8)) * gripFactor;
        const centrifugal = isGliding ? 0 : (pt.k * p.speed * p.speed * (p.driftActive ? 0.38 : 0.72) / gripFactor);
        const targetLat = steerInput * steerPower + (p.driftActive ? p.driftDir * 2.3 : 0) + centrifugal;
        p.latVel += (targetLat - p.latVel) * Math.min(1, dt * (p.onIce ? 3.6 : (p.driftActive ? 6.8 : 9.5)));
        p.d += p.latVel * dt;
        p.steerVis += (steerInput - p.steerVis) * Math.min(1, dt * 10);
      }

      // Ramps, Grind Rails, Jump & Inertial Air Tricks
      let activeRamp = null, rampSurfaceY = 0, rampProg = 0;
      for (const rmp of Track.ramps) {
        if (p.s >= rmp.s && p.s <= rmp.s + rmp.len + 0.8 && Math.abs(p.d - rmp.d) < rmp.width * 0.58) {
          activeRamp = rmp;
          rampProg = Math.min(1, Math.max(0, (p.s - rmp.s) / rmp.len));
          rampSurfaceY = rampProg * rmp.height;
          break;
        }
      }
      p.onRamp = false; p.rampPitch = 0;

      if (isGliding) {
        p.grindingRail = null;
        p.yOff += ((4.5 + Math.sin(State.time * 4.2) * 0.38) - p.yOff) * Math.min(1, dt * 4.5);
        p.airTime += dt;
      } else if (p.grindingRail) {
        const rail = p.grindingRail;
        p.yOff = rail.height; p.vy = 0;
        const gainM = p.speed * dt;
        p.grindDist += gainM;
        p.grindPts += gainM * 14 * p.combo * (isMagnet ? 2.5 : 1.0);
        p.energy = Math.min(100, p.energy + dt * 22);
        p.comboTimer = Math.max(p.comboTimer, 3.6);
        p.grindSparkTimer -= dt;
        if (p.grindSparkTimer <= 0) {
          p.grindSparkTimer = 0.11;
          Sound.playGrindSpark();
          const gwp = Track.worldPos(p.s - 0.35, rail.d, rail.height + 0.06);
          emitParticles(gwp.x, gwp.y, gwp.z, lvl.sceneType === 'icefestival' ? [0.42, 0.98, 1.0] : [1.0, 0.82, 0.24], 3, 2.2, 2.0, 0.34, 6.5, 0.14);
        }
        if (p.jumpBuffer > 0) {
          p.jumpBuffer = 0;
          const banked = Math.round(p.grindPts);
          p.score += banked;
          p.combo = Math.min(8, +(p.combo + 1.0).toFixed(1));
          p.comboTimer = 4.8;
          p.vy = 14.2 * (p.board.jumpBonus || 1.0);
          p.yOff = rail.height + 0.38;
          p.speed = Math.min(maxSpdMs + 4, p.speed + 4.2);
          p.grindingRail = null; p.grindDist = 0; p.grindPts = 0;
          Sound.playJump(true); platform.vibrate('light');
          addCallout(`⚡ 滑轨超级弹射 +${banked} · ×${p.combo}`);
        } else if (p.s >= rail.s + rail.len) {
          const banked = Math.round(p.grindPts);
          p.score += banked;
          p.combo = Math.min(8, +(p.combo + 0.5).toFixed(1));
          p.comboTimer = 4.6; p.landBoostTimer = 0.9;
          p.speed = Math.min(maxSpdMs + 3.5, p.speed + 3.2);
          addCallout(`⚡ 滑轨研磨 ${Math.round(p.grindDist)}m +${banked}`);
          Sound.playScoreChime(1.18);
          p.grindingRail = null; p.grindDist = 0; p.grindPts = 0;
        }
      } else if (activeRamp && p.yOff <= rampSurfaceY + 0.45 && p.vy <= 2.5) {
        p.onRamp = true; p.yOff = rampSurfaceY; p.vy = 0;
        p.rampPitch = -Math.atan2(activeRamp.height, activeRamp.len);
        const jumpMul = p.board.jumpBonus || 1.0;
        if (p.jumpBuffer > 0 && rampProg > 0.32) {
          p.jumpBuffer = 0; p.onRamp = false; p.latVel = 0;
          p.vy = 16.6 * jumpMul; p.yOff = Math.max(p.yOff + 0.35, activeRamp.height * 0.9);
          p.score += 150; p.energy = Math.min(100, p.energy + 12);
          Sound.playJump(true); platform.vibrate('light'); addCallout('🔥 完美起飞 +150！');
        } else if (rampProg >= 0.88) {
          p.onRamp = false; p.latVel = 0;
          p.vy = 13.4 * jumpMul; p.yOff = activeRamp.height + 0.25;
          Sound.playJump(false); addCallout('🛫 飞坡腾空！按 ◀/▶ 旋转！');
        }
      } else if (p.yOff <= 0.05 && p.jumpBuffer > 0) {
        p.jumpBuffer = 0; p.latVel = 0;
        p.vy = 9.4 * (p.board.jumpBonus || 1.0); p.yOff = 0.14; p.driftActive = false;
        Sound.playJump(false); platform.vibrate('light');
      } else if (p.yOff > 0 || p.vy > 0) {
        p.airTime += dt;
        p.vy -= 19.5 * (p.board.glideGravity || 1.0) * dt;
        p.yOff += p.vy * dt;

        if (p.vy <= 4.2) {
          for (const rl of Track.rails) {
            if (p.s >= rl.s - 1.4 && p.s <= rl.s + rl.len - 2.0 && Math.abs(p.d - rl.d) < 1.65 && p.yOff <= rl.height + 1.15 && p.yOff >= rl.height - 0.65) {
              p.grindingRail = rl; p.yOff = rl.height; p.vy = 0;
              if (!rl.hit) { rl.hit = true; p.grindCount++; }
              if (p.airTrickPts > 0) { p.score += p.airTrickPts; p.trickCount++; p.combo = Math.min(8, +(p.combo + 0.5).toFixed(1)); p.airTrickPts = 0; }
              p.landRecoverSpin = wrap180(p.airSpinDeg) * Math.PI / 180;
              p.landRecoverFlip = wrap180(p.airFlipDeg) * Math.PI / 180;
              p.airSpinVel = 0; p.airSpinDeg = 0; p.airSpinRad = 0;
              p.airFlipVel = 0; p.airFlipDeg = 0; p.airFlipRad = 0;
              p.airTime = 0; p.grindDist = 0; p.grindPts = 90 * p.combo; p.grindSparkTimer = 0; p.comboTimer = 4.6;
              Sound.playGrindSpark(); platform.vibrate('light');
              addCallout('⚡ 锁定滑轨研磨！点跳跃超级弹射！');
              break;
            }
          }
        }

        if (!p.grindingRail) {
          const sb = p.board.spinBonus || 1.0;
          if (steerInput !== 0) p.airSpinVel = Math.max(-640 * sb, Math.min(640 * sb, p.airSpinVel + steerInput * 1650 * sb * dt));
          else { p.airSpinVel *= Math.exp(-1.45 * dt); if (Math.abs(p.airSpinVel) < 4) p.airSpinVel = 0; }
          p.airSpinDeg += p.airSpinVel * dt; p.airSpinRad = p.airSpinDeg * Math.PI / 180;

          const flipInput = (Input.tuck ? 1 : 0) - (Input.brake ? 1 : 0);
          if (flipInput !== 0) p.airFlipVel = Math.max(-590 * sb, Math.min(590 * sb, p.airFlipVel + flipInput * 1520 * sb * dt));
          else { p.airFlipVel *= Math.exp(-1.45 * dt); if (Math.abs(p.airFlipVel) < 4) p.airFlipVel = 0; }
          p.airFlipDeg += p.airFlipVel * dt; p.airFlipRad = p.airFlipDeg * Math.PI / 180;

          const spins = Math.floor(Math.abs(p.airSpinDeg) / 295);
          const flips = Math.floor(Math.abs(p.airFlipDeg) / 285);
          let pts = 0; const tags = [];
          if (spins >= 3) { pts += 1100; tags.push('🌀 1080° 大风车'); }
          else if (spins === 2) { pts += 600; tags.push('🌀 720° 旋风'); }
          else if (spins === 1) { pts += 250; tags.push('🌀 360° 回环'); }
          if (flips >= 2) { pts += 850; tags.push('🤸 双周空翻'); }
          else if (flips === 1) { pts += 350; tags.push(p.airFlipDeg > 0 ? '🤸 前空翻' : '🤸 后空翻'); }
          if (spins > 0 && flips > 0) pts = Math.round(pts * 1.25);
          p.airTrickPts = Math.round(pts * p.combo * (p.board.airScoreMul || 1.0) * (isMagnet ? 2.5 : 1.0));
          p.airTrickLabel = tags.join(' + ');

          if (p.yOff <= 0) {
            p.yOff = 0; p.vy = 0;
            const spinRem = wrap180(p.airSpinDeg), flipRem = wrap180(p.airFlipDeg);
            p.landRecoverSpin = spinRem * Math.PI / 180; p.landRecoverFlip = flipRem * Math.PI / 180;
            const sketchy = (Math.abs(p.airFlipDeg) > 55 && Math.abs(flipRem) > 62) || (Math.abs(p.airSpinDeg) > 65 && Math.abs(spinRem) > 78);
            if (sketchy) {
              const halfPts = Math.round(p.airTrickPts * 0.5);
              if (halfPts > 0) p.score += halfPts;
              p.speed = Math.max(9.5, p.speed * 0.78); p.stumbleTimer = 0.45; State.camShake = Math.max(State.camShake, 0.34);
              Sound.playStumble(); addCallout(halfPts > 0 ? `💥 踉跄着地（特技折半 +${halfPts}）` : '💥 落地姿态偏斜！');
            } else if (p.airTrickPts > 0) {
              const ultraClean = Math.abs(spinRem) <= 28 && Math.abs(flipRem) <= 26;
              const finalPts = ultraClean ? Math.round(p.airTrickPts * 1.2) : p.airTrickPts;
              p.score += finalPts; p.trickCount++; p.combo = Math.min(8, +(p.combo + 0.5).toFixed(1)); p.comboTimer = 4.6;
              p.energy = Math.min(100, p.energy + Math.min(34, 12 + (spins + flips) * 8));
              p.landBoostTimer = ultraClean ? 1.15 : 0.95; p.speed = Math.min(maxSpdMs + 4, p.speed + (ultraClean ? 5.6 : 4.5));
              Sound.playTrickLand(spins + flips + (ultraClean ? 1 : 0));
              addCallout(`${p.airTrickLabel} ${ultraClean ? '✨完美落地' : '加速'} +${finalPts}`);
            } else if (p.airTime > 0.55) {
              p.score += 100; p.landBoostTimer = 0.55; Sound.playScoreChime(1.15); addCallout('完美滞空落地 +100');
            }
            p.airTime = 0; p.airSpinVel = 0; p.airSpinDeg = 0; p.airSpinRad = 0;
            p.airFlipVel = 0; p.airFlipDeg = 0; p.airFlipRad = 0; p.airTrickPts = 0; p.airTrickLabel = '';
          }
        }
      }

      const stepS = p.speed * dt;
      p.s += stepS;
      if (State.mode === 'endless') State.endlessDist += stepS;
      const mph = p.speed * 2.237;
      if (mph > p.topSpeedMph) p.topSpeedMph = Math.round(mph);
      if (mph > 55) p.energy = Math.min(100, p.energy + dt * 3.8);

      const maxD = Track.halfWidth + 0.55;
      if (Math.abs(p.d) > maxD && p.yOff < 1.5 && !p.grindingRail) {
        if (Math.abs(p.d) > maxD + 1.85) triggerCrash(lvl.sceneType === 'neonviaduct' ? '擦撞高架护栏啦！' : '冲出公路边缘啦！');
        else { p.d = Math.sign(p.d) * maxD; p.speed *= (1 - dt * 1.3); State.camShake = Math.max(State.camShake, 0.16); if (p.driftActive) { p.driftActive = false; p.driftDistFt = 0; p.driftPts = 0; } }
      }
    }

    // Endless Mode Loop & Checkpoints
    if (State.mode === 'endless') {
      State.endlessTimer -= dt;
      for (const cp of Track.checkpoints) {
        if (cp.passedLap !== State.endlessLap && p.s >= cp.s) {
          cp.passedLap = State.endlessLap; State.endlessCheckpoints++;
          State.endlessTimer = Math.min(60, State.endlessTimer + 16.0);
          const cpPts = Math.round(250 * p.combo); p.score += cpPts; p.energy = Math.min(100, p.energy + 20);
          Sound.playCheckpoint(); platform.vibrate('light');
          addCallout(`⏱ 检查点 +16.0s & +${cpPts}`);
        }
      }
      if (p.s >= Track.finishS - 10) {
        p.s = 28; State.endlessLap++; State.endlessTimer = Math.min(60, State.endlessTimer + 14.0);
        p.score += Math.round(500 * p.combo);
        for (const pk of State.pickups) pk.collected = false;
        for (const rl of Track.rails) rl.hit = false;
        for (const z of Track.zones) z.cooldown = 0;
        Sound.playCheckpoint(); addCallout(`🔥 无尽第 ${State.endlessLap} 圈！+14s！`);
        const wp = Track.worldPos(p.s, p.d, p.yOff);
        State.camPos = [wp.x - wp.pt.fx * 6, wp.y + 2.8, wp.z - wp.pt.fz * 6];
        State.camLook = [wp.x + wp.pt.fx * 14, wp.y + 1.2, wp.z + wp.pt.fz * 14];
      }
      if (State.endlessTimer <= 0) { State.endlessTimer = 0; finishRun(); return; }
    }

    if (State.mode === 'time') {
      State.ghostRecTimer -= dt;
      if (State.ghostRecTimer <= 0) {
        State.ghostRecTimer = 0.25;
        if (State.ghostRec.length < 700) State.ghostRec.push([+p.s.toFixed(1), +p.d.toFixed(2), +p.yOff.toFixed(2), +p.driftAngle.toFixed(2)]);
      }
      if (State.ghostActive) {
        const gt = ghostTimeAtS(State.ghostActive, p.s);
        if (gt !== null) State.ghostDeltaSec = State.time - gt;
      }
    }

    if (lvl.sceneType === 'snowtown' || lvl.sceneType === 'icefestival') {
      if (Math.random() < 0.65) {
        const swp = Track.worldPos(p.s + 8 + Math.random() * 44, (Math.random() - 0.5) * 20, 7 + Math.random() * 6);
        emitParticles(swp.x, swp.y, swp.z, (lvl.sceneType === 'icefestival' && Math.random() < 0.35) ? [0.55, 0.98, 1.0] : [0.96, 0.98, 1.0], 1, 0.4, -2.5, 1.4, 0.0, 0.12);
      }
    }
    if (lvl.sceneType === 'snowtown' || lvl.sceneType === 'industrial') {
      for (const ch of Track.chimneys) {
        if (ch.s > p.s - 10 && ch.s < p.s + 190 && Math.random() < 0.14) {
          emitParticles(ch.x, ch.y, ch.z, [0.72, 0.70, 0.70], 1, 0.6, 3.4, 1.8, -0.6, 0.62);
        }
      }
    }

    // Pickups
    for (const pk of State.pickups) {
      if (pk.collected) continue;
      const pkY = pk.yOff !== undefined ? pk.yOff : 0.75;
      if (isMagnet && Math.abs(pk.s - p.s) < 16 && Math.abs(pk.d - p.d) < 7.2) {
        pk.s += (p.s - pk.s) * Math.min(1, dt * 11);
        pk.d += (p.d - pk.d) * Math.min(1, dt * 11);
        pk.yOff = pkY + ((p.yOff + 0.8) - pkY) * Math.min(1, dt * 11);
      }
      if (Math.abs(pk.s - p.s) < 2.6 && Math.abs(pk.d - p.d) < 1.95 && Math.abs((pk.yOff || 0.75) - (p.yOff + 0.85)) < 2.25) {
        pk.collected = true;
        if (pk.type === 'coin') {
          p.runCoins++; p.coinStreak = Math.min(12, p.coinStreak + 1); p.coinStreakTimer = 1.6;
          p.score += Math.round(25 * (isMagnet ? 2.5 : 1.0)); p.energy = Math.min(100, p.energy + 4.5);
          Sound.playCoin(p.coinStreak);
          const wp = Track.worldPos(pk.s, pk.d, pk.yOff || 0.7); emitParticles(wp.x, wp.y, wp.z, [1.0, 0.86, 0.22], 4, 2.2, 2.4, 0.38);
          if (p.coinStreak % 5 === 0) addCallout(`🪙 连续吃金币 ×${p.coinStreak}！`);
        } else {
          openMysteryGiftBox();
        }
      }
    }

    // Rivals
    for (const r of State.rivals) {
      if (r.flung > 0) { r.flung -= dt; r.flungVy -= 20 * dt; r.flungY = Math.max(0, r.flungY + r.flungVy * dt); r.flungSpin += dt * 10; continue; }
      const distAhead = r.s - p.s;
      let targetSpd = 30.8 * r.pace;
      if (distAhead > 68) targetSpd *= 0.84;
      if (distAhead < -45) targetSpd *= 1.15;
      r.speed += (targetSpd - r.speed) * Math.min(1, dt * 2.2);
      r.s = Math.min(Track.finishS + 45, r.s + r.speed * dt);
      r.bobPhase += dt * 5;
      r.d += (Math.sin(r.s * 0.014 + r.bobPhase * 0.1) * 2.8 - r.d) * dt * 1.5;
      if (!r.passed && p.s > r.s + 2) {
        r.passed = true; const pts = Math.round(120 * p.combo * (isMagnet ? 2.5 : 1.0));
        p.score += pts; p.energy = Math.min(100, p.energy + 14);
        addCallout(`超越 ${r.name} +${pts}`); Sound.playScoreChime(1.15);
      }
      if (isGoose && Math.abs(p.s - r.s) < 3.2 && Math.abs(p.d - r.d) < 2.2) {
        r.flung = 1.6; r.flungVy = 9.5; p.score += 200; Sound.playGooseHonk(); addCallout(`大白鹅顶飞 ${r.name} +200!`);
      }
    }

    // Traffic
    for (const tr of State.traffic) {
      if (tr.flung) { tr.fx += tr.vx * dt; tr.fy += tr.vy * dt; tr.fz += tr.vz * dt; tr.vy -= 22 * dt; tr.spin += dt * 8; continue; }
      tr.s += tr.speed * dt;
      if (tr.s < 20) tr.s = Track.finishS - 60;
      if (tr.s > Track.finishS - 20) tr.s = 90;
      const ds = Math.abs(tr.s - p.s), dd = Math.abs(tr.d - p.d);
      const halfL = tr.kind === 'traffic_truck' ? 3.2 : 2.3;
      const halfW = tr.kind === 'traffic_trike' ? 1.15 : 1.42;
      if (p.crashTimer <= 0 && ds < halfL && dd < halfW && p.yOff < 2.15) {
        if (isGoose) {
          const wp = Track.worldPos(tr.s, tr.d, 0);
          tr.flung = true; tr.fx = wp.x; tr.fy = wp.y; tr.fz = wp.z;
          tr.vx = wp.pt.rx * (Math.random() < 0.5 ? 16 : -16); tr.vy = 18; tr.vz = wp.pt.fz * 14;
          p.score += 300; State.camShake = 0.45; Sound.playGooseHonk(); addCallout('🪿 大白鹅撞飞大卡车！+300');
        } else {
          triggerCrash(tr.kind === 'traffic_truck' ? '撞上老解放卡车啦！' : '跟对向来车亲密接触！');
        }
      } else if (!tr.nearMissed && p.crashTimer <= 0 && ds < 4.5 && dd < halfW + 1.85 && p.s > tr.s - 1.0) {
        tr.nearMissed = true;
        const pts = Math.round(150 * p.combo * (isMagnet ? 2.5 : 1.0));
        p.score += pts; p.combo = Math.min(8, +(p.combo + 0.5).toFixed(1)); p.comboTimer = 4.4;
        p.energy = Math.min(100, p.energy + 18); Sound.playHorn();
        addCallout(p.yOff > 2.0 ? `🛫 凌空飞跃卡车！+${pts}` : `惊险擦车 NEAR MISS +${pts}`);
      }
    }

    for (let i = State.particles.length - 1; i >= 0; i--) {
      const ptc = State.particles[i]; ptc.life -= dt;
      if (ptc.life <= 0) { State.particles.splice(i, 1); continue; }
      ptc.x += ptc.vx * dt; ptc.y += ptc.vy * dt; ptc.z += ptc.vz * dt;
      ptc.vy -= (ptc.grav !== undefined ? ptc.grav : 4.5) * dt;
    }
    for (let i = State.skidMarks.length - 1; i >= 0; i--) {
      State.skidMarks[i].life -= dt;
      if (State.skidMarks[i].life <= 0) State.skidMarks.splice(i, 1);
    }

    let maxAheadK = 0, bendSign = 0;
    for (let ahead = 32; ahead <= 108; ahead += 12) {
      const ak = Track.sample(p.s + ahead).k;
      if (Math.abs(ak) > maxAheadK) { maxAheadK = Math.abs(ak); bendSign = Math.sign(ak); }
    }
    const showBend = maxAheadK > 0.013 && p.speed > 18 && !p.driftActive && !p.grindingRail;
    State.bendAlert.show = showBend;
    if (showBend) {
      const dirTxt = bendSign > 0 ? '← 左急弯' : '右急弯 →';
      State.bendAlert.title = maxAheadK > 0.0165 ? `Sharp bend · ${dirTxt}` : `急弯 · ${dirTxt}`;
    }

    if (State.mode !== 'endless' && p.s >= Track.finishS) finishRun();

    updateCamera(dt);
    const mphNow = p.speed * 2.237;
    Sound.updateContinuous(mphNow, p.driftActive, p.yOff > 0.6 && !p.grindingRail, true);
    Sound.tickBGM(dt, true, mphNow, State.levelIdx, !!p.skillActive || !!p.grindingRail);
  }

  // --- 3D Render + Fullscreen Canvas 2D UI Compositor ---
  const vpMat = M4.create();

  function drawCharacterWithBoard(boardId, pose, pos, yaw, pitch, roll, tuckAmt, isGliding, flashing, opts = {}) {
    if (flashing && Math.floor(platform.now() / 80) % 2 === 0) return;
    const alphaOvr = opts.alpha !== undefined ? opts.alpha : null;
    const baseTint = opts.tint || [1, 1, 1];
    const emitOvr = opts.emissive !== undefined ? opts.emissive : null;
    if (alphaOvr !== null && alphaOvr < 0.99) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    }
    const piv = opts.pivotY || 0;
    const boardMat = _mA;
    if (piv > 0) {
      M4.compose(_mB, [pos[0], pos[1] + piv, pos[2]], yaw, pitch, roll, [1, 1, 1]);
      M4.compose(_mC, [0, -piv, 0], 0, 0, 0, [1, 1, 1]);
      M4.mul(boardMat, _mB, _mC);
    } else {
      M4.compose(boardMat, pos, yaw, pitch, roll, [1, 1, 1]);
    }
    if (boardId === 'beer') {
      drawMesh(Models.board_beer_body, boardMat, vpMat, baseTint, alphaOvr, emitOvr);
      drawMesh(Models.board_beer_neck, boardMat, vpMat, baseTint, alphaOvr, emitOvr);
    } else if (boardId === 'rocket') {
      drawMesh(Models.board_rocket_body, boardMat, vpMat, baseTint, alphaOvr, emitOvr);
      drawMesh(Models.board_rocket_fins, boardMat, vpMat, baseTint, alphaOvr, emitOvr);
    } else {
      const bm = Models['board_' + boardId] || Models[boardId];
      if (bm) drawMesh(bm, boardMat, vpMat, baseTint, alphaOvr, emitOvr);
    }

    let hasRider = false;
    const riderMat = _mD;
    if (pose) {
      const riderMesh = Models['rider_' + pose] || Models[pose];
      if (riderMesh) {
        hasRider = true;
        const ryScale = pose === 'prone' ? 1.0 : (1.0 - tuckAmt * 0.28);
        if (piv > 0) {
          M4.compose(_mC, [0, 0, 0], 0, tuckAmt * 0.30, 0, [1, ryScale, 1]);
          M4.mul(riderMat, boardMat, _mC);
        } else {
          M4.compose(riderMat, pos, yaw, pitch + tuckAmt * 0.30, roll * 1.15, [1, ryScale, 1]);
        }
        drawMesh(riderMesh, riderMat, vpMat, opts.tint ? opts.tint : (opts.magnetGlow ? [1.22, 1.14, 0.85] : [1, 1, 1]), alphaOvr, emitOvr);
        if (opts.backRockets) drawMesh(Models.back_rockets, riderMat, vpMat, baseTint, alphaOvr, emitOvr);
      }
    }
    if (alphaOvr !== null && alphaOvr < 0.99) { gl.depthMask(true); gl.disable(gl.BLEND); }

    if ((opts.boardFlame || opts.backRockets) && !alphaOvr) {
      const flick = 0.82 + Math.sin(platform.now() * 0.048) * 0.34;
      const sx = 0.9 + Math.cos(platform.now() * 0.065) * 0.16;
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      if (opts.boardFlame) {
        M4.compose(_mC, [0, 0.38, -1.16], 0, 0, 0, [sx, sx, flick * 1.45]);
        M4.mul(_mB, boardMat, _mC);
        drawMesh(Models.rocket_flame, _mB, vpMat, [1.2, 0.95, 0.72], 0.92, 1.8);
      }
      if (opts.backRockets && hasRider) {
        for (let k = 0; k < 2; k++) {
          M4.compose(_mC, [k === 0 ? -0.36 : 0.36, 1.18, -0.88], 0, 0, 0, [sx * 0.78, sx * 0.78, flick * 1.55]);
          M4.mul(_mB, riderMat, _mC);
          drawMesh(Models.rocket_flame, _mB, vpMat, [1.25, 0.92, 0.65], 0.94, 1.9);
        }
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND);
    }
    if (isGliding) {
      M4.compose(_mB, pos, yaw, pitch * 0.25, roll * 0.35, [1, 1, 1]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      drawMesh(Models.plastic_bag, _mB, vpMat, [1, 1, 1], 0.72);
      gl.disable(gl.BLEND);
    }
  }

  function drawGroundShadow(s, d, yOff, scaleX, scaleZ, sunDir, yawOverride = null) {
    const wp = Track.worldPos(s, d, 0.05);
    const heightFade = Math.max(0.18, 1.0 - yOff * 0.13);
    const heightScale = Math.max(0.55, 1.0 - yOff * 0.05);
    const shDist = 0.85 + yOff * 0.65;
    const sunLen = Math.hypot(sunDir[0], sunDir[2]) || 1;
    M4.compose(_mA, [wp.x - (sunDir[0] / sunLen) * shDist, wp.y, wp.z - (sunDir[2] / sunLen) * shDist], yawOverride !== null ? yawOverride : wp.pt.yaw, Math.atan(-wp.pt.slope), -wp.pt.bank, [scaleX * 1.18 * heightScale, 1, scaleZ * 1.24 * heightScale]);
    drawMesh(Models.ground_shadow, _mA, vpMat, [0.01, 0.01, 0.02], 0.86 * heightFade, 1.0);
  }

  // UI Helper callbacks passed to ui2d
  const uiHelpers = {
    BOARDS, SKILLS, LEVELS, save, Input,
    getBoardDef, getSkillDef, getPlayerRank, evalMissions, sampleGhostAt,
    onFirstUserGesture() { Sound.init(); },
    isAudioEnabled() { return Sound.isEnabled(); },
    toggleAudio() { Sound.init(); Sound.setEnabled(!Sound.isEnabled()); showToast(Sound.isEnabled() ? '🔊 音乐与音效已开启' : '🔇 已静音', 1.4); },
    toggleVHS() { State.vhs = !State.vhs; showToast(State.vhs ? '📼 1995 VHS 复古滤镜：开' : '📼 VHS 滤镜：关', 1.4); },
    setMode(m) { State.mode = m; },
    selectLevel(idx) {
      if (!save.unlockedLevels.includes(idx)) {
        showToast(`🔒 先通关第 ${idx} 关（或在 3D 车库点一键全解锁）！`);
        return;
      }
      State.levelIdx = idx;
      Track.build(idx);
    },
    startRun() { spawnRun(); },
    showMenu,
    showGarage,
    pauseGame() { pauseGame('点击下方按钮继续滑行'); },
    resumeGame,
    activateSkill,
    nextLevel() {
      if (State.levelIdx + 1 < LEVELS.length && save.unlockedLevels.includes(State.levelIdx + 1)) {
        State.levelIdx++;
        spawnRun();
      }
    },
    equipOrBuyBoard(id) {
      const bd = getBoardDef(id);
      State.garagePreviewBoard = id;
      if (save.unlockedBoards.includes(id)) {
        save.equippedBoard = id; persistSave(); Sound.init(); Sound.playScoreChime(1.1);
        showToast(`✅ 已切换出战：${bd.rider} · ${bd.name}`);
      } else if (save.coins >= bd.price) {
        save.coins -= bd.price; save.unlockedBoards.push(id); save.equippedBoard = id;
        persistSave(); Sound.init(); Sound.playScoreChime(1.3);
        showToast(`🎉 已解锁并出战：${bd.rider} · ${bd.name}！`);
      } else {
        showToast(`粮票不足，还差 ${bd.price - save.coins}（上方可先 3D 赏车）`);
      }
    },
    equipOrBuySkill(id) {
      const sk = getSkillDef(id);
      State.garagePreviewSkill = id;
      if (save.unlockedSkills.includes(id)) {
        save.equippedSkill = id; persistSave(); Sound.init(); Sound.playScoreChime(1.1);
        showToast(`✅ 已装备技能：${sk.short}`);
      } else if (save.coins >= sk.price) {
        save.coins -= sk.price; save.unlockedSkills.push(id); save.equippedSkill = id;
        persistSave(); Sound.init(); Sound.playScoreChime(1.35);
        showToast(`🎉 已解锁并装备：${sk.short}！`);
      } else {
        showToast(`粮票不足，还差 ${sk.price - save.coins}（上方已预览特效）`);
      }
    },
    unlockAll() {
      save.unlockedBoards = BOARDS.map(b => b.id);
      save.unlockedSkills = SKILLS.map(s => s.id);
      save.unlockedLevels = LEVELS.map((_, i) => i);
      if (save.equippedSkill === 'none') save.equippedSkill = 'rocket_flame';
      State.garagePreviewSkill = save.equippedSkill;
      persistSave(); Sound.init(); Sound.playScoreChime(1.4);
      showToast('🎉 已解锁全部 7 款载具、6 款技能与 5 大世界！', 2.8);
    }
  };

  function renderFrame() {
    win = platform.getWindowInfo();
    const w = Math.round(win.width * win.dpr);
    const h = Math.round(win.height * win.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      uiCanvas.width = w; uiCanvas.height = h;
    }

    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const lvl = LEVELS[State.levelIdx] || LEVELS[0];
    const aspect = w / (h || 1);
    const portraitBoost = aspect < 1.0 ? Math.min(20, (1.0 - aspect) * 34) : 0;
    const fovy = (State.camFov + portraitBoost) * Math.PI / 180;
    M4.perspective(_projMat, fovy, aspect, 0.3, 660);

    let up = [0, 1, 0];
    if (State.player && State.screen === 'playing') {
      const pt = Track.sample(State.player.s);
      const bankRoll = -(State.player.steerVis * 0.045 + State.player.driftAngle * 0.065);
      up = [pt.rx * Math.sin(bankRoll), Math.cos(bankRoll), pt.rz * Math.sin(bankRoll)];
    }
    M4.lookAt(_viewMat, State.camPos, State.camLook, up);
    M4.mul(vpMat, _projMat, _viewMat);

    const camRight = [_viewMat[0], _viewMat[4], _viewMat[8]];
    const camUp = [_viewMat[1], _viewMat[5], _viewMat[9]];
    const camFwd = [-_viewMat[2], -_viewMat[6], -_viewMat[10]];
    const nowSec = platform.now() * 0.001;

    // 1. Sky + Aurora / Industrial / Coastal / Alpine Horizon
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(skyProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyQuadBuf);
    gl.enableVertexAttribArray(skyLoc.aPos);
    gl.vertexAttribPointer(skyLoc.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(skyLoc.uCamRight, camRight);
    gl.uniform3fv(skyLoc.uCamUp, camUp);
    gl.uniform3fv(skyLoc.uCamFwd, camFwd);
    gl.uniform1f(skyLoc.uTanHalfFov, Math.tan(fovy / 2));
    gl.uniform1f(skyLoc.uAspect, aspect);
    gl.uniform3fv(skyLoc.uSunDir, lvl.sunDir);
    gl.uniform1f(skyLoc.uTime, nowSec);
    gl.uniform3fv(skyLoc.uSkyZenith, lvl.skyZenith);
    gl.uniform3fv(skyLoc.uSkyMid, lvl.skyMid);
    gl.uniform3fv(skyLoc.uSkyHorizon, lvl.skyHorizon);
    gl.uniform3fv(skyLoc.uSeaDeep, lvl.seaDeep);
    gl.uniform3fv(skyLoc.uSunTint, lvl.sunTint);
    gl.uniform1f(skyLoc.uLevelMode, State.levelIdx);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. 3D World Meshes
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(mainProg);
    gl.enableVertexAttribArray(loc.aPos);
    gl.enableVertexAttribArray(loc.aNormal);
    gl.enableVertexAttribArray(loc.aColor);
    gl.enableVertexAttribArray(loc.aUV);
    gl.uniform3fv(loc.uSunDir, lvl.sunDir);
    gl.uniform3fv(loc.uCamPos, State.camPos);
    gl.uniform3fv(loc.uFogCol, lvl.fogCol);
    gl.uniform3fv(loc.uSunCol, lvl.sunCol);
    gl.uniform1f(loc.uAmbScale, lvl.ambScale);

    for (const item of Track.meshes) if (!item.blend) drawMesh(item.mesh, item.mat, vpMat);
    if (State.mode === 'endless' && Track.checkpointMeshes.length) {
      for (const item of Track.checkpointMeshes) drawMesh(item.mesh, item.mat, vpMat);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const item of Track.meshes) if (item.blend) drawMesh(item.mesh, item.mat, vpMat);
    if (State.skidMarks.length && (State.screen === 'playing' || State.screen === 'countdown')) {
      for (const sm of State.skidMarks) {
        if (State.player && Math.abs(sm.s - State.player.s) > 150) continue;
        M4.compose(_mA, [sm.x, sm.y, sm.z], sm.yaw, sm.pitch, sm.roll, [1, 1, 1]);
        drawMesh(Models.skid_mark, _mA, vpMat, sm.col, sm.alpha * Math.min(1, sm.life / 1.5), 0.05);
      }
    }
    if (State.screen === 'playing' || State.screen === 'countdown') {
      for (const tr of State.traffic) {
        if (tr.flung || (State.player && Math.abs(tr.s - State.player.s) > 220)) continue;
        drawGroundShadow(tr.s, tr.d, 0, tr.kind === 'traffic_truck' ? 1.75 : 1.35, tr.kind === 'traffic_truck' ? 3.45 : 2.55, lvl.sunDir);
      }
      for (const r of State.rivals) {
        if (State.player && Math.abs(r.s - State.player.s) > 220) continue;
        drawGroundShadow(r.s, r.d, r.flung > 0 ? r.flungY : 0, 1.15, 1.95, lvl.sunDir);
      }
      if (State.player) {
        drawGroundShadow(State.player.s, State.player.d, State.player.yOff, 1.25, 2.25, lvl.sunDir, Track.sample(State.player.s).yaw - State.player.driftAngle * 0.6);
      }
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    if (State.screen === 'garage') {
      const stageWp = Track.worldPos(72, 0.2, 0.14);
      const bDef = getBoardDef(State.garagePreviewBoard);
      const sId = State.garagePreviewSkill;
      M4.compose(_mA, [stageWp.x, stageWp.y, stageWp.z], State.garageAngle, 0, 0, [1, 1, 1]);
      drawMesh(Models.garage_plinth, _mA, vpMat);
      drawCharacterWithBoard(bDef.id, bDef.pose, [stageWp.x, stageWp.y + 0.04, stageWp.z], State.garageAngle, 0, 0, 0.08, sId === 'plastic_bag', false, {
        boardFlame: bDef.id === 'rocket' || sId === 'rocket_flame',
        backRockets: sId === 'rocket_flame',
        magnetGlow: sId === 'harvest_magnet'
      });
      if (sId === 'goose_charge') {
        M4.compose(_mA, [stageWp.x + Math.sin(State.garageAngle) * 1.45, stageWp.y + 0.08, stageWp.z + Math.cos(State.garageAngle) * 1.45], State.garageAngle, 0, Math.sin(nowSec * 6) * 0.12, [1.1, 1.1, 1.1]);
        drawMesh(Models.board_goose, _mA, vpMat, [1.15, 1.06, 0.90]);
      }
    } else {
      for (const pk of State.pickups) {
        if (pk.collected) continue;
        if (State.player && (pk.s < State.player.s - 18 || pk.s > State.player.s + 260)) continue;
        const wp = Track.worldPos(pk.s, pk.d, (pk.yOff !== undefined ? pk.yOff : 0.72) + Math.sin(nowSec * 3.8 + pk.phase) * 0.16);
        M4.compose(_mA, [wp.x, wp.y, wp.z], nowSec * (pk.type === 'box' ? 1.8 : 3.4) + pk.phase, pk.type === 'box' ? 0.18 : 0, 0, [1, 1, 1]);
        drawMesh(pk.type === 'box' ? Models.pickup_box : Models.pickup_coin, _mA, vpMat, [1, 1, 1], null, (State.levelIdx === 2 || State.levelIdx === 4) ? 0.65 : 0.18);
      }
      for (const tr of State.traffic) {
        if (tr.flung) {
          M4.compose(_mA, [tr.fx, tr.fy, tr.fz], tr.spin, tr.spin * 0.7, tr.spin * 0.5, [1, 1, 1]);
          drawMesh(Models[tr.kind], _mA, vpMat);
        } else {
          if (State.player && Math.abs(tr.s - State.player.s) > 360) continue;
          const wp = Track.worldPos(tr.s, tr.d, 0.06);
          const oncoming = tr.speed < 0;
          M4.compose(_mA, [wp.x, wp.y, wp.z], oncoming ? (wp.pt.yaw + Math.PI) : wp.pt.yaw, oncoming ? Math.atan(wp.pt.slope) : Math.atan(-wp.pt.slope), oncoming ? wp.pt.bank : -wp.pt.bank, [1, 1, 1]);
          drawMesh(Models[tr.kind], _mA, vpMat);
        }
      }
      for (const r of State.rivals) {
        if (State.player && Math.abs(r.s - State.player.s) > 340) continue;
        const wp = Track.worldPos(r.s, r.d, r.flung > 0 ? r.flungY : Math.abs(Math.sin(r.bobPhase)) * 0.06);
        drawCharacterWithBoard(r.mesh, r.rider, [wp.x, wp.y, wp.z], wp.pt.yaw + (r.flung > 0 ? r.flungSpin : 0), Math.atan(-wp.pt.slope), -wp.pt.bank + (r.flung > 0 ? r.flungSpin * 0.5 : -wp.pt.k * 20), 0.25, false, false);
      }
      if (State.mode === 'time' && State.ghostActive && (State.screen === 'playing' || State.screen === 'countdown')) {
        const gs = sampleGhostAt(State.ghostActive, State.time);
        if (gs && !gs.finished && State.player && Math.abs(gs.s - State.player.s) < 320) {
          const gwp = Track.worldPos(gs.s, gs.d, gs.yOff + 0.04);
          drawCharacterWithBoard(State.ghostActive.boardId || 'slipper', State.ghostActive.pose || 'elder', [gwp.x, gwp.y, gwp.z], gwp.pt.yaw - gs.drift, Math.atan(-gwp.pt.slope), -gwp.pt.bank, 0.25, false, false, { alpha: 0.44, tint: [0.42, 0.94, 1.0], emissive: 0.72 });
        }
      }
      if (State.player && (State.screen === 'playing' || State.screen === 'countdown')) {
        const p = State.player;
        const wp = Track.worldPos(p.s, p.d, p.yOff);
        const stumbleRoll = p.stumbleTimer > 0 ? Math.sin(p.stumbleTimer * 38) * 0.24 : 0;
        const grindYaw = p.grindingRail ? 0.52 : 0;
        const grindBalRoll = p.grindingRail ? Math.sin(nowSec * 9.5) * 0.14 : 0;
        const yaw = wp.pt.yaw + (p.crashTimer > 0 ? p.crashSpin : (grindYaw - p.driftAngle - p.airSpinRad - p.landRecoverSpin));
        const roll = -wp.pt.bank + stumbleRoll + grindBalRoll + (p.crashTimer > 0 ? p.crashSpin * 0.7 : (p.steerVis * 0.38 + p.driftAngle * 0.30));
        const pitch = Math.atan(-wp.pt.slope) + p.rampPitch + p.airFlipRad + p.landRecoverFlip + (p.skillActive === 'plastic_bag' ? -0.22 : 0);
        const inAirRot = (p.yOff > 0.15 && !p.onRamp && !p.grindingRail && p.skillActive !== 'plastic_bag') && (Math.abs(p.airSpinRad) > 0.001 || Math.abs(p.airFlipRad) > 0.001);
        drawCharacterWithBoard(p.board.id, p.board.pose, [wp.x, wp.y, wp.z], yaw, pitch, roll, p.tuckAmt, p.skillActive === 'plastic_bag', p.invulnTimer > 0 && p.crashTimer <= 0, {
          boardFlame: p.board.id === 'rocket' && (p.tuckAmt > 0.25 || p.skillActive === 'rocket_flame'),
          backRockets: p.skillActive === 'rocket_flame',
          magnetGlow: p.skillActive === 'harvest_magnet',
          pivotY: inAirRot ? (p.board.pose === 'prone' ? 0.48 : 0.85) : 0
        });
        if (p.skillActive === 'goose_charge') {
          M4.compose(_mA, [wp.x + wp.pt.fx * 1.4, wp.y + 0.2, wp.z + wp.pt.fz * 1.4], wp.pt.yaw, Math.atan(-wp.pt.slope), Math.sin(State.time * 18) * 0.2, [1.25, 1.25, 1.25]);
          drawMesh(Models.board_goose, _mA, vpMat, [1.18, 1.08, 0.86]);
        }
      }
      if (State.particles.length) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        for (const ptc of State.particles) {
          const a = Math.max(0, ptc.life / ptc.maxLife);
          const sc = ptc.size * (1.2 - a * 0.45);
          M4.compose(_mA, [ptc.x, ptc.y, ptc.z], 0, 0, 0, [sc, sc, sc]);
          const isFire = ptc.col[0] > 0.9 && ptc.col[1] < 0.7 && ptc.col[2] < 0.25;
          drawMesh(Models.particle, _mA, vpMat, ptc.col, a * 0.80, isFire ? 1.4 : 0.25);
        }
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
    }

    // 3. Render Native Canvas 2D UI/HUD/Controls & Composite onto WebGL Screen!
    ui2d.render(uiCtx, win, State, Track, camFwd, camRight, camUp, lvl, uiHelpers);
    drawUIOverlay(uiCanvas);
  }

  // Bind WeChat Multi-Touch & App Lifecycle
  ui2d.bindTouchHandlers(State, Input, uiHelpers);
  platform.bindLifecycle(
    (reason) => { clearInputs(); if (State.screen === 'playing') pauseGame(reason); else Sound.setPaused(true); },
    () => { if (!State.paused) Sound.setPaused(false); }
  );

  // Build initial 3D track & launch 60fps loop
  Track.build(State.levelIdx);
  let lastTs = platform.now();
  function loop() {
    const now = platform.now();
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    updateGame(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

module.exports = { startMiniGame };
