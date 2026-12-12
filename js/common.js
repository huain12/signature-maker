/* Signature Generator Pro — common.js
   Shared utilities: theme, mobile nav, footer year, toast, storage,
   clipboard, clear-all-data, and the shared canvas signature renderer
   used by editor.js and export.js. Vanilla JS, no dependencies.
   Every DOM access is guarded: pages may omit whole blocks. */
(function () {
  'use strict';

  var SGP = window.SGP || {};
  window.SGP = SGP;

  /* ------------------------------------------------------------------ */
  /* Storage helpers                                                     */
  /* ------------------------------------------------------------------ */

  SGP.storage = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        if (raw === null || raw === undefined) return fallback;
        try { return JSON.parse(raw); } catch (e) { return raw; }
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try {
        var raw = (typeof value === 'string') ? value : JSON.stringify(value);
        window.localStorage.setItem(key, raw);
        return true;
      } catch (e) { return false; }
    },
    remove: function (key) {
      try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }
  };

  /* ------------------------------------------------------------------ */
  /* Toast                                                               */
  /* ------------------------------------------------------------------ */

  var toastTimer = null;
  SGP.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = String(msg == null ? '' : msg);
    el.classList.add('toast-visible');
    el.setAttribute('role', 'status');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove('toast-visible');
    }, 2600);
  };

  /* ------------------------------------------------------------------ */
  /* Copy to clipboard                                                   */
  /* ------------------------------------------------------------------ */

  SGP.copyText = function (text) {
    var done = function () { SGP.toast('Copied to clipboard'); };
    var fail = function () { SGP.toast('Could not copy'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(text)).then(done, function () {
        fallbackCopy(String(text), done, fail);
      });
    } else {
      fallbackCopy(String(text), done, fail);
    }
  };

  function fallbackCopy(text, done, fail) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) { done(); } else { fail(); }
    } catch (e) { fail(); }
  }

  /* ------------------------------------------------------------------ */
  /* Theme (light/dark)                                                  */
  /* ------------------------------------------------------------------ */

  var THEME_KEY = 'sgp:theme';

  function systemPrefersDark() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  SGP.getTheme = function () {
    var stored = SGP.storage.get(THEME_KEY, null);
    if (stored === 'light' || stored === 'dark') return stored;
    return systemPrefersDark() ? 'dark' : 'light';
  };

  SGP.applyTheme = function (theme) {
    var t = (theme === 'dark') ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = (t === 'dark') ? '☀️' : '🌙';
      btn.setAttribute('aria-label',
        (t === 'dark') ? 'Switch to light mode' : 'Switch to dark mode');
    }
    syncCanvasBackgrounds(t);
  };

  /* Dark-mode canvas paper: the default ink (#1a1a2e) is nearly invisible
     on the dark theme surface, so the preview and draw canvases sit on
     light "paper" in both themes. The stylesheet now guarantees this on
     its own (#preview-canvas / #draw-canvas in style.css); this inline
     sync is kept as belt-and-braces. Presentation-only: exported
     PNG/JPG/SVG bitmaps are drawn on separate canvases and are
     unaffected, and the draw-save PNG keeps its transparent background. */
  function syncCanvasBackgrounds(theme) {
    var preview = document.getElementById('preview-canvas');
    if (preview) {
      if (theme === 'dark') {
        preview.style.backgroundColor = '#ffffff';
        preview.style.backgroundImage =
          'linear-gradient(45deg, #eef0f7 25%, transparent 25%),' +
          'linear-gradient(-45deg, #eef0f7 25%, transparent 25%),' +
          'linear-gradient(45deg, transparent 75%, #eef0f7 75%),' +
          'linear-gradient(-45deg, transparent 75%, #eef0f7 75%)';
      } else {
        preview.style.backgroundColor = '';
        preview.style.backgroundImage = '';
      }
    }
    var draw = document.getElementById('draw-canvas');
    if (draw) draw.style.background = (theme === 'dark') ? '#ffffff' : '';
  }

  SGP.toggleTheme = function () {
    var next = (SGP.getTheme() === 'dark') ? 'light' : 'dark';
    SGP.storage.set(THEME_KEY, next);
    SGP.applyTheme(next);
  };

  function initTheme() {
    SGP.applyTheme(SGP.getTheme());
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.addEventListener('click', SGP.toggleTheme);
  }

  /* ------------------------------------------------------------------ */
  /* Mobile nav                                                          */
  /* ------------------------------------------------------------------ */

  function initNav() {
    var toggle = document.getElementById('nav-toggle');
    var nav = document.getElementById('main-nav');
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.addEventListener('click', function (e) {
      if (e.target && e.target.tagName === 'A') {
        nav.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Footer year                                                         */
  /* ------------------------------------------------------------------ */

  function initYear() {
    var el = document.getElementById('year');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------ */
  /* Clear all data — ONLY sgp:* keys named in the spec                 */
  /* ------------------------------------------------------------------ */

  var SGP_KEYS = ['sgp:favorites', 'sgp:recent', 'sgp:theme', 'sgp:lastName'];

  SGP.clearAllData = function () {
    SGP_KEYS.forEach(function (k) { SGP.storage.remove(k); });
    SGP.applyTheme(SGP.getTheme());
    if (typeof SGP.renderFavorites === 'function') SGP.renderFavorites();
    if (typeof SGP.renderRecent === 'function') SGP.renderRecent();
    SGP.toast('All saved data cleared');
  };

  function initClearData() {
    var btn = document.getElementById('clear-data-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      SGP.clearAllData();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Shared canvas signature renderer                                    */
  /*                                                                     */
  /* Draws one signature on a 2d context. Used by editor.js (preview)   */
  /* and export.js (PNG/JPG). Options:                                   */
  /*   text, font, size, color, slant (deg), spacing (px),              */
  /*   decoration ('none'|'underline'|'swash'), thickness (px),         */
  /*   align ('left'|'center'|'right'), width, height (canvas px),      */
  /*   bgColor, transparent (bool).                                      */
  /* The canvas element itself must already be sized (width/height      */
  /* attributes set by the caller, incl. any DPR scaling).               */
  /* ------------------------------------------------------------------ */

  /* Relative luminance of a #rgb/#rrggbb color, or null if unparseable. */
  function luminance(hex) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    var h = m[1];
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) +
      h.charAt(1) + h.charAt(2) + h.charAt(2);
    var rgb = [0, 2, 4].map(function (i) {
      var c = parseInt(h.substr(i, 2), 16) / 255;
      return (c <= 0.03928) ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  /* Opaque-export contrast guard: an export must never be dark-on-dark
     (or light-on-light). The chosen ink color is always respected; if
     the chosen background is too close to it in luminance, the
     background flips to white or black, whichever contrasts more. */
  SGP.contrastingBg = function (ink, bg) {
    var li = luminance(ink);
    var lb = luminance(bg);
    if (li === null || lb === null) return bg || '#ffffff';
    var ratio = (Math.max(li, lb) + 0.05) / (Math.min(li, lb) + 0.05);
    if (ratio >= 3) return bg;
    var onWhite = 1.05 / (li + 0.05);
    var onBlack = (li + 0.05) / 0.05;
    return (onWhite >= onBlack) ? '#ffffff' : '#000000';
  };

  SGP.drawSignature = function (ctx, opts) {
    if (!ctx || !opts) return;
    var w = opts.width || 600;
    var h = opts.height || 200;
    var text = String(opts.text || 'John Doe');
    var font = opts.font || 'Great Vibes';
    var size = Number(opts.size) || 64;
    var color = opts.color || '#1a1a2e';
    var slant = Number(opts.slant) || 0;
    var spacing = Number(opts.spacing) || 0;
    var decoration = opts.decoration || 'none';
    var thickness = Number(opts.thickness) || 2;
    var align = opts.align || 'center';

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    if (!opts.transparent) {
      ctx.fillStyle = SGP.contrastingBg(color, opts.bgColor || '#ffffff');
      ctx.fillRect(0, 0, w, h);
    }

    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.font = size + 'px "' + font + '", cursive';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) {
      try { ctx.letterSpacing = spacing + 'px'; } catch (e) { /* ignore */ }
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    /* Anchor x for the chosen alignment. */
    var pad = Math.max(8, size * 0.15);
    var x = (align === 'left') ? pad : (align === 'right') ? (w - pad) : (w / 2);
    var y = h / 2;

    /* Measure text width (for decoration placement). */
    var textWidth = 0;
    try { textWidth = ctx.measureText(text).width; } catch (e) { textWidth = 0; }
    if (!('letterSpacing' in ctx) && spacing) {
      textWidth += spacing * Math.max(0, text.length - 1);
    }

    var x0, x1;
    if (align === 'left') { x0 = x; x1 = x + textWidth; }
    else if (align === 'right') { x0 = x - textWidth; x1 = x; }
    else { x0 = x - textWidth / 2; x1 = x + textWidth / 2; }

    /* Slant: skew around the vertical centre of the text. */
    var skew = Math.tan(slant * Math.PI / 180);
    ctx.transform(1, 0, skew, 1, -skew * y, 0);

    ctx.fillText(text, x, y);

    /* Decoration, drawn in the same skewed space. */
    if (decoration === 'underline' || decoration === 'swash') {
      var uy = y + size * 0.38;
      ctx.lineWidth = Math.max(1, thickness);
      ctx.beginPath();
      if (decoration === 'underline') {
        ctx.moveTo(x0, uy);
        ctx.quadraticCurveTo((x0 + x1) / 2, uy + size * 0.10, x1, uy - size * 0.02);
      } else {
        /* Swash: a longer flourish extending right, ending in a curl. */
        var endX = x1 + size * 0.85;
        ctx.moveTo(x0 - size * 0.05, uy);
        ctx.quadraticCurveTo((x0 + x1) / 2, uy + size * 0.12, x1, uy);
        ctx.quadraticCurveTo(x1 + size * 0.45, uy - size * 0.10,
          endX, uy - size * 0.28);
        ctx.quadraticCurveTo(endX + size * 0.10, uy - size * 0.34,
          endX + size * 0.02, uy - size * 0.18);
      }
      ctx.stroke();
    }

    ctx.restore();
  };

  /* Measure rendered text width with a given font/size/spacing. Used by
     export.js to place the SVG decoration path accurately. */
  SGP.measureSignatureWidth = function (text, font, size, spacing) {
    try {
      var c = document.createElement('canvas');
      var ctx = c.getContext('2d');
      if (!ctx) return 0;
      ctx.font = (Number(size) || 64) + 'px "' + font + '", cursive';
      var w = ctx.measureText(String(text)).width;
      if (!('letterSpacing' in ctx) && spacing) {
        w += Number(spacing) * Math.max(0, String(text).length - 1);
      }
      return w;
    } catch (e) { return 0; }
  };

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    initTheme();
    initNav();
    initYear();
    initClearData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
