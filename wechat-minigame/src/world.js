'use strict';

function initWorld(platform, canvas, gl) {
  /* ============================================================
     1. GAME DATA: 7 DISTINCT BOARDS, 6 THEMED SKILLS & 3 WORLDS
  ============================================================ */
  const BOARDS = [
    {
      id: 'slipper',
      name: '红蓝大棉拖',
      rider: '白发大爷',
      tag: '默认 · 稳健抓地',
      trait: '特色：宽底超强抓地，侧滑回正最稳，撞车恢复更快',
      price: 0,
      desc: '90年代经典红蓝条老式东北棉拖鞋，鞋底宽厚防滑，大爷踩上去稳如泰山，新手入门首选。',
      stats: { speed: 74, drift: 78, grip: 94 },
      maxSpeed: 74, accel: 1.0, grip: 1.16, driftScoreMul: 1.0,
      driftDrag: 0.95, exitBoost: 1.0, jumpBonus: 1.0, spinBonus: 1.0, airScoreMul: 1.0, aeroDragMul: 1.0, glideGravity: 1.0,
      pose: 'elder'
    },
    {
      id: 'cabbage',
      name: '趴姿大白菜',
      rider: '棉袄大哥',
      tag: '默认 · 贴地低风阻',
      trait: '特色：贴地趴姿迎风阻力 -24%，高速过弯极其贴地稳定',
      price: 0,
      desc: '直接贴地趴在巨型水灵大白菜上贴地飙车！重心极低、空气阻力小、弯道几乎不打滑。',
      stats: { speed: 80, drift: 80, grip: 90 },
      maxSpeed: 78, accel: 1.07, grip: 1.10, driftScoreMul: 1.05,
      driftDrag: 0.88, exitBoost: 1.06, jumpBonus: 0.96, spinBonus: 1.05, airScoreMul: 1.05, aeroDragMul: 0.76, glideGravity: 1.0,
      pose: 'prone'
    },
    {
      id: 'penguin',
      name: '滑肚大企鹅',
      rider: '花棉袄大妈',
      tag: '冰面超滑长漂',
      trait: '特色：肚皮漂移几乎不掉速（-55%减速），出弯涡轮弹射 +40%',
      price: 400,
      desc: '东北大花棉袄大妈脚踩圆滚滚大企鹅肚皮！冰面级丝滑侧滑，发卡弯长漂连击手感无敌。',
      stats: { speed: 81, drift: 98, grip: 84 },
      maxSpeed: 78, accel: 1.07, grip: 1.02, driftScoreMul: 1.28,
      driftDrag: 0.45, exitBoost: 1.40, jumpBonus: 1.02, spinBonus: 1.12, airScoreMul: 1.1, aeroDragMul: 1.0, glideGravity: 1.0,
      pose: 'auntie'
    },
    {
      id: 'beer',
      name: '老雪花啤酒瓶',
      rider: '军大衣大叔',
      tag: '气泡直道极速',
      trait: '特色：趴伏冲刺加速度 +35%，泡沫尾迹直道飙破 86 mph',
      price: 750,
      desc: '军大衣大叔踩上巨型翠绿“老雪花”啤酒瓶！摇晃自带气泡推力，长直道趴伏加速一骑绝尘。',
      stats: { speed: 95, drift: 76, grip: 78 },
      maxSpeed: 86, accel: 1.16, grip: 0.95, driftScoreMul: 1.12,
      driftDrag: 0.85, exitBoost: 1.15, jumpBonus: 1.05, spinBonus: 1.0, airScoreMul: 1.05, aeroDragMul: 0.95, glideGravity: 1.0,
      tuckAccel: 1.35,
      pose: 'coat'
    },
    {
      id: 'potato',
      name: '巨型烤红薯',
      rider: '背手老铁',
      tag: '空中旋转特技王',
      trait: '特色：热气浮力跳跃 +22%，空中旋转/空翻转速 +35%，空中分 ×1.4',
      price: 1100,
      desc: '热气腾腾的东北大烤红薯 + 经典背手压弯姿势！飞坡滞空超高，轻松搓出 720°/1080° 大风车！',
      stats: { speed: 84, drift: 92, grip: 88 },
      maxSpeed: 81, accel: 1.10, grip: 1.08, driftScoreMul: 1.32,
      driftDrag: 0.80, exitBoost: 1.15, jumpBonus: 1.22, spinBonus: 1.35, airScoreMul: 1.40, aeroDragMul: 1.0, glideGravity: 0.88,
      pose: 'handsback'
    },
    {
      id: 'rocket',
      name: '冲天大火箭',
      rider: '烟花大叔',
      tag: '🔥 喷火极速战神',
      trait: '特色：按 W 趴冲自带尾焰喷火加速，直线极速 90 mph，火箭技能威力 +25%！',
      price: 1350,
      desc: '把过年特大号“东北二踢脚冲天火箭”当滑板踩！趴冲尾部实时喷射烈焰，弯道惯性狂野带火花！',
      stats: { speed: 100, drift: 86, grip: 76 },
      maxSpeed: 90, accel: 1.30, grip: 0.92, driftScoreMul: 1.22,
      driftDrag: 0.72, exitBoost: 1.32, jumpBonus: 1.15, spinBonus: 1.18, airScoreMul: 1.25, aeroDragMul: 0.92, glideGravity: 0.94,
      tuckFlame: true, tuckAccel: 1.45,
      pose: 'coat'
    },
    {
      id: 'goose',
      name: '东北大白鹅',
      rider: '硬核大爷',
      tag: '拍翅滞空全能王',
      trait: '特色：跳跃自动拍翅低重力滑翔（-28%重力），速度抓地全维度拉满',
      price: 1800,
      desc: '骑上村口一霸东北大白鹅！飞坡拍翅超长滞空，兼顾顶级极速、强抓地与超高特技加分。',
      stats: { speed: 97, drift: 94, grip: 94 },
      maxSpeed: 87, accel: 1.18, grip: 1.14, driftScoreMul: 1.35,
      driftDrag: 0.65, exitBoost: 1.25, jumpBonus: 1.18, spinBonus: 1.20, airScoreMul: 1.30, aeroDragMul: 0.96, glideGravity: 0.72,
      pose: 'ride'
    }
  ];

  const SKILLS = [
    {
      id: 'none',
      name: '🎲 供销社随机盲盒大招',
      short: '随机大招',
      tag: '默认免费 · 随机大招',
      price: 0,
      desc: '默认免费装备！吃金币、漂移或高速滑行攒满能量后点击【大招】，随机释放火箭喷火、泡沫超漂、塑料袋滑翔、磁铁或大白鹅冲锋！',
      duration: 4.0
    },
    {
      id: 'rocket_flame',
      name: '🔥 冲天火箭喷火加速',
      short: '火箭喷火',
      tag: '喷火冲刺',
      price: 200,
      desc: '背挂双筒东北冲天大火箭喷射烈焰！时速暴涨 +32 mph 轻松破 110 mph，自带音爆火浪与镜头拉远！',
      duration: 3.6
    },
    {
      id: 'beer_foam',
      name: '🍺 老雪花泡沫超漂',
      short: '泡沫超漂',
      tag: '零减速漂移',
      price: 400,
      desc: '开瓶“啵！”喷洒厚实啤酒泡沫垫：5 秒内漂移完全不掉速、出弯双倍弹射、漂移得分 ×2.0！',
      duration: 5.0
    },
    {
      id: 'plastic_bag',
      name: '🛍️ 巨型塑料袋滑翔',
      short: '塑料袋滑翔',
      tag: '高空越障',
      price: 600,
      desc: '撑起巨型白色塑料袋腾空飞翔 4 秒，自由左右滑行，直接飞越迎面解放卡车与发卡急弯！',
      duration: 4.0
    },
    {
      id: 'harvest_magnet',
      name: '🍠 红薯白菜磁铁狂热',
      short: '丰收磁铁',
      tag: '吸金 ×2.5分',
      price: 750,
      desc: '6 秒内开启 6.8 米强力金币/礼盒磁铁自动吸附，全特技得分 ×2.5 且弯道抓地大幅增强！',
      duration: 6.0
    },
    {
      id: 'goose_charge',
      name: '🪿 大白鹅护体冲锋',
      short: '大白鹅冲锋',
      tag: '无敌撞飞',
      price: 1000,
      desc: '东北大白鹅护体无敌冲锋 4.2 秒！迎面大卡车、三轮车和对手统统顶飞上天，每辆爆 +300 分！',
      duration: 4.2
    }
  ];

  const LEVELS = [
    {
      id: 0,
      name: '渤海夕阳弯',
      shortName: '第1关·夕阳弯',
      diffTag: '低阳海崖',
      sceneType: 'coast',
      desc: '低阳金光海岸悬崖公路：旋转海岬灯塔、柏油冲刺带、发光滑轨与海滩飞坡！',
      lengthM: 2120,
      baseSlope: -0.092,
      trafficStep: 138,
      aiPace: 0.94,
      clearRank: 4,
      clearTime: 86,
      clearBonus: 300,
      missions: { coins: 12, score: 1600, grindOrTrick: 1 },
      vhsDate: '1995-08-17 16:',
      bgmRoot: 1.0,
      bgmStepBase: 0.121,
      sunDir: [0.68, 0.17, 0.71],
      skyZenith: [0.14, 0.28, 0.56],
      skyMid: [0.40, 0.50, 0.66],
      skyHorizon: [1.00, 0.74, 0.42],
      seaDeep: [0.08, 0.19, 0.30],
      sunTint: [1.00, 0.66, 0.24],
      sunCol: [1.32, 0.96, 0.58],
      fogCol: [0.88, 0.70, 0.50],
      ambScale: 0.64,
      grassCol: [0.80, 0.68, 0.42],
      cliffCol: [0.58, 0.46, 0.34],
      hillCol: [0.74, 0.59, 0.38]
    },
    {
      id: 1,
      name: '长白山城雪谷',
      shortName: '第2关·雪谷山城',
      diffTag: '东北雪乡',
      sceneType: 'snowtown',
      desc: '双侧雪坡松林、亮灯红砖筒子楼与冒烟烟囱、红灯笼牌坊、结冰漂移区与漫天飞雪！',
      lengthM: 2560,
      baseSlope: -0.104,
      trafficStep: 116,
      aiPace: 1.01,
      clearRank: 3,
      clearTime: 96,
      clearBonus: 500,
      missions: { coins: 15, score: 2400, grindOrTrick: 2 },
      vhsDate: '1995-12-24 15:',
      bgmRoot: 1.189,
      bgmStepBase: 0.114,
      sunDir: [0.56, 0.26, 0.78],
      skyZenith: [0.18, 0.36, 0.66],
      skyMid: [0.52, 0.68, 0.86],
      skyHorizon: [0.96, 0.86, 0.80],
      seaDeep: [0.78, 0.85, 0.92],
      sunTint: [1.0, 0.84, 0.66],
      sunCol: [1.22, 1.12, 1.02],
      fogCol: [0.80, 0.86, 0.94],
      ambScale: 0.82,
      grassCol: [0.90, 0.93, 0.97],
      cliffCol: [0.54, 0.60, 0.68],
      hillCol: [0.86, 0.90, 0.96]
    },
    {
      id: 2,
      name: '铁岭午夜霓虹高架',
      shortName: '第3关·霓虹高架',
      diffTag: '霓虹隧道',
      sceneType: 'neonviaduct',
      desc: '星夜高架狂飙：暖光路灯阵列、3座赛博霓虹拱形隧道、发光铁岭招牌与霓虹加速带！',
      lengthM: 2960,
      baseSlope: -0.114,
      trafficStep: 100,
      aiPace: 1.07,
      clearRank: 3,
      clearTime: 105,
      clearBonus: 700,
      missions: { coins: 18, score: 3400, grindOrTrick: 2 },
      vhsDate: '1995-11-19 21:',
      bgmRoot: 1.335,
      bgmStepBase: 0.106,
      sunDir: [0.46, 0.34, 0.82],
      skyZenith: [0.03, 0.05, 0.14],
      skyMid: [0.09, 0.14, 0.30],
      skyHorizon: [0.24, 0.24, 0.46],
      seaDeep: [0.04, 0.06, 0.14],
      sunTint: [0.55, 0.82, 1.0],
      sunCol: [0.78, 0.88, 1.14],
      fogCol: [0.14, 0.17, 0.30],
      ambScale: 0.52,
      grassCol: [0.22, 0.25, 0.32],
      cliffCol: [0.16, 0.18, 0.26],
      hillCol: [0.20, 0.22, 0.30]
    },
    {
      id: 3,
      name: '沈阳铁西重工大道',
      shortName: '第4关·重工大道',
      diffTag: '硬核钢厂',
      sceneType: 'industrial',
      desc: '赤红夕阳重工业高架：巨型双曲冷却塔、红色钢桁架天桥、冒烟炼钢烟囱与高压蒸汽弹射口！',
      lengthM: 3200,
      baseSlope: -0.120,
      trafficStep: 94,
      aiPace: 1.11,
      clearRank: 2,
      clearTime: 112,
      clearBonus: 950,
      missions: { coins: 20, score: 4200, grindOrTrick: 3 },
      vhsDate: '1995-10-08 17:',
      bgmRoot: 1.122,
      bgmStepBase: 0.103,
      sunDir: [0.72, 0.15, 0.68],
      skyZenith: [0.16, 0.10, 0.16],
      skyMid: [0.54, 0.24, 0.18],
      skyHorizon: [1.00, 0.56, 0.26],
      seaDeep: [0.14, 0.09, 0.08],
      sunTint: [1.00, 0.48, 0.18],
      sunCol: [1.34, 0.78, 0.42],
      fogCol: [0.62, 0.34, 0.22],
      ambScale: 0.58,
      grassCol: [0.36, 0.30, 0.26],
      cliffCol: [0.28, 0.22, 0.20],
      hillCol: [0.34, 0.26, 0.22]
    },
    {
      id: 4,
      name: '哈尔滨极光冰雪大世界',
      shortName: '第5关·冰雪大世界',
      diffTag: '终极极光',
      sceneType: 'icefestival',
      desc: '松花江畔梦幻极光夜：璀璨七彩发光冰雕城堡与宝塔、天幕流动极光、双冰轨飞跃与超级加速道！',
      lengthM: 3480,
      baseSlope: -0.126,
      trafficStep: 90,
      aiPace: 1.15,
      clearRank: 2,
      clearTime: 118,
      clearBonus: 1300,
      missions: { coins: 22, score: 5200, grindOrTrick: 3 },
      vhsDate: '1995-12-31 22:',
      bgmRoot: 1.498,
      bgmStepBase: 0.098,
      sunDir: [0.42, 0.38, 0.82],
      skyZenith: [0.02, 0.08, 0.20],
      skyMid: [0.06, 0.22, 0.38],
      skyHorizon: [0.16, 0.46, 0.62],
      seaDeep: [0.08, 0.22, 0.36],
      sunTint: [0.35, 1.00, 0.88],
      sunCol: [0.85, 1.06, 1.24],
      fogCol: [0.12, 0.26, 0.42],
      ambScale: 0.68,
      grassCol: [0.76, 0.90, 0.98],
      cliffCol: [0.38, 0.62, 0.82],
      hillCol: [0.68, 0.84, 0.96]
    }
  ];

  const SAVE_KEY = 'dongbei_downhill_1995_v4';
  let save = {
    coins: 0,
    unlockedBoards: ['slipper', 'cabbage'],
    unlockedSkills: ['none'],
    unlockedLevels: [0],
    equippedBoard: 'slipper',
    equippedSkill: 'none',
    levelBest: {},
    levelStars: {},
    ghosts: {},
    bestScore: 0,
    endlessBestScore: 0,
    endlessBestDist: 0
  };
  try {
    const raw = platform.loadStorage(SAVE_KEY) || platform.loadStorage('dongbei_downhill_1995_v3');
    if (raw) {
      const parsed = JSON.parse(raw);
      save = Object.assign(save, parsed);
      const skillMap = { beer_nitro: 'beer_foam', harvest_fever: 'harvest_magnet' };
      if (skillMap[save.equippedSkill]) save.equippedSkill = skillMap[save.equippedSkill];
      if (Array.isArray(save.unlockedSkills)) {
        save.unlockedSkills = [...new Set(save.unlockedSkills.map(s => skillMap[s] || s))];
      }
      if (!Array.isArray(save.unlockedLevels) || !save.unlockedLevels.length) save.unlockedLevels = [0];
      if (!save.levelBest) save.levelBest = {};
      if (!save.levelStars) save.levelStars = {};
      if (!save.ghosts) save.ghosts = {};
    }
  } catch (e) {}
  function persistSave() {
    platform.saveStorage(SAVE_KEY, JSON.stringify(save));
  }

  /* ============================================================
     2. WEB AUDIO PROCEDURAL SOUND & 4-SECTION EVOLVING 90s BGM
  ============================================================ */
  const Sound = (() => {
    let ctx = null, master = null, windGain = null, windFilter = null;
    let driftGain = null, driftFilter = null, noiseBuf = null;
    let enabled = true, bgmStep = 0, bgmTimer = 0;

    function init() {
      try {
        if (ctx) {
          if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
          return;
        }
        ctx = platform.createAudioContext();
        if (!ctx) return;
        master = ctx.createGain();
        master.gain.value = enabled ? 0.56 : 0;
        master.connect(ctx.destination);

        const len = (ctx.sampleRate || 44100) * 2;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

        const windSrc = ctx.createBufferSource();
        windSrc.buffer = noiseBuf; windSrc.loop = true;
        windFilter = ctx.createBiquadFilter();
        windFilter.type = 'bandpass'; windFilter.frequency.value = 320; windFilter.Q.value = 0.8;
        windGain = ctx.createGain(); windGain.gain.value = 0;
        windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
        windSrc.start();

        const driftSrc = ctx.createBufferSource();
        driftSrc.buffer = noiseBuf; driftSrc.loop = true;
        driftFilter = ctx.createBiquadFilter();
        driftFilter.type = 'bandpass'; driftFilter.frequency.value = 1500; driftFilter.Q.value = 3.2;
        driftGain = ctx.createGain(); driftGain.gain.value = 0;
        driftSrc.connect(driftFilter); driftFilter.connect(driftGain); driftGain.connect(master);
        driftSrc.start();
      } catch (e) {
        ctx = null;
      }
    }

    function setEnabled(v) {
      enabled = v;
      if (master && ctx) master.gain.setTargetAtTime(enabled ? 0.56 : 0, ctx.currentTime, 0.04);
    }

    function resetBGM() { bgmStep = 0; bgmTimer = 0; }

    function updateContinuous(speedMph, drifting, airborne, active) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      if (!active) {
        windGain.gain.setTargetAtTime(0, t, 0.08);
        driftGain.gain.setTargetAtTime(0, t, 0.08);
        return;
      }
      const spdNorm = Math.min(1, Math.max(0, speedMph / 88));
      windFilter.frequency.setTargetAtTime(220 + spdNorm * 950 + (airborne ? 320 : 0), t, 0.06);
      windGain.gain.setTargetAtTime(0.03 + spdNorm * spdNorm * 0.22, t, 0.06);

      const dVol = (drifting && !airborne && speedMph > 18) ? Math.min(0.22, 0.07 + spdNorm * 0.15) : 0;
      driftFilter.frequency.setTargetAtTime(1150 + spdNorm * 1100, t, 0.05);
      driftGain.gain.setTargetAtTime(dVol, t, 0.04);
    }

    function playNote(type, freq, dur, vol, filterFreq, startTime) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, startTime);
      g.gain.setValueAtTime(vol, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
      if (filterFreq) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.setValueAtTime(filterFreq, startTime);
        o.connect(f); f.connect(g);
      } else {
        o.connect(g);
      }
      g.connect(master);
      o.start(startTime); o.stop(startTime + dur + 0.02);
    }

    function playSnare(startTime, vol = 0.09) {
      if (!noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass'; f.frequency.setValueAtTime(1200, startTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.09);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(startTime); src.stop(startTime + 0.1);
    }

    // 4-Section Dynamic 90s Retro Disco / Eurobeat Soundtrack!
    // Section 0 (bars 0-3): Intro Pulse | Section 1 (bars 4-7): 90s Synth Hook
    // Section 2 (bars 8-11): Full Chorus + Chords + Arp | Section 3 (bars 12-15): Funky Breakdown + Build-up
    function tickBGM(dt, playing, speedMph, levelIdx = 0, skillActive = false) {
      if (!ctx || !enabled || !playing) return;
      const lvl = LEVELS[levelIdx] || LEVELS[0];
      const stepDur = Math.max(0.088, lvl.bgmStepBase - (speedMph / 100) * 0.014 - (skillActive ? 0.008 : 0));
      bgmTimer += dt;
      if (bgmTimer < stepDur) return;
      bgmTimer -= stepDur;

      const t = ctx.currentTime;
      const idx = bgmStep++;
      const step = idx % 16;          // 16th note within bar
      const bar  = Math.floor(idx / 16) % 16; // 16-bar cycle (4 sections × 4 bars)
      const section = Math.floor(bar / 4);    // 0: Intro, 1: Verse Hook, 2: Chorus, 3: Break/Build
      const chordBar = bar % 4;
      const rootMul = lvl.bgmRoot;

      // 4-bar chord progressions that change between sections!
      const progRoots = (section === 2)
        ? [110.0, 146.83, 196.0, 164.81]  // Chorus: Am -> Dm -> G -> E
        : [110.0, 87.31,  98.0,  82.41];  // Verse:  Am -> F  -> G -> Em
      const bassRoot = progRoots[chordBar] * rootMul;

      // 1. Kick drum (drops out briefly in first 2 bars of breakdown for contrast!)
      const kickOn = section === 3
        ? (bar === 15 ? (step % 2 === 0) : (step === 0 || step === 10))
        : (step % 4 === 0);
      if (kickOn) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(section === 2 ? 0.26 : 0.21, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.14);
      }

      // 2. Crisp snare on beats 2 & 4 (plus build-up snare roll on bar 15!)
      if (section === 3 && bar === 15 && step >= 8) {
        playSnare(t, 0.06 + (step - 8) * 0.012);
      } else if (step === 4 || step === 12) {
        playSnare(t, section === 2 ? 0.11 : 0.08);
      } else if (step % 2 === 1 && (section >= 1 || speedMph > 55)) {
        // Offbeat disco hi-hat shimmer
        playSnare(t, 0.025);
      }

      // 3. Funky Octave Bassline (varies by section!)
      const bassPat = section === 2
        ? [1, 2, 1, 2, 1, 2, 1.5, 2, 1, 2, 1, 2, 1.33, 1.5, 1.78, 2]
        : [1, 0, 1, 1.5, 2, 0, 1.5, 1, 1, 0, 1, 1.2, 1.5, 0, 1.78, 1.5];
      const bMul = bassPat[step];
      if (bMul > 0) {
        playNote('sawtooth', bassRoot * bMul, stepDur * 0.85, 0.075, section === 2 ? 950 : 620, t);
      }

      // 4. Catchy 90s Arcade Synth Lead Melody (Sections 1 & 2, plus variation in Section 3!)
      const melA = [440, 0, 523.25, 0, 587.33, 659.25, 0, 523.25, 440, 0, 392, 440, 523.25, 0, 587.33, 0];
      const melB = [659.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 587.33, 659.25, 783.99, 880, 0, 783.99, 659.25, 587.33, 523.25];
      const melC = [523.25, 0, 0, 659.25, 0, 587.33, 0, 0, 440, 0, 523.25, 0, 659.25, 783.99, 880, 0];
      let leadFreq = 0;
      if (section === 1) leadFreq = melA[step] * (chordBar === 3 ? 0.89 : 1.0);
      else if (section === 2) leadFreq = melB[step] * (chordBar === 1 ? 1.122 : 1.0);
      else if (section === 3 && bar >= 13) leadFreq = melC[step];
      if (leadFreq > 0) {
        playNote(section === 2 ? 'square' : 'triangle', leadFreq * rootMul, stepDur * 1.45, section === 2 ? 0.048 : 0.065, 2200, t);
      }

      // 5. Warm Retro Pad Chords on downbeats in Chorus + High-Speed/Skill Sparkle Arp!
      if (section === 2 && (step === 0 || step === 8)) {
        [2, 2.38, 3].forEach(r => playNote('triangle', bassRoot * r, stepDur * 3.5, 0.032, 1400, t));
      }
      if ((skillActive || speedMph > 68) && step % 2 === 0) {
        const arp = [4, 4.76, 6, 8][(step / 2) % 4];
        playNote('sine', bassRoot * arp, stepDur * 0.8, 0.032, 3200, t);
      }
    }

    function playCoin(streak = 1) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const pitch = 1 + Math.min(10, streak - 1) * 0.055;
      playNote('sine', 987.77 * pitch, 0.09, 0.16, null, t);
      playNote('sine', 1318.51 * pitch, 0.16, 0.15, null, t + 0.045);
    }

    function playGiftBox() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        playNote('triangle', f, 0.15, 0.16, 3000, t + i * 0.048);
      });
    }

    function playHorn() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [310, 392].forEach(f => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
        o.frequency.linearRampToValueAtTime(f * 0.94, t + 0.28);
        g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.31);
      });
    }

    function playBeerPop() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(980, t + 0.08);
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.15);
    }

    function playGooseHonk() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [0, 0.17].forEach(off => {
        const o = ctx.createOscillator(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(440, t + off);
        o.frequency.linearRampToValueAtTime(560, t + off + 0.05);
        o.frequency.linearRampToValueAtTime(360, t + off + 0.13);
        f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 3;
        g.gain.setValueAtTime(0.26, t + off);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.14);
        o.connect(f); f.connect(g); g.connect(master);
        o.start(t + off); o.stop(t + off + 0.15);
      });
    }

    function playBagWhoosh() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(620, t + 0.32);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.38);
    }

    function playScoreChime(pitch = 1) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [523.25 * pitch, 659.25 * pitch].forEach((f, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t + i * 0.055);
        g.gain.setValueAtTime(0.14, t + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.18);
        o.connect(g); g.connect(master); o.start(t + i * 0.055); o.stop(t + i * 0.055 + 0.2);
      });
    }

    function playCrash() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.35);
      g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4);
    }

    function playCountdown(final = false) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(final ? 880 : 440, t);
      g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + (final ? 0.32 : 0.16));
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
    }

    function playRocketRoar() {
      if (!ctx || !enabled || !noiseBuf) return;
      const t = ctx.currentTime;
      // Ignition boom + sustained filtered jet noise
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.45);
      og.gain.setValueAtTime(0.32, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.52);

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.setValueAtTime(520, t);
      f.frequency.exponentialRampToValueAtTime(1350, t + 0.4);
      f.frequency.exponentialRampToValueAtTime(420, t + 2.4);
      f.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.02, t);
      g.gain.linearRampToValueAtTime(0.26, t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t); src.stop(t + 2.65);
    }

    function playJump(superLaunch = false) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(superLaunch ? 240 : 190, t);
      o.frequency.exponentialRampToValueAtTime(superLaunch ? 760 : 510, t + (superLaunch ? 0.24 : 0.16));
      g.gain.setValueAtTime(superLaunch ? 0.24 : 0.17, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (superLaunch ? 0.26 : 0.18));
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.28);
      if (superLaunch) playNote('sine', 880, 0.22, 0.12, null, t + 0.08);
    }

    function playTrickLand(tier = 1) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const notes = tier >= 2 ? [523.25, 659.25, 783.99, 1046.5] : [440, 587.33, 880];
      notes.forEach((f, i) => playNote('triangle', f, 0.16, 0.15, 2800, t + i * 0.045));
    }

    function playFinish() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t + i * 0.09);
        g.gain.setValueAtTime(0.18, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.4);
        o.connect(g); g.connect(master); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.42);
      });
    }

    function playBoostPad() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(260, t);
      o.frequency.exponentialRampToValueAtTime(980, t + 0.28);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 0.32);
    }

    function playStumble() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(145, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.22);
      playSnare(t, 0.14);
    }

    function playIceSlide() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [1174.66, 1567.98].forEach((f, i) => playNote('sine', f, 0.18, 0.06, 3600, t + i * 0.05));
    }

    function playRouletteTick(step = 0) {
      if (!ctx || !enabled) return;
      playNote('square', 460 + step * 75, 0.045, 0.06, 2200, ctx.currentTime);
    }

    function playGrindSpark() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      playNote('sawtooth', 920 + Math.random() * 680, 0.055, 0.045, 3800, t);
      playSnare(t, 0.045);
    }

    function playCheckpoint() {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      [587.33, 880, 1174.66].forEach((f, i) => playNote('triangle', f, 0.22, 0.14, 3400, t + i * 0.06));
    }

    function playSteamLaunch() {
      if (!ctx || !enabled || !noiseBuf) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass';
      f.frequency.setValueAtTime(650, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.36);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + 0.44);
      playNote('triangle', 220, 0.26, 0.12, 1200, t);
    }

    function setPaused(paused) {
      if (!ctx) return;
      if (paused) {
        updateContinuous(0, false, false, false);
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } else if (enabled && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    }

    return {
      init, setEnabled, setPaused, isEnabled: () => enabled, resetBGM,
      updateContinuous, tickBGM, playCoin, playGiftBox, playHorn, playBeerPop,
      playGooseHonk, playBagWhoosh, playScoreChime, playCrash, playCountdown,
      playRocketRoar, playJump, playTrickLand, playFinish,
      playBoostPad, playStumble, playIceSlide, playRouletteTick,
      playGrindSpark, playCheckpoint, playSteamLaunch
    };
  })();

  /* ============================================================
     3. COMPACT 3D MATH & MATRIX LIBRARY
  ============================================================ */
  const M4 = {
    create() { const m = new Float32Array(16); m[0]=m[5]=m[10]=m[15]=1; return m; },
    identity(m) {
      m.fill(0); m[0]=m[5]=m[10]=m[15]=1; return m;
    },
    perspective(out, fovy, aspect, near, far) {
      const f = 1.0 / Math.tan(fovy / 2), nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect; out[5] = f;
      out[10] = (far + near) * nf; out[11] = -1;
      out[14] = (2 * far * near) * nf;
      return out;
    },
    lookAt(out, eye, center, up) {
      let zx = eye[0]-center[0], zy = eye[1]-center[1], zz = eye[2]-center[2];
      let len = Math.hypot(zx, zy, zz) || 1; zx/=len; zy/=len; zz/=len;
      let xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx;
      len = Math.hypot(xx, xy, xz) || 1; xx/=len; xy/=len; xz/=len;
      const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
      out[0]=xx; out[1]=yx; out[2]=zx; out[3]=0;
      out[4]=xy; out[5]=yy; out[6]=zy; out[7]=0;
      out[8]=xz; out[9]=yz; out[10]=zz; out[11]=0;
      out[12]=-(xx*eye[0]+xy*eye[1]+xz*eye[2]);
      out[13]=-(yx*eye[0]+yy*eye[1]+yz*eye[2]);
      out[14]=-(zx*eye[0]+zy*eye[1]+zz*eye[2]);
      out[15]=1;
      return out;
    },
    mul(out, a, b) {
      const a00=a[0],a01=a[1],a02=a[2],a03=a[3],a10=a[4],a11=a[5],a12=a[6],a13=a[7],
            a20=a[8],a21=a[9],a22=a[10],a23=a[11],a30=a[12],a31=a[13],a32=a[14],a33=a[15];
      for (let i = 0; i < 4; i++) {
        const b0=b[i*4], b1=b[i*4+1], b2=b[i*4+2], b3=b[i*4+3];
        out[i*4]   = b0*a00 + b1*a10 + b2*a20 + b3*a30;
        out[i*4+1] = b0*a01 + b1*a11 + b2*a21 + b3*a31;
        out[i*4+2] = b0*a02 + b1*a12 + b2*a22 + b3*a32;
        out[i*4+3] = b0*a03 + b1*a13 + b2*a23 + b3*a33;
      }
      return out;
    },
    compose(out, pos, yaw, pitch, roll, scale) {
      const cy=Math.cos(yaw), sy=Math.sin(yaw);
      const cp=Math.cos(pitch), sp=Math.sin(pitch);
      const cr=Math.cos(roll), sr=Math.sin(roll);
      const sx=scale[0], sy2=scale[1], sz=scale[2];
      // R = Ry(yaw) * Rx(pitch) * Rz(roll)
      const r00 = cy*cr + sy*sp*sr, r01 = -cy*sr + sy*sp*cr, r02 = sy*cp;
      const r10 = cp*sr,            r11 = cp*cr,             r12 = -sp;
      const r20 = -sy*cr + cy*sp*sr,r21 = sy*sr + cy*sp*cr,  r22 = cy*cp;
      out[0]=r00*sx; out[1]=r10*sx; out[2]=r20*sx; out[3]=0;
      out[4]=r01*sy2;out[5]=r11*sy2;out[6]=r21*sy2;out[7]=0;
      out[8]=r02*sz; out[9]=r12*sz; out[10]=r22*sz;out[11]=0;
      out[12]=pos[0];out[13]=pos[1];out[14]=pos[2];out[15]=1;
      return out;
    }
  };

  /* ============================================================
     4. ZERO-DEPENDENCY WEBGL 3D RENDERER & GOLDEN HOUR SHADERS
  ============================================================ */
  // WebGL context is provided by WeChat primary canvas in initWorld(platform, canvas, gl)

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(sh));
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }
  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  // --- Shader 1: Cinematic Low-Sun Sky + Layered Mountain Ridges / Alpine Peaks / Neon City Skyline ---
  const skyProg = createProgram(`
    attribute vec2 aPos;
    varying vec2 vNDC;
    void main() {
      vNDC = aPos;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `, `
    precision mediump float;
    varying vec2 vNDC;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    uniform vec3 uCamFwd;
    uniform float uTanHalfFov;
    uniform float uAspect;
    uniform vec3 uSunDir;
    uniform float uTime;
    uniform vec3 uSkyZenith;
    uniform vec3 uSkyMid;
    uniform vec3 uSkyHorizon;
    uniform vec3 uSeaDeep;
    uniform vec3 uSunTint;
    uniform float uLevelMode; // 0 = Coast Sunset, 1 = Changbai Snow Peaks, 2 = Midnight Neon City

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                 mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
    }
    float ridge1D(float x, float freq, float seed) {
      float n = noise(vec2(x * freq + seed, seed * 0.7)) * 0.62
              + noise(vec2(x * freq * 2.25 + seed * 1.9, seed)) * 0.28
              + noise(vec2(x * freq * 5.1 + seed * 3.3, seed * 2.1)) * 0.10;
      return n;
    }
    vec3 aces(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec3 rd = normalize(uCamFwd + uCamRight * (vNDC.x * uAspect * uTanHalfFov) + uCamUp * (vNDC.y * uTanHalfFov));
      vec3 sunDir = normalize(uSunDir);
      float sunDot = max(dot(rd, sunDir), 0.0);
      float az = atan(rd.x, rd.z);

      float h = clamp(rd.y, 0.0, 1.0);
      vec3 sky = mix(uSkyHorizon, uSkyMid, pow(h, 0.40));
      sky = mix(sky, uSkyZenith, pow(h, 1.12));

      // Warm Low-Sun atmospheric scattering + subtle anamorphic glare streak
      sky += uSunTint * pow(sunDot, 4.0) * 0.68;
      sky += mix(uSunTint, vec3(1.0, 0.96, 0.88), 0.55) * pow(sunDot, 36.0) * 1.15;
      sky += vec3(1.0, 0.98, 0.92) * smoothstep(0.9980, 0.9994, sunDot) * 2.6;
      float hStreak = exp(-abs(rd.y - sunDir.y) * 28.0) * pow(sunDot, 10.0);
      sky += uSunTint * hStreak * 0.36;

      // Crisp twinkling pinpoint stars in night worlds (Level 2 Neon & Level 4 Ice Festival)
      if ((uLevelMode > 1.5 && uLevelMode < 2.5 || uLevelMode > 3.5) && rd.y > 0.04) {
        vec2 sUV = vec2(az * 72.0, rd.y * 135.0);
        vec2 sId = floor(sUV);
        vec2 sF  = fract(sUV) - 0.5;
        float st = hash(sId);
        if (st > 0.962) {
          float dotMask = smoothstep(0.18, 0.03, length(sF));
          float tw = 0.65 + 0.35 * sin(uTime * 3.5 + st * 90.0);
          sky += vec3(0.88, 0.95, 1.0) * dotMask * tw * smoothstep(0.04, 0.22, rd.y) * 1.25;
        }
      }

      // Shimmering Animated Aurora Borealis Ribbons in Level 4 (Harbin Ice Festival)!
      if (uLevelMode > 3.5 && rd.y > 0.06) {
        float wA = sin(az * 3.2 + uTime * 0.45 + sin(az * 6.5 - uTime * 0.3) * 0.6);
        float band1 = exp(-pow((rd.y - (0.28 + wA * 0.08)) * 9.5, 2.0));
        float band2 = exp(-pow((rd.y - (0.40 - wA * 0.06)) * 12.0, 2.0));
        float rays = 0.55 + 0.45 * sin(az * 24.0 + uTime * 1.4 + rd.y * 16.0);
        vec3 aurCol = mix(vec3(0.12, 1.0, 0.66), vec3(0.28, 0.72, 1.0), 0.5 + 0.5 * sin(az * 2.0 + uTime * 0.6));
        vec3 aurMag = vec3(0.86, 0.30, 1.0);
        sky += (aurCol * band1 * 0.95 + aurMag * band2 * 0.55) * rays * smoothstep(0.06, 0.18, rd.y);
      }

      // Soft sunlit clouds (or wispy winter/night/smog clouds)
      if (rd.y > 0.02) {
        vec2 cuv = rd.xz / (rd.y + 0.16) * 1.35 + vec2(uTime * 0.012, 0.0);
        float c = noise(cuv) * 0.55 + noise(cuv * 2.4 + 4.1) * 0.30 + noise(cuv * 5.2 + 1.7) * 0.15;
        float cloudMask = smoothstep(0.50, 0.80, c) * smoothstep(0.02, 0.22, rd.y);
        vec3 cloudLit = mix(uSkyMid * 1.15, mix(uSkyHorizon, vec3(1.0, 0.93, 0.80), 0.35), pow(sunDot, 1.35));
        float cloudAmt = (uLevelMode > 1.5 && uLevelMode < 2.5 || uLevelMode > 3.5) ? 0.28 : 0.66;
        sky = mix(sky, cloudLit, cloudMask * cloudAmt);
      }

      // --- MULTI-LAYERED DISTANT HORIZON SILHOUETTES FOR ALL 5 WORLDS ---
      if (uLevelMode < 0.5) {
        // Level 0: Low-Sun layered distant coastal mountain ranges + shimmering ocean below!
        if (rd.y < 0.0) {
          float t = -1.0 / min(rd.y, -0.008);
          vec2 wuv = rd.xz * t * 0.26;
          float w1 = sin(wuv.x * 3.2 + uTime * 2.1 + noise(wuv * 0.55) * 4.0);
          float w2 = cos(wuv.y * 2.5 - uTime * 1.6);
          float wave = (w1 + w2) * 0.5;
          vec3 farSea = mix(uSeaDeep, uSkyHorizon, 0.62);
          float fresnel = exp(rd.y * 8.5);
          vec3 sea = mix(uSeaDeep, farSea, fresnel * 0.86);
          vec3 refDir = reflect(rd, normalize(vec3(wave * 0.06, 1.0, wave * 0.06)));
          float spec = pow(max(dot(refDir, sunDir), 0.0), 46.0);
          float broadSpec = pow(max(dot(refDir, sunDir), 0.0), 6.5);
          sea += uSunTint * broadSpec * 0.58;
          sea += vec3(1.0, 0.95, 0.80) * spec * 1.95;
          sky = mix(sea, uSkyHorizon, smoothstep(-0.032, 0.0, rd.y));
        }
        float m1 = 0.015 + ridge1D(az, 1.4, 2.1) * 0.125;
        float m2 = -0.005 + ridge1D(az, 2.2, 7.4) * 0.092;
        float m3 = -0.020 + ridge1D(az, 3.6, 13.7) * 0.062;
        float landMask = smoothstep(-0.2, 0.9, sin(az * 0.85 + 0.5) * 0.5 + 0.65);
        m1 *= landMask; m2 *= landMask; m3 *= landMask;
        if (rd.y > -0.01 && rd.y < m1) {
          vec3 farMtn = mix(vec3(0.32, 0.38, 0.52), uSkyHorizon * 0.95, 0.60 + pow(sunDot, 2.0) * 0.25);
          sky = mix(sky, farMtn, smoothstep(m1, m1 - 0.008, rd.y));
        }
        if (rd.y > -0.015 && rd.y < m2) {
          vec3 midMtn = mix(vec3(0.28, 0.29, 0.34), uSkyHorizon * 0.86, 0.42 + pow(sunDot, 2.2) * 0.25);
          sky = mix(sky, midMtn, smoothstep(m2, m2 - 0.007, rd.y));
        }
        if (rd.y > -0.02 && rd.y < m3) {
          vec3 nearMtn = mix(vec3(0.26, 0.22, 0.18), vec3(0.76, 0.56, 0.34), 0.38 + pow(sunDot, 3.0) * 0.3);
          sky = mix(sky, nearMtn, smoothstep(m3, m3 - 0.006, rd.y));
        }
      } else if (uLevelMode < 1.5) {
        // Level 1: Changbai Snow Valley
        if (rd.y < 0.0) {
          float g = smoothstep(-0.35, 0.0, rd.y);
          sky = mix(vec3(0.62, 0.70, 0.82), uSkyHorizon * 0.98, g * 0.85);
        }
        float p1 = 0.03 + pow(ridge1D(az, 1.9, 5.2), 1.35) * 0.22;
        float p2 = 0.005 + pow(ridge1D(az, 3.1, 11.8), 1.25) * 0.135;
        if (rd.y > -0.04 && rd.y < p1) {
          float snowCap = smoothstep(p1 * 0.45, p1 * 0.88, rd.y);
          vec3 alpineRock = mix(vec3(0.36, 0.46, 0.62), vec3(0.95, 0.96, 1.0), snowCap);
          alpineRock = mix(alpineRock, uSkyHorizon, 0.32);
          sky = mix(sky, alpineRock, smoothstep(p1, p1 - 0.006, rd.y));
        }
        if (rd.y > -0.05 && rd.y < p2) {
          float snowCap2 = smoothstep(p2 * 0.35, p2 * 0.78, rd.y);
          vec3 pineRidge = mix(vec3(0.18, 0.28, 0.36), vec3(0.88, 0.92, 0.98), snowCap2 * 0.78);
          sky = mix(sky, pineRidge, smoothstep(p2, p2 - 0.005, rd.y));
        }
      } else if (uLevelMode < 2.5) {
        // Level 2: Tieling Midnight Neon Viaduct
        if (rd.y < 0.0) {
          sky = mix(vec3(0.03, 0.04, 0.09), vec3(0.14, 0.14, 0.28), exp(rd.y * 7.0));
        }
        float blockId = floor(az * 24.0);
        float bH = 0.015 + hash(vec2(blockId, 3.1)) * 0.075;
        float bMask = step(0.15, hash(vec2(blockId, 9.7)));
        bH *= bMask;
        if (rd.y > -0.02 && rd.y < bH) {
          vec3 bCol = vec3(0.06, 0.08, 0.16);
          vec2 win = fract(vec2(az * 144.0, rd.y * 220.0));
          float lit = step(0.35, win.x) * step(0.42, win.y) * step(0.58, hash(floor(vec2(az * 144.0, rd.y * 220.0))));
          vec3 winCol = mix(vec3(1.0, 0.78, 0.32), vec3(0.25, 0.92, 1.0), step(0.65, hash(vec2(blockId, 1.2))));
          bCol += winCol * lit * 0.85;
          if (rd.y > bH - 0.004) bCol += vec3(1.0, 0.22, 0.65) * 0.8;
          sky = mix(bCol, uSkyHorizon, 0.24);
        }
      } else if (uLevelMode < 3.5) {
        // Level 3: Shenyang Industrial Dusk Steelworks Skyline
        if (rd.y < 0.0) {
          sky = mix(vec3(0.14, 0.09, 0.08), uSkyHorizon * 0.68, exp(rd.y * 6.5));
        }
        float fId = floor(az * 18.0);
        float fFrac = fract(az * 18.0);
        float fH = 0.022 + hash(vec2(fId, 5.2)) * 0.068;
        // Tall smokestack silhouettes protruding above factory roofs
        float stack = step(0.42, fFrac) * step(fFrac, 0.56) * step(0.45, hash(vec2(fId, 8.8)));
        float topH = fH + stack * 0.065;
        if (rd.y > -0.02 && rd.y < topH) {
          vec3 indCol = mix(vec3(0.16, 0.10, 0.09), uSkyHorizon * 0.72, 0.32 + pow(sunDot, 2.0) * 0.35);
          // Glowing blast-furnace orange furnace lights
          float glow = step(0.75, hash(vec2(fId, floor(rd.y * 120.0)))) * step(rd.y, fH * 0.75);
          indCol += vec3(1.0, 0.52, 0.12) * glow * 0.55;
          sky = mix(sky, indCol, smoothstep(topH, topH - 0.004, rd.y));
        }
      } else {
        // Level 4: Harbin Songhua River Ice Festival — Frozen river sheen + glowing distant Ice Castles!
        if (rd.y < 0.0) {
          float g = exp(rd.y * 8.0);
          vec3 frozenRiver = mix(vec3(0.06, 0.18, 0.30), vec3(0.24, 0.66, 0.82), g * 0.75);
          sky = frozenRiver;
        }
        float cId = floor(az * 20.0);
        float cF  = fract(az * 20.0);
        float spire = (1.0 - abs(cF - 0.5) * 2.0) * (0.04 + hash(vec2(cId, 2.3)) * 0.08);
        if (rd.y > -0.02 && rd.y < spire) {
          vec3 iceGlow = mix(vec3(0.20, 0.86, 1.0), vec3(1.0, 0.42, 0.82), step(0.55, hash(vec2(cId, 4.1))));
          iceGlow = mix(iceGlow, vec3(1.0, 0.85, 0.35), step(0.80, hash(vec2(cId, 7.3))));
          sky = mix(sky, iceGlow * (0.55 + rd.y * 4.5), 0.78);
        }
      }

      sky = aces(sky);
      gl_FragColor = vec4(sky, 1.0);
    }
  `);

  const skyLoc = {
    aPos:        gl.getAttribLocation(skyProg, 'aPos'),
    uCamRight:   gl.getUniformLocation(skyProg, 'uCamRight'),
    uCamUp:      gl.getUniformLocation(skyProg, 'uCamUp'),
    uCamFwd:     gl.getUniformLocation(skyProg, 'uCamFwd'),
    uTanHalfFov: gl.getUniformLocation(skyProg, 'uTanHalfFov'),
    uAspect:     gl.getUniformLocation(skyProg, 'uAspect'),
    uSunDir:     gl.getUniformLocation(skyProg, 'uSunDir'),
    uTime:       gl.getUniformLocation(skyProg, 'uTime'),
    uSkyZenith:  gl.getUniformLocation(skyProg, 'uSkyZenith'),
    uSkyMid:     gl.getUniformLocation(skyProg, 'uSkyMid'),
    uSkyHorizon: gl.getUniformLocation(skyProg, 'uSkyHorizon'),
    uSeaDeep:    gl.getUniformLocation(skyProg, 'uSeaDeep'),
    uSunTint:    gl.getUniformLocation(skyProg, 'uSunTint'),
    uLevelMode:  gl.getUniformLocation(skyProg, 'uLevelMode')
  };

  let glContextLost = false;

  const skyQuadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, skyQuadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

  // --- Shader 2: Filmic Lit 3D Geometry with Low-Sun Grazing Sheen, Emissive Glow & ACES Tone Mapping ---
  const mainProg = createProgram(`
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec3 aColor;
    attribute vec2 aUV;

    uniform mat4 uMVP;
    uniform mat4 uModel;

    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying vec2 vUV;

    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize((uModel * vec4(aNormal, 0.0)).xyz);
      vColor = aColor;
      vUV = aUV;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying vec2 vUV;

    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform sampler2D uTex;
    uniform float uUseTex;
    uniform float uSpec;
    uniform float uAlpha;
    uniform vec3 uTint;
    uniform vec3 uFogCol;
    uniform vec3 uSunCol;
    uniform float uAmbScale;
    uniform float uEmissive;
    uniform float uRoadSheen;

    vec3 aces(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec3 N = normalize(vNormal);
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);

      vec3 baseCol = vColor * uTint;
      float alphaOut = uAlpha;
      if (uUseTex > 0.5) {
        vec4 texCol = texture2D(uTex, vUV);
        baseCol *= texCol.rgb;
        alphaOut *= texCol.a;
      }
      if (alphaOut < 0.015) discard;

      vec3 col;
      if (uEmissive > 0.5) {
        // Self-illuminated neon, flames, lanterns, streetlamps
        col = baseCol * (1.0 + uEmissive * 0.55);
      } else {
        float ndl = max(dot(N, L), 0.0);
        // Subtle warm bounce from road/earth + cool slate sky fill (cinematic shadow contrast!)
        float hemi = N.y * 0.5 + 0.5;
        vec3 amb = mix(vec3(0.24, 0.19, 0.17), vec3(0.38, 0.48, 0.66), hemi) * uAmbScale;
        // Soft wrap diffuse on steep sunlit cliffs
        float wrap = max(0.0, (dot(N, L) + 0.22) / 1.22);
        col = baseCol * (amb + uSunCol * (ndl * 0.86 + wrap * 0.24));

        // Crisp Blinn-Phong specular
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 34.0) * uSpec;
        col += mix(uSunCol, vec3(1.0), 0.35) * spec;

        // Grazing-angle warm low-sun Fresnel sheen on sunlit asphalt (signature photo-1.png look!)
        if (uRoadSheen > 0.05) {
          float fres = pow(1.0 - max(dot(N, V), 0.0), 3.4);
          float sunAlign = pow(max(dot(-V, L) * 0.5 + 0.5, 0.0), 1.8);
          col += uSunCol * fres * sunAlign * uRoadSheen * 0.62;
        }

        // Golden backlight rim light on riders & cliffs
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2) * max(dot(V, -L) * 0.55 + 0.45, 0.18);
        col += uSunCol * rim * 0.30;
      }

      // Aerial perspective distance haze + warm sun-scatter into horizon fog
      float dist = length(uCamPos - vWorldPos);
      float fog = 1.0 - exp(-pow(dist * 0.0026, 1.48));
      float sunHaze = pow(max(dot(-V, L), 0.0), 4.0) * 0.22;
      vec3 fogColor = uFogCol + uSunCol * sunHaze * (1.0 - uEmissive * 0.6);
      col = mix(col, fogColor, clamp(fog, 0.0, 0.90));

      col = aces(col);
      gl_FragColor = vec4(col, alphaOut);
    }
  `);

  const loc = {
    aPos: gl.getAttribLocation(mainProg, 'aPos'),
    aNormal: gl.getAttribLocation(mainProg, 'aNormal'),
    aColor: gl.getAttribLocation(mainProg, 'aColor'),
    aUV: gl.getAttribLocation(mainProg, 'aUV'),
    uMVP: gl.getUniformLocation(mainProg, 'uMVP'),
    uModel: gl.getUniformLocation(mainProg, 'uModel'),
    uSunDir: gl.getUniformLocation(mainProg, 'uSunDir'),
    uCamPos: gl.getUniformLocation(mainProg, 'uCamPos'),
    uTex: gl.getUniformLocation(mainProg, 'uTex'),
    uUseTex: gl.getUniformLocation(mainProg, 'uUseTex'),
    uSpec: gl.getUniformLocation(mainProg, 'uSpec'),
    uAlpha: gl.getUniformLocation(mainProg, 'uAlpha'),
    uTint: gl.getUniformLocation(mainProg, 'uTint'),
    uFogCol: gl.getUniformLocation(mainProg, 'uFogCol'),
    uSunCol: gl.getUniformLocation(mainProg, 'uSunCol'),
    uAmbScale: gl.getUniformLocation(mainProg, 'uAmbScale'),
    uEmissive: gl.getUniformLocation(mainProg, 'uEmissive'),
    uRoadSheen: gl.getUniformLocation(mainProg, 'uRoadSheen')
  };

  /* ============================================================
     5. PROCEDURAL TEXTURES (PHOTO-1 TAR-CRACKED ASPHALT, SNOW, NEON, ROCKET, SHADOW)
  ============================================================ */
  function makeTexture(width, height, drawFn, repeat = true) {
    const c = platform.createOffscreenCanvas(width, height);
    drawFn(c.getContext('2d'), width, height);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  const TEX = {
    // Level 0: Sunlit Weathered Coastal Asphalt with sinuous dark tar-sealed cracks (photo-1.png!)
    asphalt: makeTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#4c4640';
      g.fillRect(0, 0, w, h);
      // Warm sunlit aggregate speckle & patchy resurfacing bands
      for (let i = 0; i < 8200; i++) {
        const v = 54 + Math.floor(Math.random() * 44);
        g.fillStyle = `rgb(${v+4},${v},${v-4})`;
        g.fillRect(Math.random()*w, Math.random()*h, 1.5 + Math.random()*3, 2 + Math.random()*4);
      }
      // Subtle warm dusty tire tracks + sun-baked center sheen
      const trk = g.createLinearGradient(0, 0, w, 0);
      trk.addColorStop(0.0, 'rgba(130,104,74,0.34)');
      trk.addColorStop(0.08, 'rgba(30,27,25,0.10)');
      trk.addColorStop(0.24, 'rgba(26,23,21,0.22)');
      trk.addColorStop(0.48, 'rgba(95,86,76,0.12)');
      trk.addColorStop(0.75, 'rgba(26,23,21,0.22)');
      trk.addColorStop(0.92, 'rgba(30,27,25,0.10)');
      trk.addColorStop(1.0, 'rgba(130,104,74,0.34)');
      g.fillStyle = trk; g.fillRect(0, 0, w, h);

      // Iconic meandering black tar-sealed longitudinal cracks (seamless tiling!)
      g.strokeStyle = 'rgba(18, 16, 15, 0.78)';
      g.lineWidth = 3.2;
      g.beginPath();
      for (let y = 0; y <= h; y += 8) {
        const x = w * 0.60 + Math.sin(y / h * Math.PI * 2) * 18 + Math.sin(y / h * Math.PI * 6) * 5;
        if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.strokeStyle = 'rgba(22, 19, 18, 0.56)';
      g.lineWidth = 2.0;
      g.beginPath();
      for (let y = 0; y <= h; y += 8) {
        const x = w * 0.34 + Math.cos(y / h * Math.PI * 4) * 11 + Math.sin(y / h * Math.PI * 2) * 8;
        if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      // Short branching transverse tar cracks
      for (let k = 0; k < 5; k++) {
        const cy = k * 102 + 40;
        g.beginPath();
        g.moveTo(w*0.58, cy);
        g.lineTo(w*0.66, cy + 16);
        g.lineTo(w*0.72, cy + 12);
        g.stroke();
      }
      // Crisp white edge stripes (slightly weathered)
      g.fillStyle = 'rgba(238,232,216,0.88)';
      g.fillRect(w*0.048, 0, w*0.020, h);
      g.fillRect(w*0.932, 0, w*0.020, h);
      // Warm golden double yellow center lines (photo-1.png!)
      g.fillStyle = '#e7a928';
      g.fillRect(w*0.480, 0, w*0.015, h);
      g.fillRect(w*0.506, 0, w*0.015, h);
    }, true),

    // Level 1: Snowy Northeast Mountain Road with frosty snow shoulders & cleared tire lanes!
    snowRoad: makeTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#4e5864';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6500; i++) {
        const v = 72 + Math.floor(Math.random() * 48);
        g.fillStyle = `rgb(${v},${v+6},${v+14})`;
        g.fillRect(Math.random()*w, Math.random()*h, 2 + Math.random()*4, 2 + Math.random()*5);
      }
      // Snowy wind-blown drifts encroaching on both edges & center slush
      const edgeL = g.createLinearGradient(0, 0, w*0.24, 0);
      edgeL.addColorStop(0, 'rgba(242,247,255,0.96)');
      edgeL.addColorStop(0.55, 'rgba(226,236,248,0.68)');
      edgeL.addColorStop(1, 'rgba(220,232,245,0)');
      g.fillStyle = edgeL; g.fillRect(0, 0, w*0.24, h);

      const edgeR = g.createLinearGradient(w, 0, w*0.76, 0);
      edgeR.addColorStop(0, 'rgba(242,247,255,0.96)');
      edgeR.addColorStop(0.55, 'rgba(226,236,248,0.68)');
      edgeR.addColorStop(1, 'rgba(220,232,245,0)');
      g.fillStyle = edgeR; g.fillRect(w*0.76, 0, w*0.24, h);

      // Slushy white center strip + dark tire ruts
      g.fillStyle = 'rgba(225,236,248,0.42)';
      g.fillRect(w*0.44, 0, w*0.12, h);
      g.fillStyle = 'rgba(36,42,50,0.34)';
      g.fillRect(w*0.22, 0, w*0.14, h);
      g.fillRect(w*0.64, 0, w*0.14, h);
      // Dashed yellow winter highway line
      g.fillStyle = '#f2c144';
      for (let y = 20; y < h; y += 128) g.fillRect(w*0.492, y, w*0.016, 68);
    }, true),

    // Level 2: Midnight Neon Viaduct Expressway with glowing cyan/amber cat's-eye studs!
    viaductRoad: makeTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#1b1f2c';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        const v = 24 + Math.floor(Math.random() * 24);
        g.fillStyle = `rgb(${v},${v+3},${v+10})`;
        g.fillRect(Math.random()*w, Math.random()*h, 2 + Math.random()*3, 2 + Math.random()*5);
      }
      // Concrete deck expansion joints
      g.fillStyle = 'rgba(10,12,18,0.55)';
      g.fillRect(0, 0, w, 6); g.fillRect(0, h/2, w, 6);
      // Neon-cyan reflective shoulder strips
      g.fillStyle = '#38e8ff';
      g.fillRect(w*0.044, 0, w*0.018, h);
      g.fillRect(w*0.938, 0, w*0.018, h);
      // Bright double amber expressway divider + glowing studs
      g.fillStyle = '#ff9d2e';
      g.fillRect(w*0.483, 0, w*0.013, h);
      g.fillRect(w*0.506, 0, w*0.013, h);
      for (let y = 32; y < h; y += 64) {
        g.fillStyle = '#fff0a8';
        g.fillRect(w*0.494, y, w*0.014, 12);
      }
      // Subtle dashed lane arrows
      g.fillStyle = 'rgba(220,240,255,0.45)';
      for (let y = 24; y < h; y += 128) {
        g.fillRect(w*0.26, y, w*0.012, 42);
        g.fillRect(w*0.73, y, w*0.012, 42);
      }
    }, true),

    terrain: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#8d7148';
      g.fillRect(0, 0, w, h);
      // Stratified sunlit sandstone & dry golden grass bands
      for (let y = 0; y < h; y += 14) {
        g.fillStyle = `rgba(${120 + (y%3)*18}, ${96 + (y%4)*12}, ${56 + (y%3)*8}, 0.25)`;
        g.fillRect(0, y, w, 7);
      }
      for (let i = 0; i < 2800; i++) {
        const r = 105 + Math.random()*65, gr = 86 + Math.random()*50, b = 42 + Math.random()*32;
        g.fillStyle = `rgba(${r|0},${gr|0},${b|0},0.46)`;
        g.fillRect(Math.random()*w, Math.random()*h, 5+Math.random()*14, 3+Math.random()*9);
      }
    }, true),

    snowTerrain: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#e6eef7';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) {
        const v = 215 + Math.floor(Math.random() * 40);
        g.fillStyle = `rgba(${v-10},${v},${Math.min(255, v+8)},0.55)`;
        g.fillRect(Math.random()*w, Math.random()*h, 8+Math.random()*18, 4+Math.random()*10);
      }
    }, true),

    brickWall: makeTexture(256, 256, (g, w, h) => {
      // Classic 1990s Northeast red-brick residential apartment & factory wall with warm lit windows!
      g.fillStyle = '#7e3a2d'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        g.fillStyle = 'rgba(210,195,180,0.22)'; g.fillRect(0, y, w, 2);
        const off = ((y/16) % 2) * 16;
        for (let x = off; x < w; x += 32) {
          g.fillStyle = `rgba(${105 + ((x+y)%35)}, ${42 + (x%18)}, ${32 + (y%14)}, 0.45)`;
          g.fillRect(x + 2, y + 2, 28, 12);
        }
      }
      // 3x3 apartment windows (some warmly lit!)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const wx = 22 + col * 80, wy = 24 + row * 78;
          g.fillStyle = '#d8d2c6'; g.fillRect(wx - 4, wy - 4, 52, 48); // concrete window sill
          const lit = ((row * 3 + col) % 2 === 0);
          g.fillStyle = lit ? '#ffda78' : '#2a3444';
          g.fillRect(wx, wy, 44, 40);
          g.strokeStyle = '#604a3d'; g.lineWidth = 3;
          g.strokeRect(wx, wy, 44, 40);
          g.beginPath(); g.moveTo(wx + 22, wy); g.lineTo(wx + 22, wy + 40); g.stroke();
        }
      }
    }, true),

    shopSign: makeTexture(256, 128, (g, w, h) => {
      g.fillStyle = '#b9261d'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd966'; g.lineWidth = 6; g.strokeRect(6, 6, w-12, h-12);
      g.fillStyle = '#fff2be'; g.font = 'bold 46px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('百货商店', w/2, h*0.44);
      g.font = 'bold 18px monospace'; g.fillStyle = '#ffd45e';
      g.fillText('1995 · 东北供销社', w/2, h*0.8);
    }, false),

    neonSign: makeTexture(256, 128, (g, w, h) => {
      g.fillStyle = '#120a24'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ff2ea6'; g.lineWidth = 8; g.strokeRect(6, 6, w-12, h-12);
      g.strokeStyle = '#2ef2ff'; g.lineWidth = 3; g.strokeRect(14, 14, w-28, h-28);
      g.fillStyle = '#40f6ff'; g.font = 'bold 42px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('铁岭大舞台', w/2, h*0.42);
      g.fillStyle = '#ff66c4'; g.font = 'bold 20px sans-serif';
      g.fillText('★ 东北烧烤城 · 24H ★', w/2, h*0.78);
    }, false),

    ramp: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#222630'; g.fillRect(0, 0, w, h);
      // Side hazard stripes
      for (let y = 0; y < h; y += 32) {
        g.fillStyle = (y/32)%2 ? '#ffb82e' : '#1b1d22';
        g.fillRect(0, y, 22, 32);
        g.fillRect(w - 22, y, 22, 32);
      }
      // Bright glowing forward launch chevrons!
      g.fillStyle = '#38f0ff';
      for (let y = 26; y < h; y += 72) {
        g.beginPath();
        g.moveTo(w*0.5, y);
        g.lineTo(w*0.82, y + 32);
        g.lineTo(w*0.82, y + 52);
        g.lineTo(w*0.5, y + 20);
        g.lineTo(w*0.18, y + 52);
        g.lineTo(w*0.18, y + 32);
        g.closePath(); g.fill();
      }
    }, false),

    rocketBody: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#d4201c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd54a'; g.fillRect(0, 18, w, 22); g.fillRect(0, h-40, w, 22);
      g.fillStyle = '#fff1b8'; g.fillRect(0, 82, w, 92);
      g.strokeStyle = '#d4201c'; g.lineWidth = 6; g.strokeRect(4, 86, w-8, 84);
      g.fillStyle = '#c41814'; g.font = 'bold 42px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('冲天炮', w/2, 126);
      g.fillStyle = '#222'; g.font = 'bold 16px sans-serif';
      g.fillText('东北特大号 · 喷火版', w/2, 158);
    }, false),

    shadow: makeTexture(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const rad = g.createRadialGradient(w/2, h/2, 6, w/2, h/2, w*0.48);
      rad.addColorStop(0, 'rgba(6, 5, 8, 0.72)');
      rad.addColorStop(0.55, 'rgba(8, 7, 10, 0.44)');
      rad.addColorStop(1, 'rgba(8, 7, 10, 0.0)');
      g.fillStyle = rad;
      g.fillRect(0, 0, w, h);
    }, false),

    chevron: makeTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#f2b71d'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1d1b18'; g.lineWidth = 10; g.strokeRect(5, 5, w-10, h-10);
      g.fillStyle = '#1d1b18';
      g.beginPath();
      g.moveTo(34, 24); g.lineTo(66, 24); g.lineTo(100, 64);
      g.lineTo(66, 104); g.lineTo(34, 104); g.lineTo(68, 64);
      g.closePath(); g.fill();
    }, false),

    beerLabel: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#185c2d'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f8f2e2'; g.fillRect(0, 64, w, 128);
      g.fillStyle = '#cf241c'; g.fillRect(0, 74, w, 108);
      g.strokeStyle = '#f4c542'; g.lineWidth = 5; g.strokeRect(4, 78, w-8, 100);
      g.fillStyle = '#ffe999'; g.font = 'bold 44px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('老雪花', w/2, 124);
      g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif';
      g.fillText('沈阳 · 1995特酿', w/2, 160);
    }, false),

    finishBanner: makeTexture(512, 128, (g, w, h) => {
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = (x/32)%2 ? '#fff' : '#181818';
        g.fillRect(x, 0, 32, 22);
        g.fillRect(x, h-22, 32, 22);
      }
      g.fillStyle = '#c4231b'; g.fillRect(0, 22, w, h-44);
      g.fillStyle = '#ffe57f'; g.font = 'bold 40px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('1995 东北公路滑板 · 终点', w/2, h/2);
    }, false),

    skid: makeTexture(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0.0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.18, 'rgba(255,255,255,0.85)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0.12)');
      gr.addColorStop(0.65, 'rgba(255,255,255,0.12)');
      gr.addColorStop(0.82, 'rgba(255,255,255,0.85)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 4, w, h - 8);
    }, false),

    icePatch: makeTexture(256, 256, (g, w, h) => {
      const gr = g.createRadialGradient(w/2, h/2, 14, w/2, h/2, w*0.48);
      gr.addColorStop(0, 'rgba(185, 240, 255, 0.92)');
      gr.addColorStop(0.62, 'rgba(130, 215, 250, 0.78)');
      gr.addColorStop(1, 'rgba(120, 200, 245, 0.0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255, 255, 255, 0.65)'; g.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const x = 36 + (i * 41) % 184, y = 32 + (i * 59) % 192;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 28, y - 16); g.stroke();
      }
    }, false),

    boostPad: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = 'rgba(10, 18, 34, 0.72)'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#38f6ff'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      for (let y = 38; y < h; y += 72) {
        g.fillStyle = (y % 144 === 38) ? '#38f6ff' : '#ffd84a';
        g.beginPath();
        g.moveTo(w/2, y - 24); g.lineTo(w - 30, y + 18); g.lineTo(w - 58, y + 18);
        g.lineTo(w/2, y - 4); g.lineTo(58, y + 18); g.lineTo(30, y + 18);
        g.closePath(); g.fill();
      }
    }, false),

    // Level 3: Shenyang Tiexi Heavy Industry Road (concrete slabs + hazard shoulders + rust tire tracks)
    industrialRoad: makeTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#3c3937'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6500; i++) {
        const v = 48 + Math.floor(Math.random() * 34);
        g.fillStyle = `rgb(${v+6},${v+2},${v})`;
        g.fillRect(Math.random()*w, Math.random()*h, 2 + Math.random()*4, 2 + Math.random()*5);
      }
      // Heavy concrete slab joints
      g.fillStyle = 'rgba(20,18,16,0.55)';
      for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 5);
      // Tire oil dark bands
      g.fillStyle = 'rgba(24,20,18,0.28)';
      g.fillRect(w*0.18, 0, w*0.16, h);
      g.fillRect(w*0.66, 0, w*0.16, h);
      // Yellow/black industrial hazard edge stripes
      for (let y = 0; y < h; y += 32) {
        const c = (y / 32) % 2 === 0 ? '#f0a820' : '#1f1c1a';
        g.fillStyle = c;
        g.fillRect(w*0.032, y, w*0.026, 32);
        g.fillRect(w*0.942, y, w*0.026, 32);
      }
      // Bold double industrial orange-yellow center line
      g.fillStyle = '#ff9824';
      g.fillRect(w*0.478, 0, w*0.016, h);
      g.fillRect(w*0.508, 0, w*0.016, h);
    }, true),

    // Level 4: Harbin Aurora Ice Festival Crystal Highway (mirror-blue ice with frosted edges & neon guide rails)
    iceRoad: makeTexture(512, 512, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0, '#c8ecff');
      bg.addColorStop(0.14, '#366898');
      bg.addColorStop(0.5, '#254a78');
      bg.addColorStop(0.86, '#366898');
      bg.addColorStop(1, '#c8ecff');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      // Crystalline ice facets & skate scratches
      for (let i = 0; i < 4200; i++) {
        const a = 0.08 + Math.random() * 0.22;
        g.fillStyle = `rgba(210,244,255,${a.toFixed(2)})`;
        g.fillRect(Math.random()*w, Math.random()*h, 2 + Math.random()*5, 3 + Math.random()*12);
      }
      g.strokeStyle = 'rgba(220,248,255,0.28)'; g.lineWidth = 2;
      for (let i = 0; i < 24; i++) {
        const x = 60 + Math.random() * (w - 120), y = Math.random() * h;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random()-0.5)*70, y + 40); g.stroke();
      }
      // Glowing aurora cyan/magenta edge guide strips
      g.fillStyle = '#5cf6ff';
      g.fillRect(w*0.055, 0, w*0.018, h);
      g.fillRect(w*0.927, 0, w*0.018, h);
      // Center luminous gold/cyan dashed line
      for (let y = 16; y < h; y += 96) {
        g.fillStyle = (y % 192 === 16) ? '#72ffda' : '#ffd86b';
        g.fillRect(w*0.490, y, w*0.020, 56);
      }
    }, true),

    // Level 4: Glowing Ice Brick Castle Texture
    iceCastle: makeTexture(256, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#9cf4ff');
      grad.addColorStop(0.5, '#52c8ff');
      grad.addColorStop(1, '#3b7cff');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      // Translucent ice blocks mortar lines
      g.strokeStyle = 'rgba(235, 252, 255, 0.55)'; g.lineWidth = 3;
      for (let y = 0; y < h; y += 32) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        const off = ((y / 32) % 2) * 32;
        for (let x = off; x < w; x += 64) {
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
        }
      }
      // Glowing arched ice castle windows
      for (let col = 0; col < 3; col++) {
        const wx = 26 + col * 82;
        g.fillStyle = 'rgba(255, 240, 165, 0.9)';
        g.fillRect(wx, 62, 40, 68);
        g.fillStyle = 'rgba(255, 110, 210, 0.78)';
        g.fillRect(wx, 158, 40, 68);
      }
    }, true),

    // Endless Mode Checkpoint Banner Texture
    checkpointBanner: makeTexture(512, 128, (g, w, h) => {
      g.fillStyle = '#0d2229'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = (x/32)%2 ? '#42ffd2' : '#0f2830';
        g.fillRect(x, 0, 32, 18);
        g.fillRect(x, h-18, 32, 18);
      }
      g.fillStyle = '#14b88a'; g.fillRect(0, 18, w, h-36);
      g.fillStyle = '#fff5b8'; g.font = 'bold 42px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('⏱ CHECKPOINT  +16s', w/2, h/2);
    }, false),

    // Industrial Steam Updraft Vent Texture
    steamVent: makeTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#25262a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ff9d2e'; g.lineWidth = 10; g.strokeRect(10, 10, w-20, h-20);
      // Heavy industrial steel grating bars + glowing steam core
      const rad = g.createRadialGradient(w/2, h/2, 10, w/2, h/2, w*0.44);
      rad.addColorStop(0, 'rgba(235, 250, 255, 0.95)');
      rad.addColorStop(0.55, 'rgba(160, 220, 245, 0.65)');
      rad.addColorStop(1, 'rgba(40, 48, 56, 0.15)');
      g.fillStyle = rad; g.fillRect(22, 22, w-44, h-44);
      g.fillStyle = '#1b1d20';
      for (let y = 34; y < h - 24; y += 26) g.fillRect(22, y, w - 44, 9);
      g.fillRect(w/2 - 6, 22, 12, h - 44);
    }, false)
  };

  /* ============================================================
     6. 3D MESH BUILDER (BOX, CYLINDER, SPHERE, CAPSULE LIMB, MERGE)
  ============================================================ */
  class MeshBuilder {
    constructor() { this.pos=[]; this.nor=[]; this.col=[]; this.uv=[]; this.idx=[]; }
    addVert(x,y,z, nx,ny,nz, c, u=0, v=0) {
      const i = this.pos.length / 3;
      this.pos.push(x,y,z); this.nor.push(nx,ny,nz);
      this.col.push(c[0],c[1],c[2]); this.uv.push(u,v);
      return i;
    }
    tri(a,b,c) { this.idx.push(a,b,c); }
    quad(a,b,c,d) { this.idx.push(a,b,c, a,c,d); }

    box(cx,cy,cz, sx,sy,sz, col, ry=0, rx=0, rz=0) {
      const hx=sx/2, hy=sy/2, hz=sz/2;
      const m = M4.compose(M4.create(), [cx,cy,cz], ry, rx, rz, [1,1,1]);
      const xformP = (x,y,z) => [
        m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]
      ];
      const xformN = (x,y,z) => [
        m[0]*x+m[4]*y+m[8]*z, m[1]*x+m[5]*y+m[9]*z, m[2]*x+m[6]*y+m[10]*z
      ];
      const faces = [
        { n:[0,0,1],  v:[[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]] },
        { n:[0,0,-1], v:[[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]] },
        { n:[0,1,0],  v:[[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]] },
        { n:[0,-1,0], v:[[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]] },
        { n:[1,0,0],  v:[[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]] },
        { n:[-1,0,0], v:[[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]] }
      ];
      const uvs = [[0,1],[1,1],[1,0],[0,0]];
      for (const f of faces) {
        const n = xformN(...f.n);
        const ids = f.v.map((pt, k) => {
          const p = xformP(...pt);
          return this.addVert(p[0],p[1],p[2], n[0],n[1],n[2], col, uvs[k][0], uvs[k][1]);
        });
        this.quad(ids[0],ids[1],ids[2],ids[3]);
      }
      return this;
    }

    sphere(cx,cy,cz, rx,ry,rz, col, seg=10, rings=7) {
      const base = this.pos.length / 3;
      for (let r = 0; r <= rings; r++) {
        const phi = (r / rings) * Math.PI;
        const sp = Math.sin(phi), cp = Math.cos(phi);
        for (let s = 0; s <= seg; s++) {
          const th = (s / seg) * Math.PI * 2;
          const st = Math.sin(th), ct = Math.cos(th);
          const nx = sp*ct, ny = cp, nz = sp*st;
          this.addVert(cx+nx*rx, cy+ny*ry, cz+nz*rz, nx, ny, nz, col, s/seg, r/rings);
        }
      }
      const stride = seg + 1;
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < seg; s++) {
          const a = base + r*stride + s, b = a + stride;
          this.quad(a, b, b+1, a+1);
        }
      }
      return this;
    }

    // Cylinder or frustum along Y (or rotated)
    cyl(cx,cy,cz, rTop, rBot, h, col, seg=10, ry=0, rx=0, rz=0) {
      const m = M4.compose(M4.create(), [cx,cy,cz], ry, rx, rz, [1,1,1]);
      const xP = (x,y,z) => [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]];
      const xN = (x,y,z) => [m[0]*x+m[4]*y+m[8]*z, m[1]*x+m[5]*y+m[9]*z, m[2]*x+m[6]*y+m[10]*z];
      const base = this.pos.length / 3;
      const slope = (rBot - rTop) / (h || 1);
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const nl = Math.hypot(ct, slope, st) || 1;
        const n = xN(ct/nl, slope/nl, st/nl);
        const pT = xP(ct*rTop, h/2, st*rTop);
        const pB = xP(ct*rBot, -h/2, st*rBot);
        this.addVert(pT[0],pT[1],pT[2], n[0],n[1],n[2], col, i/seg, 0);
        this.addVert(pB[0],pB[1],pB[2], n[0],n[1],n[2], col, i/seg, 1);
      }
      for (let i = 0; i < seg; i++) {
        const k = base + i*2;
        this.quad(k, k+1, k+3, k+2);
      }
      // Caps
      const nT = xN(0,1,0), cT = xP(0,h/2,0);
      const topC = this.addVert(cT[0],cT[1],cT[2], nT[0],nT[1],nT[2], col, 0.5, 0.5);
      for (let i = 0; i < seg; i++) {
        const th1 = (i/seg)*Math.PI*2, th2 = ((i+1)/seg)*Math.PI*2;
        const p1 = xP(Math.cos(th1)*rTop, h/2, Math.sin(th1)*rTop);
        const p2 = xP(Math.cos(th2)*rTop, h/2, Math.sin(th2)*rTop);
        const v1 = this.addVert(p1[0],p1[1],p1[2], nT[0],nT[1],nT[2], col);
        const v2 = this.addVert(p2[0],p2[1],p2[2], nT[0],nT[1],nT[2], col);
        this.tri(topC, v2, v1);
      }
      const nB = xN(0,-1,0), cB = xP(0,-h/2,0);
      const botC = this.addVert(cB[0],cB[1],cB[2], nB[0],nB[1],nB[2], col, 0.5, 0.5);
      for (let i = 0; i < seg; i++) {
        const th1 = (i/seg)*Math.PI*2, th2 = ((i+1)/seg)*Math.PI*2;
        const p1 = xP(Math.cos(th1)*rBot, -h/2, Math.sin(th1)*rBot);
        const p2 = xP(Math.cos(th2)*rBot, -h/2, Math.sin(th2)*rBot);
        const v1 = this.addVert(p1[0],p1[1],p1[2], nB[0],nB[1],nB[2], col);
        const v2 = this.addVert(p2[0],p2[1],p2[2], nB[0],nB[1],nB[2], col);
        this.tri(botC, v1, v2);
      }
      return this;
    }

    // Smooth tapered capsule limb between two 3D joints (eliminates boxy limbs!)
    limb(x1,y1,z1, x2,y2,z2, r1, r2, col, seg=9) {
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.0001) return this.sphere(x1,y1,z1, r1,r1,r1, col, seg, 5);
      const ux = dx / len, uy = dy / len, uz = dz / len;
      // Pick orthonormal basis (a, b) perpendicular to u
      let ax = 1, ay = 0, az = 0;
      if (Math.abs(ux) > 0.85) { ax = 0; ay = 1; az = 0; }
      // b = normalize(u x a)
      let bx = uy*az - uz*ay, by = uz*ax - ux*az, bz = ux*ay - uy*ax;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      // a = b x u
      ax = by*uz - bz*uy; ay = bz*ux - bx*uz; az = bx*uy - by*ux;
      const base = this.pos.length / 3;
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const nx = ax*ct + bx*st, ny = ay*ct + by*st, nz = az*ct + bz*st;
        this.addVert(x1 + nx*r1, y1 + ny*r1, z1 + nz*r1, nx, ny, nz, col, i/seg, 0);
        this.addVert(x2 + nx*r2, y2 + ny*r2, z2 + nz*r2, nx, ny, nz, col, i/seg, 1);
      }
      for (let i = 0; i < seg; i++) {
        const k = base + i*2;
        this.quad(k, k+1, k+3, k+2);
      }
      this.sphere(x1, y1, z1, r1*0.99, r1*0.99, r1*0.99, col, seg, 5);
      this.sphere(x2, y2, z2, r2*0.99, r2*0.99, r2*0.99, col, seg, 5);
      return this;
    }

    upload(tex = null, spec = 0.2, alpha = 1.0, emissive = 0.0, roadSheen = 0.0) {
      const makeBuf = (arr, target, type) => {
        const b = gl.createBuffer();
        gl.bindBuffer(target, b);
        gl.bufferData(target, new type(arr), gl.STATIC_DRAW);
        return b;
      };
      // Use Uint16 or split if > 65535 (we keep each mesh < 65k verts)
      const extUint = gl.getExtension('OES_element_index_uint');
      const use32 = this.pos.length / 3 > 65500 && extUint;
      return {
        vboPos: makeBuf(this.pos, gl.ARRAY_BUFFER, Float32Array),
        vboNor: makeBuf(this.nor, gl.ARRAY_BUFFER, Float32Array),
        vboCol: makeBuf(this.col, gl.ARRAY_BUFFER, Float32Array),
        vboUV:  makeBuf(this.uv,  gl.ARRAY_BUFFER, Float32Array),
        ibo:    makeBuf(this.idx, gl.ELEMENT_ARRAY_BUFFER, use32 ? Uint32Array : Uint16Array),
        count:  this.idx.length,
        idxType: use32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
        tex, spec, alpha, emissive, roadSheen
      };
    }
  }

  const _mvpTmp  = M4.create();
  const _mA      = M4.create();
  const _mB      = M4.create();
  const _mC      = M4.create();
  const _mD      = M4.create();
  const _projMat = M4.create();
  const _viewMat = M4.create();

  function disposeMesh(mesh) {
    if (!mesh) return;
    if (mesh.vboPos) gl.deleteBuffer(mesh.vboPos);
    if (mesh.vboNor) gl.deleteBuffer(mesh.vboNor);
    if (mesh.vboCol) gl.deleteBuffer(mesh.vboCol);
    if (mesh.vboUV)  gl.deleteBuffer(mesh.vboUV);
    if (mesh.ibo)    gl.deleteBuffer(mesh.ibo);
  }

  function drawMesh(mesh, modelMat, vpMat, tint = [1,1,1], alphaOverride = null, emissiveOverride = null) {
    M4.mul(_mvpTmp, vpMat, modelMat);
    gl.uniformMatrix4fv(loc.uMVP, false, _mvpTmp);
    gl.uniformMatrix4fv(loc.uModel, false, modelMat);
    gl.uniform1f(loc.uSpec, mesh.spec);
    gl.uniform1f(loc.uAlpha, alphaOverride !== null ? alphaOverride : mesh.alpha);
    gl.uniform1f(loc.uEmissive, emissiveOverride !== null ? emissiveOverride : (mesh.emissive || 0.0));
    gl.uniform1f(loc.uRoadSheen, mesh.roadSheen || 0.0);
    gl.uniform3fv(loc.uTint, tint);
    if (mesh.tex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mesh.tex);
      gl.uniform1i(loc.uTex, 0);
      gl.uniform1f(loc.uUseTex, 1.0);
    } else {
      gl.uniform1f(loc.uUseTex, 0.0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboPos);
    gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboNor);
    gl.vertexAttribPointer(loc.aNormal, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboCol);
    gl.vertexAttribPointer(loc.aColor, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboUV);
    gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.idxType, 0);
  }

  /* ============================================================
     7. CHARACTERS, WACKY BOARDS & VINTAGE TRAFFIC 3D MODELS
  ============================================================ */
  const Models = {};

  function buildModels() {
    // --- 0. SOFT GROUNDED CAST SHADOW (photo-1.png grounding!) ---
    {
      const b = new MeshBuilder();
      const s = 1.0;
      const v0 = b.addVert(-s, 0.03, -s, 0, 1, 0, [1,1,1], 0, 0);
      const v1 = b.addVert( s, 0.03, -s, 0, 1, 0, [1,1,1], 1, 0);
      const v2 = b.addVert( s, 0.03,  s, 0, 1, 0, [1,1,1], 1, 1);
      const v3 = b.addVert(-s, 0.03,  s, 0, 1, 0, [1,1,1], 0, 1);
      b.quad(v0, v1, v2, v3);
      Models.ground_shadow = b.upload(TEX.shadow, 0.0, 0.92, 1.0);
    }

    // --- 0.2 DRIFT SKIDMARK QUAD ---
    {
      const b = new MeshBuilder();
      const v0 = b.addVert(-0.46, 0.04, -0.85, 0, 1, 0, [1,1,1], 0, 0);
      const v1 = b.addVert( 0.46, 0.04, -0.85, 0, 1, 0, [1,1,1], 1, 0);
      const v2 = b.addVert( 0.46, 0.04,  0.85, 0, 1, 0, [1,1,1], 1, 1);
      const v3 = b.addVert(-0.46, 0.04,  0.85, 0, 1, 0, [1,1,1], 0, 1);
      b.quad(v0, v1, v2, v3);
      Models.skid_mark = b.upload(TEX.skid, 0.0, 0.52, 0.05);
    }

    // --- 0.3 3D GARAGE SHOWCASE TURNTABLE PLINTH ---
    {
      const b = new MeshBuilder();
      b.cyl(0, -0.14, 0, 2.35, 2.55, 0.28, [0.16, 0.14, 0.13], 24);
      b.cyl(0, -0.01, 0, 2.28, 2.28, 0.04, [0.95, 0.62, 0.22], 24);
      b.cyl(0,  0.00, 0, 2.12, 2.12, 0.04, [0.22, 0.20, 0.19], 24);
      Models.garage_plinth = b.upload(null, 0.55, 1.0, 0.12);
    }

    // --- 1. 红蓝大棉拖 (Sculpted Retro Cotton Slipper + Skate Trucks) ---
    {
      const b = new MeshBuilder();
      // Thick dual-tone ribbed rubber sole
      b.box(0, 0.14, 0.04, 0.90, 0.16, 2.24, [0.16, 0.18, 0.22]);
      b.box(0, 0.23, 0.04, 0.92, 0.05, 2.28, [0.92, 0.90, 0.85]); // white foxing stripe
      b.sphere(0, 0.15, 1.12, 0.45, 0.13, 0.36, [0.16, 0.18, 0.22], 12, 7);
      b.sphere(0, 0.15, -1.04, 0.43, 0.13, 0.34, [0.16, 0.18, 0.22], 12, 7);
      // Quilted crimson upper & domed toe
      b.sphere(0, 0.34, 0.42, 0.45, 0.24, 0.92, [0.80, 0.19, 0.17], 14, 8);
      b.sphere(0, 0.32, 1.00, 0.42, 0.22, 0.44, [0.76, 0.17, 0.16], 12, 7);
      // Classic navy racing bands + gold piping
      b.box(0, 0.46, 0.22, 0.88, 0.12, 0.48, [0.14, 0.32, 0.64]);
      b.box(0, 0.52, 0.22, 0.90, 0.04, 0.14, [0.96, 0.78, 0.26]);
      // Fluffy plush white cotton collar (multi-puff)
      for (let k = -3; k <= 3; k++) {
        b.sphere(k * 0.13, 0.42 - Math.abs(k)*0.02, -0.34, 0.14, 0.13, 0.16, [0.96, 0.94, 0.88], 8, 6);
      }
      // Cushioned plaid footbed
      b.box(0, 0.26, -0.72, 0.76, 0.07, 0.76, [0.88, 0.78, 0.62]);
      // Alloy skate trucks & urethane wheels with silver hubs
      [-0.72, 0.75].forEach(z => {
        b.cyl(0, 0.07, z, 0.04, 0.04, 0.76, [0.72, 0.74, 0.78], 8, 0, 0, Math.PI/2);
        [-0.38, 0.38].forEach(x => {
          b.cyl(x, 0.07, z, 0.105, 0.105, 0.13, [0.96, 0.34, 0.14], 10, 0, 0, Math.PI/2);
          b.cyl(x * 1.06, 0.07, z, 0.05, 0.05, 0.04, [0.92, 0.92, 0.95], 8, 0, 0, Math.PI/2);
        });
      });
      Models.board_slipper = b.upload(null, 0.24);
    }

    // --- 2. 趴姿大白菜 (Sculpted Multi-Leaf Giant Napa Cabbage) ---
    {
      const b = new MeshBuilder();
      // Ivory white stalk base
      b.sphere(0, 0.27, -0.40, 0.48, 0.28, 0.90, [0.94, 0.96, 0.88], 14, 9);
      b.cyl(0, 0.24, -1.16, 0.22, 0.30, 0.24, [0.88, 0.90, 0.80], 10, 0, Math.PI/2, 0);
      // Lush overlapping curved cabbage leaves
      b.sphere(0, 0.33, 0.38, 0.56, 0.33, 0.88, [0.30, 0.68, 0.22], 14, 9);
      b.sphere(-0.36, 0.32, 0.22, 0.34, 0.26, 0.84, [0.40, 0.78, 0.26], 12, 7);
      b.sphere( 0.36, 0.32, 0.22, 0.34, 0.26, 0.84, [0.40, 0.78, 0.26], 12, 7);
      b.sphere(-0.24, 0.42, 0.78, 0.30, 0.22, 0.46, [0.22, 0.58, 0.18], 10, 6);
      b.sphere( 0.24, 0.42, 0.78, 0.30, 0.22, 0.46, [0.22, 0.58, 0.18], 10, 6);
      b.sphere(0, 0.45, 0.98, 0.36, 0.20, 0.34, [0.26, 0.62, 0.20], 10, 6);
      // Crisp ribbed leaf veins
      b.limb(0, 0.49, -0.82, 0, 0.56, 0.34, 0.08, 0.05, [0.95, 0.97, 0.90], 7);
      b.limb(-0.22, 0.42, -0.62, -0.34, 0.46, 0.45, 0.06, 0.04, [0.92, 0.95, 0.86], 6);
      b.limb( 0.22, 0.42, -0.62,  0.34, 0.46, 0.45, 0.06, 0.04, [0.92, 0.95, 0.86], 6);
      // Hidden wheels
      [-0.65, 0.65].forEach(z => {
        [-0.32, 0.32].forEach(x => b.cyl(x, 0.07, z, 0.09, 0.09, 0.10, [0.24, 0.52, 0.18], 8, 0, 0, Math.PI/2));
      });
      Models.board_cabbage = b.upload(null, 0.16);
    }

    // --- 3. 滑肚大企鹅 (Detailed Emperor Belly-Sliding Penguin) ---
    {
      const b = new MeshBuilder();
      // Silky white belly & glossy midnight-navy back
      b.sphere(0, 0.24, 0.0, 0.54, 0.25, 1.06, [0.96, 0.97, 0.99], 14, 9);
      b.sphere(0, 0.36, -0.04, 0.51, 0.24, 0.98, [0.12, 0.16, 0.24], 14, 9);
      // Warm golden-yellow emperor neck collar
      b.sphere(0, 0.38, 0.78, 0.34, 0.24, 0.24, [0.98, 0.78, 0.24], 12, 7);
      // Expressive head + glossy eyes with bright pupils + sculpted beak
      b.sphere(0, 0.44, 0.98, 0.29, 0.25, 0.31, [0.12, 0.16, 0.24], 12, 8);
      b.sphere(-0.21, 0.42, 1.06, 0.10, 0.11, 0.11, [0.98, 0.76, 0.20], 8, 6);
      b.sphere( 0.21, 0.42, 1.06, 0.10, 0.11, 0.11, [0.98, 0.76, 0.20], 8, 6);
      // Eyes
      [-0.14, 0.14].forEach(ex => {
        b.sphere(ex, 0.50, 1.22, 0.055, 0.055, 0.04, [0.98, 0.98, 1.0], 8, 6);
        b.sphere(ex, 0.50, 1.255, 0.030, 0.032, 0.025, [0.06, 0.06, 0.08], 7, 5);
      });
      b.cyl(0, 0.39, 1.36, 0.02, 0.11, 0.34, [0.98, 0.50, 0.12], 10, 0, Math.PI/2, 0);
      // Tapered curved flippers
      b.limb(-0.46, 0.32, 0.30, -0.94, 0.24, -0.10, 0.11, 0.06, [0.13, 0.17, 0.25], 8);
      b.limb( 0.46, 0.32, 0.30,  0.94, 0.24, -0.10, 0.11, 0.06, [0.13, 0.17, 0.25], 8);
      // Little tail & webbed orange feet
      b.cyl(0, 0.28, -1.08, 0.04, 0.16, 0.26, [0.14, 0.18, 0.26], 8, 0, -Math.PI/2, 0);
      b.box(-0.22, 0.14, -1.10, 0.20, 0.07, 0.28, [0.96, 0.52, 0.12]);
      b.box( 0.22, 0.14, -1.10, 0.20, 0.07, 0.28, [0.96, 0.52, 0.12]);
      Models.board_penguin = b.upload(null, 0.42);
    }

    // --- 4. 巨型老雪花绿啤酒瓶 (Glossy Bottle + Foil Collar + Skate Trucks) ---
    {
      const b = new MeshBuilder();
      b.cyl(0, 0.38, -0.18, 0.36, 0.36, 1.56, [1, 1, 1], 16, 0, Math.PI/2, 0);
      Models.board_beer_body = b.upload(TEX.beerLabel, 0.88);
      const n = new MeshBuilder();
      n.cyl(0, 0.38, -1.00, 0.36, 0.33, 0.12, [0.09, 0.40, 0.18], 14, 0, Math.PI/2, 0);
      n.cyl(0, 0.38, 0.82, 0.16, 0.36, 0.48, [0.10, 0.46, 0.20], 14, 0, Math.PI/2, 0);
      n.cyl(0, 0.38, 1.24, 0.13, 0.16, 0.46, [0.10, 0.46, 0.20], 14, 0, Math.PI/2, 0);
      n.cyl(0, 0.38, 1.05, 0.19, 0.22, 0.16, [0.95, 0.78, 0.24], 14, 0, Math.PI/2, 0); // gold neck foil
      n.cyl(0, 0.38, 1.52, 0.155, 0.155, 0.09, [0.96, 0.74, 0.18], 14, 0, Math.PI/2, 0); // crown cap
      // Under-bottle skate trucks
      [-0.68, 0.58].forEach(z => {
        n.cyl(0, 0.08, z, 0.04, 0.04, 0.72, [0.76, 0.78, 0.82], 8, 0, 0, Math.PI/2);
        [-0.36, 0.36].forEach(x => n.cyl(x, 0.08, z, 0.10, 0.10, 0.12, [0.22, 0.88, 0.46], 10, 0, 0, Math.PI/2));
      });
      Models.board_beer_neck = n.upload(null, 0.92);
    }

    // --- 5. 巨型烤红薯 (Steaming Caramelized Roasted Sweet Potato) ---
    {
      const b = new MeshBuilder();
      b.sphere(0, 0.34, 0.0, 0.48, 0.36, 1.16, [0.46, 0.17, 0.18], 14, 9);
      b.sphere(0, 0.30, 0.98, 0.25, 0.21, 0.36, [0.34, 0.13, 0.14], 10, 7);
      b.sphere(0, 0.30, -0.98, 0.26, 0.21, 0.38, [0.34, 0.13, 0.14], 10, 7);
      // Charred roast spots & split molten honey flesh
      b.sphere(-0.34, 0.38, 0.32, 0.18, 0.12, 0.24, [0.22, 0.10, 0.10], 8, 5);
      b.sphere( 0.32, 0.36, -0.28, 0.18, 0.12, 0.26, [0.22, 0.10, 0.10], 8, 5);
      b.sphere(0, 0.64, 0.04, 0.20, 0.09, 0.56, [0.98, 0.68, 0.16], 10, 6);
      b.box(0.02, 0.70, 0.05, 0.18, 0.07, 0.18, [1.0, 0.94, 0.62], 0.35); // melting butter pat!
      [-0.62, 0.62].forEach(z => {
        [-0.32, 0.32].forEach(x => b.cyl(x, 0.07, z, 0.09, 0.09, 0.11, [0.95, 0.56, 0.14], 8, 0, 0, Math.PI/2));
      });
      Models.board_potato = b.upload(null, 0.18);
    }

    // --- 5.5 东北冲天大火箭 (Precision Metal-Ringed Firework Rocket Board) ---
    {
      const b = new MeshBuilder();
      b.cyl(0, 0.39, -0.05, 0.36, 0.36, 1.68, [1, 1, 1], 16, 0, Math.PI/2, 0);
      Models.board_rocket_body = b.upload(TEX.rocketBody, 0.60);

      const f = new MeshBuilder();
      // Pointed golden warhead cone + brass collar bands
      f.cyl(0, 0.39, 1.18, 0.03, 0.37, 0.80, [0.96, 0.74, 0.18], 16, 0, Math.PI/2, 0);
      f.cyl(0, 0.39, 0.78, 0.385, 0.385, 0.08, [0.82, 0.84, 0.88], 16, 0, Math.PI/2, 0);
      f.cyl(0, 0.39, -0.84, 0.385, 0.385, 0.08, [0.82, 0.84, 0.88], 16, 0, Math.PI/2, 0);
      // Heavy bell exhaust nozzle
      f.cyl(0, 0.39, -1.06, 0.25, 0.35, 0.36, [0.22, 0.23, 0.27], 14, 0, Math.PI/2, 0);
      // Twin side mini-boosters + swept stabilizer fins
      [-0.42, 0.42].forEach(sx => {
        f.cyl(sx, 0.34, -0.58, 0.11, 0.11, 0.74, [0.88, 0.18, 0.16], 10, 0, Math.PI/2, 0);
        f.cyl(sx, 0.34, -0.14, 0.02, 0.11, 0.22, [0.98, 0.80, 0.24], 10, 0, Math.PI/2, 0);
      });
      f.box(-0.56, 0.38, -0.68, 0.36, 0.07, 0.56, [0.92, 0.20, 0.16], 0.22, 0, -0.15);
      f.box( 0.56, 0.38, -0.68, 0.36, 0.07, 0.56, [0.92, 0.20, 0.16], -0.22, 0, 0.15);
      f.box(0, 0.80, -0.72, 0.07, 0.36, 0.48, [0.98, 0.78, 0.22]);
      [[-0.32,0.08,0.65],[0.32,0.08,0.65],[-0.32,0.08,-0.65],[0.32,0.08,-0.65]].forEach(p => {
        f.cyl(p[0],p[1],p[2], 0.105,0.105,0.12, [1.0,0.45,0.12], 10, 0,0,Math.PI/2);
      });
      Models.board_rocket_fins = f.upload(null, 0.70);

      // Twin Shoulder-Mounted Rockets for rocket_flame active skill!
      const br = new MeshBuilder();
      [-0.36, 0.36].forEach(rx => {
        br.cyl(rx, 1.18, -0.24, 0.14, 0.14, 0.94, [0.88, 0.16, 0.14], 12, 0, Math.PI/2, 0);
        br.cyl(rx, 1.18, 0.37, 0.02, 0.15, 0.34, [1.0, 0.78, 0.22], 12, 0, Math.PI/2, 0);
        br.cyl(rx, 1.18, -0.78, 0.10, 0.14, 0.18, [0.22, 0.22, 0.26], 12, 0, Math.PI/2, 0);
      });
      Models.back_rockets = br.upload(null, 0.65);

      const fl = new MeshBuilder();
      fl.cyl(0, 0, -0.68, 0.30, 0.03, 1.38, [1.0, 0.46, 0.08], 10, 0, Math.PI/2, 0);
      fl.cyl(0, 0, -0.42, 0.18, 0.02, 0.85, [1.0, 0.94, 0.52], 10, 0, Math.PI/2, 0);
      Models.rocket_flame = fl.upload(null, 0.0, 0.92, 1.5);
    }

    // --- 6. 东北大白鹅 (Sculpted S-Neck Giant Northeast White Goose) ---
    {
      const b = new MeshBuilder();
      b.sphere(0, 0.56, -0.05, 0.52, 0.44, 0.88, [0.98, 0.97, 0.94], 14, 9);
      b.cyl(0, 0.68, -0.96, 0.04, 0.26, 0.48, [0.95, 0.94, 0.90], 10, 0, -1.1, 0);
      // Graceful S-curved capsule neck!
      b.limb(0, 0.72, 0.54, 0, 1.14, 0.80, 0.18, 0.13, [0.98, 0.97, 0.94], 10);
      b.limb(0, 1.14, 0.80, 0, 1.50, 0.88, 0.13, 0.12, [0.98, 0.97, 0.94], 10);
      b.sphere(0, 1.52, 0.90, 0.18, 0.17, 0.23, [0.98, 0.97, 0.94], 12, 8);
      // Expressive eyes + iconic orange forehead knob & beak
      [-0.13, 0.13].forEach(ex => b.sphere(ex, 1.56, 1.04, 0.036, 0.036, 0.032, [0.08, 0.08, 0.10], 7, 5));
      b.sphere(0, 1.60, 1.08, 0.095, 0.085, 0.095, [0.96, 0.44, 0.08], 9, 6);
      b.box(0, 1.48, 1.22, 0.15, 0.09, 0.30, [0.98, 0.52, 0.10]);
      // Layered folded wings
      b.sphere(-0.54, 0.66, -0.04, 0.17, 0.29, 0.68, [0.93, 0.92, 0.88], 10, 7);
      b.sphere( 0.54, 0.66, -0.04, 0.17, 0.29, 0.68, [0.93, 0.92, 0.88], 10, 7);
      b.sphere(-0.56, 0.64, -0.24, 0.13, 0.22, 0.44, [0.88, 0.87, 0.84], 8, 6);
      b.sphere( 0.56, 0.64, -0.24, 0.13, 0.22, 0.44, [0.88, 0.87, 0.84], 8, 6);
      // Orange running legs & webbed feet
      b.limb(-0.22, 0.40, -0.10, -0.22, 0.06, -0.06, 0.055, 0.045, [0.96, 0.48, 0.10], 7);
      b.limb( 0.22, 0.40,  0.10,  0.22, 0.06,  0.14, 0.055, 0.045, [0.96, 0.48, 0.10], 7);
      b.box(-0.22, 0.04, 0.00, 0.22, 0.05, 0.28, [0.96, 0.48, 0.10]);
      b.box( 0.22, 0.04, 0.20, 0.22, 0.05, 0.28, [0.96, 0.48, 0.10]);
      Models.board_goose = b.upload(null, 0.20);
    }

    // --- AI RIVAL WACKY BOARDS ---
    // 7. 巨型红龙虾
    {
      const b = new MeshBuilder();
      b.sphere(0, 0.42, 0.1, 0.44, 0.34, 0.92, [0.85, 0.18, 0.12], 12, 8);
      b.sphere(0, 0.36, -0.82, 0.34, 0.25, 0.45, [0.78, 0.15, 0.10], 10, 6);
      b.box(0, 0.28, -1.28, 0.58, 0.08, 0.34, [0.88, 0.22, 0.14]);
      b.limb(-0.34, 0.42, 0.68, -0.58, 0.44, 1.32, 0.10, 0.15, [0.88, 0.20, 0.12], 8);
      b.limb( 0.34, 0.42, 0.68,  0.58, 0.44, 1.32, 0.10, 0.15, [0.88, 0.20, 0.12], 8);
      b.sphere(-0.58, 0.44, 1.38, 0.22, 0.15, 0.30, [0.92, 0.24, 0.14], 9, 6);
      b.sphere( 0.58, 0.44, 1.38, 0.22, 0.15, 0.30, [0.92, 0.24, 0.14], 9, 6);
      for (let z = -0.4; z <= 0.4; z += 0.26) {
        b.limb(-0.38, 0.28, z, -0.74, 0.08, z, 0.04, 0.03, [0.76, 0.14, 0.10], 6);
        b.limb( 0.38, 0.28, z,  0.74, 0.08, z, 0.04, 0.03, [0.76, 0.14, 0.10], 6);
      }
      Models.rival_lobster = b.upload(null, 0.52);
    }

    // 8. 巨型大章鱼
    {
      const b = new MeshBuilder();
      b.sphere(0, 0.56, 0.1, 0.52, 0.46, 0.56, [0.88, 0.44, 0.34], 12, 8);
      [-0.22, 0.22].forEach(ex => {
        b.sphere(ex, 0.62, 0.58, 0.08, 0.08, 0.05, [1, 0.96, 0.85], 7, 5);
        b.sphere(ex, 0.62, 0.62, 0.04, 0.04, 0.03, [0.08, 0.08, 0.10], 6, 4);
      });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.limb(Math.sin(a)*0.32, 0.28, Math.cos(a)*0.32, Math.sin(a)*1.08, 0.10, Math.cos(a)*1.18, 0.14, 0.05, [0.86, 0.40, 0.30], 7);
      }
      Models.rival_octopus = b.upload(null, 0.34);
    }

    // 9. 剑龙恐龙
    {
      const b = new MeshBuilder();
      b.sphere(0, 0.85, 0.0, 0.52, 0.50, 1.08, [0.28, 0.44, 0.26], 12, 8);
      b.limb(0, 0.86, 0.88, 0, 1.00, 1.48, 0.22, 0.15, [0.30, 0.46, 0.28], 8);
      b.sphere(0, 1.02, 1.54, 0.20, 0.16, 0.28, [0.32, 0.48, 0.28], 9, 6);
      b.limb(0, 0.82, -0.82, 0, 0.72, -1.92, 0.26, 0.07, [0.28, 0.44, 0.26], 8);
      for (let i = -3; i <= 3; i++) {
        const sz = 0.26 - Math.abs(i)*0.035;
        b.box(0, 1.38 - Math.abs(i)*0.07, i*0.28, 0.08, sz*1.4, sz, [0.68, 0.60, 0.34], 0, 0.35, 0);
      }
      [[-0.36,0.68,0.56],[0.36,0.68,0.56],[-0.38,0.70,-0.58],[0.38,0.70,-0.58]].forEach(p => {
        b.limb(p[0], p[1], p[2], p[0], 0.08, p[2], 0.15, 0.13, [0.25, 0.40, 0.23], 8);
      });
      Models.rival_dino = b.upload(null, 0.20);
    }

    // 10. 冒烟长凳街坊团
    {
      const b = new MeshBuilder();
      b.box(0, 0.38, 0, 0.62, 0.12, 2.75, [0.46, 0.28, 0.16]);
      b.box(0, 0.18, 1.05, 0.56, 0.32, 0.12, [0.36, 0.22, 0.12]);
      b.box(0, 0.18, -1.05, 0.56, 0.32, 0.12, [0.36, 0.22, 0.12]);
      const coats = [[0.22,0.38,0.58],[0.76,0.22,0.28],[0.24,0.38,0.22],[0.52,0.36,0.56]];
      for (let i = 0; i < 4; i++) {
        const z = 0.88 - i * 0.58;
        b.sphere(0, 0.78, z, 0.24, 0.32, 0.20, coats[i], 10, 7);
        b.sphere(0, 1.24, z + 0.04, 0.17, 0.19, 0.17, [0.94, 0.77, 0.64], 10, 7);
        b.sphere(0, 1.32, z + 0.02, 0.18, 0.11, 0.18, [0.24, 0.22, 0.22], 9, 6);
      }
      Models.rival_bench = b.upload(null, 0.14);
    }

    // 11. 铁井盖
    {
      const b = new MeshBuilder();
      b.cyl(0, 0.10, 0, 0.66, 0.68, 0.16, [0.30, 0.31, 0.33], 16);
      b.cyl(0, 0.19, 0, 0.56, 0.56, 0.03, [0.40, 0.42, 0.44], 16);
      Models.rival_manhole = b.upload(null, 0.62);
    }

    // --- SCULPTED ARTICULATED HUMAN RIDERS (Capsule Limbs, Faces, Sunglasses, Scarves, Hats & Sneakers!) ---
    function makeRider(coatCol, pantsCol, hairCol, hatCol, pose) {
      const b = new MeshBuilder();
      const skin = [0.95, 0.78, 0.65];
      const cheek = [0.94, 0.54, 0.48];
      const darkCoat = [coatCol[0]*0.74, coatCol[1]*0.74, coatCol[2]*0.74];
      const shoeCol = [0.16, 0.17, 0.21];
      const soleCol = [0.94, 0.93, 0.88];
      const scarfCol = pose === 'auntie' ? [0.98, 0.22, 0.36] : (pose === 'coat' ? [0.88, 0.18, 0.16] : [0.94, 0.64, 0.14]);

      // Helper to sculpt expressive head facing +Z
      const addHead = (hx, hy, hz, shades = false, starHat = false) => {
        // Neck
        b.cyl(hx, hy - 0.15, hz - 0.02, 0.075, 0.085, 0.14, skin, 9);
        // Sculpted skull & jaw
        b.sphere(hx, hy, hz, 0.175, 0.195, 0.178, skin, 12, 9);
        // Cute ears & small nose
        b.sphere(hx - 0.17, hy - 0.01, hz - 0.01, 0.042, 0.056, 0.036, skin, 7, 5);
        b.sphere(hx + 0.17, hy - 0.01, hz - 0.01, 0.042, 0.056, 0.036, skin, 7, 5);
        b.sphere(hx, hy - 0.02, hz + 0.175, 0.032, 0.034, 0.036, [0.92, 0.72, 0.58], 7, 5);
        // Rosy winter Northeast cheeks
        b.sphere(hx - 0.10, hy - 0.04, hz + 0.145, 0.042, 0.028, 0.024, cheek, 7, 5);
        b.sphere(hx + 0.10, hy - 0.04, hz + 0.145, 0.042, 0.028, 0.024, cheek, 7, 5);
        // Eyes or Retro 90s Aviator Sunglasses!
        if (shades) {
          b.box(hx - 0.068, hy + 0.028, hz + 0.165, 0.092, 0.062, 0.032, [0.09, 0.10, 0.14]);
          b.box(hx + 0.068, hy + 0.028, hz + 0.165, 0.092, 0.062, 0.032, [0.09, 0.10, 0.14]);
          b.box(hx, hy + 0.036, hz + 0.168, 0.05, 0.018, 0.024, [0.85, 0.72, 0.30]);
        } else {
          [-0.065, 0.065].forEach(ex => {
            b.sphere(hx + ex, hy + 0.030, hz + 0.158, 0.028, 0.030, 0.020, [0.98, 0.98, 1.0], 7, 5);
            b.sphere(hx + ex, hy + 0.030, hz + 0.174, 0.017, 0.019, 0.014, [0.08, 0.08, 0.10], 6, 4);
            b.box(hx + ex, hy + 0.072, hz + 0.162, 0.056, 0.016, 0.018, hairCol);
          });
        }
        // Hair or Lei Feng Ushanka Hat with Red Star!
        if (hatCol) {
          b.sphere(hx, hy + 0.09, hz - 0.01, 0.205, 0.155, 0.205, hatCol, 12, 8);
          // Plush fur front visor & hanging ear flaps
          b.box(hx, hy + 0.105, hz + 0.155, 0.24, 0.12, 0.08, [0.34, 0.28, 0.22]);
          b.limb(hx - 0.195, hy + 0.04, hz - 0.02, hx - 0.21, hy - 0.12, hz - 0.02, 0.055, 0.050, [0.34, 0.28, 0.22], 7);
          b.limb(hx + 0.195, hy + 0.04, hz - 0.02, hx + 0.21, hy - 0.12, hz - 0.02, 0.055, 0.050, [0.34, 0.28, 0.22], 7);
          if (starHat) {
            b.sphere(hx, hy + 0.115, hz + 0.202, 0.042, 0.042, 0.022, [0.95, 0.16, 0.14], 8, 6);
          }
        } else {
          b.sphere(hx, hy + 0.075, hz - 0.03, 0.192, 0.145, 0.195, hairCol, 12, 8);
          if (pose === 'auntie') {
            // Auntie's retro curled bun at back of head
            b.sphere(hx, hy + 0.04, hz - 0.21, 0.105, 0.10, 0.095, hairCol, 9, 6);
            b.cyl(hx, hy + 0.04, hz - 0.16, 0.08, 0.08, 0.04, [0.96, 0.24, 0.34], 8, 0, Math.PI/2, 0);
          }
        }
      };

      // Helper for detailed sneakers
      const addShoe = (sx, sy, sz, yawOff = 0) => {
        b.box(sx, sy + 0.04, sz + 0.04, 0.17, 0.10, 0.30, shoeCol, yawOff);
        b.box(sx, sy - 0.01, sz + 0.04, 0.18, 0.04, 0.32, soleCol, yawOff);
        b.sphere(sx, sy + 0.03, sz + 0.18, 0.085, 0.055, 0.075, soleCol, 8, 5);
      };

      if (pose === 'prone') {
        // Lying superman-style on Giant Napa Cabbage!
        b.sphere(0, 0.65, -0.04, 0.25, 0.17, 0.42, coatCol, 12, 8);
        b.sphere(0, 0.65, 0.24, 0.23, 0.16, 0.20, darkCoat, 10, 6);
        b.limb(-0.14, 0.62, -0.38, -0.16, 0.56, -0.96, 0.10, 0.075, pantsCol, 8);
        b.limb( 0.14, 0.62, -0.38,  0.16, 0.56, -0.96, 0.10, 0.075, pantsCol, 8);
        addShoe(-0.16, 0.52, -1.04);
        addShoe( 0.16, 0.52, -1.04);
        b.limb(-0.26, 0.62, 0.22, -0.30, 0.56, 0.64, 0.08, 0.065, coatCol, 8);
        b.limb( 0.26, 0.62, 0.22,  0.30, 0.56, 0.64, 0.08, 0.065, coatCol, 8);
        b.sphere(-0.30, 0.56, 0.68, 0.075, 0.07, 0.075, [0.95, 0.95, 0.96], 7, 5);
        b.sphere( 0.30, 0.56, 0.68, 0.075, 0.07, 0.075, [0.95, 0.95, 0.96], 7, 5);
        addHead(0, 0.78, 0.50, true, true);
      } else if (pose === 'ride') {
        // Straddling big goose / lobster / dino with bent knees & grasping arms
        b.sphere(0, 1.18, -0.04, 0.25, 0.34, 0.19, coatCol, 12, 8);
        b.box(0, 0.94, -0.06, 0.44, 0.08, 0.32, [0.22, 0.18, 0.16]); // belt
        // Left & right bent legs gripping sides
        b.limb(-0.22, 0.92, -0.04, -0.34, 0.70, 0.16, 0.105, 0.09, pantsCol, 8);
        b.limb(-0.34, 0.70,  0.16, -0.30, 0.44, -0.02, 0.085, 0.07, pantsCol, 8);
        b.limb( 0.22, 0.92, -0.04,  0.34, 0.70, 0.16, 0.105, 0.09, pantsCol, 8);
        b.limb( 0.34, 0.70,  0.16,  0.30, 0.44, -0.02, 0.085, 0.07, pantsCol, 8);
        addShoe(-0.30, 0.42, 0.00);
        addShoe( 0.30, 0.42, 0.00);
        // Reaching arms holding neck
        b.limb(-0.26, 1.38, 0.02, -0.26, 1.24, 0.34, 0.085, 0.07, coatCol, 8);
        b.limb(-0.26, 1.24, 0.34, -0.18, 1.26, 0.62, 0.068, 0.058, coatCol, 8);
        b.limb( 0.26, 1.38, 0.02,  0.26, 1.24, 0.34, 0.085, 0.07, coatCol, 8);
        b.limb( 0.26, 1.24, 0.34,  0.18, 1.26, 0.62, 0.068, 0.058, coatCol, 8);
        b.sphere(-0.18, 1.26, 0.66, 0.07, 0.065, 0.07, skin, 7, 5);
        b.sphere( 0.18, 1.26, 0.66, 0.07, 0.065, 0.07, skin, 7, 5);
        // Flowing scarf
        b.cyl(0, 1.46, 0.06, 0.14, 0.16, 0.10, scarfCol, 10);
        b.limb(0.06, 1.44, -0.06, 0.14, 1.36, -0.54, 0.065, 0.045, scarfCol, 7);
        addHead(0, 1.66, 0.12, true, false);
      } else {
        // Athletic Downhill Skater Stance (sculpted hips, bent knees, leaning puffer torso, scarves & slide gloves!)
        // Pelvis / hips
        b.sphere(0, 0.92, -0.02, 0.22, 0.14, 0.17, pantsCol, 10, 7);
        // Front (left) bent skater leg: hip -> knee -> ankle
        b.limb(-0.14, 0.90, 0.04, -0.18, 0.64, 0.24, 0.105, 0.088, pantsCol, 9);
        b.limb(-0.18, 0.64, 0.24, -0.18, 0.38, 0.18, 0.086, 0.072, pantsCol, 9);
        // Rear (right) bent skater leg: hip -> knee -> ankle
        b.limb( 0.14, 0.90, -0.08,  0.18, 0.64, -0.06, 0.105, 0.088, pantsCol, 9);
        b.limb( 0.18, 0.64, -0.06,  0.18, 0.38, -0.22, 0.086, 0.072, pantsCol, 9);
        addShoe(-0.18, 0.34, 0.22, 0.18);
        addShoe( 0.18, 0.34, -0.20, -0.22);

        // Quilted rounded coat torso leaning into downhill wind
        b.limb(0, 0.96, -0.02, 0, 1.38, 0.12, 0.22, 0.25, coatCol, 12);
        b.sphere(0, 1.34, 0.10, 0.26, 0.18, 0.20, coatCol, 12, 8);
        // Coat front placket, belt & collar detail
        b.box(0, 0.98, 0.00, 0.44, 0.07, 0.34, [0.18, 0.15, 0.14]);
        b.box(0, 1.18, 0.26, 0.06, 0.38, 0.05, darkCoat, 0, 0.32, 0);
        if (pose === 'coat') {
          // Brass overcoat buttons + plush shearling collar
          b.sphere(0, 1.28, 0.30, 0.03, 0.03, 0.02, [0.95, 0.78, 0.24], 6, 5);
          b.sphere(0, 1.16, 0.27, 0.03, 0.03, 0.02, [0.95, 0.78, 0.24], 6, 5);
          b.cyl(0, 1.46, 0.15, 0.16, 0.18, 0.12, [0.36, 0.28, 0.22], 10);
        }
        if (pose === 'auntie') {
          // Iconic Northeast red floral cotton jacket peony accents!
          b.sphere(-0.14, 1.24, 0.27, 0.068, 0.068, 0.035, [0.98, 0.84, 0.22], 7, 5);
          b.sphere( 0.14, 1.10, 0.24, 0.065, 0.065, 0.035, [0.24, 0.80, 0.46], 7, 5);
          b.sphere(-0.10, 1.12, -0.14, 0.07, 0.07, 0.035, [0.98, 0.78, 0.24], 7, 5);
          b.sphere( 0.12, 1.28, -0.12, 0.07, 0.07, 0.035, [0.24, 0.80, 0.46], 7, 5);
        }

        // Dynamic Wind-Blown Knitted Scarf around neck + streaming tail!
        b.cyl(0, 1.46, 0.15, 0.15, 0.17, 0.11, scarfCol, 12);
        b.limb(0.08, 1.45, 0.04, 0.18, 1.42, -0.36, 0.065, 0.052, scarfCol, 8);
        b.limb(0.18, 1.42, -0.36, 0.26, 1.32, -0.66, 0.052, 0.035, scarfCol, 7);

        // Articulated Arms (shoulders -> elbows -> wrists)
        if (pose === 'handsback') {
          // Relaxed master stance: hands casually clasped behind lower back!
          b.limb(-0.24, 1.38, 0.08, -0.26, 1.14, -0.06, 0.085, 0.072, coatCol, 8);
          b.limb(-0.26, 1.14, -0.06, -0.07, 1.00, -0.22, 0.070, 0.058, coatCol, 8);
          b.limb( 0.24, 1.38, 0.08,  0.26, 1.14, -0.06, 0.085, 0.072, coatCol, 8);
          b.limb( 0.26, 1.14, -0.06,  0.07, 1.00, -0.22, 0.070, 0.058, coatCol, 8);
          b.sphere(0, 0.99, -0.24, 0.105, 0.082, 0.082, skin, 8, 6);
        } else {
          // Dynamic downhill carving arms with bent elbows & white slide-puck gloves!
          b.limb(-0.25, 1.38, 0.10, -0.44, 1.18, 0.16, 0.086, 0.072, coatCol, 9);
          b.limb(-0.44, 1.18, 0.16, -0.56, 1.00, 0.28, 0.070, 0.058, coatCol, 9);
          b.limb( 0.25, 1.38, 0.08,  0.44, 1.20, -0.04, 0.086, 0.072, coatCol, 9);
          b.limb( 0.44, 1.20, -0.04, 0.56, 1.04, -0.18, 0.070, 0.058, coatCol, 9);
          // Slide gloves with bright neon-white drift pucks
          b.sphere(-0.58, 0.98, 0.30, 0.082, 0.072, 0.082, [0.96, 0.96, 0.98], 8, 6);
          b.sphere( 0.58, 1.02, -0.20, 0.082, 0.072, 0.082, [0.96, 0.96, 0.98], 8, 6);
        }

        const useShades = (pose === 'elder' || pose === 'handsback');
        const useStarHat = (pose === 'coat');
        addHead(0, 1.66, 0.20, useShades, useStarHat);
      }
      return b.upload(null, 0.16);
    }

    Models.rider_elder     = makeRider([0.36,0.44,0.56], [0.20,0.24,0.34], [0.88,0.88,0.90], null, 'elder');
    Models.rider_prone     = makeRider([0.26,0.40,0.28], [0.18,0.22,0.28], [0.18,0.16,0.15], [0.36,0.32,0.22], 'prone');
    Models.rider_auntie    = makeRider([0.84,0.17,0.23], [0.20,0.28,0.48], [0.24,0.20,0.18], null, 'auntie');
    Models.rider_coat      = makeRider([0.22,0.36,0.19], [0.18,0.20,0.24], [0.20,0.18,0.16], [0.28,0.38,0.22], 'coat');
    Models.rider_handsback = makeRider([0.46,0.48,0.52], [0.20,0.22,0.26], [0.90,0.90,0.92], null, 'handsback');
    Models.rider_ride      = makeRider([0.30,0.38,0.46], [0.18,0.22,0.28], [0.86,0.86,0.89], null, 'ride');

    // --- GIANT PLASTIC BAG GLIDER SKILL MESH ---
    {
      const b = new MeshBuilder();
      b.sphere(0, 3.3, -0.1, 1.55, 0.88, 1.25, [0.96, 0.98, 1.0], 14, 9);
      b.box(-0.62, 2.2, 0.05, 0.06, 1.75, 0.06, [0.92, 0.94, 0.98], 0, 0, -0.28);
      b.box( 0.62, 2.2, 0.05, 0.06, 1.75, 0.06, [0.92, 0.94, 0.98], 0, 0,  0.28);
      Models.plastic_bag = b.upload(null, 0.55, 0.72);
    }

    // --- UPGRADED ONCOMING VINTAGE TRAFFIC (Grilles, Fenders, Mirrors, Taillights, Hubcaps!) ---
    // 1. 老解放绿皮卡车 (Classic Jiefang CA141 Green Truck with Cabbages)
    {
      const b = new MeshBuilder();
      const olive = [0.19, 0.39, 0.22], darkOlive = [0.14, 0.29, 0.16];
      // Rounded vintage hood + chrome grille bars
      b.box(0, 1.06, 1.86, 1.72, 0.90, 1.38, olive);
      b.sphere(0, 1.48, 1.88, 0.82, 0.14, 0.66, olive, 10, 6);
      b.box(0, 1.06, 2.56, 1.32, 0.62, 0.08, [0.24, 0.26, 0.28]); // radiator grille
      for (let gy = 0.84; gy <= 1.28; gy += 0.11) b.box(0, gy, 2.61, 1.24, 0.04, 0.04, [0.80, 0.82, 0.84]);
      // Flared front fenders
      b.box(-0.98, 0.84, 1.62, 0.34, 0.22, 1.42, darkOlive);
      b.box( 0.98, 0.84, 1.62, 0.34, 0.22, 1.42, darkOlive);
      // Cabin, sun visor, windshield & side windows
      b.box(0, 1.78, 0.75, 2.04, 1.24, 1.36, olive);
      b.box(0, 2.42, 0.78, 2.08, 0.12, 1.44, darkOlive);
      b.box(0, 2.26, 1.54, 1.98, 0.08, 0.30, darkOlive, 0, 0.22, 0); // sun visor
      b.box(0, 1.90, 1.45, 1.76, 0.56, 0.06, [0.64, 0.80, 0.90]);
      b.box(-1.04, 1.90, 0.78, 0.04, 0.52, 0.96, [0.54, 0.70, 0.82]);
      b.box( 1.04, 1.90, 0.78, 0.04, 0.52, 0.96, [0.54, 0.70, 0.82]);
      // Side mirrors
      b.box(-1.22, 1.88, 1.28, 0.12, 0.32, 0.08, [0.22, 0.22, 0.24]);
      b.box( 1.22, 1.88, 1.28, 0.12, 0.32, 0.08, [0.22, 0.22, 0.24]);
      // Slatted wooden cargo bed + cabbage pile
      b.box(0, 1.34, -1.46, 2.26, 1.04, 3.06, [0.48, 0.33, 0.18]);
      for (let z = -2.7; z <= -0.2; z += 0.62) {
        b.box(-1.15, 1.36, z, 0.08, 1.08, 0.12, [0.34, 0.22, 0.12]);
        b.box( 1.15, 1.36, z, 0.08, 1.08, 0.12, [0.34, 0.22, 0.12]);
      }
      b.sphere(-0.46, 2.02, -1.05, 0.56, 0.42, 0.58, [0.36, 0.70, 0.26], 9, 6);
      b.sphere( 0.46, 2.04, -1.48, 0.58, 0.44, 0.62, [0.42, 0.78, 0.30], 9, 6);
      b.sphere( 0.00, 2.08, -2.12, 0.56, 0.40, 0.55, [0.34, 0.68, 0.24], 9, 6);
      // Chrome bumper, headlights & red taillights
      b.box(0, 0.55, 2.62, 2.12, 0.22, 0.16, [0.78, 0.80, 0.82]);
      b.sphere(-0.82, 0.96, 2.52, 0.16, 0.16, 0.09, [1.0, 0.95, 0.68], 9, 6);
      b.sphere( 0.82, 0.96, 2.52, 0.16, 0.16, 0.09, [1.0, 0.95, 0.68], 9, 6);
      b.box(-0.88, 0.78, -3.01, 0.26, 0.14, 0.06, [0.96, 0.16, 0.12]);
      b.box( 0.88, 0.78, -3.01, 0.26, 0.14, 0.06, [0.96, 0.16, 0.12]);
      // 4 deep-tread wheels + steel hubcaps
      [[-1.08,0.48,1.55],[1.08,0.48,1.55],[-1.08,0.48,-1.75],[1.08,0.48,-1.75]].forEach(p => {
        b.cyl(p[0],p[1],p[2], 0.47,0.47,0.34, [0.13,0.13,0.15], 12, 0,0,Math.PI/2);
        b.cyl(p[0] + (p[0]>0?0.16:-0.16), p[1], p[2], 0.24,0.24,0.06, [0.68,0.70,0.72], 10, 0,0,Math.PI/2);
      });
      Models.traffic_truck = b.upload(null, 0.34);
    }

    // 2. 90年代经典桑塔纳/方盒旅行车 (Detailed 90s Boxy Sedan/Wagon)
    {
      const b = new MeshBuilder();
      const body = [0.66, 0.65, 0.62], trim = [0.20, 0.21, 0.24];
      b.box(0, 0.72, 0, 1.90, 0.68, 4.18, body);
      b.box(0, 0.44, 0, 1.96, 0.18, 4.28, trim); // wraparound 90s black bumper trim
      b.box(0, 1.30, -0.22, 1.70, 0.56, 2.22, [0.60, 0.60, 0.58]);
      // Windows (front, rear, sides)
      b.box(0, 1.30, 0.90, 1.54, 0.44, 0.06, [0.28, 0.40, 0.52], 0, -0.24, 0);
      b.box(0, 1.30, -1.34, 1.54, 0.42, 0.06, [0.24, 0.34, 0.44], 0, 0.22, 0);
      b.box(-0.87, 1.30, -0.22, 0.04, 0.42, 1.96, [0.28, 0.38, 0.48]);
      b.box( 0.87, 1.30, -0.22, 0.04, 0.42, 1.96, [0.28, 0.38, 0.48]);
      // Roof rack bars
      b.box(-0.68, 1.62, -0.22, 0.06, 0.06, 1.85, trim);
      b.box( 0.68, 1.62, -0.22, 0.06, 0.06, 1.85, trim);
      // Front black grille + rectangular headlights + amber blinkers + red taillights
      b.box(0, 0.74, 2.11, 0.96, 0.24, 0.06, trim);
      b.box(-0.68, 0.74, 2.11, 0.34, 0.20, 0.06, [1.0, 0.95, 0.72]);
      b.box( 0.68, 0.74, 2.11, 0.34, 0.20, 0.06, [1.0, 0.95, 0.72]);
      b.box(-0.88, 0.74, 2.08, 0.12, 0.18, 0.10, [0.98, 0.62, 0.12]);
      b.box( 0.88, 0.74, 2.08, 0.12, 0.18, 0.10, [0.98, 0.62, 0.12]);
      b.box(-0.66, 0.74, -2.11, 0.44, 0.20, 0.06, [0.96, 0.16, 0.14]);
      b.box( 0.66, 0.74, -2.11, 0.44, 0.20, 0.06, [0.96, 0.16, 0.14]);
      // 4 wheels with silver alloy hubcaps
      [[-0.96,0.34,1.26],[0.96,0.34,1.26],[-0.96,0.34,-1.26],[0.96,0.34,-1.26]].forEach(p => {
        b.cyl(p[0],p[1],p[2], 0.34,0.34,0.24, [0.13,0.13,0.15], 12, 0,0,Math.PI/2);
        b.cyl(p[0] + (p[0]>0?0.12:-0.12), p[1], p[2], 0.19,0.19,0.04, [0.80,0.82,0.86], 10, 0,0,Math.PI/2);
      });
      Models.traffic_car = b.upload(null, 0.60);
    }

    // 3. 蓝色农用三轮车 (Detailed Northeast Motorized Tricycle)
    {
      const b = new MeshBuilder();
      const blue = [0.15, 0.43, 0.78];
      b.box(0, 0.84, -0.58, 1.50, 0.60, 1.86, blue);
      // Striped cargo tarp / grain sacks in rear bed
      b.sphere(-0.28, 1.20, -0.62, 0.38, 0.24, 0.64, [0.88, 0.82, 0.66], 9, 6);
      b.sphere( 0.30, 1.18, -0.78, 0.36, 0.22, 0.56, [0.82, 0.76, 0.60], 9, 6);
      // Front cab canopy + windshield + round headlamp
      b.box(0, 1.14, 0.66, 1.02, 0.86, 0.78, [0.17, 0.48, 0.84]);
      b.box(0, 1.30, 1.06, 0.86, 0.42, 0.05, [0.66, 0.82, 0.92]);
      b.box(0, 1.60, 0.64, 1.08, 0.08, 0.86, [0.12, 0.32, 0.60]);
      b.sphere(0, 0.84, 1.16, 0.16, 0.16, 0.08, [1.0, 0.94, 0.62], 9, 6);
      b.box(-0.56, 0.68, -1.52, 0.20, 0.12, 0.05, [0.95, 0.16, 0.12]);
      b.box( 0.56, 0.68, -1.52, 0.20, 0.12, 0.05, [0.95, 0.16, 0.12]);
      // 3 wheels with silver rims
      [[0,0.32,1.06],[-0.78,0.34,-0.86],[0.78,0.34,-0.86]].forEach((p, idx) => {
        const r = idx === 0 ? 0.30 : 0.34;
        b.cyl(p[0],p[1],p[2], r,r,0.20, [0.13,0.13,0.15], 10, 0,0,Math.PI/2);
        b.cyl(p[0] + (p[0]>=0?0.09:-0.09), p[1], p[2], r*0.52,r*0.52,0.04, [0.76,0.78,0.82], 8, 0,0,Math.PI/2);
      });
      Models.traffic_trike = b.upload(null, 0.40);
    }

    // --- PARTICLE CUBE/SPHERE ---
    Models.particle = new MeshBuilder().sphere(0,0,0, 0.35,0.35,0.35, [1,1,1], 6, 4).upload(null, 0.05, 0.75);

    // --- 3D SPINNING GOLD COIN (供销社大金币) ---
    {
      const b = new MeshBuilder();
      // Thick golden disc standing upright (rotates around Y!)
      b.cyl(0, 0, 0, 0.56, 0.56, 0.14, [0.98, 0.78, 0.16], 14, 0, Math.PI/2, 0);
      // Inner embossed rim & square ancient-coin hole accent
      b.cyl(0, 0, 0, 0.40, 0.40, 0.17, [1.0, 0.90, 0.42], 14, 0, Math.PI/2, 0);
      b.box(0, 0, 0, 0.22, 0.22, 0.20, [0.85, 0.52, 0.08]);
      Models.pickup_coin = b.upload(null, 0.95);
    }

    // --- 3D RED-GOLD MYSTERY GIFT BOX (东北神秘道具礼盒) ---
    {
      const b = new MeshBuilder();
      // Bright festive red gift cube
      b.box(0, 0, 0, 1.05, 1.05, 1.05, [0.88, 0.16, 0.16]);
      // Crossed golden ribbons on all sides
      b.box(0, 0, 0, 1.11, 1.11, 0.22, [1.0, 0.84, 0.22]);
      b.box(0, 0, 0, 0.22, 1.11, 1.11, [1.0, 0.84, 0.22]);
      // Top bow loops
      b.sphere(-0.22, 0.64, 0, 0.22, 0.14, 0.16, [1.0, 0.88, 0.30], 8, 5);
      b.sphere( 0.22, 0.64, 0, 0.22, 0.14, 0.16, [1.0, 0.88, 0.30], 8, 5);
      Models.pickup_box = b.upload(null, 0.65);
    }
  }

  /* ============================================================
     8. 5-WORLD DISTINCT 3D HIGHWAY, GRIND RAILS, RAMPS & CHECKPOINTS
  ============================================================ */
  const Track = {
    nodes: [],
    step: 4.0,
    totalLen: 0,
    halfWidth: 5.8,
    meshes: [],
    checkpointMeshes: [],
    ramps: [],
    rails: [],
    zones: [],
    checkpoints: [],
    chimneys: [],
    builtLevelIdx: -1,

    dispose() {
      for (const item of this.meshes) disposeMesh(item.mesh);
      for (const item of this.checkpointMeshes) disposeMesh(item.mesh);
      this.meshes = [];
      this.checkpointMeshes = [];
    },

    build(levelIdx = 0, force = false) {
      if (!force && this.builtLevelIdx === levelIdx && this.meshes.length > 0) return;
      this.dispose();
      this.builtLevelIdx = levelIdx;
      this.nodes = [];
      this.meshes = [];
      this.checkpointMeshes = [];
      this.ramps = [];
      this.rails = [];
      this.zones = [];
      this.checkpoints = [];
      this.chimneys = [];
      const lvl = LEVELS[levelIdx] || LEVELS[0];
      const scene = lvl.sceneType || 'coast';
      const count = Math.floor(lvl.lengthM / this.step) + 1;
      this.totalLen = (count - 1) * this.step;

      // Positive k turns LEFT (+yaw), Negative k turns RIGHT (-yaw)
      function curvatureAt(t) {
        if (t < 0.05) return 0;
        let k = 0;
        if (levelIdx === 0) {
          k -= 0.0085 * Math.exp(-Math.pow((t - 0.12)/0.048, 2));
          k += 0.0155 * Math.exp(-Math.pow((t - 0.26)/0.040, 2));
          k -= 0.0130 * Math.exp(-Math.pow((t - 0.40)/0.036, 2));
          k += 0.0125 * Math.exp(-Math.pow((t - 0.52)/0.036, 2));
          k -= 0.0175 * Math.exp(-Math.pow((t - 0.68)/0.035, 2));
          k += 0.0145 * Math.exp(-Math.pow((t - 0.84)/0.036, 2));
        } else if (levelIdx === 1) {
          k += 0.0130 * Math.exp(-Math.pow((t - 0.11)/0.036, 2));
          k -= 0.0175 * Math.exp(-Math.pow((t - 0.23)/0.033, 2));
          k += 0.0155 * Math.exp(-Math.pow((t - 0.36)/0.031, 2));
          k -= 0.0160 * Math.exp(-Math.pow((t - 0.47)/0.029, 2));
          k += 0.0195 * Math.exp(-Math.pow((t - 0.61)/0.032, 2));
          k -= 0.0165 * Math.exp(-Math.pow((t - 0.74)/0.030, 2));
          k += 0.0180 * Math.exp(-Math.pow((t - 0.85)/0.030, 2));
        } else if (levelIdx === 2) {
          k -= 0.0150 * Math.exp(-Math.pow((t - 0.10)/0.030, 2));
          k += 0.0195 * Math.exp(-Math.pow((t - 0.24)/0.028, 2));
          k -= 0.0185 * Math.exp(-Math.pow((t - 0.37)/0.028, 2));
          k += 0.0170 * Math.exp(-Math.pow((t - 0.50)/0.026, 2));
          k -= 0.0210 * Math.exp(-Math.pow((t - 0.64)/0.030, 2));
          k += 0.0195 * Math.exp(-Math.pow((t - 0.78)/0.028, 2));
          k -= 0.0180 * Math.exp(-Math.pow((t - 0.89)/0.026, 2));
        } else if (levelIdx === 3) {
          // Level 4: Shenyang Tiexi Heavy Industry — sweeping blast-furnace S-bends + fast truss straightaways
          k += 0.0145 * Math.exp(-Math.pow((t - 0.11)/0.032, 2));
          k -= 0.0190 * Math.exp(-Math.pow((t - 0.23)/0.029, 2));
          k += 0.0205 * Math.exp(-Math.pow((t - 0.37)/0.027, 2));
          k -= 0.0165 * Math.exp(-Math.pow((t - 0.51)/0.030, 2));
          k += 0.0215 * Math.exp(-Math.pow((t - 0.66)/0.027, 2));
          k -= 0.0195 * Math.exp(-Math.pow((t - 0.80)/0.028, 2));
          k += 0.0170 * Math.exp(-Math.pow((t - 0.91)/0.024, 2));
        } else {
          // Level 5: Harbin Aurora Ice Festival — panoramic glacial curves + royal ice castle canyon
          k -= 0.0160 * Math.exp(-Math.pow((t - 0.09)/0.028, 2));
          k += 0.0210 * Math.exp(-Math.pow((t - 0.21)/0.027, 2));
          k -= 0.0220 * Math.exp(-Math.pow((t - 0.35)/0.026, 2));
          k += 0.0185 * Math.exp(-Math.pow((t - 0.48)/0.025, 2));
          k -= 0.0225 * Math.exp(-Math.pow((t - 0.62)/0.026, 2));
          k += 0.0215 * Math.exp(-Math.pow((t - 0.76)/0.027, 2));
          k -= 0.0190 * Math.exp(-Math.pow((t - 0.89)/0.025, 2));
        }
        return k;
      }

      function slopeAt(t) {
        const base = lvl.baseSlope;
        return base - 0.030 * Math.sin(t * Math.PI * (5 + Math.min(4, levelIdx))) - (t > 0.44 && t < 0.56 ? 0.034 : 0);
      }

      let x = 0, y = 340, z = 0, yaw = 0;
      for (let i = 0; i < count; i++) {
        const s = i * this.step;
        const t = i / (count - 1);
        const k = curvatureAt(t);
        const sl = slopeAt(t);
        const bank = Math.max(-0.15, Math.min(0.15, k * 8.0));
        const fx = Math.sin(yaw), fz = Math.cos(yaw);
        const rx = -Math.cos(yaw), rz = Math.sin(yaw);
        this.nodes.push({ s, x, y, z, yaw, k, slope: sl, bank, fx, fy: sl, fz, rx, rz });
        x += fx * this.step;
        y += sl * this.step;
        z += fz * this.step;
        yaw += k * this.step;
      }

      const hw = this.halfWidth;

      // --- 1. Build Road Ribbon Mesh (Distinct texture + Low-Sun / Crystal Ice sheen per level!) ---
      const roadB = new MeshBuilder();
      for (let i = 0; i < count; i++) {
        const n = this.nodes[i];
        const bk = Math.sin(n.bank) * hw;
        const lX = n.x - n.rx * hw, lY = n.y - bk, lZ = n.z - n.rz * hw;
        const rX = n.x + n.rx * hw, rY = n.y + bk, rZ = n.z + n.rz * hw;
        const vCoord = n.s * 0.085;
        const nx = -n.rx * Math.sin(n.bank), ny = Math.cos(n.bank), nz = -n.rz * Math.sin(n.bank);
        roadB.addVert(lX, lY, lZ, nx, ny, nz, [1,1,1], 0, vCoord);
        roadB.addVert(rX, rY, rZ, nx, ny, nz, [1,1,1], 1, vCoord);
      }
      for (let i = 0; i < count - 1; i++) {
        const a = i * 2;
        roadB.quad(a, a+1, a+3, a+2);
      }
      const roadTex = scene === 'snowtown' ? TEX.snowRoad
        : scene === 'neonviaduct' ? TEX.viaductRoad
        : scene === 'industrial' ? TEX.industrialRoad
        : scene === 'icefestival' ? TEX.iceRoad
        : TEX.asphalt;
      const roadSpec = scene === 'icefestival' ? 0.92 : (scene === 'neonviaduct' ? 0.62 : (scene === 'industrial' ? 0.44 : (scene === 'snowtown' ? 0.42 : 0.48)));
      const roadSheen = scene === 'icefestival' ? 0.95 : (scene === 'snowtown' ? 0.42 : 0.85);
      this.meshes.push({ mesh: roadB.upload(roadTex, roadSpec, 1.0, scene === 'icefestival' ? 0.14 : 0.0, roadSheen), mat: M4.create() });

      // --- 2. Build Distinct Terrain Cross-Section per World! ---
      const terrB = new MeshBuilder();
      const grassC = lvl.grassCol;
      const cliffC = lvl.cliffCol;
      const hillC  = lvl.hillCol;
      const isValley = (scene === 'snowtown' || scene === 'icefestival');

      const groundYAt = (i, side, dist) => {
        const n = this.nodes[i];
        const bk = Math.sin(n.bank) * hw;
        const edgeY = n.y + (side > 0 ? bk : -bk) - 0.04;
        const off = Math.max(0, dist - hw);
        const rn = Math.sin(i * 0.14) * 3.2 + Math.cos(i * 0.31) * 1.4;
        if (scene === 'coast') {
          if (side < 0) {
            if (off <= 5.2) return edgeY - (off / 5.2) * 0.7;
            return edgeY - 0.7 - ((off - 5.2) / 62.8) * 130;
          } else {
            if (off <= 4.4) return edgeY + (off / 4.4) * 0.5;
            if (off <= 24) return edgeY + 0.5 + ((off - 4.4) / 19.6) * (13.5 + rn);
            return edgeY + 14.0 + rn + ((off - 24) / 48) * 10;
          }
        } else if (isValley) {
          const slopeSign = side < 0 ? Math.sin(i * 0.11 + 2.1) * 2.4 : rn;
          if (off <= 6.8) return edgeY + (off / 6.8) * 0.35;
          if (off <= 28) return edgeY + 0.35 + ((off - 6.8) / 21.2) * (10.5 + slopeSign);
          return edgeY + 10.85 + slopeSign + ((off - 28) / 44) * 13.0;
        } else if (scene === 'industrial') {
          // Flat industrial yard on both sides rising to heavy factory embankments
          if (off <= 8.0) return edgeY + (off / 8.0) * 0.25;
          if (off <= 26) return edgeY + 0.25 + ((off - 8.0) / 18.0) * (9.0 + rn * 0.7);
          return edgeY + 9.25 + rn * 0.7 + ((off - 26) / 46) * 8.0;
        } else {
          if (side < 0) {
            if (off <= 3.0) return edgeY - 1.2;
            return edgeY - 1.2 - ((off - 3.0) / 50) * 55;
          } else {
            if (off <= 4.0) return edgeY - 0.8;
            if (off <= 24) return edgeY - 0.8 + ((off - 4.0) / 20) * (16 + rn);
            return edgeY + 15.2 + rn + ((off - 24) / 46) * 12;
          }
        }
      };

      for (let i = 0; i < count; i++) {
        const n = this.nodes[i];
        const bk = Math.sin(n.bank) * hw;
        const lEdgeX = n.x - n.rx * hw, lEdgeY = n.y - bk - 0.04, lEdgeZ = n.z - n.rz * hw;
        const rEdgeX = n.x + n.rx * hw, rEdgeY = n.y + bk - 0.04, rEdgeZ = n.z + n.rz * hw;
        const uvV = n.s * 0.04;

        if (isValley || scene === 'industrial') {
          const l1 = hw + 6.8, l2 = hw + 28, l3 = hw + 72;
          const r1 = hw + 6.8, r2 = hw + 28, r3 = hw + 72;
          terrB.addVert(n.x - n.rx*l3, groundYAt(i,-1,l3), n.z - n.rz*l3, n.rx*0.45, 0.88, n.rz*0.45, cliffC, 0, uvV);
          terrB.addVert(n.x - n.rx*l2, groundYAt(i,-1,l2), n.z - n.rz*l2, n.rx*0.55, 0.83, n.rz*0.55, hillC, 1.0, uvV);
          terrB.addVert(n.x - n.rx*l1, groundYAt(i,-1,l1), n.z - n.rz*l1, n.rx*0.15, 0.98, n.rz*0.15, grassC, 1.8, uvV);
          terrB.addVert(lEdgeX, lEdgeY, lEdgeZ, 0, 1, 0, grassC, 2.2, uvV);

          terrB.addVert(rEdgeX, rEdgeY, rEdgeZ, 0, 1, 0, grassC, 0, uvV);
          terrB.addVert(n.x + n.rx*r1, groundYAt(i,1,r1), n.z + n.rz*r1, -n.rx*0.15, 0.98, -n.rz*0.15, grassC, 0.6, uvV);
          terrB.addVert(n.x + n.rx*r2, groundYAt(i,1,r2), n.z + n.rz*r2, -n.rx*0.55, 0.83, -n.rz*0.55, hillC, 1.8, uvV);
          terrB.addVert(n.x + n.rx*r3, groundYAt(i,1,r3), n.z + n.rz*r3, -n.rx*0.45, 0.88, -n.rz*0.45, cliffC, 3.0, uvV);
        } else {
          const l1 = hw + 5.2, l2 = hw + 68;
          const r1 = hw + 4.4, r2 = hw + 24, r3 = hw + 72;
          terrB.addVert(n.x - n.rx*l2, groundYAt(i,-1,l2), n.z - n.rz*l2, -n.rx*0.8, 0.6, -n.rz*0.8, cliffC, 0, uvV);
          terrB.addVert(n.x - n.rx*l1, groundYAt(i,-1,l1), n.z - n.rz*l1, -n.rx*0.2, 0.98, -n.rz*0.2, grassC, 0.5, uvV);
          terrB.addVert(lEdgeX, lEdgeY, lEdgeZ, 0, 1, 0, grassC, 1, uvV);

          terrB.addVert(rEdgeX, rEdgeY, rEdgeZ, 0, 1, 0, grassC, 0, uvV);
          terrB.addVert(n.x + n.rx*r1, groundYAt(i,1,r1), n.z + n.rz*r1, -n.rx*0.15, 0.98, -n.rz*0.15, hillC, 0.5, uvV);
          terrB.addVert(n.x + n.rx*r2, groundYAt(i,1,r2), n.z + n.rz*r2, -n.rx*0.65, 0.76, -n.rz*0.65, cliffC, 1.5, uvV);
          terrB.addVert(n.x + n.rx*r3, groundYAt(i,1,r3), n.z + n.rz*r3, -n.rx*0.5, 0.86, -n.rz*0.5, cliffC, 2.8, uvV);
        }
      }
      if (isValley || scene === 'industrial') {
        for (let i = 0; i < count - 1; i++) {
          const a = i * 8, b = (i+1) * 8;
          terrB.quad(a, a+1, b+1, b);
          terrB.quad(a+1, a+2, b+2, b+1);
          terrB.quad(a+2, a+3, b+3, b+2);
          terrB.quad(a+4, a+5, b+5, b+4);
          terrB.quad(a+5, a+6, b+6, b+5);
          terrB.quad(a+6, a+7, b+7, b+6);
        }
        this.meshes.push({ mesh: terrB.upload(isValley ? TEX.snowTerrain : TEX.terrain, isValley ? 0.24 : 0.08), mat: M4.create() });
      } else {
        for (let i = 0; i < count - 1; i++) {
          const a = i * 7, b = (i+1) * 7;
          terrB.quad(a, a+1, b+1, b);
          terrB.quad(a+1, a+2, b+2, b+1);
          terrB.quad(a+3, a+4, b+4, b+3);
          terrB.quad(a+4, a+5, b+5, b+4);
          terrB.quad(a+5, a+6, b+6, b+5);
        }
        this.meshes.push({ mesh: terrB.upload(TEX.terrain, 0.08), mat: M4.create() });
      }

      // --- 3. Build Scene-Specific 3D Landmarks, Architecture, Tunnels & Grounded Nature ---
      const propsB = new MeshBuilder();
      const glowB  = new MeshBuilder();
      const signB  = new MeshBuilder();
      const shopSignB = new MeshBuilder();
      const brickB = new MeshBuilder();
      const iceCastleB = new MeshBuilder();
      const rampB  = new MeshBuilder();
      let prevPoleTop = null;

      const tunnelRanges = scene === 'neonviaduct' ? [
        { start: Math.floor(count * 0.08), end: Math.floor(count * 0.08) + 16 },
        { start: Math.floor(count * 0.42), end: Math.floor(count * 0.42) + 18 },
        { start: Math.floor(count * 0.74), end: Math.floor(count * 0.74) + 17 }
      ] : [];
      const inTunnel = (idx) => tunnelRanges.some(tr => idx >= tr.start && idx <= tr.end);

      if (scene === 'neonviaduct') {
        const barB = new MeshBuilder();
        for (let i = 0; i < count; i++) {
          const n = this.nodes[i];
          const bk = Math.sin(n.bank) * hw;
          for (const side of [-1, 1]) {
            const dIn = hw + 0.15, dOut = hw + 0.85;
            const ey = n.y + side * bk;
            const cBar = [0.36, 0.38, 0.44];
            barB.addVert(n.x + n.rx*side*dIn, ey, n.z + n.rz*side*dIn, -n.rx*side, 0.2, -n.rz*side, cBar);
            barB.addVert(n.x + n.rx*side*dIn, ey + 1.05, n.z + n.rz*side*dIn, -n.rx*side, 0.3, -n.rz*side, cBar);
            barB.addVert(n.x + n.rx*side*dOut, ey + 1.05, n.z + n.rz*side*dOut, 0, 1, 0, [0.44,0.46,0.52]);
            barB.addVert(n.x + n.rx*side*dOut, ey - 1.6, n.z + n.rz*side*dOut, n.rx*side, 0, n.rz*side, [0.22,0.24,0.30]);
          }
        }
        for (let i = 0; i < count - 1; i++) {
          const a = i * 8, b = (i+1) * 8;
          barB.quad(a, a+1, b+1, b); barB.quad(a+1, a+2, b+2, b+1); barB.quad(a+2, a+3, b+3, b+2);
          barB.quad(a+4, b+4, b+5, a+5); barB.quad(a+5, b+5, b+6, a+6); barB.quad(a+6, b+6, b+7, a+7);
        }
        this.meshes.push({ mesh: barB.upload(null, 0.3), mat: M4.create() });

        const tunB = new MeshBuilder();
        const segs = 8;
        const archR = hw + 1.2;
        for (const tr of tunnelRanges) {
          const baseV = tunB.pos.length / 3;
          const rows = tr.end - tr.start + 1;
          for (let r = 0; r < rows; r++) {
            const n = this.nodes[tr.start + r];
            for (let s = 0; s <= segs; s++) {
              const ang = (s / segs) * Math.PI;
              const lat = Math.cos(ang) * archR;
              const hgt = Math.sin(ang) * 6.8 + 0.3;
              const cTun = (r === 0 || r === rows - 1) ? [0.30, 0.32, 0.40] : [0.14, 0.16, 0.22];
              tunB.addVert(n.x + n.rx * lat, n.y + hgt, n.z + n.rz * lat, -n.rx * Math.cos(ang), -Math.sin(ang), -n.rz * Math.cos(ang), cTun);
            }
            if (r % 3 === 1) {
              const neonCol = (r % 6 === 1) ? [0.15, 0.92, 1.0] : [1.0, 0.24, 0.72];
              for (let s = 1; s < segs; s++) {
                const am = ((s + 0.275) / segs) * Math.PI;
                const lat = Math.cos(am) * (archR - 0.35);
                const hgt = Math.sin(am) * 6.45 + 0.3;
                glowB.box(n.x + n.rx*lat, n.y + hgt, n.z + n.rz*lat, 1.6, 0.22, 0.32, neonCol, n.yaw, 0, Math.PI/2 - am);
              }
            }
          }
          const stride = segs + 1;
          for (let r = 0; r < rows - 1; r++) {
            for (let s = 0; s < segs; s++) {
              const a = baseV + r * stride + s, b = a + stride;
              tunB.quad(a, b, b+1, a+1);
              tunB.quad(a, a+1, b+1, b);
            }
          }
        }
        this.meshes.push({ mesh: tunB.upload(null, 0.25), mat: M4.create() });
      }

      // Per-node props loop
      for (let i = 4; i < count - 5; i++) {
        const n = this.nodes[i];
        const bk = Math.sin(n.bank) * hw;

        // Yellow chevron curve warning signs on OUTSIDE of sharp bends (all 5 worlds, skip inside tunnels)
        if (!inTunnel(i) && Math.abs(n.k) > 0.010 && i % 4 === 0) {
          const outside = n.k > 0 ? 1 : -1;
          const sx = n.x + n.rx * outside * (hw + 1.6);
          const sy = n.y + bk * outside;
          const sz = n.z + n.rz * outside * (hw + 1.6);
          propsB.cyl(sx, sy + 1.0, sz, 0.06, 0.06, 2.4, [0.38, 0.38, 0.40], 5);
          signB.box(sx, sy + 2.05, sz, 1.08, 1.08, 0.10, [1,1,1], n.yaw + (outside > 0 ? 0.3 : -0.3));
        }

        if (scene === 'coast') {
          if (i % 3 === 0) {
            const gx = n.x - n.rx * (hw + 0.9), gy = n.y - bk, gz = n.z - n.rz * (hw + 0.9);
            propsB.box(gx, gy + 0.42, gz, 0.20, 1.15, 0.20, [0.34, 0.25, 0.17], n.yaw);
            if (i % 6 === 0 && i + 6 < count) {
              const n2 = this.nodes[i + 3];
              const g2x = n2.x - n2.rx * (hw + 0.9), g2y = n2.y - Math.sin(n2.bank)*hw, g2z = n2.z - n2.rz * (hw + 0.9);
              const mx = (gx+g2x)/2, my = (gy+g2y)/2 + 0.72, mz = (gz+g2z)/2;
              const dLen = Math.hypot(g2x-gx, g2y-gy, g2z-gz);
              propsB.box(mx, my, mz, 0.10, 0.18, dLen + 0.2, [0.46, 0.35, 0.23], Math.atan2(g2x-gx, g2z-gz), -Math.asin((g2y-gy)/(dLen||1)));
            }
          }
          if (i % 14 === 0) {
            const dist = hw + 3.4;
            const px = n.x + n.rx * dist, py = groundYAt(i, 1, dist) - 0.6, pz = n.z + n.rz * dist;
            propsB.cyl(px, py + 5.2, pz, 0.14, 0.22, 10.4, [0.32, 0.23, 0.15], 6);
            propsB.box(px, py + 9.4, pz, 2.3, 0.16, 0.18, [0.28, 0.19, 0.13], n.yaw);
            const curTop = [px, py + 9.4, pz];
            if (prevPoleTop) {
              const mx = (prevPoleTop[0]+curTop[0])/2, my = (prevPoleTop[1]+curTop[1])/2 - 0.7, mz = (prevPoleTop[2]+curTop[2])/2;
              const dLen = Math.hypot(curTop[0]-prevPoleTop[0], curTop[1]-prevPoleTop[1], curTop[2]-prevPoleTop[2]);
              propsB.box(mx, my, mz, 0.05, 0.05, dLen, [0.12, 0.12, 0.14], Math.atan2(curTop[0]-prevPoleTop[0], curTop[2]-prevPoleTop[2]), -Math.asin((curTop[1]-prevPoleTop[1])/(dLen||1)));
            }
            prevPoleTop = curTop;
          }
          if (i % 5 === 2) {
            const dist = hw + 6.2 + ((i * 13) % 10);
            const bx = n.x + n.rx * dist, by = groundYAt(i, 1, dist) - 0.85, bz = n.z + n.rz * dist;
            const sz = 1.6 + ((i * 7) % 4) * 0.48;
            propsB.sphere(bx, by + sz * 0.35, bz, sz * 1.45, sz * 0.78, sz * 1.25, [0.64, 0.50, 0.34], 7, 5);
            propsB.sphere(bx + n.rx*1.5 + n.fx*1.1, by + sz * 0.65, bz + n.rz*1.5 + n.fz*1.1, sz * 1.05, sz * 0.68, sz * 0.95, [0.56, 0.44, 0.30], 6, 4);
          }
          if (i % 4 === 1) {
            const dist = hw + 5.4 + ((i * 11) % 14);
            const tx = n.x + n.rx * dist, ty = groundYAt(i, 1, dist) - 0.55, tz = n.z + n.rz * dist;
            const bushCol = (i % 2 === 0) ? [0.22, 0.30, 0.14] : [0.30, 0.35, 0.16];
            propsB.sphere(tx, ty + 0.95, tz, 2.1, 1.25, 2.0, bushCol, 6, 4);
            propsB.sphere(tx + n.fx*1.4, ty + 0.72, tz + n.fz*1.4, 1.45, 0.95, 1.45, [0.26, 0.32, 0.15], 5, 4);
          }
          if (i === Math.floor(count * 0.22) || i === Math.floor(count * 0.64)) {
            const dist = hw + 11.5;
            const lx = n.x - n.rx * dist, ly = n.y - bk - 2.2, lz = n.z - n.rz * dist;
            propsB.cyl(lx, ly - 5.0, lz, 6.5, 11.0, 12.0, [0.46, 0.38, 0.30], 9);
            propsB.cyl(lx, ly + 3.0, lz, 2.1, 2.5, 4.2, [0.94, 0.92, 0.88], 10);
            propsB.cyl(lx, ly + 7.2, lz, 1.8, 2.1, 4.2, [0.86, 0.18, 0.15], 10);
            propsB.cyl(lx, ly + 11.4, lz, 1.5, 1.8, 4.2, [0.94, 0.92, 0.88], 10);
            propsB.cyl(lx, ly + 15.2, lz, 1.3, 1.5, 3.4, [0.86, 0.18, 0.15], 10);
            glowB.cyl(lx, ly + 18.0, lz, 1.35, 1.35, 2.2, [1.0, 0.92, 0.56], 10);
            propsB.cyl(lx, ly + 20.0, lz, 0.1, 1.65, 2.0, [0.78, 0.16, 0.14], 10);
          }
          if (i % 48 === 20) {
            const sx = n.x - n.rx * (hw + 36), sy = n.y - 26, sz = n.z - n.rz * (hw + 36);
            propsB.cyl(sx, sy, sz, 4.0, 12.0, 32.0, [0.40, 0.34, 0.30], 7);
          }
          if (i % 130 === 58 && i < count - 30) {
            const dist = hw + 6.8;
            const sx = n.x + n.rx * dist, sy = groundYAt(i, 1, dist) - 0.8, sz = n.z + n.rz * dist;
            propsB.box(sx, sy + 2.4, sz, 5.4, 5.2, 8.4, [0.78, 0.73, 0.66], n.yaw);
            propsB.box(sx, sy + 5.2, sz, 6.2, 0.7, 9.0, [0.36, 0.30, 0.28], n.yaw);
            const lx1 = sx - n.rx*3.1 + n.fx*2.2, lz1 = sz - n.rz*3.1 + n.fz*2.2;
            const lx2 = sx - n.rx*3.1 - n.fx*2.2, lz2 = sz - n.rz*3.1 - n.fz*2.2;
            glowB.sphere(lx1, sy + 4.0, lz1, 0.44, 0.50, 0.44, [1.0, 0.22, 0.14], 7, 5);
            glowB.sphere(lx2, sy + 4.0, lz2, 0.44, 0.50, 0.44, [1.0, 0.22, 0.14], 7, 5);
            shopSignB.box(sx - n.rx*2.82, sy + 4.3, sz - n.rz*2.82, 0.18, 1.75, 4.6, [1,1,1], n.yaw);
          }

        } else if (scene === 'snowtown') {
          if (i % 4 === 1) {
            for (const side of [-1, 1]) {
              if (side === 1 && i % 24 < 7) continue;
              const dist = hw + 4.8 + ((i * 11 + (side > 0 ? 5 : 2)) % 14);
              const tx = n.x + n.rx * side * dist;
              const ty = groundYAt(i, side, dist) - 0.8;
              const tz = n.z + n.rz * side * dist;
              const sc = 0.85 + ((i * 7) % 5) * 0.14;
              propsB.cyl(tx, ty + 0.9*sc, tz, 0.22*sc, 0.38*sc, 5.4*sc, [0.28, 0.18, 0.12], 6);
              propsB.cyl(tx, ty + 3.5*sc, tz, 0.35*sc, 2.2*sc, 2.5*sc, [0.12, 0.26, 0.18], 8);
              propsB.cyl(tx, ty + 5.2*sc, tz, 0.25*sc, 1.7*sc, 2.2*sc, [0.14, 0.30, 0.21], 8);
              propsB.cyl(tx, ty + 6.6*sc, tz, 0.05*sc, 1.15*sc, 1.8*sc, [0.92, 0.95, 0.99], 8);
            }
          }
          if (i % 34 === 14 && i < count - 20) {
            const side = (i % 68 === 14) ? 1 : -1;
            const dist = hw + 9.2;
            const bx = n.x + n.rx * side * dist;
            const by = groundYAt(i, side, dist) - 1.5;
            const bz = n.z + n.rz * side * dist;
            const bh = (i % 3 === 0) ? 11.5 : 8.5;
            brickB.box(bx, by + bh/2, bz, 7.6, bh, 12.5, [1,1,1], n.yaw);
            propsB.box(bx, by + bh + 0.45, bz, 8.2, 0.9, 13.1, [0.94, 0.96, 1.0], n.yaw);
            if (i % 68 === 14) {
              const cx = bx + n.rx * side * 4.5, cz = bz + n.rz * side * 4.5;
              const topY = by + bh + 11.5;
              propsB.cyl(cx, by + (bh + 11.5)/2, cz, 0.72, 1.45, bh + 11.5, [0.58, 0.25, 0.20], 8);
              propsB.cyl(cx, topY - 1.0, cz, 0.85, 0.85, 0.6, [0.92, 0.92, 0.94], 8);
              this.chimneys.push({ x: cx, y: topY + 0.4, z: cz, s: n.s });
            }
          }
          if (i % 135 === 42 && i < count - 30) {
            const lx = n.x - n.rx*(hw+1.3), ly = n.y - bk, lz = n.z - n.rz*(hw+1.3);
            const rx = n.x + n.rx*(hw+1.3), ry = n.y + bk, rz = n.z + n.rz*(hw+1.3);
            propsB.cyl(lx, ly + 3.8, lz, 0.28, 0.34, 8.2, [0.76, 0.16, 0.14], 7);
            propsB.cyl(rx, ry + 3.8, rz, 0.28, 0.34, 8.2, [0.76, 0.16, 0.14], 7);
            propsB.box(n.x, n.y + 7.2, n.z, hw*2 + 3.4, 0.75, 0.6, [0.84, 0.18, 0.14], n.yaw);
            propsB.box(n.x, n.y + 7.75, n.z, hw*2 + 3.8, 0.35, 0.85, [0.94, 0.96, 1.0], n.yaw);
            for (let k = -2; k <= 2; k++) {
              const lat = k * 2.3;
              glowB.sphere(n.x + n.rx*lat, n.y + 6.3, n.z + n.rz*lat, 0.44, 0.52, 0.44, [1.0, 0.22, 0.12], 7, 5);
            }
          }

        } else if (scene === 'neonviaduct') {
          if (!inTunnel(i)) {
            if (i % 10 === 0) {
              for (const side of [-1, 1]) {
                const px = n.x + n.rx * side * (hw + 0.75);
                const py = n.y + side * bk;
                const pz = n.z + n.rz * side * (hw + 0.75);
                propsB.cyl(px, py + 4.2, pz, 0.11, 0.16, 8.2, [0.34, 0.38, 0.46], 6);
                const armX = px - n.rx * side * 1.1, armZ = pz - n.rz * side * 1.1;
                propsB.box(armX, py + 8.1, armZ, 2.3, 0.14, 0.14, [0.36, 0.40, 0.48], n.yaw);
                const lampCol = (i % 20 === 0) ? [1.0, 0.86, 0.46] : [0.32, 0.92, 1.0];
                glowB.box(px - n.rx*side*2.1, py + 7.95, pz - n.rz*side*2.1, 0.78, 0.18, 0.36, lampCol, n.yaw);
              }
            }
            if (i % 38 === 16) {
              const side = (i % 76 === 16) ? 1 : -1;
              const dist = hw + 3.2;
              const sx = n.x + n.rx * side * dist;
              const sy = n.y + side * bk;
              const sz = n.z + n.rz * side * dist;
              propsB.cyl(sx, sy + 2.8, sz, 0.18, 0.22, 6.2, [0.24, 0.26, 0.34], 6);
              shopSignB.box(sx, sy + 5.8, sz, 0.28, 2.8, 5.8, [1,1,1], n.yaw + (side > 0 ? 0.25 : -0.25));
            }
            if (i % 10 === 4) {
              const dist = hw + 9.5 + ((i * 11) % 10);
              const bx = n.x + n.rx * dist, by = groundYAt(i, 1, dist) - 2.6, bz = n.z + n.rz * dist;
              propsB.cyl(bx, by + 2.8, bz, 1.1, 4.6, 11.0, [0.14, 0.17, 0.25], 6);
            }
          }

        } else if (scene === 'industrial') {
          // --- LEVEL 3: SHENYANG TIEXI HEAVY INDUSTRY AVENUE ---
          // Yellow-black industrial hazard guardrail posts on both sides
          if (i % 4 === 0) {
            for (const side of [-1, 1]) {
              const gx = n.x + n.rx * side * (hw + 0.9), gy = n.y + side * bk, gz = n.z + n.rz * side * (hw + 0.9);
              propsB.box(gx, gy + 0.48, gz, 0.22, 1.1, 0.22, (i % 8 === 0) ? [0.92, 0.64, 0.14] : [0.20, 0.19, 0.20], n.yaw);
            }
          }
          // Overhead Rust-Red Steel Truss Gantry Arches spanning the highway + warm foundry work lights!
          if (i % 26 === 10 && i < count - 20) {
            const lx = n.x - n.rx*(hw+1.5), ly = n.y - bk, lz = n.z - n.rz*(hw+1.5);
            const rx = n.x + n.rx*(hw+1.5), ry = n.y + bk, rz = n.z + n.rz*(hw+1.5);
            const steel = [0.64, 0.22, 0.16], darkSteel = [0.34, 0.24, 0.22];
            propsB.box(lx, ly + 4.4, lz, 0.65, 9.2, 0.65, steel, n.yaw);
            propsB.box(rx, ry + 4.4, rz, 0.65, 9.2, 0.65, steel, n.yaw);
            propsB.box(n.x, n.y + 8.6, n.z, hw*2 + 3.8, 0.55, 0.72, steel, n.yaw);
            propsB.box(n.x, n.y + 9.8, n.z, hw*2 + 3.8, 0.42, 0.55, darkSteel, n.yaw);
            for (let k = -3; k <= 3; k++) {
              propsB.box(n.x + n.rx*(k*2.0), n.y + 9.2, n.z + n.rz*(k*2.0), 0.22, 1.3, 0.30, steel, n.yaw, 0, k%2 ? 0.55 : -0.55);
            }
            glowB.box(n.x - n.rx*3.2, n.y + 8.2, n.z - n.rz*3.2, 1.2, 0.22, 0.45, [1.0, 0.76, 0.28], n.yaw);
            glowB.box(n.x + n.rx*3.2, n.y + 8.2, n.z + n.rz*3.2, 1.2, 0.22, 0.45, [1.0, 0.76, 0.28], n.yaw);
          }
          // Huge Red-Brick Steelworks Halls + Giant Red/White Striped Smokestacks!
          if (i % 30 === 16 && i < count - 20) {
            const side = (i % 60 === 16) ? 1 : -1;
            const dist = hw + 10.5;
            const bx = n.x + n.rx * side * dist, by = groundYAt(i, side, dist) - 1.5, bz = n.z + n.rz * side * dist;
            brickB.box(bx, by + 5.5, bz, 9.2, 11.0, 15.0, [0.95, 0.88, 0.84], n.yaw);
            // Sawtooth industrial roof + blast furnace glow slit
            propsB.box(bx, by + 11.4, bz, 9.6, 1.2, 15.4, [0.30, 0.28, 0.30], n.yaw);
            glowB.box(bx - n.rx*side*4.68, by + 3.0, bz - n.rz*side*4.68, 0.16, 1.4, 8.5, [1.0, 0.48, 0.14], n.yaw);
            // Tall red-and-white striped factory chimney!
            const cx = bx + n.rx * side * 5.8, cz = bz + n.rz * side * 5.8;
            const topY = by + 26.0;
            propsB.cyl(cx, by + 8.0, cz, 1.35, 2.0, 16.0, [0.56, 0.52, 0.50], 10);
            propsB.cyl(cx, by + 18.0, cz, 1.15, 1.35, 4.0, [0.88, 0.20, 0.16], 10);
            propsB.cyl(cx, by + 21.8, cz, 1.00, 1.15, 3.6, [0.94, 0.92, 0.88], 10);
            propsB.cyl(cx, by + 24.8, cz, 0.92, 1.00, 2.4, [0.88, 0.20, 0.16], 10);
            this.chimneys.push({ x: cx, y: topY + 0.5, z: cz, s: n.s });
          }
          // Iconic Hyperboloid Cooling Towers deeply anchored into right industrial skyline!
          if (i % 78 === 34) {
            const dist = hw + 22.0;
            const tx = n.x + n.rx * dist, ty = groundYAt(i, 1, dist) - 6.5, tz = n.z + n.rz * dist;
            propsB.cyl(tx, ty + 9.5, tz, 4.6, 8.6, 19.0, [0.58, 0.56, 0.54], 12);
            propsB.cyl(tx, ty + 22.5, tz, 5.4, 4.6, 7.5, [0.64, 0.62, 0.60], 12);
            this.chimneys.push({ x: tx, y: ty + 26.5, z: tz, s: n.s });
          }

        } else {
          // --- LEVEL 4: HARBIN AURORA ICE & SNOW WORLD (Translucent Ice Castles + Glowing Crystal Arches!) ---
          // Glowing Ice-Sculpture Bollards along BOTH sides of the crystal highway
          if (i % 5 === 0) {
            for (const side of [-1, 1]) {
              const bx = n.x + n.rx * side * (hw + 0.95), by = n.y + side * bk, bz = n.z + n.rz * side * (hw + 0.95);
              const cCol = (i % 10 === 0) ? [0.35, 0.95, 1.0] : [1.0, 0.42, 0.88];
              glowB.cyl(bx, by + 0.95, bz, 0.12, 0.34, 1.9, cCol, 6);
            }
          }
          // Grand Illuminated Ice Castles & Sculpted Ice Pagodas lining both sides!
          if (i % 24 === 8 && i < count - 18) {
            const side = (i % 48 === 8) ? 1 : -1;
            const dist = hw + 10.5;
            const cx = n.x + n.rx * side * dist, cy = groundYAt(i, side, dist) - 1.4, cz = n.z + n.rz * side * dist;
            const hMain = 10.5 + ((i * 5) % 4) * 2.2;
            const tintCol = (i % 3 === 0) ? [0.78, 0.98, 1.0] : ((i % 3 === 1) ? [1.0, 0.82, 0.98] : [0.85, 1.0, 0.88]);
            iceCastleB.box(cx, cy + hMain * 0.5, cz, 7.4, hMain, 10.5, tintCol, n.yaw);
            // Twin corner ice castle turrets + glowing crystal spires!
            for (const fz of [-4.4, 4.4]) {
              const tx = cx + n.fx * fz, tz = cz + n.fz * fz;
              iceCastleB.cyl(tx, cy + hMain * 0.62, tz, 1.65, 1.85, hMain * 1.24, tintCol, 8);
              glowB.cyl(tx, cy + hMain * 1.24 + 2.6, tz, 0.08, 2.0, 5.2, (i % 2 === 0) ? [0.35, 0.98, 0.90] : [1.0, 0.78, 0.32], 8);
            }
            glowB.cyl(cx, cy + hMain + 3.4, cz, 0.12, 2.8, 6.8, [0.42, 0.92, 1.0], 8);
          }
          // Sparkling Aurora Snow-Frosted Pines in outer ice valley
          if (i % 7 === 2) {
            for (const side of [-1, 1]) {
              const dist = hw + 18 + ((i * 13) % 14);
              const tx = n.x + n.rx * side * dist, ty = groundYAt(i, side, dist) - 0.8, tz = n.z + n.rz * side * dist;
              propsB.cyl(tx, ty + 1.0, tz, 0.22, 0.36, 4.5, [0.22, 0.20, 0.26], 6);
              propsB.cyl(tx, ty + 3.8, tz, 0.22, 2.1, 3.0, [0.18, 0.38, 0.48], 7);
              propsB.cyl(tx, ty + 6.0, tz, 0.05, 1.35, 2.4, [0.88, 0.96, 1.0], 7);
            }
          }
          // Dramatic Overhead Glowing Ice-Crystal Festival Arches spanning the highway!
          if (i % 52 === 22 && i < count - 25) {
            const lx = n.x - n.rx*(hw+1.4), ly = n.y - bk, lz = n.z - n.rz*(hw+1.4);
            const rx = n.x + n.rx*(hw+1.4), ry = n.y + bk, rz = n.z + n.rz*(hw+1.4);
            iceCastleB.cyl(lx, ly + 4.4, lz, 0.55, 0.78, 9.0, [0.82, 0.98, 1.0], 8);
            iceCastleB.cyl(rx, ry + 4.4, rz, 0.55, 0.78, 9.0, [0.82, 0.98, 1.0], 8);
            glowB.box(n.x, n.y + 8.3, n.z, hw*2 + 3.6, 0.85, 0.75, [0.38, 0.96, 1.0], n.yaw);
            glowB.cyl(n.x, n.y + 9.9, n.z, 0.10, 1.3, 2.8, [1.0, 0.84, 0.36], 6);
            glowB.cyl(n.x - n.rx*4.2, n.y + 9.4, n.z - n.rz*4.2, 0.08, 0.85, 1.8, [1.0, 0.42, 0.86], 6);
            glowB.cyl(n.x + n.rx*4.2, n.y + 9.4, n.z + n.rz*4.2, 0.08, 0.85, 1.8, [1.0, 0.42, 0.86], 6);
          }
        }
      }

      // --- 4. Build 3D Launch Ramps (5-7 per level on straight/fast sections, outside tunnels!) ---
      const rampCount = 5 + Math.min(3, levelIdx);
      for (let r = 0; r < rampCount; r++) {
        const frac = 0.10 + (r / rampCount) * 0.76;
        let idx = Math.floor(count * frac);
        if (inTunnel(idx) || inTunnel(idx + 3)) idx += 22;
        if (idx >= count - 25) continue;
        const n = this.nodes[idx];
        const rampS = n.s;
        const rampD = (r % 2 === 0) ? 1.8 : -1.5;
        const rLen = 10.5, rW = 3.5, rH = 1.65;
        this.ramps.push({ s: rampS, d: rampD, len: rLen, width: rW, height: rH });

        const p0 = this.worldPos(rampS, rampD, 0.04);
        const p1 = this.worldPos(rampS + rLen, rampD, 0.04);
        const hwR = rW * 0.5;
        const bl = [p0.x - p0.pt.rx*hwR, p0.y, p0.z - p0.pt.rz*hwR];
        const br = [p0.x + p0.pt.rx*hwR, p0.y, p0.z + p0.pt.rz*hwR];
        const tl = [p1.x - p1.pt.rx*hwR, p1.y + rH, p1.z - p1.pt.rz*hwR];
        const tr = [p1.x + p1.pt.rx*hwR, p1.y + rH, p1.z + p1.pt.rz*hwR];
        const gl_ = [p1.x - p1.pt.rx*hwR, p1.y - 0.1, p1.z - p1.pt.rz*hwR];
        const gr_ = [p1.x + p1.pt.rx*hwR, p1.y - 0.1, p1.z + p1.pt.rz*hwR];

        const v0 = rampB.addVert(bl[0], bl[1], bl[2], 0, 0.96, -0.25, [1,1,1], 0, 1);
        const v1 = rampB.addVert(br[0], br[1], br[2], 0, 0.96, -0.25, [1,1,1], 1, 1);
        const v2 = rampB.addVert(tr[0], tr[1], tr[2], 0, 0.96, -0.25, [1,1,1], 1, 0);
        const v3 = rampB.addVert(tl[0], tl[1], tl[2], 0, 0.96, -0.25, [1,1,1], 0, 0);
        rampB.quad(v0, v1, v2, v3);

        const sc = (scene === 'neonviaduct' || scene === 'icefestival') ? [0.22, 0.25, 0.36] : [0.58, 0.38, 0.20];
        const s0 = propsB.addVert(bl[0], bl[1], bl[2], -p0.pt.rx, 0, -p0.pt.rz, sc);
        const s1 = propsB.addVert(tl[0], tl[1], tl[2], -p0.pt.rx, 0, -p0.pt.rz, sc);
        const s2 = propsB.addVert(gl_[0], gl_[1], gl_[2], -p0.pt.rx, 0, -p0.pt.rz, sc);
        propsB.tri(s0, s1, s2);
        const s3 = propsB.addVert(br[0], br[1], br[2], p0.pt.rx, 0, p0.pt.rz, sc);
        const s4 = propsB.addVert(gr_[0], gr_[1], gr_[2], p0.pt.rx, 0, p0.pt.rz, sc);
        const s5 = propsB.addVert(tr[0], tr[1], tr[2], p0.pt.rx, 0, p0.pt.rz, sc);
        propsB.tri(s3, s4, s5);
        glowB.box((tl[0]+tr[0])/2, (tl[1]+tr[1])/2 + 0.06, (tl[2]+tr[2])/2, rW + 0.16, 0.16, 0.22, [0.22, 0.94, 1.0], p1.pt.yaw);
      }

      // --- 4.2 NEW: 3D GLOWING GRIND RAILS (4-6 elevated rails per level for Spark Grinding!) ---
      const railCount = 4 + Math.min(2, Math.floor(levelIdx * 0.6));
      const railCol = scene === 'icefestival' ? [0.32, 0.98, 1.0]
        : scene === 'neonviaduct' ? [1.0, 0.32, 0.84]
        : [1.0, 0.78, 0.22];
      for (let r = 0; r < railCount; r++) {
        const frac = 0.075 + (r / railCount) * 0.78;
        let rS = this.totalLen * frac;
        if (this.ramps.some(rmp => Math.abs(rmp.s - rS) < 38)) rS += 24;
        if (rS > this.totalLen - 120) continue;
        const rD = (r % 2 === 0) ? -3.1 : 3.1;
        const rLen = 32.0;
        const rH = 0.92;
        this.rails.push({ s: rS, d: rD, len: rLen, height: rH, hit: false });
        // Build stanchions & continuous glowing rail segments following road curvature
        const segs = 8;
        const segL = rLen / segs;
        for (let k = 0; k < segs; k++) {
          const pA = this.worldPos(rS + k * segL, rD, rH);
          const pB = this.worldPos(rS + (k + 1) * segL, rD, rH);
          glowB.limb(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z, 0.13, 0.13, railCol, 7);
          if (k % 2 === 0 || k === segs - 1) {
            const pG = this.worldPos(rS + k * segL, rD, 0.0);
            propsB.cyl(pG.x, pG.y + rH * 0.5, pG.z, 0.08, 0.11, rH, [0.30, 0.32, 0.36], 6);
          }
        }
        // Bright entry beacon ring at rail entrance so players immediately spot grindable rails!
        const pEntry = this.worldPos(rS, rD, rH + 0.18);
        glowB.sphere(pEntry.x, pEntry.y, pEntry.z, 0.26, 0.26, 0.26, [1.0, 0.96, 0.62], 8, 6);
      }

      // --- 4.5 Level-Specific Road Surface Zones (Ice Patches / Boost Pads / Steam Vents!) ---
      const zoneB = new MeshBuilder();
      const zoneType = scene === 'snowtown' ? 'ice'
        : scene === 'industrial' ? 'steam'
        : 'boost';
      const zoneCount = scene === 'snowtown' ? 6 : (scene === 'icefestival' || scene === 'neonviaduct' ? 7 : 6);
      for (let z = 0; z < zoneCount; z++) {
        const frac = 0.065 + (z / zoneCount) * 0.80;
        const zS = this.totalLen * frac;
        if (this.ramps.some(r => Math.abs(r.s - zS) < 28)) continue;
        const zD = (z % 2 === 0) ? -1.2 : 1.4;
        const zLen = zoneType === 'ice' ? 24.0 : (zoneType === 'steam' ? 9.5 : 12.0);
        const zW = zoneType === 'ice' ? 5.0 : (zoneType === 'steam' ? 4.0 : 3.4);
        this.zones.push({ type: zoneType, s: zS, d: zD, len: zLen, width: zW, cooldown: 0 });
        const segs = zoneType === 'ice' ? 6 : 3;
        const segL = zLen / segs;
        for (let k = 0; k < segs; k++) {
          const p0 = this.worldPos(zS + k * segL, zD, 0.05);
          const p1 = this.worldPos(zS + (k + 1) * segL, zD, 0.05);
          const hwZ = zW * 0.5;
          const v0 = zoneB.addVert(p0.x - p0.pt.rx*hwZ, p0.y, p0.z - p0.pt.rz*hwZ, 0, 1, 0, [1,1,1], 0, k / segs);
          const v1 = zoneB.addVert(p0.x + p0.pt.rx*hwZ, p0.y, p0.z + p0.pt.rz*hwZ, 0, 1, 0, [1,1,1], 1, k / segs);
          const v2 = zoneB.addVert(p1.x + p1.pt.rx*hwZ, p1.y, p1.z + p1.pt.rz*hwZ, 0, 1, 0, [1,1,1], 1, (k + 1) / segs);
          const v3 = zoneB.addVert(p1.x - p1.pt.rx*hwZ, p1.y, p1.z - p1.pt.rz*hwZ, 0, 1, 0, [1,1,1], 0, (k + 1) / segs);
          zoneB.quad(v0, v1, v2, v3);
        }
      }

      // --- 4.8 Endless Mode Checkpoint Gates (3 glowing gates spaced along the loop!) ---
      const cpPolesB = new MeshBuilder();
      const cpBannerB = new MeshBuilder();
      [0.26, 0.52, 0.78].forEach((frac, idx) => {
        let cIdx = Math.floor(count * frac);
        if (inTunnel(cIdx)) cIdx += 18;
        if (cIdx >= count - 20) return;
        const cn = this.nodes[cIdx];
        const cbk = Math.sin(cn.bank) * hw;
        this.checkpoints.push({ s: cn.s, id: idx, passedLap: -1 });
        cpPolesB.cyl(cn.x - cn.rx*(hw+1.2), cn.y - cbk + 3.6, cn.z - cn.rz*(hw+1.2), 0.22, 0.26, 7.6, [0.16, 0.92, 0.68], 8);
        cpPolesB.cyl(cn.x + cn.rx*(hw+1.2), cn.y + cbk + 3.6, cn.z + cn.rz*(hw+1.2), 0.22, 0.26, 7.6, [0.16, 0.92, 0.68], 8);
        cpBannerB.box(cn.x, cn.y + 6.4, cn.z, hw*2 + 2.8, 1.65, 0.26, [1,1,1], cn.yaw);
      });
      if (cpPolesB.idx.length) this.checkpointMeshes.push({ mesh: cpPolesB.upload(null, 0.2, 1.0, 0.95), mat: M4.create() });
      if (cpBannerB.idx.length) this.checkpointMeshes.push({ mesh: cpBannerB.upload(TEX.checkpointBanner, 0.15, 1.0, 0.9), mat: M4.create() });

      // --- 5. Finish Line Gantry ---
      const fn = this.nodes[count - 12];
      const fbk = Math.sin(fn.bank) * hw;
      propsB.cyl(fn.x - fn.rx*(hw+1.2), fn.y - fbk + 3.6, fn.z - fn.rz*(hw+1.2), 0.22, 0.26, 7.6, [0.88,0.22,0.18], 8);
      propsB.cyl(fn.x + fn.rx*(hw+1.2), fn.y + fbk + 3.6, fn.z + fn.rz*(hw+1.2), 0.22, 0.26, 7.6, [0.88,0.22,0.18], 8);
      const finishB = new MeshBuilder();
      finishB.box(fn.x, fn.y + 6.4, fn.z, hw*2 + 2.8, 1.8, 0.25, [1,1,1], fn.yaw);

      this.meshes.push({ mesh: propsB.upload(null, 0.14), mat: M4.create() });
      if (glowB.idx.length) this.meshes.push({ mesh: glowB.upload(null, 0.0, 1.0, 1.35), mat: M4.create() });
      if (signB.idx.length) this.meshes.push({ mesh: signB.upload(TEX.chevron, 0.2), mat: M4.create() });
      if (shopSignB.idx.length) {
        const signTex = scene === 'neonviaduct' ? TEX.neonSign : TEX.shopSign;
        this.meshes.push({ mesh: shopSignB.upload(signTex, 0.2, 1.0, scene === 'neonviaduct' ? 1.15 : 0.0), mat: M4.create() });
      }
      if (brickB.idx.length) this.meshes.push({ mesh: brickB.upload(TEX.brickWall, 0.12), mat: M4.create() });
      if (iceCastleB.idx.length) this.meshes.push({ mesh: iceCastleB.upload(TEX.iceCastle, 0.78, 1.0, 0.48), mat: M4.create() });
      if (rampB.idx.length) this.meshes.push({ mesh: rampB.upload(TEX.ramp, 0.35, 1.0, 0.35), mat: M4.create() });
      if (zoneB.idx.length) {
        const zTex = zoneType === 'ice' ? TEX.icePatch : (zoneType === 'steam' ? TEX.steamVent : TEX.boostPad);
        const zEmit = zoneType === 'ice' ? 0.22 : (zoneType === 'steam' ? 0.72 : (scene === 'neonviaduct' || scene === 'icefestival' ? 1.25 : 0.65));
        this.meshes.push({ mesh: zoneB.upload(zTex, 0.85, 0.92, zEmit), mat: M4.create(), blend: true });
      }
      this.meshes.push({ mesh: finishB.upload(TEX.finishBanner, 0.15, 1.0, (scene === 'neonviaduct' || scene === 'icefestival') ? 0.75 : 0.0), mat: M4.create() });
    },

    sample(s) {
      const clamped = Math.max(0, Math.min(this.totalLen - 0.01, s));
      const f = clamped / this.step;
      const i = Math.min(this.nodes.length - 2, Math.floor(f));
      const t = f - i;
      const a = this.nodes[i], b = this.nodes[i+1];
      const lerp = (u, v) => u + (v - u) * t;
      let dy = b.yaw - a.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      const yaw = a.yaw + dy * t;
      return {
        x: lerp(a.x, b.x), y: lerp(a.y, b.y), z: lerp(a.z, b.z),
        yaw, k: lerp(a.k, b.k), slope: lerp(a.slope, b.slope), bank: lerp(a.bank, b.bank),
        fx: Math.sin(yaw), fz: Math.cos(yaw), rx: -Math.cos(yaw), rz: Math.sin(yaw)
      };
    },

    worldPos(s, d, yOff = 0) {
      const pt = this.sample(s);
      const bankY = Math.sin(pt.bank) * d;
      return {
        x: pt.x + pt.rx * d,
        y: pt.y + bankY + yOff,
        z: pt.z + pt.rz * d,
        pt
      };
    }
  };

  // --- Shader 3: Fullscreen 2D UI/HUD Overlay Compositor (Zero HTML DOM!) ---
  const uiProg = createProgram(`
    attribute vec2 aPos;
    varying vec2 vUV;
    void main() {
      vUV = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `, `
    precision mediump float;
    uniform sampler2D uTex;
    varying vec2 vUV;
    void main() {
      gl_FragColor = texture2D(uTex, vUV);
    }
  `);
  const uiLoc = {
    aPos: gl.getAttribLocation(uiProg, 'aPos'),
    uTex: gl.getUniformLocation(uiProg, 'uTex')
  };
  const uiTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, uiTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  function drawUIOverlay(uiCanvas) {
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(uiProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, uiTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, uiCanvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.uniform1i(uiLoc.uTex, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyQuadBuf);
    gl.enableVertexAttribArray(uiLoc.aPos);
    gl.vertexAttribPointer(uiLoc.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }

  buildModels();

  return {
    BOARDS, SKILLS, LEVELS, SAVE_KEY, save, persistSave,
    Sound, M4,
    skyProg, skyLoc, skyQuadBuf,
    mainProg, loc,
    TEX, Models, Track,
    disposeMesh, drawMesh, drawUIOverlay,
    _mA, _mB, _mC, _mD, _projMat, _viewMat
  };
}

module.exports = { initWorld };
