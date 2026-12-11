/* Signature Generator Pro — draw.js
   Freehand signature drawing on #draw-canvas with Pointer Events
   (mouse + touch + pen), devicePixelRatio scaling, pen/eraser modes,
   size/color, undo/redo snapshot stack (max 25), clear, and save as a
   transparent PNG. Guards on element existence. */
(function () {
  'use strict';

  var SGP = window.SGP || {};
  window.SGP = SGP;

  var MAX_SNAPSHOTS = 25;
  var canvas = null;
  var ctx = null;
  var drawing = false;
  var lastX = 0;
  var lastY = 0;
  var mode = 'pen'; /* 'pen' | 'eraser' */
  var penSize = 3;
  var penColor = '#1a1a2e';
  var undoStack = [];
  var redoStack = [];
  var hasInk = false;

  function dpr() {
    return window.devicePixelRatio || 1;
  }

  function setupCanvas() {
    if (!canvas) return;
    var ratio = dpr();
    var cssW = canvas.clientWidth || 600;
    var cssH = canvas.clientHeight || 240;
    /* Preserve existing drawing across resizes. */
    var saved = null;
    try { saved = canvas.toDataURL('image/png'); } catch (e) { saved = null; }
    canvas.width = Math.round(cssW * ratio);
    canvas.height = Math.round(cssH * ratio);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (saved) {
      var img = new Image();
      img.onload = function () {
        if (!ctx) return;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.restore();
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      };
      img.src = saved;
    }
  }

  function snapshot() {
    if (!canvas) return null;
    try { return canvas.toDataURL('image/png'); } catch (e) { return null; }
  }

  function pushUndo() {
    var snap = snapshot();
    if (snap === null) return;
    /* Carry the hasInk flag with the snapshot: undo/redo restore the
       flag that belonged to that state. Deriving it from stack length
       (or forcing true on redo) was wrong — e.g. stroke, clear, undo,
       redo left a blank canvas with Save enabled. */
    undoStack.push({ data: snap, ink: hasInk });
    if (undoStack.length > MAX_SNAPSHOTS) undoStack.shift();
    redoStack.length = 0;
    updateButtons();
  }

  function restoreSnapshot(dataUrl) {
    if (!canvas || !ctx || dataUrl === null) return;
    var img = new Image();
    img.onload = function () {
      if (!ctx) return;
      var ratio = dpr();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    };
    img.src = dataUrl;
  }

  SGP.drawUndo = function () {
    if (!undoStack.length) return;
    var cur = snapshot();
    if (cur !== null) redoStack.push({ data: cur, ink: hasInk });
    var prev = undoStack.pop();
    restoreSnapshot(prev.data);
    hasInk = !!prev.ink;
    updateButtons();
  };

  SGP.drawRedo = function () {
    if (!redoStack.length) return;
    var cur = snapshot();
    if (cur !== null) undoStack.push({ data: cur, ink: hasInk });
    var next = redoStack.pop();
    restoreSnapshot(next.data);
    hasInk = !!next.ink;
    updateButtons();
  };

  SGP.drawClear = function () {
    if (!canvas || !ctx) return;
    pushUndo();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.setTransform(dpr(), 0, 0, dpr(), 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    hasInk = false;
    updateButtons();
    if (SGP.toast) SGP.toast('Canvas cleared');
  };

  SGP.drawSave = function () {
    if (!canvas) return;
    if (!hasInk && SGP.toast) SGP.toast('Draw something first');
    if (!hasInk) return;
    var name = 'my-signature';
    var fileInput = document.getElementById('export-filename');
    if (fileInput && fileInput.value) name = fileInput.value;
    else if (SGP.currentName) name = SGP.currentName;
    var filename = (SGP.sanitizeFilename ? SGP.sanitizeFilename(name) : 'my-signature') + '.png';
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (!blob) { if (SGP.toast) SGP.toast('Could not save image'); return; }
        SGP.downloadBlob(blob, filename);
      }, 'image/png');
    } else {
      try {
        var a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (SGP.toast) SGP.toast('Signature saved');
      } catch (e) {
        if (SGP.toast) SGP.toast('Could not save image');
      }
    }
  };

  function updateButtons() {
    var u = document.getElementById('draw-undo');
    var r = document.getElementById('draw-redo');
    if (u) u.disabled = undoStack.length === 0;
    if (r) r.disabled = redoStack.length === 0;
    var save = document.getElementById('draw-save');
    if (save) save.disabled = !hasInk;
  }

  function setMode(next) {
    mode = (next === 'eraser') ? 'eraser' : 'pen';
    var penBtn = document.getElementById('pen-btn');
    var eraserBtn = document.getElementById('eraser-btn');
    if (penBtn) {
      penBtn.classList.toggle('is-active', mode === 'pen');
      penBtn.setAttribute('aria-pressed', mode === 'pen' ? 'true' : 'false');
    }
    if (eraserBtn) {
      eraserBtn.classList.toggle('is-active', mode === 'eraser');
      eraserBtn.setAttribute('aria-pressed', mode === 'eraser' ? 'true' : 'false');
    }
    if (canvas) canvas.style.cursor = (mode === 'eraser') ? 'cell' : 'crosshair';
  }

  function pointerPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function onPointerDown(e) {
    if (!ctx) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pushUndo();
    var p = pointerPos(e);
    lastX = p.x;
    lastY = p.y;
    drawing = true;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 0.01, p.y + 0.01);
    ctx.globalCompositeOperation = (mode === 'eraser') ? 'destination-out' : 'source-over';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.stroke();
    hasInk = true;
    updateButtons();
  }

  function onPointerMove(e) {
    if (!drawing || !ctx) return;
    e.preventDefault();
    var p = pointerPos(e);
    ctx.globalCompositeOperation = (mode === 'eraser') ? 'destination-out' : 'source-over';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastX = p.x;
    lastY = p.y;
  }

  function endStroke(e) {
    if (!drawing) return;
    drawing = false;
    if (ctx) ctx.globalCompositeOperation = 'source-over';
    if (e) { try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
  }

  function init() {
    canvas = document.getElementById('draw-canvas');
    if (!canvas) return; /* No draw block on this page. */

    canvas.style.touchAction = 'none';
    setupCanvas();

    var sizeInput = document.getElementById('pen-size');
    if (sizeInput) {
      penSize = Number(sizeInput.value) || 3;
      var sizeLabel = document.getElementById('pen-size-value');
      /* HTML label already has the literal "px" after the span. */
      if (sizeLabel) sizeLabel.textContent = penSize;
      sizeInput.addEventListener('input', function () {
        penSize = Number(sizeInput.value) || 3;
        if (sizeLabel) sizeLabel.textContent = penSize;
      });
    }

    var colorInput = document.getElementById('pen-color');
    if (colorInput) {
      if (colorInput.value) penColor = colorInput.value;
      colorInput.addEventListener('input', function () {
        if (colorInput.value) penColor = colorInput.value;
      });
    }

    var penBtn = document.getElementById('pen-btn');
    if (penBtn) penBtn.addEventListener('click', function () { setMode('pen'); });
    var eraserBtn = document.getElementById('eraser-btn');
    if (eraserBtn) eraserBtn.addEventListener('click', function () { setMode('eraser'); });

    var undoBtn = document.getElementById('draw-undo');
    if (undoBtn) undoBtn.addEventListener('click', SGP.drawUndo);
    var redoBtn = document.getElementById('draw-redo');
    if (redoBtn) redoBtn.addEventListener('click', SGP.drawRedo);
    var clearBtn = document.getElementById('draw-clear');
    if (clearBtn) clearBtn.addEventListener('click', SGP.drawClear);
    var saveBtn = document.getElementById('draw-save');
    if (saveBtn) saveBtn.addEventListener('click', SGP.drawSave);

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
    /* Prevent scrolling/zoom gestures from interrupting a stroke. */
    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setupCanvas, 250);
    });

    setMode('pen');
    updateButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
