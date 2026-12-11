/* Signature Generator Pro — generator.js
   The 1008-combination style engine: 28 fonts × 4 slants × 3 spacings
   × 3 decorations. Renders style cards, category filters, favorites
   and recently generated lists. Guards on element existence. */
(function () {
  'use strict';

  var SGP = window.SGP || {};
  window.SGP = SGP;

  /* ------------------------------------------------------------------ */
  /* Fonts + categories (exact subsets from the spec)                    */
  /* ------------------------------------------------------------------ */

  SGP.FONTS = [
    'Great Vibes', 'Dancing Script', 'Allura', 'Sacramento', 'Alex Brush',
    'Tangerine', 'Parisienne', 'Herr Von Muellerhoff', 'Monsieur La Doulaise',
    'Pinyon Script', 'Rouge Script', 'Italianno', 'Meddon', 'Meow Script',
    'Ms Madi', 'Whisper', 'WindSong', 'Homemade Apple', 'Caveat',
    'Shadows Into Light', 'La Belle Aurore', 'Satisfy', 'Yellowtail',
    'Pacifico', 'Courgette', 'Cookie', 'Marck Script', 'Kristi'
  ];

  SGP.CATEGORIES = {
    all:          { label: 'All Styles', fonts: SGP.FONTS.slice() },
    elegant:      { label: 'Elegant', fonts: ['Great Vibes', 'Allura', 'Pinyon Script', 'Parisienne', 'Rouge Script', 'Tangerine'] },
    professional: { label: 'Professional', fonts: ['Italianno', 'Dancing Script', 'Alex Brush', 'Sacramento', 'Ms Madi', 'Marck Script'] },
    cursive:      { label: 'Cursive', fonts: ['Dancing Script', 'Allura', 'Great Vibes', 'Tangerine', 'Parisienne', 'Whisper'] },
    modern:       { label: 'Modern', fonts: ['Caveat', 'Shadows Into Light', 'Meow Script', 'Ms Madi', 'Whisper', 'Homemade Apple'] },
    minimal:      { label: 'Minimal', fonts: ['Homemade Apple', 'La Belle Aurore', 'Whisper', 'Ms Madi', 'WindSong'] },
    artistic:     { label: 'Artistic', fonts: ['Herr Von Muellerhoff', 'Monsieur La Doulaise', 'Meddon', 'WindSong', 'Kristi'] },
    luxury:       { label: 'Luxury', fonts: ['Great Vibes', 'Pinyon Script', 'Tangerine', 'Rouge Script', 'Italianno', 'Parisienne'] },
    bold:         { label: 'Bold', fonts: ['Pacifico', 'Yellowtail', 'Courgette', 'Cookie', 'Satisfy', 'Caveat'] },
    feminine:     { label: 'Feminine-style', fonts: ['Sacramento', 'Parisienne', 'Allura', 'Ms Madi', 'Meow Script', 'Whisper'] },
    masculine:    { label: 'Masculine-style', fonts: ['Caveat', 'Shadows Into Light', 'Marck Script', 'Cookie', 'Courgette', 'Kristi'] },
    initials:     { label: 'Initial-based', fonts: ['Great Vibes', 'Pinyon Script', 'Tangerine', 'Italianno', 'Rouge Script'] },
    simple:       { label: 'Simple', fonts: ['Homemade Apple', 'La Belle Aurore', 'Whisper', 'Ms Madi', 'Meow Script', 'Caveat'] }
  };

  SGP.SLANTS = [-6, -2, 2, 6];
  SGP.SPACING = [0, 2, 4];
  SGP.DECORATIONS = ['none', 'underline', 'swash'];
  SGP.TOTAL_STYLES = 1008; /* 28 fonts × 4 slants × 3 spacings × 3 decorations */

  SGP.PAGE_SIZE = 60;
  SGP.DEFAULT_NAME = 'John Doe';
  SGP.currentName = SGP.DEFAULT_NAME;
  SGP.currentCategory = 'all';
  SGP.currentStyle = null;
  SGP.currentList = [];
  SGP.shownCount = 0;

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  SGP.escapeHtml = escapeHtml;

  function slugify(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function decorationLabel(d) {
    if (d === 'underline') return 'Underline';
    if (d === 'swash') return 'Swash';
    return 'Plain';
  }

  function slantLabel(s) {
    return 'Slant ' + (s > 0 ? '+' : '') + s + '°';
  }

  /* Initials of a name, e.g. "John Doe" -> "J. D." */
  SGP.initialsOf = function (name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'J. D.';
    var first = parts[0].charAt(0).toUpperCase();
    if (parts.length === 1) return first + '.';
    return first + '. ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.';
  };

  /* Display text for a style: initials in initials mode, full name otherwise. */
  SGP.displayTextFor = function (style, name) {
    if (style && style.mode === 'initials') return SGP.initialsOf(name || SGP.currentName);
    return name || SGP.currentName || SGP.DEFAULT_NAME;
  };

  /* ------------------------------------------------------------------ */
  /* buildStyles(category) — the 1008-combination space                 */
  /* ------------------------------------------------------------------ */

  SGP.buildStyles = function (category) {
    var cat = SGP.CATEGORIES[category] || SGP.CATEGORIES.all;
    var fonts = cat.fonts;
    var isInitials = (category === 'initials');
    var list = [];
    var n = 0;
    fonts.forEach(function (font) {
      SGP.SLANTS.forEach(function (slant) {
        SGP.SPACING.forEach(function (spacing) {
          SGP.DECORATIONS.forEach(function (decoration) {
            n += 1;
            list.push({
              id: slugify(font) + '-' + (slant < 0 ? 'm' + Math.abs(slant) : 'p' + slant) + '-' + spacing + '-' + decoration + (isInitials ? '-initials' : ''),
              name: font + ' · ' + slantLabel(slant) + ' · Spacing ' + spacing + ' · ' + decorationLabel(decoration),
              category: category,
              font: font,
              size: isInitials ? 56 : 48,
              slant: slant,
              spacing: spacing,
              decoration: decoration,
              mode: isInitials ? 'initials' : 'full'
            });
          });
        });
      });
    });
    return list;
  };

  /* ------------------------------------------------------------------ */
  /* Favorites (localStorage 'sgp:favorites')                           */
  /* ------------------------------------------------------------------ */

  var FAV_KEY = 'sgp:favorites';
  var RECENT_KEY = 'sgp:recent';

  SGP.getFavorites = function () {
    var list = SGP.storage ? SGP.storage.get(FAV_KEY, []) : [];
    return Array.isArray(list) ? list : [];
  };

  SGP.isFavorite = function (styleId) {
    return SGP.getFavorites().some(function (s) { return s.id === styleId; });
  };

  SGP.toggleFavorite = function (style) {
    if (!style) return false;
    var list = SGP.getFavorites();
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === style.id) { idx = i; break; }
    }
    var added;
    if (idx >= 0) { list.splice(idx, 1); added = false; }
    else { list.unshift(style); added = true; }
    if (SGP.storage) SGP.storage.set(FAV_KEY, list);
    SGP.renderFavorites();
    SGP.refreshFavoriteButtons();
    if (SGP.toast) SGP.toast(added ? 'Added to favorites' : 'Removed from favorites');
    return added;
  };

  SGP.renderFavorites = function () {
    var grid = document.getElementById('favorites-grid');
    var empty = document.getElementById('favorites-empty');
    var list = SGP.getFavorites();
    if (empty) empty.style.display = list.length ? 'none' : '';
    if (!grid) return;
    grid.innerHTML = list.map(function (s) { return cardHtml(s, true); }).join('');
  };

  /* ------------------------------------------------------------------ */
  /* Recently generated (localStorage 'sgp:recent', max 8)              */
  /* ------------------------------------------------------------------ */

  SGP.getRecent = function () {
    var list = SGP.storage ? SGP.storage.get(RECENT_KEY, []) : [];
    return Array.isArray(list) ? list : [];
  };

  SGP.addRecent = function (style) {
    if (!style) return;
    var list = SGP.getRecent().filter(function (s) { return s.id !== style.id; });
    list.unshift(style);
    list = list.slice(0, 8);
    if (SGP.storage) SGP.storage.set(RECENT_KEY, list);
    SGP.renderRecent();
  };

  SGP.renderRecent = function () {
    var grid = document.getElementById('recent-grid');
    if (!grid) return;
    grid.innerHTML = SGP.getRecent().map(function (s) { return cardHtml(s, false); }).join('');
  };

  /* ------------------------------------------------------------------ */
  /* Card markup (spec §6)                                               */
  /* ------------------------------------------------------------------ */

  function decorationSvg(style) {
    if (style.decoration === 'underline') {
      return '<svg class="style-decoration" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M4 4 Q 100 12 196 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    }
    if (style.decoration === 'swash') {
      return '<svg class="style-decoration" viewBox="0 0 220 16" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M4 6 Q 100 14 180 5 Q 205 -2 212 4 Q 216 9 208 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    }
    return '';
  }

  function cardHtml(style, isFavContext) {
    var text = SGP.displayTextFor(style, SGP.currentName);
    var cat = SGP.CATEGORIES[style.category] || SGP.CATEGORIES.all;
    var fav = SGP.isFavorite(style.id);
    var previewStyle = "font-family:'" + escapeHtml(style.font) +
      "',cursive; transform: skewX(" + style.slant + "deg); letter-spacing: " +
      style.spacing + "px;" + (style.mode === 'initials' ? ' font-size: 2.1rem;' : '');
    return '<article class="style-card" data-style-id="' + escapeHtml(style.id) + '">' +
      '<div class="style-preview" style="' + previewStyle + '">' +
        escapeHtml(text) + decorationSvg(style) +
      '</div>' +
      '<div class="style-meta"><h3 class="style-name">' + escapeHtml(style.name) + '</h3>' +
      '<span class="style-cat">' + escapeHtml(cat.label) + '</span></div>' +
      '<div class="style-actions">' +
        '<button type="button" class="btn btn-primary btn-sm style-select">Select</button>' +
        '<button type="button" class="btn btn-icon style-fav' + (fav ? ' is-fav' : '') + '" aria-label="' +
          (fav ? 'Remove from favorites' : 'Add to favorites') + '" aria-pressed="' + (fav ? 'true' : 'false') + '">♥</button>' +
        '<button type="button" class="btn btn-outline btn-sm style-download">Download</button>' +
      '</div></article>';
  }

  function findStyleById(id) {
    var all = SGP.currentList.concat(SGP.getFavorites(), SGP.getRecent());
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    /* Fall back to rebuilding from the id's font/slant/spacing parts. */
    return null;
  }

  SGP.refreshFavoriteButtons = function () {
    var btns = document.querySelectorAll('.style-fav');
    Array.prototype.forEach.call(btns, function (btn) {
      var card = btn.closest ? btn.closest('.style-card') : null;
      if (!card) return;
      var fav = SGP.isFavorite(card.getAttribute('data-style-id'));
      btn.classList.toggle('is-fav', fav);
      btn.setAttribute('aria-pressed', fav ? 'true' : 'false');
      btn.setAttribute('aria-label', fav ? 'Remove from favorites' : 'Add to favorites');
    });
  };

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  SGP.renderStyles = function (list) {
    var grid = document.getElementById('styles-grid');
    if (!grid) return;
    SGP.currentList = list || [];
    SGP.shownCount = 0;
    grid.innerHTML = '';
    SGP.appendMoreStyles();
    SGP.updateCount();
  };

  SGP.appendMoreStyles = function () {
    var grid = document.getElementById('styles-grid');
    if (!grid) return;
    var next = SGP.currentList.slice(SGP.shownCount, SGP.shownCount + SGP.PAGE_SIZE);
    if (!next.length) return;
    var html = next.map(function (s) { return cardHtml(s, false); }).join('');
    grid.insertAdjacentHTML('beforeend', html);
    SGP.shownCount += next.length;
    SGP.updateLoadMore();
  };

  SGP.updateCount = function () {
    var el = document.getElementById('styles-count');
    if (!el) return;
    var total = SGP.currentList.length;
    el.textContent = total + (total === 1 ? ' style' : ' styles');
  };

  SGP.updateLoadMore = function () {
    var btn = document.getElementById('load-more-btn');
    if (!btn) return;
    var remaining = SGP.currentList.length - SGP.shownCount;
    btn.style.display = remaining > 0 ? '' : 'none';
    if (remaining > 0) btn.textContent = 'Load more styles (' + remaining + ' remaining)';
    else btn.textContent = 'Load more styles';
  };

  SGP.applyCategory = function (category) {
    var cat = SGP.CATEGORIES[category] ? category : 'all';
    SGP.currentCategory = cat;
    var btns = document.querySelectorAll('.category-btn');
    Array.prototype.forEach.call(btns, function (b) {
      var active = b.getAttribute('data-category') === cat;
      b.classList.toggle('is-active', active);
      if (active) b.setAttribute('aria-pressed', 'true');
      else b.removeAttribute('aria-pressed');
    });
    SGP.renderStyles(SGP.buildStyles(cat));
  };

  /* ------------------------------------------------------------------ */
  /* Selection                                                           */
  /* ------------------------------------------------------------------ */

  SGP.selectStyle = function (style) {
    if (!style) return;
    SGP.currentStyle = style;
    SGP.addRecent(style);
    var label = document.getElementById('selected-style-name');
    if (label) label.textContent = style.name;
    if (typeof SGP.applyStyleToEditor === 'function') {
      SGP.applyStyleToEditor(style);
    }
    var wrap = document.getElementById('selected-preview-wrap');
    if (wrap && wrap.scrollIntoView) {
      wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (SGP.toast) SGP.toast('Style selected: ' + style.name);
  };

  SGP.randomStyle = function () {
    var list = SGP.currentList.length ? SGP.currentList : SGP.buildStyles(SGP.currentCategory);
    if (!list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  };

  /* ------------------------------------------------------------------ */
  /* Name input                                                          */
  /* ------------------------------------------------------------------ */

  SGP.setName = function (name) {
    SGP.currentName = String(name || '').trim() || SGP.DEFAULT_NAME;
    if (SGP.storage) SGP.storage.set('sgp:lastName', SGP.currentName);
    /* Re-render the visible cards with the new name. */
    if (SGP.currentList.length) {
      var grid = document.getElementById('styles-grid');
      if (grid) {
        var shown = SGP.currentList.slice(0, SGP.shownCount);
        grid.innerHTML = shown.map(function (s) { return cardHtml(s, false); }).join('');
        SGP.updateLoadMore();
      }
    }
    SGP.renderFavorites();
    SGP.renderRecent();
    if (typeof SGP.renderPreview === 'function') SGP.renderPreview();
  };

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    /* Restore last name. */
    var savedName = SGP.storage ? SGP.storage.get('sgp:lastName', null) : null;
    if (savedName && typeof savedName === 'string') SGP.currentName = savedName;

    var input = document.getElementById('name-input');
    if (input) {
      if (!input.value && SGP.currentName !== SGP.DEFAULT_NAME) input.value = SGP.currentName;
      else if (!input.value) input.value = '';
      var debounce = null;
      input.addEventListener('input', function () {
        if (debounce) window.clearTimeout(debounce);
        debounce = window.setTimeout(function () {
          SGP.setName(input.value);
        }, 200);
      });
      input.addEventListener('change', function () { SGP.setName(input.value); });
    }

    var genBtn = document.getElementById('generate-btn');
    if (genBtn) genBtn.addEventListener('click', function () {
      if (input) SGP.setName(input.value);
      else SGP.setName(SGP.currentName);
      SGP.applyCategory(SGP.currentCategory);
      var grid = document.getElementById('styles-grid');
      if (grid && grid.scrollIntoView) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    var clearBtn = document.getElementById('clear-btn');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      if (input) input.value = '';
      SGP.setName('');
      if (SGP.toast) SGP.toast('Name cleared');
    });

    var randomBtn = document.getElementById('random-btn');
    if (randomBtn) randomBtn.addEventListener('click', function () {
      var style = SGP.randomStyle();
      if (style) SGP.selectStyle(style);
    });

    var copyBtn = document.getElementById('copy-name-btn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      if (SGP.copyText) SGP.copyText(SGP.currentName);
    });

    var loadMore = document.getElementById('load-more-btn');
    if (loadMore) loadMore.addEventListener('click', SGP.appendMoreStyles);

    /* Category filter buttons (event delegation on the container). */
    var filters = document.getElementById('category-filters');
    if (filters) {
      filters.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.category-btn') : null;
        if (!btn) return;
        SGP.applyCategory(btn.getAttribute('data-category') || 'all');
      });
    }

    /* Card actions (event delegation on every grid that holds cards). */
    ['styles-grid', 'favorites-grid', 'recent-grid'].forEach(function (gridId) {
      var grid = document.getElementById(gridId);
      if (!grid) return;
      grid.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        var card = btn.closest ? btn.closest('.style-card') : null;
        if (!card) return;
        var style = findStyleById(card.getAttribute('data-style-id'));
        if (!style) return;
        if (btn.classList.contains('style-select')) {
          SGP.selectStyle(style);
        } else if (btn.classList.contains('style-fav')) {
          SGP.toggleFavorite(style);
        } else if (btn.classList.contains('style-download')) {
          if (typeof SGP.exportPNG === 'function') {
            SGP.exportPNG({ transparent: true, style: style });
          } else if (SGP.toast) {
            SGP.toast('Download is not available on this page');
          }
        }
      });
    });

    /* Default category from the generator section (data-default-category). */
    var defaultCat = 'all';
    var section = document.querySelector('[data-default-category]');
    if (section) defaultCat = section.getAttribute('data-default-category') || 'all';

    SGP.renderFavorites();
    SGP.renderRecent();
    SGP.applyCategory(defaultCat);

    /* Default selected style: first style of the default category. */
    if (!SGP.currentStyle && SGP.currentList.length) {
      SGP.currentStyle = SGP.currentList[0];
      var label = document.getElementById('selected-style-name');
      if (label) label.textContent = SGP.currentStyle.name;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
