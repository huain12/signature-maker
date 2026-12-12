/* Signature Generator Pro — export.js
   PNG / JPG / SVG export from the current style + editor state and the
   #export-width / #export-height / #export-filename controls.
   PNG/JPG render at 2x the chosen dimensions. Filenames are sanitized.
   Waits for document.fonts before drawing text so the real font renders.
   Letter-spacing uses ctx.letterSpacing when available — never
   char-by-char drawing, which breaks cursive ligatures. */
(function () {
  'use strict';

  var SGP = window.SGP || {};
  window.SGP = SGP;

  /* ------------------------------------------------------------------ */
  /* Filename sanitizing                                                 */
  /* ------------------------------------------------------------------ */

  SGP.sanitizeFilename = function (name) {
    var s = String(name || 'my-signature').toLowerCase().trim();
    s = s.replace(/[\s_]+/g, '-');
    s = s.replace(/[^a-z0-9.-]+/g, '-');
    s = s.replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    s = s.replace(/^\.+|\.+$/g, '');
    return s || 'my-signature';
  };

  /* ------------------------------------------------------------------ */
  /* Blob download (works on mobile)                                     */
  /* ------------------------------------------------------------------ */

  SGP.downloadBlob = function (blob, filename) {
    if (!blob) return false;
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (SGP.toast) SGP.toast('Downloaded ' + filename);
      return true;
    } catch (e) {
      if (SGP.toast) SGP.toast('Download failed');
      return false;
    }
  };

  /* ------------------------------------------------------------------ */
  /* Export settings from the DOM                                        */
  /* ------------------------------------------------------------------ */

  SGP.getExportSettings = function () {
    var st = SGP.editorState || {};
    var wEl = document.getElementById('export-width');
    var hEl = document.getElementById('export-height');
    var fEl = document.getElementById('export-filename');
    var width = wEl ? Number(wEl.value) : NaN;
    var height = hEl ? Number(hEl.value) : NaN;
    if (!width || width <= 0) width = Number(st.width) || 1200;
    if (!height || height <= 0) height = Number(st.height) || 400;
    width = Math.min(4000, Math.max(50, Math.round(width)));
    height = Math.min(4000, Math.max(40, Math.round(height)));
    var rawName = (fEl && fEl.value) ? fEl.value : (SGP.currentName || 'my-signature');
    var base = SGP.sanitizeFilename(rawName);
    /* Don't double the suffix: the default filename is already "my-signature". */
    if (base.slice(-10) !== '-signature') base += '-signature';
    return {
      width: width,
      height: height,
      filename: base
    };
  };

  /* ------------------------------------------------------------------ */
  /* Font readiness                                                      */
  /* ------------------------------------------------------------------ */

  function ensureFontLoaded(font) {
    if (!document.fonts || !font) return Promise.resolve();
    var loaded = Promise.resolve();
    try {
      if (document.fonts.load) {
        loaded = document.fonts.load('48px "' + font + '"').catch(function () {});
      }
    } catch (e) { loaded = Promise.resolve(); }
    return Promise.all([
      loaded,
      (document.fonts.ready ? document.fonts.ready.catch(function () {}) : Promise.resolve())
    ]).then(function () {});
  }

  /* Build the render options for an export, optionally overriding the
     current style (used by a card's Download button). */
  function renderOptionsFor(styleOverride) {
    var opts;
    if (typeof SGP.getRenderOptions === 'function') {
      opts = SGP.getRenderOptions();
    } else {
      opts = {
        text: SGP.currentName || 'John Doe',
        font: 'Great Vibes', size: 64, color: '#1a1a2e', slant: 0,
        spacing: 0, decoration: 'none', thickness: 2, align: 'center',
        bgColor: '#ffffff', transparent: true
      };
    }
    if (styleOverride) {
      opts.text = SGP.displayTextFor
        ? SGP.displayTextFor(styleOverride, SGP.currentName)
        : (SGP.currentName || 'John Doe');
      opts.font = styleOverride.font || opts.font;
      opts.size = styleOverride.size || opts.size;
      opts.slant = (typeof styleOverride.slant === 'number') ? styleOverride.slant : opts.slant;
      opts.spacing = (typeof styleOverride.spacing === 'number') ? styleOverride.spacing : opts.spacing;
      opts.decoration = styleOverride.decoration || opts.decoration;
      opts.transparent = true;
    }
    return opts;
  }

  /* ------------------------------------------------------------------ */
  /* PNG export (transparent or with background)                         */
  /* ------------------------------------------------------------------ */

  SGP.exportPNG = function (options) {
    options = options || {};
    var settings = SGP.getExportSettings();
    var opts = renderOptionsFor(options.style || null);
    var transparent = (typeof options.transparent === 'boolean')
      ? options.transparent
      : !!opts.transparent;
    var scale = 2; /* high-res: 2x the chosen dimensions */
    var w = settings.width * scale;
    var h = settings.height * scale;

    return ensureFontLoaded(opts.font).then(function () {
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      if (!ctx || !SGP.drawSignature) {
        if (SGP.toast) SGP.toast('Export is not available');
        return false;
      }
      /* Scale the signature size with the canvas so it fills the frame. */
      var sizeScale = Math.min(w / 600, h / 200);
      var drawOpts = {
        text: opts.text,
        font: opts.font,
        size: Math.round(opts.size * sizeScale),
        color: opts.color,
        slant: opts.slant,
        spacing: Math.round(opts.spacing * sizeScale),
        decoration: opts.decoration,
        thickness: Math.max(1, Math.round(opts.thickness * sizeScale)),
        align: opts.align,
        width: w,
        height: h,
        bgColor: opts.bgColor,
        transparent: transparent
      };
      SGP.drawSignature(ctx, drawOpts);
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) SGP.downloadBlob(blob, settings.filename + '.png');
          else if (SGP.toast) SGP.toast('Export failed');
        }, 'image/png');
      } else {
        try {
          var a = document.createElement('a');
          a.href = canvas.toDataURL('image/png');
          a.download = settings.filename + '.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch (e) {
          if (SGP.toast) SGP.toast('Export failed');
        }
      }
      return true;
    });
  };

  /* ------------------------------------------------------------------ */
  /* JPG export (always opaque — JPG has no alpha channel)               */
  /* ------------------------------------------------------------------ */

  SGP.exportJPG = function (options) {
    options = options || {};
    var settings = SGP.getExportSettings();
    var opts = renderOptionsFor(options.style || null);
    var scale = 2;
    var w = settings.width * scale;
    var h = settings.height * scale;

    return ensureFontLoaded(opts.font).then(function () {
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      if (!ctx || !SGP.drawSignature) {
        if (SGP.toast) SGP.toast('Export is not available');
        return false;
      }
      var sizeScale = Math.min(w / 600, h / 200);
      SGP.drawSignature(ctx, {
        text: opts.text,
        font: opts.font,
        size: Math.round(opts.size * sizeScale),
        color: opts.color,
        slant: opts.slant,
        spacing: Math.round(opts.spacing * sizeScale),
        decoration: opts.decoration,
        thickness: Math.max(1, Math.round(opts.thickness * sizeScale)),
        align: opts.align,
        width: w,
        height: h,
        bgColor: opts.bgColor || '#ffffff',
        transparent: false
      });
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) SGP.downloadBlob(blob, settings.filename + '.jpg');
          else if (SGP.toast) SGP.toast('Export failed');
        }, 'image/jpeg', 0.92);
      } else {
        try {
          var a = document.createElement('a');
          a.href = canvas.toDataURL('image/jpeg', 0.92);
          a.download = settings.filename + '.jpg';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch (e) {
          if (SGP.toast) SGP.toast('Export failed');
        }
      }
      return true;
    });
  };

  /* ------------------------------------------------------------------ */
  /* SVG export — a real <svg> with <text> + decoration path            */
  /* ------------------------------------------------------------------ */

  function escapeXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function decorationPath(decoration, x0, x1, y, size, thickness) {
    if (decoration === 'underline') {
      return '<path d="M ' + x0.toFixed(1) + ' ' + y.toFixed(1) +
        ' Q ' + ((x0 + x1) / 2).toFixed(1) + ' ' + (y + size * 0.10).toFixed(1) +
        ' ' + x1.toFixed(1) + ' ' + (y - size * 0.02).toFixed(1) +
        '" fill="none" stroke="COLOR" stroke-width="' + thickness +
        '" stroke-linecap="round"/>';
    }
    if (decoration === 'swash') {
      var endX = x1 + size * 0.85;
      return '<path d="M ' + (x0 - size * 0.05).toFixed(1) + ' ' + y.toFixed(1) +
        ' Q ' + ((x0 + x1) / 2).toFixed(1) + ' ' + (y + size * 0.12).toFixed(1) +
        ' ' + x1.toFixed(1) + ' ' + y.toFixed(1) +
        ' Q ' + (x1 + size * 0.45).toFixed(1) + ' ' + (y - size * 0.10).toFixed(1) +
        ' ' + endX.toFixed(1) + ' ' + (y - size * 0.28).toFixed(1) +
        ' Q ' + (endX + size * 0.10).toFixed(1) + ' ' + (y - size * 0.34).toFixed(1) +
        ' ' + (endX + size * 0.02).toFixed(1) + ' ' + (y - size * 0.18).toFixed(1) +
        '" fill="none" stroke="COLOR" stroke-width="' + thickness +
        '" stroke-linecap="round"/>';
    }
    return '';
  }

  SGP.exportSVG = function (options) {
    options = options || {};
    var settings = SGP.getExportSettings();
    var opts = renderOptionsFor(options.style || null);
    var w = settings.width;
    var h = settings.height;
    var transparent = (typeof options.transparent === 'boolean')
      ? options.transparent
      : !!opts.transparent;

    return ensureFontLoaded(opts.font).then(function () {
      var sizeScale = Math.min(w / 600, h / 200);
      var size = Math.round(opts.size * sizeScale);
      var spacing = Math.round(opts.spacing * sizeScale);
      var thickness = Math.max(1, Math.round(opts.thickness * sizeScale));
      var cx = w / 2;
      var cy = h / 2;
      var anchor = (opts.align === 'left') ? 'start' : (opts.align === 'right') ? 'end' : 'middle';
      var pad = Math.max(8, size * 0.15);
      var x = (opts.align === 'left') ? pad : (opts.align === 'right') ? (w - pad) : cx;

      var textWidth = SGP.measureSignatureWidth
        ? SGP.measureSignatureWidth(opts.text, opts.font, size, spacing)
        : size * 0.5 * String(opts.text).length;
      var x0, x1;
      if (opts.align === 'left') { x0 = x; x1 = x + textWidth; }
      else if (opts.align === 'right') { x0 = x - textWidth; x1 = x; }
      else { x0 = x - textWidth / 2; x1 = x + textWidth / 2; }

      var skew = Math.tan((Number(opts.slant) || 0) * Math.PI / 180);
      var transform = skew
        ? ' transform="matrix(1 0 ' + skew.toFixed(4) + ' 1 ' + (-skew * cy).toFixed(2) + ' 0)"'
        : '';

      var bgFill = SGP.contrastingBg
        ? SGP.contrastingBg(opts.color, opts.bgColor || '#ffffff')
        : (opts.bgColor || '#ffffff');
      var bg = transparent ? '' :
        '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="' + escapeXml(bgFill) + '"/>';
      var deco = decorationPath(opts.decoration, x0, x1, cy + size * 0.38, size, thickness)
        .split('COLOR').join(escapeXml(opts.color));

      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h +
        '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Signature">' +
        bg +
        '<g' + transform + '>' +
        /* Text y is cy exactly, like the canvas (textBaseline 'middle'):
           dominant-baseline="middle" already matches it. An extra
           +0.12*size offset here pushed the text down into the decoration
           path, so swash/underline struck through the letters. */
        '<text x="' + x.toFixed(1) + '" y="' + cy.toFixed(1) +
        '" font-family="' + escapeXml(opts.font) + ', cursive" font-size="' + size +
        '" fill="' + escapeXml(opts.color) + '" letter-spacing="' + spacing +
        '" text-anchor="' + anchor + '" dominant-baseline="middle">' +
        escapeXml(opts.text) + '</text>' +
        deco +
        '</g></svg>';

      var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      SGP.downloadBlob(blob, settings.filename + '.svg');
      return true;
    });
  };

  /* ------------------------------------------------------------------ */
  /* Wire the export buttons                                             */
  /* ------------------------------------------------------------------ */

  function init() {
    var pngBtn = document.getElementById('download-png');
    if (pngBtn) pngBtn.addEventListener('click', function () {
      SGP.exportPNG({ transparent: true });
    });
    var pngBgBtn = document.getElementById('download-png-bg');
    if (pngBgBtn) pngBgBtn.addEventListener('click', function () {
      SGP.exportPNG({ transparent: false });
    });
    var jpgBtn = document.getElementById('download-jpg');
    if (jpgBtn) jpgBtn.addEventListener('click', function () { SGP.exportJPG(); });
    var svgBtn = document.getElementById('download-svg');
    if (svgBtn) svgBtn.addEventListener('click', function () { SGP.exportSVG(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
