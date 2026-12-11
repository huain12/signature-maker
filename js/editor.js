/* Signature Generator Pro — editor.js
   Editor state, live canvas preview (#preview-canvas), undo/redo state
   stacks, reset and randomize. Every control in the DOM contract
   live-updates the preview. Guards on element existence. */
(function () {
  'use strict';

  var SGP = window.SGP || {};
  window.SGP = SGP;

  var DEFAULTS = {
    font: 'Great Vibes',
    size: 48,
    color: '#1a1a2e',
    bgColor: '#ffffff',
    transparent: true,
    width: 600,
    height: 200,
    spacing: 0,
    slant: -6,
    thickness: 2,
    align: 'center',
    decoration: 'none'
  };

  SGP.editorState = cloneState(DEFAULTS);

  var undoStack = [];
  var redoStack = [];
  var MAX_HISTORY = 50;
  /* Set while one user gesture (slider drag, color-pick, select) is in
     progress. The first 'input' of the gesture snapshots the PRE-change
     state; the trailing 'change' only clears the flag. Without this, the
     'input' handler would already have mutated editorState before the
     'change' handler pushed its snapshot, making Undo a no-op. */
  var gestureSnapshotTaken = false;

  function cloneState(s) {
    var out = {};
    for (var k in s) {
      if (Object.prototype.hasOwnProperty.call(s, k)) out[k] = s[k];
    }
    return out;
  }

  function statesEqual(a, b) {
    if (!a || !b) return false;
    for (var k in a) {
      if (Object.prototype.hasOwnProperty.call(a, k) && a[k] !== b[k]) return false;
    }
    return true;
  }

  function pushUndo() {
    var snap = cloneState(SGP.editorState);
    if (undoStack.length && statesEqual(undoStack[undoStack.length - 1], snap)) return;
    undoStack.push(snap);
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack.length = 0;
    updateUndoRedoButtons();
  }

  function updateUndoRedoButtons() {
    var u = document.getElementById('undo-btn');
    var r = document.getElementById('redo-btn');
    if (u) u.disabled = undoStack.length === 0;
    if (r) r.disabled = redoStack.length === 0;
  }

  SGP.editorUndo = function () {
    if (!undoStack.length) return;
    redoStack.push(cloneState(SGP.editorState));
    SGP.editorState = undoStack.pop();
    syncControlsFromState();
    SGP.renderPreview();
    updateUndoRedoButtons();
  };

  SGP.editorRedo = function () {
    if (!redoStack.length) return;
    undoStack.push(cloneState(SGP.editorState));
    SGP.editorState = redoStack.pop();
    syncControlsFromState();
    SGP.renderPreview();
    updateUndoRedoButtons();
  };

  SGP.editorReset = function () {
    pushUndo();
    var keepFont = SGP.editorState.font;
    SGP.editorState = cloneState(DEFAULTS);
    SGP.editorState.font = keepFont;
    if (SGP.currentStyle) {
      SGP.applyStyleToEditor(SGP.currentStyle, true);
      return;
    }
    syncControlsFromState();
    SGP.renderPreview();
    updateUndoRedoButtons();
    if (SGP.toast) SGP.toast('Editor reset');
  };

  SGP.editorRandomize = function () {
    pushUndo();
    var fonts = SGP.FONTS || ['Great Vibes'];
    var slants = SGP.SLANTS || [-6, -2, 2, 6];
    var spacings = SGP.SPACING || [0, 2, 4];
    var decorations = SGP.DECORATIONS || ['none', 'underline', 'swash'];
    var inks = ['#1a1a2e', '#111111', '#0b3d91', '#7b2d8b', '#14532d', '#7f1d1d', '#1e3a5f'];
    SGP.editorState.font = fonts[Math.floor(Math.random() * fonts.length)];
    SGP.editorState.slant = slants[Math.floor(Math.random() * slants.length)];
    SGP.editorState.spacing = spacings[Math.floor(Math.random() * spacings.length)];
    SGP.editorState.decoration = decorations[Math.floor(Math.random() * decorations.length)];
    SGP.editorState.color = inks[Math.floor(Math.random() * inks.length)];
    SGP.editorState.size = 52 + Math.floor(Math.random() * 33); /* 52–84 */
    SGP.editorState.thickness = 1 + Math.floor(Math.random() * 3); /* 1–3 */
    syncControlsFromState();
    SGP.renderPreview();
    updateUndoRedoButtons();
    if (SGP.toast) SGP.toast('Random style applied');
  };

  /* Apply a generator style object to the editor. Called by
     SGP.selectStyle and by editor init. `silent` skips the undo push. */
  SGP.applyStyleToEditor = function (style, silent) {
    if (!style) return;
    if (!silent) pushUndo();
    SGP.editorState.font = style.font || SGP.editorState.font;
    SGP.editorState.size = style.size || SGP.editorState.size;
    SGP.editorState.slant = (typeof style.slant === 'number') ? style.slant : SGP.editorState.slant;
    SGP.editorState.spacing = (typeof style.spacing === 'number') ? style.spacing : SGP.editorState.spacing;
    SGP.editorState.decoration = style.decoration || SGP.editorState.decoration;
    var label = document.getElementById('selected-style-name');
    if (label) label.textContent = style.name || '';
    syncControlsFromState();
    SGP.renderPreview();
    updateUndoRedoButtons();
  };

  /* ------------------------------------------------------------------ */
  /* Preview rendering                                                   */
  /* ------------------------------------------------------------------ */

  SGP.renderPreview = function () {
    var canvas = document.getElementById('preview-canvas');
    if (!canvas || !SGP.drawSignature) return;
    var st = SGP.editorState;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(50, Number(st.width) || 600);
    var h = Math.max(40, Number(st.height) || 200);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var text = SGP.currentStyle
      ? SGP.displayTextFor(SGP.currentStyle, SGP.currentName)
      : (SGP.currentName || 'John Doe');
    SGP.drawSignature(ctx, {
      text: text,
      font: st.font,
      size: st.size,
      color: st.color,
      slant: st.slant,
      spacing: st.spacing,
      decoration: st.decoration,
      thickness: st.thickness,
      align: st.align,
      width: w,
      height: h,
      bgColor: st.bgColor,
      transparent: st.transparent
    });
  };

  /* The current style + editor state as one renderable object, used by
     export.js so exports match the preview exactly. */
  SGP.getRenderOptions = function () {
    var st = SGP.editorState;
    var text = SGP.currentStyle
      ? SGP.displayTextFor(SGP.currentStyle, SGP.currentName)
      : (SGP.currentName || 'John Doe');
    return {
      text: text,
      font: st.font,
      size: st.size,
      color: st.color,
      slant: st.slant,
      spacing: st.spacing,
      decoration: st.decoration,
      thickness: st.thickness,
      align: st.align,
      bgColor: st.bgColor,
      transparent: st.transparent
    };
  };

  /* ------------------------------------------------------------------ */
  /* Control sync                                                        */
  /* ------------------------------------------------------------------ */

  function setValue(id, value) {
    var el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!value;
    else el.value = String(value);
  }

  function setLabel(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function syncControlsFromState() {
    var st = SGP.editorState;
    setValue('font-select', st.font);
    setValue('size-range', st.size);
    /* The HTML labels already carry the literal unit after each span
       ("64</span>px", "-2</span>&deg;"), so the span gets the bare
       number only — appending the unit here rendered "48pxpx" / "-6°°". */
    setLabel('size-value', st.size);
    setValue('color-picker', st.color);
    setValue('bg-color-picker', st.bgColor);
    setValue('transparent-toggle', st.transparent);
    setValue('width-range', st.width);
    setLabel('width-value', st.width);
    setValue('height-range', st.height);
    setLabel('height-value', st.height);
    setValue('spacing-range', st.spacing);
    setLabel('spacing-value', st.spacing);
    setValue('slant-range', st.slant);
    setLabel('slant-value', st.slant);
    setValue('thickness-range', st.thickness);
    setLabel('thickness-value', st.thickness);
    setValue('align-select', st.align);
    var bg = document.getElementById('bg-color-picker');
    if (bg) bg.disabled = !!st.transparent;
  }

  function readControlsIntoState() {
    var st = SGP.editorState;
    var v;
    v = document.getElementById('font-select'); if (v && v.value) st.font = v.value;
    v = document.getElementById('size-range'); if (v) st.size = Number(v.value) || st.size;
    v = document.getElementById('color-picker'); if (v && v.value) st.color = v.value;
    v = document.getElementById('bg-color-picker'); if (v && v.value) st.bgColor = v.value;
    v = document.getElementById('transparent-toggle'); if (v) st.transparent = !!v.checked;
    v = document.getElementById('width-range'); if (v) st.width = Number(v.value) || st.width;
    v = document.getElementById('height-range'); if (v) st.height = Number(v.value) || st.height;
    v = document.getElementById('spacing-range'); if (v) st.spacing = Number(v.value) || 0;
    v = document.getElementById('slant-range'); if (v) st.slant = Number(v.value) || 0;
    v = document.getElementById('thickness-range'); if (v) st.thickness = Number(v.value) || st.thickness;
    v = document.getElementById('align-select'); if (v && v.value) st.align = v.value;
  }

  SGP.applyEditorState = function () {
    readControlsIntoState();
    syncControlsFromState();
    SGP.renderPreview();
  };

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  function populateFontSelect() {
    var sel = document.getElementById('font-select');
    if (!sel || !SGP.FONTS) return;
    if (sel.options && sel.options.length > 1) return; /* already populated */
    sel.innerHTML = '';
    SGP.FONTS.forEach(function (font) {
      var opt = document.createElement('option');
      opt.value = font;
      opt.textContent = font;
      sel.appendChild(opt);
    });
  }

  function bindLive(id, eventName, handler) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener(eventName || 'input', handler);
  }

  function init() {
    var canvas = document.getElementById('preview-canvas');
    if (!canvas) {
      /* No editor block on this page: still expose the API, do nothing. */
      updateUndoRedoButtons();
      return;
    }

    populateFontSelect();

    /* If a style was already selected by generator.js, adopt it. */
    if (SGP.currentStyle) {
      SGP.editorState.font = SGP.currentStyle.font || SGP.editorState.font;
      SGP.editorState.size = SGP.currentStyle.size || SGP.editorState.size;
      SGP.editorState.slant = SGP.currentStyle.slant;
      SGP.editorState.spacing = SGP.currentStyle.spacing;
      SGP.editorState.decoration = SGP.currentStyle.decoration || 'none';
    }

    /* Live-update handlers: 'input' redraws immediately and snapshots the
       pre-gesture state exactly once per gesture; 'change' ends the
       gesture (and snapshots only if no 'input' preceded it, e.g. a
       control that fires 'change' alone). Dragging a slider stays one
       undo step. */
    var liveIds = ['font-select', 'size-range', 'color-picker', 'bg-color-picker',
      'transparent-toggle', 'width-range', 'height-range', 'spacing-range',
      'slant-range', 'thickness-range', 'align-select'];
    liveIds.forEach(function (id) {
      bindLive(id, 'input', function () {
        if (!gestureSnapshotTaken) {
          pushUndo();
          gestureSnapshotTaken = true;
        }
        readControlsIntoState();
        syncControlsFromState();
        SGP.renderPreview();
      });
      bindLive(id, 'change', function () {
        if (!gestureSnapshotTaken) pushUndo();
        gestureSnapshotTaken = false;
        readControlsIntoState();
        syncControlsFromState();
        SGP.renderPreview();
      });
    });

    bindLive('undo-btn', 'click', SGP.editorUndo);
    bindLive('redo-btn', 'click', SGP.editorRedo);
    bindLive('reset-btn', 'click', SGP.editorReset);
    bindLive('randomize-btn', 'click', SGP.editorRandomize);

    syncControlsFromState();
    SGP.renderPreview();
    updateUndoRedoButtons();

    /* Re-render once webfonts arrive so the preview uses the real font. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { SGP.renderPreview(); }).catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
