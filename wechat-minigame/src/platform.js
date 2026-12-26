'use strict';

/**
 * WeChat Mini Game platform adapter (`wx.*`) with clean safe-area & capsule handling.
 * Runs natively in WeChat DevTools / iOS / Android Mini Game runtime (zero DOM required).
 */
function createPlatform() {
  const isWx = typeof wx !== 'undefined' && typeof wx.createCanvas === 'function';

  function getWindowInfo() {
    if (isWx) {
      const info = (typeof wx.getWindowInfo === 'function')
        ? wx.getWindowInfo()
        : (typeof wx.getSystemInfoSync === 'function' ? wx.getSystemInfoSync() : {});
      const width = info.windowWidth || info.screenWidth || 390;
      const height = info.windowHeight || info.screenHeight || 844;
      const dpr = Math.min(info.pixelRatio || 2, 2);
      const safeArea = info.safeArea || { top: info.statusBarHeight || 20, bottom: height };
      const safeTop = Math.max(12, safeArea.top || info.statusBarHeight || 20);
      const safeBottom = Math.max(10, Math.max(0, height - (safeArea.bottom || height)));
      let capsule = { top: safeTop + 4, bottom: safeTop + 36, left: width - 96, right: width - 8, width: 87, height: 32 };
      try {
        if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
          const rect = wx.getMenuButtonBoundingClientRect();
          if (rect && rect.bottom > 0) capsule = rect;
        }
      } catch (e) {}
      return { width, height, dpr, safeTop, safeBottom, capsule };
    }
    const width = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
    const height = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 844;
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    const capsule = { top: 12, bottom: 44, left: width - 96, right: width - 8, width: 87, height: 32 };
    return { width, height, dpr, safeTop: 12, safeBottom: 12, capsule };
  }

  let mainCanvas = null;

  function createMainCanvas() {
    const win = getWindowInfo();
    if (isWx) {
      mainCanvas = wx.createCanvas();
    } else {
      mainCanvas = document.getElementById('gl') || document.createElement('canvas');
      if (!mainCanvas.parentNode && document.body) document.body.appendChild(mainCanvas);
      mainCanvas.style.width = '100vw';
      mainCanvas.style.height = '100vh';
      mainCanvas.style.display = 'block';
    }
    mainCanvas.width = Math.round(win.width * win.dpr);
    mainCanvas.height = Math.round(win.height * win.dpr);
    return mainCanvas;
  }

  function createOffscreenCanvas(w, h) {
    const c = isWx ? wx.createCanvas() : document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createAudioContext() {
    try {
      if (isWx && typeof wx.createWebAudioContext === 'function') {
        return wx.createWebAudioContext();
      }
      if (typeof window !== 'undefined') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) return new AC();
      }
    } catch (e) {}
    return null;
  }

  function loadStorage(key) {
    try {
      if (isWx && typeof wx.getStorageSync === 'function') {
        const val = wx.getStorageSync(key);
        return val || null;
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
    } catch (e) {}
    return null;
  }

  function saveStorage(key, val) {
    try {
      if (isWx && typeof wx.setStorageSync === 'function') {
        wx.setStorageSync(key, val);
        return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, val);
      }
    } catch (e) {}
  }

  function now() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function vibrate(type) {
    try {
      if (isWx && typeof wx.vibrateShort === 'function') {
        wx.vibrateShort({ type: type || 'light' });
      }
    } catch (e) {}
  }

  function initShare() {
    if (!isWx) return;
    try {
      if (typeof wx.showShareMenu === 'function') {
        wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
      }
      if (typeof wx.onShareAppMessage === 'function') {
        wx.onShareAppMessage(() => ({
          title: '1995 东北公路滑板档案：踩大棉拖、骑大白鹅、狂飙极光冰雪大世界！'
        }));
      }
      if (typeof wx.onShareTimeline === 'function') {
        wx.onShareTimeline(() => ({
          title: '1995 东北公路滑板档案 · 5大3D东北赛道狂飙！'
        }));
      }
    } catch (e) {}
  }

  function bindLifecycle(onPause, onResume) {
    if (isWx) {
      if (typeof wx.onHide === 'function') wx.onHide(() => onPause && onPause('切出微信已自动暂停'));
      if (typeof wx.onShow === 'function') wx.onShow(() => onResume && onResume());
      if (typeof wx.onAudioInterruptionBegin === 'function') wx.onAudioInterruptionBegin(() => onPause && onPause('通话/语音打断已自动暂停'));
    } else if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && onPause) onPause('页面切至后台已自动暂停');
      });
    }
  }

  function bindTouch(handlers) {
    const normWxTouches = (list) => {
      if (!list) return [];
      const out = [];
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        const cx = t.clientX !== undefined ? t.clientX : (t.pageX !== undefined ? t.pageX : (t.x || 0));
        const cy = t.clientY !== undefined ? t.clientY : (t.pageY !== undefined ? t.pageY : (t.y || 0));
        out.push({ identifier: t.identifier !== undefined ? t.identifier : i, clientX: cx, clientY: cy });
      }
      return out;
    };
    if (isWx) {
      wx.onTouchStart(e => handlers.start && handlers.start(normWxTouches(e.touches), normWxTouches(e.changedTouches)));
      wx.onTouchMove(e => handlers.move && handlers.move(normWxTouches(e.touches), normWxTouches(e.changedTouches)));
      wx.onTouchEnd(e => handlers.end && handlers.end(normWxTouches(e.touches), normWxTouches(e.changedTouches)));
      wx.onTouchCancel(e => handlers.cancel && handlers.cancel(normWxTouches(e.touches), normWxTouches(e.changedTouches)));
      return;
    }
    if (!mainCanvas) return;
    const normTouches = (list) => {
      const out = [];
      for (let i = 0; i < list.length; i++) {
        out.push({ identifier: list[i].identifier, clientX: list[i].clientX, clientY: list[i].clientY });
      }
      return out;
    };
    mainCanvas.addEventListener('touchstart', e => {
      e.preventDefault();
      handlers.start && handlers.start(normTouches(e.touches), normTouches(e.changedTouches));
    }, { passive: false });
    mainCanvas.addEventListener('touchmove', e => {
      e.preventDefault();
      handlers.move && handlers.move(normTouches(e.touches), normTouches(e.changedTouches));
    }, { passive: false });
    mainCanvas.addEventListener('touchend', e => {
      e.preventDefault();
      handlers.end && handlers.end(normTouches(e.touches), normTouches(e.changedTouches));
    }, { passive: false });
    mainCanvas.addEventListener('touchcancel', e => {
      e.preventDefault();
      handlers.cancel && handlers.cancel(normTouches(e.touches), normTouches(e.changedTouches));
    }, { passive: false });

    // Also support desktop mouse drag/click in local preview!
    let mouseDown = false;
    const mTouch = (e) => [{ identifier: 999, clientX: e.clientX, clientY: e.clientY }];
    mainCanvas.addEventListener('mousedown', e => {
      mouseDown = true;
      handlers.start && handlers.start(mTouch(e), mTouch(e));
    });
    window.addEventListener('mousemove', e => {
      if (!mouseDown) return;
      handlers.move && handlers.move(mTouch(e), mTouch(e));
    });
    window.addEventListener('mouseup', e => {
      if (!mouseDown) return;
      mouseDown = false;
      handlers.end && handlers.end([], mTouch(e));
    });
  }

  return {
    isWx,
    getWindowInfo,
    createMainCanvas,
    createOffscreenCanvas,
    createAudioContext,
    loadStorage,
    saveStorage,
    now,
    vibrate,
    initShare,
    bindLifecycle,
    bindTouch
  };
}

module.exports = { createPlatform };
