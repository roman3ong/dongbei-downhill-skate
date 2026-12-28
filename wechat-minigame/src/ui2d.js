'use strict';

/**
 * Native Canvas 2D UI, HUD, Minimap, VHS Overlay & Multi-Touch Controller
 * for WeChat Mini Game (Zero HTML/CSS DOM dependencies).
 */
function createUI2D(platform) {
  const hitBoxes = [];
  const touchButtons = [];
  const activeTouchMap = new Map(); // touchId -> { key, instant }
  const btnFlashUntil = {}; // key -> timestamp ms

  // Gesture state for Menu carousel, Garage scroll & 3D Turntable drag
  const gesture = {
    id: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    zone: null // 'levelStrip' | 'garageGrid' | 'garageStage' | null
  };

  let levelStripRect = null;
  let levelStripMaxScroll = 0;
  let garageGridRect = null;
  let garageGridMaxScroll = 0;
  let garageStageMaxY = 0;

  // --- Portable Canvas Drawing Primitives (No ctx.roundRect dependency!) ---
  function rrPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  }

  function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    rrPath(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.2; ctx.stroke(); }
  }

  const NO_LINE_START = /^[】）》」』！!？?，,。.；;：:、…]/;
  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines) {
    let line = '';
    let lines = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        if (NO_LINE_START.test(ch) && ctx.measureText(test).width <= maxW + 10) {
          line = test;
          continue;
        }
        lines++;
        if (lines >= maxLines) {
          let out = line;
          while (out.length > 1 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
          ctx.fillText(out + '…', x, y + (lines - 1) * lineH);
          return;
        }
        if (NO_LINE_START.test(ch) && line.length > 1) {
          const carry = line.slice(-1);
          ctx.fillText(line.slice(0, -1), x, y + (lines - 1) * lineH);
          line = carry + ch;
        } else {
          ctx.fillText(line, x, y + (lines - 1) * lineH);
          line = ch;
        }
      } else {
        line = test;
      }
    }
    if (line && lines < maxLines) {
      ctx.fillText(line, x, y + lines * lineH);
    }
  }

  function addHit(x, y, w, h, onTap, clipRect) {
    hitBoxes.push({ x, y, w, h, onTap, clipRect: clipRect || null });
  }

  function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  const BANNER_COLORS = {
    coast:       ['#e88424', '#8e3214'],
    snowtown:    ['#5486b8', '#223e5e'],
    neonviaduct: ['#982290', '#201858'],
    industrial:  ['#bf4b18', '#422214'],
    icefestival: ['#19a89e', '#26348c']
  };

  const MODE_CAPTIONS = {
    race: '与 5 路奇葩滑手同坡狂飙，吃金币、磨滑轨、抢礼盒冲第一！',
    time: '纯享弯道刷榜：刷新纪录自动存档为半透明幻影车，下局同屏追赶！',
    endless: '无限循环赛道生存挑战！穿越绿色检查点门 +16秒 续命，冲极限高分！'
  };

  // --- 1. Post-VFX (Sun Flare, Rocket Vignette, Speed Lines, VHS Scanlines) ---
  function drawPostVFX(ctx, W, H, State, camFwd, camRight, camUp, lvl) {
    if (lvl && (lvl.sceneType === 'coast' || lvl.sceneType === 'industrial')) {
      const sd = lvl.sunDir;
      const sl = Math.hypot(sd[0], sd[1], sd[2]) || 1;
      const sx = sd[0] / sl, sy = sd[1] / sl, sz = sd[2] / sl;
      const align = sx * camFwd[0] + sy * camFwd[1] + sz * camFwd[2];
      if (align > 0.15) {
        const rx = sx * camRight[0] + sy * camRight[1] + sz * camRight[2];
        const uy = sx * camUp[0] + sy * camUp[1] + sz * camUp[2];
        const sunX = W * (0.5 + rx * 0.58);
        const sunY = H * (0.5 - uy * 0.58);
        const strength = Math.min(0.38, (align - 0.15) * 0.44);
        const grad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.max(W, H) * 0.55);
        grad.addColorStop(0, `rgba(255,224,148,${strength})`);
        grad.addColorStop(0.35, `rgba(255,168,72,${strength * 0.4})`);
        grad.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
    }

    if (State.screen === 'playing' && State.player) {
      const p = State.player;
      const mph = p.speed * 2.237;
      const t = platform.now() * 0.001;

      if (p.skillActive === 'rocket_flame' || p.padBoostTimer > 0) {
        const isPad = p.skillActive !== 'rocket_flame';
        const pulse = (isPad ? 0.14 : 0.24) + Math.sin(t * 24) * 0.05;
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        vig.addColorStop(0, isPad ? 'rgba(40,220,255,0)' : 'rgba(255,120,20,0)');
        vig.addColorStop(1, isPad ? `rgba(40,220,255,${pulse})` : `rgba(255,92,18,${pulse})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      if (mph >= 48) {
        const intensity = Math.min(1, (mph - 48) / 38);
        const count = Math.floor(12 + intensity * 22);
        ctx.save();
        ctx.strokeStyle = p.skillActive === 'rocket_flame'
          ? `rgba(255,168,60,${0.32 * intensity})`
          : `rgba(255,248,230,${0.14 * intensity})`;
        ctx.lineWidth = p.skillActive === 'rocket_flame' ? 2.0 : 1.3;
        const cx = W * 0.5, cy = H * 0.46;
        const tf = platform.now() * 0.016;
        for (let i = 0; i < count; i++) {
          const ang = (i * 2.39996 + Math.floor(tf) * 0.37) % (Math.PI * 2);
          const r1 = Math.min(W, H) * (0.34 + ((i * 17) % 10) * 0.02);
          const r2 = r1 + 52 + intensity * 110;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Subtle 1995 VHS scanlines & warm edge vignette when enabled
    if (State.vhs) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.075)';
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.4);
      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(18,8,2,0.34)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // --- 2. Live Minimap ---
  function drawMinimap(ctx, mx, my, mw, mh, State, Track, helpers) {
    const p = State.player;
    if (!p) return;
    ctx.save();
    fillRR(ctx, mx, my, mw, mh, 12, 'rgba(16,12,10,0.68)', 'rgba(255,220,160,0.28)', 1.2);
    rrPath(ctx, mx + 2, my + 2, mw - 4, mh - 4, 10);
    ctx.clip();

    const cur = Track.sample(p.s);
    const scale = (mw / 118) * 0.42;
    const toMini = (wx, wz) => {
      const dx = wx - cur.x, dz = wz - cur.z;
      const rightDist = dx * cur.rx + dz * cur.rz;
      const fwdDist = dx * cur.fx + dz * cur.fz;
      return [mx + mw * 0.5 + rightDist * scale, my + mh * 0.78 - fwdDist * scale];
    };

    for (let ds = -40; ds <= 240; ds += 8) {
      const a = Track.sample(p.s + ds);
      const b = Track.sample(p.s + ds + 8);
      const pa = toMini(a.x, a.z), pb = toMini(b.x, b.z);
      const sharp = Math.abs(a.k) > 0.012;
      ctx.strokeStyle = sharp ? '#ff4d3d' : 'rgba(255,255,255,0.78)';
      ctx.lineWidth = sharp ? 3.8 : 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    }

    for (const rl of Track.rails) {
      if (Math.abs(rl.s - p.s) > 230) continue;
      const ra = Track.worldPos(rl.s, rl.d, 0);
      const rb = Track.worldPos(rl.s + rl.len, rl.d, 0);
      const p1 = toMini(ra.x, ra.z), p2 = toMini(rb.x, rb.z);
      ctx.strokeStyle = '#ffd54a';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }

    for (const z of Track.zones) {
      if (Math.abs(z.s - p.s) > 230) continue;
      const zp = Track.worldPos(z.s + z.len * 0.5, z.d, 0);
      const pm = toMini(zp.x, zp.z);
      ctx.fillStyle = z.type === 'ice' ? '#90e8ff' : (z.type === 'steam' ? '#ff9d2e' : '#ff52d9');
      ctx.fillRect(pm[0] - 2.5, pm[1] - 2.5, 5, 5);
    }

    for (const rmp of Track.ramps) {
      if (Math.abs(rmp.s - p.s) > 230) continue;
      const rp = Track.worldPos(rmp.s, rmp.d, 0);
      const pm = toMini(rp.x, rp.z);
      ctx.fillStyle = '#38f0ff';
      ctx.fillRect(pm[0] - 3, pm[1] - 1.8, 6, 3.6);
    }

    if (State.mode === 'endless') {
      for (const cp of Track.checkpoints) {
        if (Math.abs(cp.s - p.s) > 250) continue;
        const cpos = Track.sample(cp.s);
        const pm = toMini(cpos.x, cpos.z);
        ctx.fillStyle = '#42ffd2';
        ctx.fillRect(pm[0] - 5, pm[1] - 1.8, 10, 3.6);
      }
    }

    for (const pk of State.pickups) {
      if (pk.collected || pk.type !== 'box' || Math.abs(pk.s - p.s) > 220) continue;
      const bp = Track.worldPos(pk.s, pk.d, 0);
      const pm = toMini(bp.x, bp.z);
      ctx.fillStyle = '#ffd644';
      ctx.fillRect(pm[0] - 2, pm[1] - 2, 4, 4);
    }

    for (const r of State.rivals) {
      if (Math.abs(r.s - p.s) > 260) continue;
      const rpt = Track.sample(r.s);
      const pr = toMini(rpt.x, rpt.z);
      ctx.fillStyle = '#55c6ff';
      ctx.beginPath(); ctx.arc(pr[0], pr[1], 3, 0, Math.PI * 2); ctx.fill();
    }

    if (State.mode === 'time' && State.ghostActive) {
      const gs = helpers.sampleGhostAt(State.ghostActive, State.time);
      if (gs && !gs.finished && Math.abs(gs.s - p.s) <= 260) {
        const gpt = Track.sample(gs.s);
        const pg = toMini(gpt.x, gpt.z);
        ctx.fillStyle = '#c8ffff';
        ctx.beginPath(); ctx.arc(pg[0], pg[1], 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    const px = mx + mw * 0.5, py = my + mh * 0.78;
    ctx.fillStyle = '#5ef289';
    ctx.beginPath();
    ctx.moveTo(px, py - 6);
    ctx.lineTo(px - 4.5, py + 4.5);
    ctx.lineTo(px + 4.5, py + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- 3. In-Game HUD + Ergonomic 7-Button Multi-Touch Cluster ---
  function drawInGameHUD(ctx, W, H, win, State, Track, helpers) {
    const p = State.player;
    if (!p) return;
    const lvl = helpers.LEVELS[State.levelIdx] || helpers.LEVELS[0];
    const isEndless = State.mode === 'endless';
    const topY = win.safeTop + 4;
    const rightSafeTop = Math.max(topY, (win.capsule ? win.capsule.bottom : topY) + 8);
    const botPad = win.safeBottom + 10;

    // Retro REC dot & label (during active play only)
    if (State.vhs) {
      const blinkOn = Math.floor(platform.now() / 500) % 2 === 0;
      if (blinkOn) {
        ctx.fillStyle = '#ff2d2d';
        ctx.beginPath(); ctx.arc(18, topY + 7, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('录像中 · 奇葩滑板', 28, topY + 7);
    }

    // Top-Left Timer + Mode Pill + Rank + Progress Bar
    const timerY = topY + (State.vhs ? 22 : 6);
    const timeStr = isEndless ? State.endlessTimer.toFixed(1) : State.time.toFixed(1);
    const urgent = isEndless && State.endlessTimer < 10.0;
    ctx.save();
    ctx.font = 'italic 900 28px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    ctx.fillStyle = urgent ? '#ff5c4a' : '#fff8ec';
    ctx.fillText(timeStr, 14, timerY);
    const tW = ctx.measureText(timeStr).width;
    ctx.restore();

    const modeTxt = isEndless ? `无尽 第${State.endlessLap}圈` : (State.mode === 'time' ? '影子计时' : '街坊竞速');
    const modeW = isEndless ? 68 : 58;
    fillRR(ctx, 22 + tW, timerY + 5, modeW, 20, 6, 'rgba(217,56,41,0.88)', 'rgba(255,220,145,0.55)', 1);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(modeTxt, 22 + tW + modeW * 0.5, timerY + 15);

    const rank = helpers.getPlayerRank();
    const rankStr = isEndless
      ? `${lvl.shortName} · ${(State.endlessDist / 1000).toFixed(2)}公里 · ${State.endlessCheckpoints}门`
      : (State.mode === 'race'
          ? `${lvl.shortName} · 第 ${rank} / 6 名`
          : `${lvl.shortName} · 单人计时${State.ghostActive ? ' ⚡' : ''}`);
    ctx.save();
    ctx.font = 'bold 11.5px sans-serif';
    ctx.fillStyle = '#ffe59e';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 4;
    ctx.fillText(rankStr, 14, timerY + 32);
    ctx.restore();

    // Progress Bar
    const pbY = timerY + 49;
    const pbW = Math.min(156, W * 0.40);
    const progFrac = isEndless
      ? Math.min(1, State.endlessTimer / 45)
      : Math.min(1, Math.max(0, p.s / (Track.finishS || 1)));
    fillRR(ctx, 14, pbY, pbW, 6, 3, 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.25)', 1);
    if (progFrac > 0.01) {
      const pg = ctx.createLinearGradient(14, pbY, 14 + pbW, pbY);
      pg.addColorStop(0, '#ffd84a'); pg.addColorStop(1, '#ff4d2e');
      fillRR(ctx, 14, pbY, Math.max(6, pbW * progFrac), 6, 3, pg);
    }

    // Ghost Split Delta
    if (State.mode === 'time' && State.ghostActive && State.ghostDeltaSec !== null) {
      const ahead = State.ghostDeltaSec <= 0;
      const dTxt = `⚡ ${ahead ? '领先' : '落后'} ${ahead ? '-' : '+'}${Math.abs(State.ghostDeltaSec).toFixed(1)}秒`;
      fillRR(ctx, 14, pbY + 11, 118, 20, 6,
        ahead ? 'rgba(24,132,76,0.86)' : 'rgba(182,42,36,0.86)',
        ahead ? '#7cffae' : '#ff988a', 1);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(dTxt, 14 + 59, pbY + 21);
    }

    // Top-Right Toolbar (Cleanly below WeChat's native top-right capsule!) + Minimap
    const tbH = 26;
    const btns = [
      { label: '暂停', w: 40, on: false, fn: () => helpers.pauseGame() },
      { label: '复古', w: 38, on: State.vhs, fn: () => helpers.toggleVHS() },
      { label: helpers.isAudioEnabled() ? '🔊' : '🔇', w: 34, on: helpers.isAudioEnabled(), fn: () => helpers.toggleAudio() }
    ];
    let bx = W - 12;
    for (let i = btns.length - 1; i >= 0; i--) {
      const b = btns[i];
      bx -= b.w;
      fillRR(ctx, bx, rightSafeTop, b.w, tbH, 7,
        b.on ? 'rgba(217,56,41,0.92)' : 'rgba(20,14,11,0.78)',
        b.on ? '#ffd97d' : 'rgba(255,220,160,0.34)', 1.2);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, bx + b.w * 0.5, rightSafeTop + tbH * 0.5);
      addHit(bx - 3, rightSafeTop - 3, b.w + 6, tbH + 6, b.fn);
      bx -= 5;
    }

    const mmSize = W < 420 ? 84 : 104;
    drawMinimap(ctx, W - 12 - mmSize, rightSafeTop + tbH + 6, mmSize, mmSize, State, Track, helpers);

    // Combo Bar (x1.5 -> x8.0) neatly anchored below top-left progress bar so it never collides with toolbar or rank text
    const hasGhostPill = (State.mode === 'time' && State.ghostActive && State.ghostDeltaSec !== null);
    if (p.combo > 1 && p.comboTimer > 0) {
      const cw = 128, cx = 14, cy = pbY + (hasGhostPill ? 36 : 11);
      fillRR(ctx, cx, cy, cw, 30, 9, 'rgba(26,15,10,0.84)', 'rgba(255,194,74,0.68)', 1.3);
      ctx.fillStyle = '#ffe582'; ctx.font = 'italic 900 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(`🔥 连击 ×${p.combo.toFixed(1)}`, cx + cw * 0.5, cy + 4);
      fillRR(ctx, cx + 10, cy + 21, cw - 20, 5, 2.5, 'rgba(255,255,255,0.18)');
      const cf = Math.min(1, Math.max(0, p.comboTimer / 4.8));
      fillRR(ctx, cx + 10, cy + 21, Math.max(4, (cw - 20) * cf), 5, 2.5, '#ff8c24');
    }

    // Sharp Bend Alert (centered cleanly below combo/progress row with breathing room from minimap)
    if (State.bendAlert && State.bendAlert.show) {
      const by = Math.max(pbY + (hasGhostPill ? 72 : 48), H * 0.215);
      const bw = Math.min(188, W - 28), bx2 = (W - bw) * 0.5;
      fillRR(ctx, bx2, by, bw, 42, 10, 'rgba(180,28,22,0.88)', '#ffd866', 1.5);
      ctx.fillStyle = '#fff'; ctx.font = 'italic 900 16px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(State.bendAlert.title, W * 0.5, by + 5);
      ctx.fillStyle = '#ffe999'; ctx.font = 'bold 10px sans-serif';
      ctx.fillText('急弯预警 · 按住右下【漂移】压弯', W * 0.5, by + 26);
    }

    // Gift Box Roulette Pill
    if (State.roulette) {
      const ry = Math.max(pbY + 98, H * 0.275);
      const rw = 212, rx = (W - rw) * 0.5;
      const g = ctx.createLinearGradient(rx, ry, rx + rw, ry + 36);
      g.addColorStop(0, '#c7281a'); g.addColorStop(1, '#eb8422');
      fillRR(ctx, rx, ry, rw, 36, 10, g, '#ffe78a', 2);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${State.roulette.displayIcon || '🎁'} ${State.roulette.displayText || '礼盒开启中...'}`, W * 0.5, ry + 18);
    }

    // Floating Callouts Stack
    if (State.callouts.length) {
      let cy = Math.max(pbY + 140, H * 0.33);
      for (let i = Math.max(0, State.callouts.length - 3); i < State.callouts.length; i++) {
        const c = State.callouts[i];
        const alpha = Math.min(1, c.life / 0.35);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 12px sans-serif';
        const tw = Math.min(W - 32, ctx.measureText(c.text).width + 24);
        fillRR(ctx, (W - tw) * 0.5, cy, tw, 24, 8, 'rgba(22,14,10,0.82)', 'rgba(255,204,112,0.5)', 1.2);
        ctx.fillStyle = '#ffe59c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.text, W * 0.5, cy + 12);
        ctx.restore();
        cy += 28;
      }
    }

    // Countdown Big Number
    if (State.screen === 'countdown' && State.countdownText) {
      ctx.save();
      ctx.font = 'italic 900 72px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = '#8f1d12'; ctx.shadowOffsetY = 6; ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff6dc';
      ctx.fillText(State.countdownText, W * 0.5, H * 0.40);
      ctx.restore();
    }

    // Ergonomic 7-Button Touch Cluster Geometry (Zero Overlap on 390×844!)
    const btnS = W < 360 ? 54 : 62;
    const gap = 10;
    const row1Y = H - botPad - btnS;
    const row2Y = row1Y - btnS - 10;
    const infoBaseY = row2Y - 12;

    // Trick Meters right above bottom HUD
    const meterY = infoBaseY - 96;
    if (p.grindingRail) {
      drawTrickPill(ctx, W * 0.5, meterY, `⚡ 滑轨研磨 ${Math.round(p.grindDist)}米`, `+${Math.round(p.grindPts)}`, 'rgba(130,68,8,0.88)', '#ffd54a');
    } else if (p.yOff > 0.35 && (Math.abs(p.airSpinDeg) > 35 || Math.abs(p.airFlipDeg) > 35 || p.airTrickPts > 0)) {
      const degTxt = p.airTrickLabel || (Math.abs(p.airFlipDeg) > Math.abs(p.airSpinDeg)
        ? `🤸 空翻 ${Math.round(Math.abs(p.airFlipDeg))}°`
        : `🌀 旋转 ${Math.round(Math.abs(p.airSpinDeg))}°`);
      drawTrickPill(ctx, W * 0.5, meterY, degTxt, p.airTrickPts > 0 ? `+${p.airTrickPts}` : '继续转!', 'rgba(14,72,96,0.88)', '#5cf0ff');
    } else if (p.driftActive && p.driftDistFt > 8) {
      drawTrickPill(ctx, W * 0.5, meterY, `🔥 漂移 ${Math.max(1, Math.round(p.driftDistFt * 0.35))} 米`, `+${Math.round(p.driftPts)}`, 'rgba(26,15,10,0.84)', '#ffd466');
    }

    // Bottom-Left: Speedometer + Clickable Skill Energy Bar (right above Left Touch Controls)
    const mph = Math.round(p.speed * 2.237);
    ctx.save();
    ctx.font = 'italic 900 34px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 8;
    ctx.fillStyle = mph >= 78 ? '#ff8b3d' : (mph >= 56 ? '#ffd86b' : '#ffffff');
    const spdStr = String(mph);
    ctx.fillText(spdStr, 14, infoBaseY - 30);
    const spdW = ctx.measureText(spdStr).width;
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = 'rgba(255,245,224,0.84)';
    ctx.fillText('公里/时', 18 + spdW, infoBaseY - 34);
    ctx.restore();

    // Skill Bar Box
    const skW = 148, skH = 26, skX = 14, skY = infoBaseY - 26;
    const pct = Math.min(100, Math.max(0, Math.floor(p.energy)));
    let skLabel, skFrac, skReady, skBtnSub;
    if (p.skillTimer > 0 && p.skillActive) {
      const aDef = helpers.getSkillDef(p.skillActive);
      skLabel = `${aDef.short} ${p.skillTimer.toFixed(1)}秒`;
      skFrac = Math.min(1, p.skillTimer / (aDef.duration || 3.6));
      skReady = true;
      skBtnSub = `${p.skillTimer.toFixed(1)}秒`;
    } else {
      const shortName = p.skill.id === 'none' ? '随机大招' : p.skill.short;
      skReady = p.energy >= 100;
      skLabel = skReady ? `⚡ 点我放 ${shortName}!` : `${shortName} · ${pct}%`;
      skFrac = p.energy / 100;
      skBtnSub = skReady ? '可放!' : `${pct}%`;
    }
    fillRR(ctx, skX, skY, skW, skH, 8,
      skReady ? 'rgba(235,105,24,0.92)' : 'rgba(18,12,9,0.78)',
      skReady ? '#ffe275' : 'rgba(255,224,165,0.32)', skReady ? 1.8 : 1.2);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(skLabel, skX + 8, skY + 9);
    fillRR(ctx, skX + 8, skY + 17, skW - 16, 5, 2.5, 'rgba(255,255,255,0.18)');
    if (skFrac > 0.01) {
      fillRR(ctx, skX + 8, skY + 17, Math.max(4, (skW - 16) * skFrac), 5, 2.5, skReady ? '#fff29c' : '#ff9d2e');
    }
    addHit(skX - 4, skY - 4, skW + 8, skH + 8, () => {
      btnFlashUntil.skill = platform.now() + 180;
      helpers.activateSkill();
    });

    // Bottom-Right: Live 3-Star Pill + Coins/Boxes/Grinds + Score
    const mStars = helpers.evalMissions().stars;
    fillRR(ctx, W - 14 - 58, infoBaseY - 76, 58, 20, 99, 'rgba(20,14,10,0.82)', 'rgba(255,204,88,0.45)', 1.2);
    ctx.fillStyle = '#ffd966'; ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`⭐ ${mStars}/3`, W - 14 - 29, infoBaseY - 66);

    ctx.save();
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 11.5px sans-serif';
    ctx.fillText(`🪙${p.runCoins}  🎁${p.runBoxes}  ⚡${p.grindCount}`, W - 14, infoBaseY - 36);
    ctx.fillStyle = '#ffffff'; ctx.font = 'italic 900 28px sans-serif';
    ctx.fillText(p.score.toLocaleString(), W - 14, infoBaseY - 8);
    ctx.fillStyle = 'rgba(255,245,224,0.80)'; ctx.font = 'bold 10px sans-serif';
    ctx.fillText('特技总分', W - 14, infoBaseY + 2);
    ctx.restore();

    // Draw 7 Ergonomic Touch Controls
    const padL = 14, padR = W - 14;
    const nowTs = platform.now();
    const touchedKeys = new Set();
    activeTouchMap.forEach((v) => touchedKeys.add(v.key));
    const tDefs = [
      { key: 'left',  x: padL, y: row1Y, w: btnS, h: btnS, main: '◀', sub: '', border: 'rgba(255,224,165,0.34)' },
      { key: 'right', x: padL + btnS + gap, y: row1Y, w: btnS, h: btnS, main: '▶', sub: '', border: 'rgba(255,224,165,0.34)' },
      { key: 'skill', x: padL, y: row2Y, w: btnS, h: btnS, main: '大招', sub: skBtnSub, instant: true, border: skReady ? '#ffe275' : 'rgba(255,130,50,0.65)', fill: skReady ? 'rgba(225,84,22,0.90)' : null },
      { key: 'drift', x: padR - btnS, y: row1Y, w: btnS, h: btnS, main: '漂移', sub: '压弯', border: 'rgba(255,204,74,0.75)' },
      { key: 'brake', x: padR - btnS * 2 - gap, y: row1Y, w: btnS, h: btnS, main: '刹车', sub: '后翻', border: 'rgba(255,112,112,0.58)' },
      { key: 'tuck',  x: padR - btnS, y: row2Y, w: btnS, h: btnS, main: '趴冲', sub: '前翻', border: 'rgba(255,224,165,0.36)' },
      { key: 'jump',  x: padR - btnS * 2 - gap, y: row2Y, w: btnS, h: btnS, main: '跳跃', sub: '上轨', instant: true, border: 'rgba(62,240,255,0.75)' }
    ];

    for (const tb of tDefs) {
      touchButtons.push(tb);
      const isPressed = !!helpers.Input[tb.key] || touchedKeys.has(tb.key) || ((btnFlashUntil[tb.key] || 0) > nowTs);
      const bg = isPressed
        ? 'rgba(245, 132, 38, 0.92)'
        : (tb.fill || 'rgba(18, 12, 9, 0.62)');
      fillRR(ctx, tb.x, tb.y, tb.w, tb.h, 16, bg, isPressed ? '#fff4b8' : tb.border, isPressed ? 2.4 : 1.6);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (tb.sub) {
        ctx.font = '900 14px sans-serif';
        ctx.fillText(tb.main, tb.x + tb.w * 0.5, tb.y + tb.h * 0.40);
        ctx.fillStyle = 'rgba(255,245,224,0.76)';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(tb.sub, tb.x + tb.w * 0.5, tb.y + tb.h * 0.72);
      } else {
        ctx.font = '900 22px sans-serif';
        ctx.fillText(tb.main, tb.x + tb.w * 0.5, tb.y + tb.h * 0.52);
      }
    }
  }

  function drawTrickPill(ctx, cx, cy, leftTxt, rightTxt, bg, border) {
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    const w1 = ctx.measureText(leftTxt).width;
    const w2 = ctx.measureText(rightTxt).width;
    const pw = w1 + w2 + 34;
    fillRR(ctx, cx - pw * 0.5, cy, pw, 28, 99, bg, border, 1.5);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(leftTxt, cx - pw * 0.5 + 12, cy + 14);
    ctx.fillStyle = '#ffe57f';
    ctx.fillText(rightTxt, cx - pw * 0.5 + 22 + w1, cy + 14);
    ctx.restore();
  }

  // --- 4. Main Menu Overlay (3-Tier Hierarchy + 5-World Carousel + WeChat Compliance Footer) ---
  function drawMenu(ctx, W, H, win, State, helpers) {
    const save = helpers.save;
    const topY = win.safeTop + 4;

    // Top Hero Brand Stamp (cleanly left of WeChat top-right capsule!)
    fillRR(ctx, 14, topY, 174, 20, 5, '#d93829', '#ffd466', 1.2);
    ctx.fillStyle = '#fff6dc'; ctx.font = '900 10.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('五大立体赛道 · 欢乐下坡竞速', 14 + 87, topY + 10);

    ctx.save();
    ctx.font = 'italic 900 27px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.shadowColor = '#7d1a10'; ctx.shadowOffsetY = 3; ctx.shadowBlur = 10;
    ctx.fillStyle = '#fff8ec';
    ctx.fillText('奇葩滑板冲冲冲', 14, topY + 24);
    ctx.restore();

    // Compact Status & Tool Row (positioned below title so it NEVER collides with WeChat capsule!)
    const barY = Math.max(topY + 56, (win.capsule ? win.capsule.bottom : topY + 34) + 8);
    const totalStars = Object.values(save.levelStars || {}).reduce((a, b) => a + (b || 0), 0);
    let rx = 14;

    const drawChip = (txt, w, bg, border, fn) => {
      fillRR(ctx, rx, barY, w, 28, 99, bg, border, 1.2);
      ctx.fillStyle = '#fff5e0'; ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, rx + w * 0.5, barY + 14);
      if (fn) addHit(rx, barY, w, 28, fn);
      rx += w + 5;
    };

    drawChip(`🪙 ${save.coins}`, 68, 'rgba(20,14,11,0.78)', 'rgba(244,162,38,0.55)');
    drawChip(`⭐ ${totalStars}/15`, 64, 'rgba(20,14,11,0.78)', 'rgba(244,162,38,0.55)');
    drawChip(State.vhs ? '复古开' : '复古关', 54, State.vhs ? 'rgba(217,56,41,0.88)' : 'rgba(20,14,11,0.78)', State.vhs ? '#ffd466' : 'rgba(255,224,165,0.32)', () => helpers.toggleVHS());
    drawChip(helpers.isAudioEnabled() ? '🔊' : '🔇', 34, helpers.isAudioEnabled() ? 'rgba(217,56,41,0.88)' : 'rgba(20,14,11,0.78)', helpers.isAudioEnabled() ? '#ffd466' : 'rgba(255,224,165,0.32)', () => helpers.toggleAudio());
    drawChip('❓玩法', 56, 'rgba(20,14,11,0.78)', 'rgba(255,224,165,0.38)', () => { State.helpOpen = true; });

    // Official CADPA 8+ Age Rating Badge (Right-aligned below capsule, clickable for full age notice)
    const ageW = 36, ageH = 34;
    const ageX = Math.max(rx + 2, W - 14 - ageW);
    const ageY = barY - 3;
    fillRR(ctx, ageX, ageY, ageW, ageH, 7, '#22a854', '#d8ffe5', 1.4);
    ctx.fillStyle = '#fff'; ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('8+', ageX + ageW * 0.5, ageY + 4);
    ctx.fillStyle = '#e8fff0'; ctx.font = 'bold 7.5px sans-serif';
    ctx.fillText('适龄提示', ageX + ageW * 0.5, ageY + 21);
    addHit(ageX - 3, ageY - 3, ageW + 6, ageH + 6, () => { State.ageOpen = true; });

    // Docked Bottom Control Sheet (leaves open live 3D highway preview in middle + 48-char Health Advisory at bottom!)
    const healthH = 30;
    const padX = 12;
    const sheetW = Math.min(540, W - padX * 2);
    const sheetX = (W - sheetW) * 0.5;
    const sheetH = Math.min(384, H - barY - 142);
    const sheetY = H - win.safeBottom - healthH - 12 - sheetH;

    const shBg = ctx.createLinearGradient(sheetX, sheetY, sheetX, sheetY + sheetH);
    shBg.addColorStop(0, 'rgba(28,19,14,0.92)');
    shBg.addColorStop(1, 'rgba(18,12,9,0.96)');
    fillRR(ctx, sheetX, sheetY, sheetW, sheetH, 18, shBg, 'rgba(255,204,116,0.36)', 1.5);

    const innerX = sheetX + 12;
    const innerW = sheetW - 24;

    // 1. 3-Tab Mode Switcher
    const modeY = sheetY + 12;
    fillRR(ctx, innerX, modeY, innerW, 34, 10, 'rgba(0,0,0,0.38)', 'rgba(255,224,165,0.16)', 1);
    const modes = [
      { id: 'race', label: '🏆 街坊竞速' },
      { id: 'time', label: '⚡ 影子计时' },
      { id: 'endless', label: '🔥 无尽狂飙' }
    ];
    const mTabW = (innerW - 8) / 3;
    modes.forEach((m, i) => {
      const mx = innerX + 4 + i * mTabW;
      const sel = State.mode === m.id;
      if (sel) {
        const mg = ctx.createLinearGradient(mx, modeY + 3, mx, modeY + 31);
        mg.addColorStop(0, '#e85b28'); mg.addColorStop(1, '#b8251a');
        fillRR(ctx, mx, modeY + 3, mTabW - 2, 28, 7, mg, '#ffd872', 1.2);
      }
      ctx.fillStyle = sel ? '#fff' : '#d5be9e';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(m.label, mx + (mTabW - 2) * 0.5, modeY + 17);
      addHit(mx, modeY, mTabW, 34, () => helpers.setMode(m.id));
    });

    // Mode Caption
    ctx.fillStyle = '#d5be9e'; ctx.font = '11px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    drawWrappedText(ctx, MODE_CAPTIONS[State.mode] || MODE_CAPTIONS.race, innerX + 2, modeY + 40, innerW - 4, 15, 2);

    // 2. Section Head + 5-World Horizontal Swipe Carousel
    const secY = modeY + 73;
    const curLvl = helpers.LEVELS[State.levelIdx] || helpers.LEVELS[0];
    const pbKey = `${State.mode}_${State.levelIdx}`;
    const pb = save.levelBest && save.levelBest[pbKey];
    const pbRight = State.mode === 'endless'
      ? (save.endlessBestDist ? `最远 ${(save.endlessBestDist / 1000).toFixed(2)}公里` : '无尽待刷新')
      : (pb ? `最快 ${pb}秒` : `奖 +${curLvl.clearBonus}`);

    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('🗺️ 五大立体世界（左右滑动）', innerX, secY);
    ctx.fillStyle = '#e8cba0'; ctx.textAlign = 'right';
    ctx.fillText(pbRight, innerX + innerW, secY);

    const stripY = secY + 18;
    const cardW = Math.min(168, Math.max(146, innerW * 0.44));
    const cardH = Math.max(110, sheetH - 222);
    const cardGap = 9;
    const totalW = helpers.LEVELS.length * (cardW + cardGap) - cardGap;
    levelStripRect = { x: innerX, y: stripY, w: innerW, h: cardH };
    levelStripMaxScroll = Math.max(0, totalW - innerW);
    State.menuScrollX = Math.max(0, Math.min(levelStripMaxScroll, State.menuScrollX || 0));

    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, stripY - 2, innerW, cardH + 4);
    ctx.clip();

    helpers.LEVELS.forEach((lvl, idx) => {
      const cx = innerX + idx * (cardW + cardGap) - State.menuScrollX;
      if (cx + cardW < innerX - 10 || cx > innerX + innerW + 10) return;
      const unlocked = save.unlockedLevels.includes(idx);
      const selected = State.levelIdx === idx;
      const earnedStars = (save.levelStars && save.levelStars[idx]) || 0;

      ctx.save();
      if (!unlocked) ctx.globalAlpha = 0.56;
      fillRR(ctx, cx, stripY, cardW, cardH, 11,
        selected ? 'rgba(244,148,42,0.18)' : 'rgba(255,245,224,0.05)',
        selected ? '#ffc84d' : 'rgba(255,224,165,0.2)', selected ? 2.0 : 1.2);

      // Colored world banner header
      const bCols = BANNER_COLORS[lvl.sceneType] || BANNER_COLORS.coast;
      const bg = ctx.createLinearGradient(cx, stripY, cx + cardW, stripY + 28);
      bg.addColorStop(0, bCols[0]); bg.addColorStop(1, bCols[1]);
      ctx.save();
      rrPath(ctx, cx + 1, stripY + 1, cardW - 2, cardH - 2, 10);
      ctx.clip();
      ctx.fillStyle = bg;
      ctx.fillRect(cx, stripY, cardW, 28);
      ctx.restore();

      ctx.fillStyle = '#fff'; ctx.font = '900 10.5px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`第 ${idx + 1} 关`, cx + 8, stripY + 14);
      ctx.textAlign = 'right';
      ctx.fillStyle = unlocked ? '#ffe066' : '#eee';
      ctx.fillText(unlocked ? ('★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars)) : '🔒', cx + cardW - 8, stripY + 14);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#fff'; ctx.font = '900 13px sans-serif';
      ctx.fillText(lvl.name, cx + 8, stripY + 34, cardW - 16);

      ctx.fillStyle = '#d5be9e'; ctx.font = '10.5px sans-serif';
      drawWrappedText(ctx, lvl.desc, cx + 8, stripY + 53, cardW - 16, 14, 2);

      ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 10.5px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(`${(lvl.lengthM / 1000).toFixed(1)}公里 · ${lvl.diffTag}`, cx + 8, stripY + cardH - 8);
      ctx.restore();

      addHit(cx, stripY, cardW, cardH, () => helpers.selectLevel(idx), levelStripRect);
    });
    ctx.restore();

    // 3. Loadout Pill -> Opens Garage
    const loadY = stripY + cardH + 10;
    const loadH = 44;
    const bd = helpers.getBoardDef(save.equippedBoard);
    const sk = helpers.getSkillDef(save.equippedSkill);
    fillRR(ctx, innerX, loadY, innerW, loadH, 12, 'rgba(255,245,224,0.06)', 'rgba(255,224,165,0.24)', 1.2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff'; ctx.font = '900 13px sans-serif';
    ctx.fillText(`${bd.rider} · ${bd.name}`, innerX + 12, loadY + 7);
    ctx.fillStyle = '#d5be9e'; ctx.font = '11px sans-serif';
    ctx.fillText(`大招：${sk.short}`, innerX + 12, loadY + 25);

    const gBtnW = 86;
    fillRR(ctx, innerX + innerW - gBtnW - 8, loadY + 8, gBtnW, 28, 8, 'rgba(244,162,38,0.18)', 'rgba(244,162,38,0.55)', 1.2);
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🎨 全景车库', innerX + innerW - gBtnW * 0.5 - 8, loadY + 22);
    addHit(innerX, loadY, innerW, loadH, () => helpers.showGarage());

    // 4. Primary Start CTA Button
    const ctaY = loadY + loadH + 10;
    const ctaH = 44;
    const ctaG = ctx.createLinearGradient(innerX, ctaY, innerX, ctaY + ctaH);
    ctaG.addColorStop(0, '#ff6d28'); ctaG.addColorStop(1, '#c92318');
    fillRR(ctx, innerX, ctaY, innerW, ctaH, 13, ctaG, '#ffda7a', 2);
    ctx.fillStyle = '#fff'; ctx.font = '900 17px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('▶ 立刻发车下坡！', innerX + innerW * 0.5, ctaY + ctaH * 0.5);
    addHit(innerX, ctaY, innerW, ctaH, () => helpers.startRun());

    // 5. Mandatory WeChat Mini Game 48-Character Health Game Advisory (健康游戏忠告)
    const advY = sheetY + sheetH + 6;
    ctx.save();
    ctx.fillStyle = 'rgba(18,12,9,0.68)';
    fillRR(ctx, sheetX, advY, sheetW, 28, 8, 'rgba(16,11,8,0.72)', 'rgba(255,224,165,0.14)', 1);
    ctx.fillStyle = 'rgba(245,235,220,0.82)';
    ctx.font = '9.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。', W * 0.5, advY + 4, sheetW - 12);
    ctx.fillText('适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。', W * 0.5, advY + 16, sheetW - 12);
    ctx.restore();
  }

  // --- 5. 3D Garage Showcase Overlay ---
  function drawGarage(ctx, W, H, win, State, helpers) {
    const save = helpers.save;
    const topY = Math.max(win.safeTop + 4, (win.capsule ? win.capsule.bottom : win.safeTop) + 6);
    const panelH = Math.round(H * 0.58);
    const panelY = H - panelH - win.safeBottom - 6;
    garageStageMaxY = panelY;

    // Top Stage Badge (cleanly below WeChat capsule!)
    const bdPrev = helpers.getBoardDef(State.garagePreviewBoard);
    const skPrev = helpers.getSkillDef(State.garagePreviewSkill);
    const badgeTxt = `全景展台 · ${bdPrev.rider}·${bdPrev.name}`;
    fillRR(ctx, 12, topY, Math.min(W - 110, 240), 28, 99, 'rgba(18,12,9,0.78)', 'rgba(255,212,118,0.45)', 1.2);
    ctx.fillStyle = '#ffe59c'; ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, 22, topY + 14, Math.min(W - 130, 220));

    fillRR(ctx, W - 92, topY, 80, 28, 99, 'rgba(18,12,9,0.78)', 'rgba(244,162,38,0.55)', 1.2);
    ctx.fillStyle = '#ffd86b'; ctx.textAlign = 'center';
    ctx.fillText(`🪙 ${save.coins}`, W - 52, topY + 14);

    // Drag hint pill right above bottom panel
    const hintW = 210;
    fillRR(ctx, (W - hintW) * 0.5, panelY - 26, hintW, 20, 99, 'rgba(16,12,10,0.68)', 'rgba(255,224,165,0.28)', 1);
    ctx.fillStyle = 'rgba(255,245,224,0.9)'; ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`👆 左右拖动旋转 · 大招:${skPrev.short}`, W * 0.5, panelY - 16);

    // Bottom Garage Sheet
    const padX = 10;
    const pW = Math.min(600, W - padX * 2);
    const pX = (W - pW) * 0.5;
    fillRR(ctx, pX, panelY, pW, panelH, 18, 'rgba(24,16,12,0.96)', 'rgba(255,204,116,0.38)', 1.5);

    const inX = pX + 12, inW = pW - 24;
    // Tabs
    const tabY = panelY + 12, tabH = 32;
    const tabW = (inW - 8) * 0.5;
    [
      { id: 'boards', label: '奇葩人物与载具 (7)' },
      { id: 'skills', label: '专属道具技能 (6)' }
    ].forEach((t, i) => {
      const tx = inX + i * (tabW + 8);
      const act = State.garageTab === t.id;
      fillRR(ctx, tx, tabY, tabW, tabH, 9,
        act ? '#d93829' : 'rgba(255,255,255,0.05)',
        act ? '#ffd97d' : 'rgba(255,224,165,0.22)', 1.3);
      ctx.fillStyle = act ? '#fff' : '#d5be9e'; ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.label, tx + tabW * 0.5, tabY + tabH * 0.5);
      addHit(tx, tabY, tabW, tabH, () => { State.garageTab = t.id; State.garageScrollY = 0; });
    });

    // Scrollable Cards Viewport
    const footH = 48;
    const gridY = tabY + tabH + 10;
    const gridH = panelH - (gridY - panelY) - footH - 10;
    garageGridRect = { x: inX, y: gridY, w: inW, h: gridH };

    const items = State.garageTab === 'boards' ? helpers.BOARDS : helpers.SKILLS;
    const cols = inW >= 320 ? 2 : 1;
    const gGap = 8;
    const cW = (inW - gGap * (cols - 1)) / cols;
    const cH = State.garageTab === 'boards' ? 148 : 112;
    const rows = Math.ceil(items.length / cols);
    const contentH = rows * (cH + gGap) - gGap;
    garageGridMaxScroll = Math.max(0, contentH - gridH);
    State.garageScrollY = Math.max(0, Math.min(garageGridMaxScroll, State.garageScrollY || 0));

    ctx.save();
    ctx.beginPath();
    ctx.rect(inX, gridY, inW, gridH);
    ctx.clip();

    items.forEach((it, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = inX + col * (cW + gGap);
      const cy = gridY + row * (cH + gGap) - State.garageScrollY;
      if (cy + cH < gridY - 10 || cy > gridY + gridH + 10) return;

      const isBoard = State.garageTab === 'boards';
      const owned = isBoard ? save.unlockedBoards.includes(it.id) : save.unlockedSkills.includes(it.id);
      const eq = isBoard ? save.equippedBoard === it.id : save.equippedSkill === it.id;
      const prev = isBoard ? State.garagePreviewBoard === it.id : State.garagePreviewSkill === it.id;

      fillRR(ctx, cx, cy, cW, cH, 11,
        eq ? 'rgba(242,138,42,0.18)' : 'rgba(255,245,224,0.05)',
        eq ? '#ffc24a' : (prev ? '#5ce6ff' : 'rgba(255,224,165,0.18)'), (eq || prev) ? 1.8 : 1.1);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#fff'; ctx.font = '900 12px sans-serif';
      const title = isBoard ? `${it.rider}·${it.name}` : it.name;
      ctx.fillText(title, cx + 8, cy + 8, cW - 16);

      ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 9.5px sans-serif';
      ctx.fillText(it.tag, cx + 8, cy + 25, cW - 16);

      ctx.fillStyle = '#d5be9e'; ctx.font = '10px sans-serif';
      drawWrappedText(ctx, it.desc, cx + 8, cy + 40, cW - 16, 13.5, isBoard ? 2 : 3);

      if (isBoard) {
        // 3 compact stat bars
        const stats = [['极速', it.stats.speed], ['漂移', it.stats.drift], ['抓地', it.stats.grip]];
        stats.forEach((st, si) => {
          const sy = cy + 72 + si * 12;
          ctx.fillStyle = '#bfa684'; ctx.font = '9.5px sans-serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(st[0], cx + 8, sy + 3);
          fillRR(ctx, cx + 32, sy, cW - 40, 5, 2.5, 'rgba(255,255,255,0.12)');
          fillRR(ctx, cx + 32, sy, (cW - 40) * (st[1] / 100), 5, 2.5, '#f5a93c');
        });
      }

      // Action button at bottom of card
      const abY = cy + cH - 30, abH = 24;
      const abBg = eq ? 'rgba(34,156,88,0.34)' : (owned ? 'rgba(255,255,255,0.12)' : '#d9541a');
      const abBd = eq ? '#6ce098' : (owned ? 'rgba(255,224,165,0.3)' : '#ffd37a');
      const abTxt = eq ? (isBoard ? '✓ 已出战' : '✓ 已装备') : (owned ? (isBoard ? '切换出战' : '装备技能') : `🪙 ${it.price} 解锁`);
      fillRR(ctx, cx + 8, abY, cW - 16, abH, 7, abBg, abBd, 1.1);
      ctx.fillStyle = eq ? '#b7ffcf' : '#fff'; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(abTxt, cx + cW * 0.5, abY + abH * 0.5);

      // Tap button to equip/buy, tap upper card to preview in 3D!
      addHit(cx + 6, abY - 2, cW - 12, abH + 4, () => {
        if (isBoard) helpers.equipOrBuyBoard(it.id);
        else helpers.equipOrBuySkill(it.id);
      }, garageGridRect);
      addHit(cx, cy, cW, cH - 32, () => {
        if (isBoard) State.garagePreviewBoard = it.id;
        else State.garagePreviewSkill = it.id;
      }, garageGridRect);
    });
    ctx.restore();

    // Pinned Bottom Action Bar (Clean 2-button commercial layout)
    const footY = panelY + panelH - footH + 4;
    const playW = Math.round(inW * 0.62);
    const backW = inW - playW - 8;

    const gPlay = ctx.createLinearGradient(inX, footY, inX, footY + 38);
    gPlay.addColorStop(0, '#ff6d28'); gPlay.addColorStop(1, '#c92318');
    fillRR(ctx, inX, footY, playW, 38, 10, gPlay, '#ffd872', 1.5);
    ctx.fillStyle = '#fff'; ctx.font = '900 13.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('▶ 装备发车', inX + playW * 0.5, footY + 19);
    addHit(inX, footY, playW, 38, () => helpers.startRun());

    const bx = inX + playW + 8;
    fillRR(ctx, bx, footY, backW, 38, 10, 'rgba(255,255,255,0.09)', 'rgba(255,224,165,0.28)', 1.2);
    ctx.fillStyle = '#fff5e0'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText('返回主页', bx + backW * 0.5, footY + 19);
    addHit(bx, footY, backW, 38, () => helpers.showMenu());
  }

  // --- 6. Pause, Help & Results 3-Star Showcase Modals ---
  function drawPauseModal(ctx, W, H, State, helpers) {
    ctx.fillStyle = 'rgba(10,6,4,0.68)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(330, W - 36), mh = 290;
    const mx = (W - mw) * 0.5, my = (H - mh) * 0.5;
    fillRR(ctx, mx, my, mw, mh, 18, 'rgba(28,19,14,0.97)', 'rgba(255,204,116,0.45)', 1.6);
    ctx.fillStyle = '#fff6e5'; ctx.font = '900 21px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('⏸ 游戏已暂停', W * 0.5, my + 20);
    ctx.fillStyle = '#e2b879'; ctx.font = '12px sans-serif';
    ctx.fillText(State.pauseReason || '已自动暂停并保护当前进度', W * 0.5, my + 50, mw - 24);

    const actions = [
      { label: '▶ 继续下坡滑行', primary: true, fn: () => helpers.resumeGame() },
      { label: '↺ 重开本局', fn: () => helpers.startRun() },
      { label: '🎨 进入全景车库', fn: () => helpers.showGarage() },
      { label: '🏠 返回主菜单', fn: () => helpers.showMenu() }
    ];
    actions.forEach((a, i) => {
      const by = my + 82 + i * 48;
      const bg = a.primary ? '#df431f' : 'rgba(255,255,255,0.08)';
      const bd = a.primary ? '#ffd97d' : 'rgba(255,224,165,0.26)';
      fillRR(ctx, mx + 20, by, mw - 40, 40, 11, bg, bd, 1.3);
      ctx.fillStyle = '#fff'; ctx.font = a.primary ? '900 14.5px sans-serif' : 'bold 13.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a.label, W * 0.5, by + 20);
      addHit(mx + 20, by, mw - 40, 40, a.fn);
    });
  }

  function drawHelpModal(ctx, W, H, State) {
    ctx.fillStyle = 'rgba(10,6,4,0.74)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(350, W - 28), mh = Math.min(440, H - 80);
    const mx = (W - mw) * 0.5, my = (H - mh) * 0.5;
    fillRR(ctx, mx, my, mw, mh, 18, 'rgba(28,19,14,0.98)', 'rgba(255,204,116,0.48)', 1.6);

    ctx.fillStyle = '#fff6e5'; ctx.font = '900 19px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('📖 玩法与触屏指南', mx + 18, my + 16);
    ctx.fillStyle = '#e2b879'; ctx.font = '11px sans-serif';
    ctx.fillText('漂移 → 飞坡旋转 → 滑轨研磨，连击最高 ×8！', mx + 18, my + 42);

    const cards = [
      ['🎮 双拇指触屏操控', '左手 ◀ ▶ 转向（空中按住原地惯性360°旋转）；左手上方【大招】满能发光即放。右手【漂移】压弯、【趴冲/刹车】控速与前后空翻。'],
      ['⚡ 全新滑轨研磨', '靠近路边发光铁轨/冰轨时点【跳跃】跃上即可自动锁定火花研磨！轨上再点【跳跃】触发超级弹射接空中转体！'],
      ['⭐ 五大世界与三星挑战', '每关3项星级目标，首次点亮额外奖励金币！通过比赛攒金币，在全景车库解锁全部 7 款奇葩载具与 6 款专属技能！'],
      ['🔥 三大趣味模式', '街坊竞速争第一；影子计时自动存档半透明幻影车；无尽狂飙穿越绿色检查点门 +16秒 续命冲极限！']
    ];
    let cy = my + 66;
    const ch = Math.floor((mh - 134) / 4);
    for (const c of cards) {
      fillRR(ctx, mx + 14, cy, mw - 28, ch - 6, 10, 'rgba(255,245,224,0.05)', 'rgba(255,224,165,0.18)', 1);
      ctx.fillStyle = '#ffe08a'; ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(c[0], mx + 22, cy + 7);
      ctx.fillStyle = '#d5be9e'; ctx.font = '10.5px sans-serif';
      drawWrappedText(ctx, c[1], mx + 22, cy + 25, mw - 44, 14, 3);
      cy += ch;
    }

    const okY = my + mh - 54;
    fillRR(ctx, mx + 16, okY, mw - 32, 40, 11, '#df431f', '#ffd97d', 1.5);
    ctx.fillStyle = '#fff'; ctx.font = '900 14.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('明白了，回去发车！', W * 0.5, okY + 20);
    addHit(mx + 16, okY, mw - 32, 40, () => { State.helpOpen = false; });
  }

  function drawAgeModal(ctx, W, H, State) {
    ctx.fillStyle = 'rgba(10,6,4,0.74)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(344, W - 28), mh = 340;
    const mx = (W - mw) * 0.5, my = (H - mh) * 0.5;
    fillRR(ctx, mx, my, mw, mh, 18, 'rgba(26,20,16,0.98)', '#6ce098', 1.6);

    fillRR(ctx, mx + 18, my + 16, 40, 36, 8, '#22a854', '#d8ffe5', 1.2);
    ctx.fillStyle = '#fff'; ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('8+', mx + 38, my + 34);

    ctx.fillStyle = '#fff6e5'; ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('适龄提示说明', mx + 68, my + 18);
    ctx.fillStyle = '#9be8b5'; ctx.font = '11px sans-serif';
    ctx.fillText('《奇葩滑板冲冲冲》适用年龄：8周岁及以上', mx + 68, my + 41);

    const paragraphs = [
      '1. 本游戏是一款休闲滑板下坡竞速类单机小游戏，画面采用卡通明快风格，操作简单易上手，适用于年满8周岁及以上的用户，建议未成年人在家长监护下体验。',
      '2. 本游戏为纯单机免费玩法，无充值消费系统、无网络聊天与陌生人社交功能、不收集用户个人隐私信息。',
      '3. 游戏内无写实暴力、恐怖或不良导向内容，有助于锻炼手眼协调与反应能力，请注意合理安排游戏时间，保护视力。'
    ];
    let py = my + 68;
    ctx.fillStyle = '#e5d4be'; ctx.font = '11px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    for (const para of paragraphs) {
      drawWrappedText(ctx, para, mx + 18, py, mw - 36, 16, 4);
      py += 68;
    }

    const okY = my + mh - 52;
    fillRR(ctx, mx + 18, okY, mw - 36, 38, 11, '#22a854', '#c9ffd9', 1.3);
    ctx.fillStyle = '#fff'; ctx.font = '900 14px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('我知道了', W * 0.5, okY + 19);
    addHit(mx + 18, okY, mw - 36, 38, () => { State.ageOpen = false; });
  }

  function drawResultModal(ctx, W, H, State, helpers) {
    const res = State.resultSummary;
    if (!res) return;
    ctx.fillStyle = 'rgba(10,6,4,0.72)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(362, W - 24), mh = Math.min(540, H - 64);
    const mx = (W - mw) * 0.5, my = (H - mh) * 0.5;
    fillRR(ctx, mx, my, mw, mh, 18, 'rgba(26,18,13,0.97)', 'rgba(255,204,116,0.48)', 1.6);

    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff6e5'; ctx.font = '900 18px sans-serif';
    ctx.fillText(res.headline, W * 0.5, my + 16, mw - 24);
    ctx.fillStyle = '#e2b879'; ctx.font = '11px sans-serif';
    ctx.fillText(res.sub, W * 0.5, my + 42, mw - 24);

    // 3-Star Showcase
    ctx.font = '30px sans-serif';
    const starRow = [0, 1, 2].map(i => (i < res.stars ? '⭐' : '☆')).join('  ');
    ctx.fillStyle = '#ffd84a';
    ctx.fillText(starRow, W * 0.5, my + 64);

    // Mission Checklist
    let y = my + 104;
    for (const it of res.missions) {
      fillRR(ctx, mx + 14, y, mw - 28, 26, 8,
        it.done ? 'rgba(34,156,88,0.22)' : 'rgba(255,255,255,0.04)',
        it.done ? '#6ce098' : 'rgba(255,255,255,0.12)', 1);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = it.done ? '#d6ffe5' : '#d5be9e'; ctx.font = 'bold 11.5px sans-serif';
      ctx.fillText(`${it.done ? '✅' : '⬜'} ${it.label} (${Math.min(it.cur, it.target)}/${it.target})`, mx + 22, y + 13, mw - 44);
      y += 31;
    }

    // 2x3 Stats Grid
    y += 4;
    const sW = (mw - 36) / 2, sH = 46;
    res.stats.forEach((st, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const sx = mx + 14 + col * (sW + 8), sy = y + row * (sH + 7);
      fillRR(ctx, sx, sy, sW, sH, 9, 'rgba(255,245,224,0.05)', 'rgba(255,224,165,0.15)', 1);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#d5be9e'; ctx.font = '10.5px sans-serif';
      ctx.fillText(st.lbl, sx + sW * 0.5, sy + 6);
      ctx.fillStyle = '#ffd97d'; ctx.font = '900 17px sans-serif';
      ctx.fillText(st.val, sx + sW * 0.5, sy + 21);
    });
    y += 3 * (sH + 7) + 4;

    // Unlock Tip Banner
    if (res.tipText) {
      fillRR(ctx, mx + 14, y, mw - 28, 34, 9, 'rgba(34,156,88,0.2)', 'rgba(110,225,140,0.52)', 1);
      ctx.fillStyle = '#c8ffd9'; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      drawWrappedText(ctx, res.tipText, mx + 22, y + 5, mw - 44, 13, 2);
      y += 40;
    }

    // Action Buttons
    const btnY = Math.min(my + mh - 92, y + 4);
    if (res.canNext) {
      fillRR(ctx, mx + 14, btnY, mw - 28, 38, 10, '#df431f', '#ffd97d', 1.5);
      ctx.fillStyle = '#fff'; ctx.font = '900 14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`挑战下一关：${res.nextName} →`, W * 0.5, btnY + 19);
      addHit(mx + 14, btnY, mw - 28, 38, () => helpers.nextLevel());
    }
    const row2Y = res.canNext ? btnY + 44 : btnY + 20;
    const bw3 = (mw - 40) / 3;
    [
      { label: '↺ 再来一局', primary: !res.canNext, fn: () => helpers.startRun() },
      { label: '🎨 全景车库', fn: () => helpers.showGarage() },
      { label: '🏠 主页', fn: () => helpers.showMenu() }
    ].forEach((b, i) => {
      const bx = mx + 14 + i * (bw3 + 6);
      fillRR(ctx, bx, row2Y, bw3, 38, 10, b.primary ? '#df431f' : 'rgba(255,255,255,0.09)', b.primary ? '#ffd97d' : 'rgba(255,224,165,0.28)', 1.2);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, bx + bw3 * 0.5, row2Y + 19);
      addHit(bx, row2Y, bw3, 38, b.fn);
    });
  }

  // --- 7. Global Top-Level Toast Banner ---
  function drawToast(ctx, W, win, State) {
    if (!State.toast || State.toast.timer <= 0) return;
    const alpha = Math.min(1, State.toast.timer / 0.35);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 12px sans-serif';
    const tw = Math.min(W - 28, ctx.measureText(State.toast.text).width + 28);
    const ty = Math.max(win.safeTop + 8, (win.capsule ? win.capsule.bottom : win.safeTop) + 8);
    fillRR(ctx, (W - tw) * 0.5, ty, tw, 32, 10, 'rgba(38,22,14,0.95)', '#f4a226', 1.6);
    ctx.fillStyle = '#ffe59c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(State.toast.text, W * 0.5, ty + 16, tw - 16);
    ctx.restore();
  }

  // --- Main Render Entry (Called every frame before WebGL UI quad upload) ---
  function render(ctx, win, State, Track, camFwd, camRight, camUp, lvl, helpers) {
    const W = win.width, H = win.height;
    hitBoxes.length = 0;
    touchButtons.length = 0;

    ctx.setTransform(win.dpr, 0, 0, win.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    drawPostVFX(ctx, W, H, State, camFwd, camRight, camUp, lvl);

    if (State.screen === 'playing' || State.screen === 'countdown') {
      drawInGameHUD(ctx, W, H, win, State, Track, helpers);
      if (State.paused) {
        hitBoxes.length = 0;
        touchButtons.length = 0;
        drawPauseModal(ctx, W, H, State, helpers);
      }
    } else if (State.screen === 'menu') {
      drawMenu(ctx, W, H, win, State, helpers);
    } else if (State.screen === 'garage') {
      drawGarage(ctx, W, H, win, State, helpers);
    } else if (State.screen === 'finished') {
      drawResultModal(ctx, W, H, State, helpers);
    }

    if (State.helpOpen) {
      hitBoxes.length = 0;
      drawHelpModal(ctx, W, H, State);
    }
    if (State.ageOpen) {
      hitBoxes.length = 0;
      drawAgeModal(ctx, W, H, State);
    }

    drawToast(ctx, W, win, State);
  }

  // --- Multi-Touch & Gesture Dispatcher ---
  function syncTouchInputs(Input) {
    Input.left = false; Input.right = false; Input.tuck = false; Input.brake = false; Input.drift = false;
    activeTouchMap.forEach((info) => {
      if (!info.instant) Input[info.key] = true;
    });
  }

  function bindTouchHandlers(State, Input, helpers) {
    platform.bindTouch({
      start(allTouches, changed) {
        helpers.onFirstUserGesture();
        for (const t of changed) {
          const x = t.clientX, y = t.clientY;
          if ((State.screen === 'playing' || State.screen === 'countdown') && !State.paused && !State.helpOpen && !State.ageOpen) {
            let matchedBtn = null;
            for (const tb of touchButtons) {
              if (x >= tb.x - 6 && x <= tb.x + tb.w + 6 && y >= tb.y - 6 && y <= tb.y + tb.h + 6) {
                matchedBtn = tb;
                break;
              }
            }
            if (matchedBtn) {
              activeTouchMap.set(t.identifier, { key: matchedBtn.key, instant: !!matchedBtn.instant });
              btnFlashUntil[matchedBtn.key] = platform.now() + 180;
              if (matchedBtn.key === 'skill') {
                helpers.activateSkill();
              } else if (matchedBtn.instant) {
                Input[matchedBtn.key] = true;
              } else {
                syncTouchInputs(Input);
              }
              continue;
            }
          }
          // Otherwise track UI tap / scroll / 3D garage turntable drag
          if (gesture.id === null) {
            gesture.id = t.identifier;
            gesture.startX = gesture.lastX = x;
            gesture.startY = gesture.lastY = y;
            gesture.moved = false;
            gesture.zone = null;
            if (State.screen === 'menu' && !State.helpOpen && !State.ageOpen && levelStripRect && inRect(x, y, levelStripRect)) {
              gesture.zone = 'levelStrip';
            } else if (State.screen === 'garage' && !State.helpOpen && !State.ageOpen) {
              if (garageGridRect && inRect(x, y, garageGridRect)) gesture.zone = 'garageGrid';
              else if (y < garageStageMaxY) { gesture.zone = 'garageStage'; State.garageDragging = true; }
            }
          }
        }
      },

      move(allTouches, changed) {
        for (const t of changed) {
          if (activeTouchMap.has(t.identifier)) {
            const cur = activeTouchMap.get(t.identifier);
            let nextBtn = null;
            for (const tb of touchButtons) {
              if (t.clientX >= tb.x - 8 && t.clientX <= tb.x + tb.w + 8 && t.clientY >= tb.y - 8 && t.clientY <= tb.y + tb.h + 8) {
                nextBtn = tb; break;
              }
            }
            if (nextBtn) {
              if (nextBtn.key !== cur.key) {
                activeTouchMap.set(t.identifier, { key: nextBtn.key, instant: !!nextBtn.instant });
                btnFlashUntil[nextBtn.key] = platform.now() + 180;
                if (nextBtn.key === 'skill') helpers.activateSkill();
                else if (nextBtn.instant) Input[nextBtn.key] = true;
              }
            } else if (!cur.instant) {
              activeTouchMap.delete(t.identifier);
            }
            syncTouchInputs(Input);
            continue;
          }
          if (gesture.id === t.identifier) {
            const dx = t.clientX - gesture.lastX;
            const dy = t.clientY - gesture.lastY;
            if (Math.hypot(t.clientX - gesture.startX, t.clientY - gesture.startY) > 9) gesture.moved = true;
            if (gesture.zone === 'levelStrip') {
              State.menuScrollX = Math.max(0, Math.min(levelStripMaxScroll, (State.menuScrollX || 0) - dx));
            } else if (gesture.zone === 'garageGrid') {
              State.garageScrollY = Math.max(0, Math.min(garageGridMaxScroll, (State.garageScrollY || 0) - dy));
            } else if (gesture.zone === 'garageStage') {
              State.garageAngle += dx * 0.014;
            }
            gesture.lastX = t.clientX;
            gesture.lastY = t.clientY;
          }
        }
      },

      end(allTouches, changed) {
        for (const t of changed) {
          if (activeTouchMap.has(t.identifier)) {
            activeTouchMap.delete(t.identifier);
            syncTouchInputs(Input);
            continue;
          }
          if (gesture.id === t.identifier) {
            const wasTap = !gesture.moved;
            gesture.id = null;
            gesture.zone = null;
            State.garageDragging = false;
            if (wasTap) {
              const x = t.clientX, y = t.clientY;
              for (let i = hitBoxes.length - 1; i >= 0; i--) {
                const hb = hitBoxes[i];
                if (hb.clipRect && !inRect(x, y, hb.clipRect)) continue;
                if (inRect(x, y, hb)) {
                  hb.onTap && hb.onTap();
                  break;
                }
              }
            }
          }
        }
      },

      cancel() {
        activeTouchMap.clear();
        syncTouchInputs(Input);
        gesture.id = null;
        gesture.zone = null;
        State.garageDragging = false;
      }
    });
  }

  return { render, bindTouchHandlers };
}

module.exports = { createUI2D };
