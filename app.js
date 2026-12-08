/* UnitLab — UI logic. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  var UC = window.UC;
  var CATS = UC.cats;
  var LS_KEY = 'unitlab.state.v1';

  /* ---------------- i18n ---------------- */
  var I18N = {
    ko: {
      tagline: 'SI · MKS · FPS 공학·화공 단위변환',
      search: '단위·기호·항목 검색  (예: psi, 점도, BTU)',
      all: '전체', sig: '유효숫자', addPanel: '항목 추가',
      single: '단일 값', batch: '여러 숫자',
      unitsN: '{n} 단위', pickUnits: '단위', u: '단위',
      up: '위로 이동', down: '아래로 이동', removePanel: '패널 닫기',
      drag: '드래그해서 순서 변경', copy: '복사', copied: '복사했습니다',
      addTitle: '항목 추가', addSearch: '항목 검색', add: '추가', added: '추가됨',
      unitTitle: '단위 선택', unitSearch: '단위 검색', reset: '기본값', done: '완료',
      base: '기준 단위', batchPh: '10, 25, 50  (쉼표·공백·줄바꿈으로 구분)',
      batchHint: '여러 값을 넣으면 선택한 모든 단위로 한 번에 변환합니다.',
      batchEmpty: '값을 입력하면 표로 변환됩니다.',
      noNumbers: '변환할 숫자가 없습니다.',
      tsv: 'TSV 복사', csv: 'CSV 복사', input: '입력',
      valuesN: '{n}개 값', invalidN: '숫자 아님 {n}개',
      filterHint: '{sys} 단위만 표시 · {n}개 숨김',
      noUnitsForFilter: '이 단위계에 표시할 단위가 없습니다. 단위 선택에서 추가하세요.',
      emptyTitle: '패널이 없습니다', emptyBody: '항목 추가를 눌러 변환할 항목을 고르세요.',
      noResult: '검색 결과가 없습니다.', cats: '항목', units: '단위',
      minOne: '단위는 최소 1개 이상 보여야 합니다.',
      emptyValue: '값이 비어 있습니다.',
      noMatchInCat: '해당하는 단위가 없습니다.',
      footer: 'SI 기준 · NIST SP 811 / BIPM 상수로 계산합니다. 설정과 입력값은 이 기기에만 저장됩니다.',
      install: '앱 설치', theme: '테마', lang: 'English로 보기', noResults: '결과 없음',
      baseTag: '기준', emptyAdd: '항목 추가', emptyReset: '기본 구성으로 복원',
      emptyRestored: '기본 구성으로 되돌렸습니다',
      warnAbsZero: '절대영도(0 K)보다 낮은 값입니다 — -273.15 °C 미만은 물리적으로 불가능합니다',
      warnInvalid: '숫자가 아닌 값: {v}',
      selAll: '전체 선택', selNone: '전체 해제', selCount: '{n}/{t} 선택',
      presetsLabel: '프리셋', presetDefault: '기본 4개', presetFluid: '유체·배관', presetHeat: '열전달',
      presetAdded: '{name} 추가했습니다', presetNone: '{name}은(는) 이미 모두 있습니다',
      goTo: '이동', shownCount: '{n}개 표시 중',
      sepHint: '쉼표 · 공백 · 줄바꿈으로 구분합니다',
      invalidTokens: '숫자 아님: {v}',
      copyTsv: 'TSV {r}×{c} 복사했습니다', copyCsv: 'CSV {r}×{c} 복사했습니다',
      searchKeys: '↑↓ 이동 · Enter 선택',
      helpTitle: '도움말', close: '닫기'
    },
    en: {
      tagline: 'Engineering & chemical unit converter',
      search: 'Search units, symbols, categories  (e.g. psi, viscosity)',
      all: 'All', sig: 'Sig figs', addPanel: 'Add category',
      single: 'Single', batch: 'Batch',
      unitsN: '{n} units', pickUnits: 'Units', u: 'units',
      up: 'Move up', down: 'Move down', removePanel: 'Close panel',
      drag: 'Drag to reorder', copy: 'Copy', copied: 'Copied',
      addTitle: 'Add a category', addSearch: 'Search categories', add: 'Add', added: 'Added',
      unitTitle: 'Select units', unitSearch: 'Search units', reset: 'Defaults', done: 'Done',
      base: 'From', batchPh: '10, 25, 50  (comma, space or new line)',
      batchHint: 'Each value is converted to every selected unit at once.',
      batchEmpty: 'Enter values to build the conversion table.',
      noNumbers: 'No numeric values found.',
      tsv: 'Copy TSV', csv: 'Copy CSV', input: 'Input',
      valuesN: '{n} values', invalidN: '{n} not numeric',
      filterHint: '{sys} units only · {n} hidden',
      noUnitsForFilter: 'No unit of this system is shown. Add one from Units.',
      emptyTitle: 'No panels', emptyBody: 'Press Add category to pick what to convert.',
      noResult: 'No matches.', cats: 'Categories', units: 'Units',
      minOne: 'At least one unit must stay visible.',
      emptyValue: 'Nothing to copy.',
      noMatchInCat: 'No unit matches.',
      footer: 'Calculated from NIST SP 811 / BIPM constants. Settings and inputs stay on this device.',
      install: 'Install app', theme: 'Theme', lang: '한국어로 보기', noResults: 'No results',
      baseTag: 'BASE', emptyAdd: 'Add category', emptyReset: 'Restore defaults',
      emptyRestored: 'Default layout restored',
      warnAbsZero: 'Below absolute zero (0 K) — below -273.15 °C is not physically possible',
      warnInvalid: 'Not a number: {v}',
      selAll: 'Select all', selNone: 'Select none', selCount: '{n}/{t} selected',
      presetsLabel: 'Presets', presetDefault: 'Default 4', presetFluid: 'Fluid / piping', presetHeat: 'Heat transfer',
      presetAdded: '{name} added', presetNone: '{name} is already complete',
      goTo: 'Open', shownCount: '{n} shown',
      sepHint: 'Separate values with commas, spaces or line breaks',
      invalidTokens: 'Not numeric: {v}',
      copyTsv: 'TSV {r}×{c} copied', copyCsv: 'CSV {r}×{c} copied',
      searchKeys: '↑↓ move · Enter select',
      helpTitle: 'Help', close: 'Close'
    }
  };

  var HELP = {
    ko: [
      ['검색', '<kbd>/</kbd> 키를 누르면 검색창으로 이동합니다. ↑↓로 결과를 고르고 Enter로 엽니다.'],
      ['기준 단위', '초록색 <b>기준</b> 표시가 지금 입력 중인 단위입니다. 다른 칸에 숫자를 넣으면 그 단위가 기준이 됩니다.'],
      ['단위 고르기', '패널의 <b>N 단위</b>에서 보여줄 단위를 체크합니다. 전체 선택·전체 해제와 기본값 버튼이 있습니다.'],
      ['여러 숫자', '<b>여러 숫자</b>로 바꾸면 쉼표·공백·줄바꿈으로 구분한 값을 한 번에 표로 변환하고 TSV/CSV로 복사할 수 있습니다.'],
      ['순서 바꾸기', '데스크톱은 왼쪽 핸들을 끌어서, 모바일은 ▲▼ 버튼으로 패널 순서를 바꿉니다.'],
      ['저장·오프라인', '설정과 입력값은 이 기기에만 저장됩니다. 한 번 열면 오프라인에서도 계산되고, 홈 화면에 설치할 수 있습니다.'],
      ['정확도', '모든 환산 계수는 NIST SP 811 / BIPM 정의값에서 계산합니다.']
    ],
    en: [
      ['Search', 'Press <kbd>/</kbd> to jump to search. Use ↑↓ to pick a result and Enter to open it.'],
      ['Base unit', 'The green <b>BASE</b> tag marks the unit you are typing in. Enter a number in any other row and that row becomes the base.'],
      ['Choosing units', 'Use <b>N units</b> on a panel to tick the units it shows. Select all / none and defaults are in that dialog.'],
      ['Batch values', 'Switch to <b>Batch</b> to convert comma, space or line separated values at once and copy them as TSV/CSV.'],
      ['Reordering', 'Drag the handle on the left on desktop, or use ▲▼ on mobile, to reorder panels.'],
      ['Storage & offline', 'Settings and inputs stay on this device. Once loaded it works offline and can be installed to the home screen.'],
      ['Accuracy', 'Every factor is derived from NIST SP 811 / BIPM defined constants.']
    ]
  };

  var ICON = {
    copy: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5A1.5 1.5 0 0 0 5.5 15"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m6 14 6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m6 10 6 6 6-6"/></svg>',
    grip: '<svg viewBox="0 0 16 24" width="10" height="18" fill="currentColor"><circle cx="5" cy="6" r="1.4"/><circle cx="11" cy="6" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="11" cy="12" r="1.4"/><circle cx="5" cy="18" r="1.4"/><circle cx="11" cy="18" r="1.4"/></svg>',
  };

  function T(k) { return (I18N[S.lang] || I18N.ko)[k] || k; }
  function tpl(s, o) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] == null ? m : o[k]; });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------------- state ---------------- */
  function defaultState() {
    function P(id, pinned, unit, raw) {
      return { id: id, mode: 'single', pinned: pinned.slice(), input: { unit: unit, raw: raw }, batch: { raw: '', base: unit } };
    }
    return {
      lang: 'ko', theme: 'auto', sig: 'auto', system: 'all',
      panels: [
        P('temperature', ['°C', '°F', 'K', '°R'], '°C', '25'),
        P('pressure', ['Pa', 'kPa', 'bar', 'atm', 'psi'], 'bar', '1'),
        P('velocity', ['m/s', 'km/h', 'mph', 'ft/s'], 'km/h', '100'),
        P('volflow', ['m³/h', 'L/min', 'ft³/min', 'gal/min (US)'], 'm³/h', '10')
      ]
    };
  }

  function normalizePanel(p) {
    var c = p && UC.cat(p.id);
    if (!c) return null;
    var pinned = (p.pinned || []).filter(function (s) { return c.unitBySym[s]; });
    if (!pinned.length) pinned = c.defaults.slice();
    var inp = (p.input && c.unitBySym[p.input.unit]) ? p.input : { unit: pinned[0], raw: '1' };
    var raw = inp.raw == null ? '' : String(inp.raw);
    return {
      id: p.id,
      mode: p.mode === 'batch' ? 'batch' : 'single',
      pinned: pinned,
      input: { unit: inp.unit, raw: raw },
      batch: {
        raw: String((p.batch && p.batch.raw) || ''),
        base: (p.batch && c.unitBySym[p.batch.base]) ? p.batch.base : pinned[0]
      }
    };
  }

  function loadState() {
    var d = defaultState();
    var s;
    try { s = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') return d;
    var out = {};
    out.lang = (s.lang === 'en' || s.lang === 'ko') ? s.lang : d.lang;
    out.theme = (['light', 'dark', 'auto'].indexOf(s.theme) >= 0) ? s.theme : d.theme;
    out.sig = (['auto', '4', '6', '8', '12'].indexOf(String(s.sig)) >= 0) ? String(s.sig) : d.sig;
    out.system = (UC.systems.indexOf(s.system) >= 0) ? s.system : 'all';
    var panels = Array.isArray(s.panels) ? s.panels.map(normalizePanel).filter(Boolean) : d.panels;
    var seen = {};
    out.panels = panels.filter(function (p) {
      if (seen[p.id]) return false; seen[p.id] = 1; return true;
    });
    return out;
  }

  var S = loadState();

  var saveTimer = null, dirty = false;
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!dirty) return;
    dirty = false;
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* quota / private mode */ }
  }
  function save() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 180);
  }
  /* flush only pending edits — never rewrite storage that was cleared elsewhere */
  window.addEventListener('pagehide', saveNow);

  /* ---------------- helpers on state ---------------- */
  function panelById(id) {
    for (var i = 0; i < S.panels.length; i++) if (S.panels[i].id === id) return S.panels[i];
    return null;
  }
  function sortPinned(st) {
    var c = UC.cat(st.id);
    st.pinned.sort(function (a, b) { return c.unitBySym[a].idx - c.unitBySym[b].idx; });
  }
  function pinnedUnits(st) {
    var c = UC.cat(st.id);
    var list = st.pinned.map(function (s) { return c.unitBySym[s]; }).filter(Boolean);
    list.sort(function (a, b) { return a.idx - b.idx; });
    return list;
  }
  function visibleUnits(st) {
    var all = pinnedUnits(st);
    if (S.system === 'all') return all;
    var f = all.filter(function (u) { return u.sys === S.system; });
    return f.length ? f : all;
  }
  function unitLabel(u) { return S.lang === 'en' ? u.en : u.ko; }
  function catLabel(c) { return S.lang === 'en' ? c.en : c.ko; }

  function displayValue(st, u) {
    if (st.input.unit === u.sym) return st.input.raw;
    var v = UC.parseNumber(st.input.raw);
    if (isNaN(v)) return '';
    return UC.format(UC.convert(st.id, st.input.unit, u.sym, v), S.sig);
  }

  /* ---------------- input validation (error prevention) ---------------- */
  /* Only absolute-temperature scales (affine units) have a physical floor at 0 K. */
  var AFFINE = {};
  CATS.forEach(function (c) {
    AFFINE[c.id] = c.units.some(function (u) { return !!u.toB; });
  });
  function belowAbsoluteZero(catId, sym, v) {
    return !!AFFINE[catId] && UC.toBase(catId, sym, v) < -1e-9;
  }
  function warnText(st) {
    if (st.mode === 'batch') {
      var raw = String(st.batch.raw || '');
      if (!raw.trim()) return '';
      var p = UC.parseList(raw);
      if (p.invalid.length) return tpl(T('warnInvalid'), { v: p.invalid.slice(0, 3).join(', ') + (p.invalid.length > 3 ? ' …' : '') });
      if (AFFINE[st.id] && p.nums.some(function (n) { return belowAbsoluteZero(st.id, st.batch.base, n); })) return T('warnAbsZero');
      return '';
    }
    var text = String(st.input.raw == null ? '' : st.input.raw).trim();
    if (!text) return '';
    var v = UC.parseNumber(text);
    if (isNaN(v)) return tpl(T('warnInvalid'), { v: text.length > 14 ? text.slice(0, 14) + '…' : text });
    if (belowAbsoluteZero(st.id, st.input.unit, v)) return T('warnAbsZero');
    return '';
  }

  /* ---------------- rendering ---------------- */
  var grid = $('#grid');

  function rowHTML(st, u) {
    var v = displayValue(st, u);
    var active = st.input.unit === u.sym;
    var name = unitLabel(u);
    var tag = active
      ? '<span class="ubase">' + esc(T('baseTag')) + '</span>'
      : '<span class="badge ' + esc(u.sys) + '">' + esc(u.sys) + '</span>';
    return '<div class="urow' + (active ? ' active' : '') + '" data-unit="' + esc(u.sym) + '">' +
      '<div class="umeta">' +
        '<div class="utop"><span class="usym">' + esc(u.sym) + '</span>' + tag + '</div>' +
        '<div class="uname">' + esc(name) + '</div>' +
      '</div>' +
      '<input class="u-val" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" ' +
        'data-unit="' + esc(u.sym) + '" value="' + esc(v) + '" aria-label="' + esc(u.sym + ' ' + name) + '" ' +
        (active ? 'aria-current="true" ' : '') + '>' +
      '<button class="copy" type="button" data-copy="row" title="' + esc(T('copy')) + '" ' +
        'aria-label="' + esc(T('copy') + ' ' + u.sym) + '">' + ICON.copy + '</button>' +
      '</div>';
  }

  function panelHTML(st) {
    var c = UC.cat(st.id);
    var units = visibleUnits(st);
    var total = pinnedUnits(st).length;
    var hidden = total - units.length;
    var note = hidden > 0 ? tpl(T('filterHint'), { sys: S.system, n: hidden }) : '';
    var mode = st.mode;

    var body;
    if (mode === 'batch') {
      body = batchHTML(st);
    } else {
      body = '<div class="rows">' + (units.length
        ? units.map(function (u) { return rowHTML(st, u); }).join('')
        : '<div class="rows-empty">' + esc(T('noUnitsForFilter')) + '</div>') + '</div>';
    }

    return '<section class="panel' + (hidden > 0 ? ' is-filtered' : '') + '" data-id="' + esc(st.id) + '" aria-label="' + esc(catLabel(c)) + '">' +
      '<div class="ph">' +
        '<span class="handle" draggable="true" title="' + esc(T('drag')) + '" aria-hidden="true">' + ICON.grip + '</span>' +
        '<div class="ph-title"><h2>' + esc(catLabel(c)) + '</h2></div>' +
        '<div class="ph-act">' +
          '<button class="count-btn" type="button" data-act="units" title="' + esc(T('unitTitle')) + '" ' +
            'aria-haspopup="dialog">' + esc(tpl(T('unitsN'), { n: total })) +
            '<svg viewBox="0 0 10 6" width="8" height="5" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
          '</button>' +
          '<button class="icon-btn" type="button" data-act="remove" title="' + esc(T('removePanel')) + '" ' +
            'aria-label="' + esc(T('removePanel')) + '">' + ICON.x + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="psub">' +
        '<div class="seg" role="group" aria-label="' + esc(T('single')) + ' / ' + esc(T('batch')) + '">' +
          '<button type="button" data-act="mode-single" class="' + (mode === 'single' ? 'on' : '') + '" ' +
            'aria-pressed="' + (mode === 'single') + '">' + esc(T('single')) + '</button>' +
          '<button type="button" data-act="mode-batch" class="' + (mode === 'batch' ? 'on' : '') + '" ' +
            'aria-pressed="' + (mode === 'batch') + '">' + esc(T('batch')) + '</button>' +
        '</div>' +
        '<span class="psub-note">' + esc(note) + '</span>' +
        '<div class="psub-move">' +
          '<button class="icon-btn" type="button" data-act="up" title="' + esc(T('up')) + '" aria-label="' + esc(T('up')) + '">' + ICON.up + '</button>' +
          '<button class="icon-btn" type="button" data-act="down" title="' + esc(T('down')) + '" aria-label="' + esc(T('down')) + '">' + ICON.down + '</button>' +
        '</div>' +
      '</div>' +
      body +
      '<div class="pwarn" data-warn role="status">' + esc(warnText(st)) + '</div>' +
      '</section>';
  }

  function batchCols(st) {
    var cols = visibleUnits(st).slice();
    var has = cols.some(function (u) { return u.sym === st.batch.base; });
    if (!has) {
      var b = UC.unit(st.id, st.batch.base);
      if (b) cols.unshift(b);
    }
    return cols;
  }

  function batchHTML(st) {
    var c = UC.cat(st.id);
    var opts = c.units.slice().sort(function (a, b) { return a.idx - b.idx; }).map(function (u) {
      return '<option value="' + esc(u.sym) + '"' + (u.sym === st.batch.base ? ' selected' : '') + '>' + esc(u.sym) + '</option>';
    }).join('');
    return '<div class="batch">' +
      '<div class="bbar"><label>' + esc(T('base')) + '</label>' +
        '<select data-base aria-label="' + esc(T('base')) + '">' + opts + '</select></div>' +
      '<textarea class="binput" data-binput rows="3" spellcheck="false" placeholder="' + esc(T('batchPh')) + '" ' +
        'aria-label="' + esc(T('batchPh')) + '">' + esc(st.batch.raw) + '</textarea>' +
      '<p class="bsep">' + esc(T('sepHint')) + '</p>' +
      '<div class="bresult">' + batchResultHTML(st) + '</div>' +
      '</div>';
  }

  function batchResultHTML(st) {
    var cols = batchCols(st);
    var parsed = UC.parseList(st.batch.raw);
    if (!String(st.batch.raw).trim()) return '<p class="bhint">' + esc(T('batchEmpty')) + '</p>';
    if (!parsed.nums.length) return '<p class="bhint"><span class="warn">' + esc(T('noNumbers')) + '</span></p>';

    var head = '<tr><th>' + esc(T('input')) + '</th>' + cols.map(function (u) {
      return '<th' + (u.sym === st.batch.base ? ' class="base"' : '') + '>' + esc(u.sym) + '</th>';
    }).join('') + '</tr>';

    var body = parsed.nums.map(function (n) {
      var cells = cols.map(function (u) {
        var v = UC.convert(st.id, st.batch.base, u.sym, n);
        return '<td' + (u.sym === st.batch.base ? ' class="base"' : '') + '>' + esc(UC.format(v, S.sig)) + '</td>';
      }).join('');
      return '<tr><td>' + esc(UC.format(n, S.sig)) + '</td>' + cells + '</tr>';
    }).join('');

    var warn = parsed.invalid.length
      ? ' · <span class="warn">' + esc(tpl(T('invalidTokens'), {
          v: parsed.invalid.slice(0, 3).join(', ') + (parsed.invalid.length > 3 ? ' …' : '')
        })) + '</span>'
      : '';

    return '<div class="tblwrap"><table class="btable"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="bactions">' +
        '<button class="btn ghost" type="button" data-copy="tsv">' + esc(T('tsv')) + '</button>' +
        '<button class="btn ghost" type="button" data-copy="csv">' + esc(T('csv')) + '</button>' +
        '<span class="bcount">' + esc(tpl(T('valuesN'), { n: parsed.nums.length })) + ' · ' + cols.length + ' ' + esc(T('u')) + warn + '</span>' +
      '</div>';
  }

  function renderGrid() {
    grid.innerHTML = S.panels.length
      ? S.panels.map(panelHTML).join('')
      : '<div class="empty"><strong>' + esc(T('emptyTitle')) + '</strong>' +
        '<p>' + esc(T('emptyBody')) + '</p>' +
        '<div class="empty-act">' +
          '<button class="btn primary" type="button" data-empty="add">' + esc(T('emptyAdd')) + '</button>' +
          '<button class="btn ghost" type="button" data-empty="reset">' + esc(T('emptyReset')) + '</button>' +
        '</div></div>';
    updateMoveButtons();
  }

  function updateMoveButtons() {
    $$('.panel', grid).forEach(function (el, i) {
      var up = $('[data-act="up"]', el), dn = $('[data-act="down"]', el);
      if (up) up.disabled = (i === 0);
      if (dn) dn.disabled = (i === S.panels.length - 1);
    });
  }

  var warnTimers = {};
  function hasBadNumber(st) {
    if (st.mode === 'batch') return UC.parseList(st.batch.raw).invalid.length > 0;
    var t = String(st.input.raw == null ? '' : st.input.raw).trim();
    return !!t && isNaN(UC.parseNumber(t));
  }
  /* live warning strip + aria-invalid, debounced so a half-typed number ("1e") does not flicker */
  function refreshWarn(panelEl, st) {
    var el = $('[data-warn]', panelEl);
    var base = st.mode === 'single' ? $('.u-val[data-unit="' + st.input.unit + '"]', panelEl) : null;
    if (base) {
      if (hasBadNumber(st)) base.setAttribute('aria-invalid', 'true');
      else base.removeAttribute('aria-invalid');
    }
    if (!el) return;
    var msg = warnText(st);
    clearTimeout(warnTimers[st.id]);
    if (msg && hasBadNumber(st)) warnTimers[st.id] = setTimeout(function () { el.textContent = msg; }, 280);
    else el.textContent = msg;
  }

  function updateValues(panelEl, st, skipEl) {
    var v = UC.parseNumber(st.input.raw);
    $$('.urow', panelEl).forEach(function (row) {
      var sym = row.dataset.unit;
      var inp = $('.u-val', row);
      row.classList.toggle('active', sym === st.input.unit);
      if (inp === skipEl) return;
      if (sym === st.input.unit) { inp.value = st.input.raw; return; }
      inp.value = isNaN(v) ? '' : UC.format(UC.convert(st.id, st.input.unit, sym, v), S.sig);
    });
    refreshWarn(panelEl, st);
  }

  /* ---------------- static text / toolbar ---------------- */
  function applyStatic() {
    document.documentElement.lang = S.lang;
    $$('[data-i18n]').forEach(function (el) {
      el.textContent = T(el.getAttribute('data-i18n'));
    });
    $('#q').placeholder = T('search');
    $('#q').setAttribute('aria-label', T('search'));
    $('#addQ').placeholder = T('addSearch');
    $('#addQ').setAttribute('aria-label', T('addSearch'));
    $('#unitQ').placeholder = T('unitSearch');
    $('#unitQ').setAttribute('aria-label', T('unitSearch'));
    $$('.chip', $('.sysfilter')).forEach(function (b) {
      var s = b.dataset.sys;
      b.classList.toggle('on', s === S.system);
      b.textContent = s === 'all' ? T('all') : s;
    });
    $('#langBtn').textContent = S.lang === 'en' ? 'EN' : 'KO';
    $('#langBtn').title = T('lang');
    var hb = $('#helpBtn');
    if (hb) hb.setAttribute('aria-label', T('helpTitle'));
    $('#precSel').value = String(S.sig === 'auto' ? 'auto' : S.sig);
    $$('#precSel option').forEach(function (o) {
      if (o.value !== 'auto') o.textContent = o.value;
    });
  }

  function resolvedTheme() {
    if (S.theme === 'light' || S.theme === 'dark') return S.theme;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', resolvedTheme());
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolvedTheme() === 'dark' ? '#0d1116' : '#f3f5f7');
    $('#themeBtn').title = T('theme') + ' · ' + resolvedTheme();
  }

  /* ---------------- panels: actions ---------------- */
  function flashPanel(id) {
    var el = $('.panel[data-id="' + id + '"]', grid);
    if (!el) return;
    el.classList.add('flash');
    setTimeout(function () { el.classList.remove('flash'); }, 1500);
  }

  function movePanel(id, dir) {
    var i = -1;
    for (var k = 0; k < S.panels.length; k++) if (S.panels[k].id === id) { i = k; break; }
    var j = i + dir;
    if (i < 0 || j < 0 || j >= S.panels.length) return;
    var tmp = S.panels[i]; S.panels[i] = S.panels[j]; S.panels[j] = tmp;
    renderGrid(); save();
    var btn = $('.panel[data-id="' + id + '"] [data-act="' + (dir < 0 ? 'up' : 'down') + '"]', grid);
    if (btn && !btn.disabled) btn.focus();
  }

  function removePanel(id) {
    S.panels = S.panels.filter(function (p) { return p.id !== id; });
    renderGrid(); save();
    toast(T('removePanel'));
  }

  function makePanel(catId) {
    var c = UC.cat(catId);
    var unit = c.defaults[0] || c.base.sym;
    return {
      id: catId, mode: 'single', pinned: c.defaults.slice(),
      input: { unit: unit, raw: '1' }, batch: { raw: '', base: unit }
    };
  }

  function addPanel(catId) {
    if (panelById(catId)) return panelById(catId);
    var st = makePanel(catId);
    S.panels.push(st);
    renderGrid(); save(); flashPanel(catId);
    var el = $('.panel[data-id="' + catId + '"]', grid);
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return st;
  }

  var PRESETS = {
    'default': ['temperature', 'pressure', 'velocity', 'volflow'],
    fluid: ['volflow', 'massflow', 'velocity', 'pressure', 'density', 'dynvisc'],
    heat: ['temperature', 'energy', 'htc', 'thermcond', 'spheat', 'power']
  };

  function applyPreset(kind, label) {
    var ids = PRESETS[kind] || [];
    var added = 0, first = null;
    ids.forEach(function (id) {
      if (!UC.cat(id) || panelById(id)) return;
      S.panels.push(makePanel(id));
      added++;
      if (!first) first = id;
    });
    renderGrid(); save();
    if (!added) { toast(tpl(T('presetNone'), { name: label })); return 0; }
    if (first) {
      var el = $('.panel[data-id="' + first + '"]', grid);
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      flashPanel(first);
    }
    toast(tpl(T('presetAdded'), { name: label }));
    return added;
  }

  function restoreDefault() {
    S.panels = defaultState().panels.map(normalizePanel).filter(Boolean);
    renderGrid(); save();
    toast(T('emptyRestored'));
  }

  function setMode(st, mode) {
    st.mode = mode;
    renderGrid(); save();
    var panel = $('.panel[data-id="' + st.id + '"]', grid);
    if (panel) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------------- copy ---------------- */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 1600);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    document.body.removeChild(ta);
  }
  function copyText(text, message) {
    var done = message || T('copied');
    if (text == null || text === '') { toast(T('emptyValue')); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(done); }, function () {
        fallbackCopy(text); toast(done);
      });
    } else { fallbackCopy(text); toast(done); }
  }

  function tableMatrix(st) {
    var cols = batchCols(st);
    var parsed = UC.parseList(st.batch.raw);
    var head = [T('input')].concat(cols.map(function (u) { return u.sym; }));
    var rows = parsed.nums.map(function (n) {
      return [UC.format(n, S.sig)].concat(cols.map(function (u) {
        return UC.format(UC.convert(st.id, st.batch.base, u.sym, n), S.sig);
      }));
    });
    return { head: head, rows: rows };
  }
  function toTSV(st) {
    var m = tableMatrix(st);
    return [m.head.join('\t')].concat(m.rows.map(function (r) { return r.join('\t'); })).join('\n');
  }
  function toCSV(st) {
    var m = tableMatrix(st);
    function q(v) { return /[",\n\t]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [m.head.map(q).join(',')].concat(m.rows.map(function (r) { return r.map(q).join(','); })).join('\n');
  }

  /* ---------------- events: grid ---------------- */
  grid.addEventListener('click', function (e) {
    var emptyBtn = e.target.closest ? e.target.closest('[data-empty]') : null;
    if (emptyBtn) {
      if (emptyBtn.dataset.empty === 'reset') restoreDefault();
      else openAdd();
      return;
    }
    var panelEl = e.target.closest ? e.target.closest('.panel') : null;
    if (!panelEl) return;
    var st = panelById(panelEl.dataset.id);
    if (!st) return;

    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      var kind = copyBtn.dataset.copy;
      if (kind === 'row') {
        var row = copyBtn.closest('.urow');
        var inp = row && $('.u-val', row);
        copyText(inp ? inp.value.trim() : '');
      } else if (kind === 'tsv') {
        if (!UC.parseList(st.batch.raw).nums.length) { toast(T('noNumbers')); return; }
        var mt = tableMatrix(st);
        copyText(toTSV(st), tpl(T('copyTsv'), { r: mt.rows.length, c: mt.head.length }));
      } else if (kind === 'csv') {
        if (!UC.parseList(st.batch.raw).nums.length) { toast(T('noNumbers')); return; }
        var mc = tableMatrix(st);
        copyText(toCSV(st), tpl(T('copyCsv'), { r: mc.rows.length, c: mc.head.length }));
      }
      return;
    }

    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.dataset.act;
    if (a === 'up') movePanel(st.id, -1);
    else if (a === 'down') movePanel(st.id, 1);
    else if (a === 'remove') removePanel(st.id);
    else if (a === 'units') openUnits(st.id);
    else if (a === 'mode-single') setMode(st, 'single');
    else if (a === 'mode-batch') setMode(st, 'batch');
  });

  grid.addEventListener('focusin', function (e) {
    var inp = e.target.closest ? e.target.closest('.u-val') : null;
    if (inp && inp.value) { try { inp.select(); } catch (err) { } }
  });

  grid.addEventListener('input', function (e) {
    var t = e.target;
    var panelEl = t.closest('.panel');
    if (!panelEl) return;
    var st = panelById(panelEl.dataset.id);
    if (!st) return;

    if (t.classList.contains('u-val')) {
      st.input = { unit: t.dataset.unit, raw: t.value };
      updateValues(panelEl, st, t);
      save();
    } else if (t.classList.contains('binput')) {
      st.batch.raw = t.value;
      var res = $('.bresult', panelEl);
      if (res) res.innerHTML = batchResultHTML(st);
      refreshWarn(panelEl, st);
      save();
    }
  });

  grid.addEventListener('change', function (e) {
    var sel = e.target.closest('select[data-base]');
    if (!sel) return;
    var panelEl = sel.closest('.panel');
    var st = panelById(panelEl.dataset.id);
    if (!st) return;
    st.batch.base = sel.value;
    var res = $('.bresult', panelEl);
    if (res) res.innerHTML = batchResultHTML(st);
    save();
  });

  /* ---------------- drag & drop reorder ---------------- */
  var dragId = null, dragDone = false;

  grid.addEventListener('dragstart', function (e) {
    var panelEl = e.target.closest('.panel');
    if (!panelEl || !e.target.closest('.handle')) return;
    dragId = panelEl.dataset.id;
    dragDone = false;
    panelEl.classList.add('dragging');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', dragId);
      try { e.dataTransfer.setDragImage(panelEl, 24, 24); } catch (err) { }
    }
  });

  grid.addEventListener('dragover', function (e) {
    if (!dragId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    var over = e.target.closest('.panel');
    if (!over) return;
    var src = $('.panel.dragging', grid);
    if (!src || over === src || over.dataset.id === dragId) return;
    var r = over.getBoundingClientRect();
    var after = (e.clientY - r.top) > r.height / 2;
    if (after) over.parentNode.insertBefore(src, over.nextSibling);
    else over.parentNode.insertBefore(src, over);
  });

  function finishDrag() {
    if (!dragId || dragDone) return;
    dragDone = true;
    var src = $('.panel.dragging', grid);
    if (src) src.classList.remove('dragging');
    var order = $$('.panel', grid).map(function (el) { return el.dataset.id; });
    var byId = {};
    S.panels.forEach(function (p) { byId[p.id] = p; });
    var next = order.map(function (id) { return byId[id]; }).filter(Boolean);
    if (next.length === S.panels.length) S.panels = next;
    dragId = null;
    renderGrid(); save();
  }
  grid.addEventListener('drop', function (e) { e.preventDefault(); finishDrag(); });
  grid.addEventListener('dragend', finishDrag);

  /* ---------------- dialogs ---------------- */
  var addDlg = $('#addDlg'), unitDlg = $('#unitDlg');
  var addQ = $('#addQ'), unitQ = $('#unitQ');

  function openAdd() {
    renderAddList('');
    addQ.value = '';
    if (!addDlg.open) addDlg.showModal();
    setTimeout(function () { addQ.focus(); }, 30);
  }
  function renderAddList(filter) {
    var f = (filter || '').trim().toLowerCase();
    var rows = CATS.filter(function (c) {
      if (!f) return true;
      return (c.ko + ' ' + c.en + ' ' + c.id).toLowerCase().indexOf(f) >= 0;
    });
    var countEl = $('#addCount');
    if (countEl) countEl.textContent = tpl(T('shownCount'), { n: S.panels.length });
    if (!rows.length) {
      $('#addList').innerHTML = '<div class="res-empty">' + esc(T('noResult')) + '</div>';
      return;
    }
    $('#addList').innerHTML = rows.map(function (c) {
      var added = !!panelById(c.id);
      var side = added ? T('goTo') : T('add');
      var primary = S.lang === 'en' ? c.en : c.ko;
      var secondary = S.lang === 'en' ? c.ko : c.en;
      return '<button class="catrow' + (added ? ' is-on' : '') + '" type="button" ' +
        (added ? 'data-goto="' + esc(c.id) + '"' : 'data-add="' + esc(c.id) + '"') + '>' +
        '<span class="cat-name"><span class="cat-ko">' + esc(primary) + '</span>' +
          '<span class="cat-en">' + esc(secondary) + '</span></span>' +
        '<span class="cat-side">' + esc(side) + '</span>' +
        '<span class="cat-prev">' + esc(c.units.slice(0, 5).map(function (u) { return u.sym; }).join(' · ')) +
          (c.units.length > 5 ? ' …' : '') + '</span>' +
        '</button>';
    }).join('');
  }

  function openPanel(id) {
    hideResults();
    var el = $('.panel[data-id="' + id + '"]', grid);
    if (!el) return;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    flashPanel(id);
  }

  var unitCatId = null;
  function openUnits(catId) {
    unitCatId = catId;
    var c = UC.cat(catId);
    $('#unitTitle').textContent = T('unitTitle') + ' — ' + catLabel(c);
    renderUnitList('');
    unitQ.value = '';
    if (!unitDlg.open) unitDlg.showModal();
  }
  function unitMatches(u, f) {
    if (!f) return true;
    return (u.sym + ' ' + u.ko + ' ' + u.en).toLowerCase().indexOf(f) >= 0;
  }
  function renderUnitList(filter) {
    var c = UC.cat(unitCatId);
    var st = panelById(unitCatId);
    if (!c || !st) return;
    var f = (filter || '').trim().toLowerCase();
    var cnt = $('#unitCount');
    if (cnt) cnt.textContent = tpl(T('selCount'), { n: st.pinned.length, t: c.units.length });
    var rows = c.units.filter(function (u) { return unitMatches(u, f); });
    if (!rows.length) {
      $('#unitList').innerHTML = '<div class="res-empty">' + esc(T('noMatchInCat')) + '</div>';
      return;
    }
    $('#unitList').innerHTML = rows.map(function (u) {
      var on = st.pinned.indexOf(u.sym) >= 0;
      return '<label class="uopt">' +
        '<input type="checkbox" data-utoggle="' + esc(u.sym) + '"' + (on ? ' checked' : '') + '>' +
        '<span class="uopt-sym">' + esc(u.sym) + '</span>' +
        '<span class="uopt-name">' + esc(unitLabel(u)) + '</span>' +
        '<span class="badge ' + esc(u.sys) + '">' + esc(u.sys) + '</span>' +
        '</label>';
    }).join('');
  }

  $('#unitList').addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-utoggle]');
    if (!cb) return;
    var sym = cb.dataset.utoggle;
    var st = panelById(unitCatId);
    if (!st) return;
    if (cb.checked) {
      if (st.pinned.indexOf(sym) < 0) st.pinned.push(sym);
    } else {
      if (st.pinned.length <= 1) {
        cb.checked = true;
        toast(T('minOne'));
        return;
      }
      st.pinned = st.pinned.filter(function (s) { return s !== sym; });
      if (st.input.unit === sym) st.input = { unit: st.pinned[0], raw: st.input.raw };
      if (st.batch.base === sym) st.batch.base = st.pinned[0];
    }
    sortPinned(st);
    renderGrid(); save();
  });

  $('#unitReset').addEventListener('click', function () {
    var st = panelById(unitCatId);
    if (!st) return;
    var c = UC.cat(unitCatId);
    st.pinned = c.defaults.slice();
    if (st.pinned.indexOf(st.input.unit) < 0) st.input.unit = st.pinned[0];
    if (st.pinned.indexOf(st.batch.base) < 0) st.batch.base = st.pinned[0];
    renderUnitList(unitQ.value);
    renderGrid(); save();
  });

  /* select all / none for the rows currently listed (search-aware) */
  function bulkUnits(on) {
    var c = UC.cat(unitCatId);
    var st = panelById(unitCatId);
    if (!c || !st) return;
    var f = (unitQ.value || '').trim().toLowerCase();
    var inList = c.units.filter(function (u) { return unitMatches(u, f); });
    if (on) {
      inList.forEach(function (u) { if (st.pinned.indexOf(u.sym) < 0) st.pinned.push(u.sym); });
    } else {
      var keep = inList.map(function (u) { return u.sym; });
      var next = st.pinned.filter(function (s) { return keep.indexOf(s) < 0; });
      if (!next.length) {
        var survivor = st.pinned[0];
        next = [survivor];
        toast(T('minOne'));
      }
      st.pinned = next;
      if (st.pinned.indexOf(st.input.unit) < 0) st.input = { unit: st.pinned[0], raw: st.input.raw };
      if (st.pinned.indexOf(st.batch.base) < 0) st.batch.base = st.pinned[0];
    }
    sortPinned(st);
    renderUnitList(unitQ.value);
    renderGrid(); save();
  }
  var unitAll = $('#unitAll'), unitNoneSel = $('#unitNone');
  if (unitAll) unitAll.addEventListener('click', function () { bulkUnits(true); });
  if (unitNoneSel) unitNoneSel.addEventListener('click', function () { bulkUnits(false); });

  $$('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { b.closest('dialog').close(); });
  });

  $('#addList').addEventListener('click', function (e) {
    var go = e.target.closest('[data-goto]');
    if (go) {
      addDlg.close();
      openPanel(go.dataset.goto);
      return;
    }
    var b = e.target.closest('[data-add]');
    if (!b || b.disabled) return;
    addPanel(b.dataset.add);
    renderAddList(addQ.value);
    addDlg.close();
  });

  var addPresets = $('#addPresets');
  if (addPresets) {
    addPresets.addEventListener('click', function (e) {
      var b = e.target.closest('[data-preset]');
      if (!b) return;
      var label = b.textContent.trim();
      if (applyPreset(b.dataset.preset, label)) addDlg.close();
      else renderAddList(addQ.value);
    });
  }

  addQ.addEventListener('input', function () { renderAddList(addQ.value); });
  unitQ.addEventListener('input', function () { renderUnitList(unitQ.value); });

  /* ---------------- search ---------------- */
  var qEl = $('#q'), results = $('#results'), qClear = $('#qClear');

  function hideResults() { results.hidden = true; }

  function renderResults() {
    var q = qEl.value.trim();
    qClear.hidden = !q;
    if (!q) { hideResults(); return; }
    var r = UC.search(q);
    var html = '';
    if (r.cats.length) {
      html += '<div class="res-group">' + esc(T('cats')) + '</div>';
      html += r.cats.slice(0, 6).map(function (c) {
        return '<button class="res-item" type="button" data-open-cat="' + esc(c.id) + '">' +
          '<span class="res-sym">' + esc(catLabel(c)) + '</span>' +
          '<span class="res-name">' + esc(S.lang === 'en' ? c.ko : c.en) + '</span>' +
          '<span class="res-cat">' + c.units.length + ' ' + esc(T('u')) + '</span></button>';
      }).join('');
    }
    var us = r.units.slice(0, 16);
    if (us.length) {
      html += '<div class="res-group">' + esc(T('units')) + '</div>';
      html += us.map(function (x) {
        return '<button class="res-item" type="button" data-open-unit="' + esc(x.unit.sym) + '" data-cat="' + esc(x.cat.id) + '">' +
          '<span class="res-sym">' + esc(x.unit.sym) + '</span>' +
          '<span class="res-name">' + esc(unitLabel(x.unit)) + '</span>' +
          '<span class="res-cat">' + esc(catLabel(x.cat)) + '</span></button>';
      }).join('');
    }
    if (!html) html = '<div class="res-empty">' + esc(T('noResult')) + '</div>';
    else html += '<div class="res-hint">' + esc(T('searchKeys')) + '</div>';
    results.innerHTML = html;
    results.hidden = false;
  }

  qEl.addEventListener('input', renderResults);
  qEl.addEventListener('focus', function () { if (qEl.value.trim()) renderResults(); });
  qEl.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { hideResults(); qEl.blur(); return; }
    if (e.key === 'ArrowDown') {
      var first = $('.res-item', results);
      if (first) { e.preventDefault(); first.focus(); }
      return;
    }
    if (e.key === 'Enter') {
      var top = results.hidden ? null : $('.res-item', results);
      if (top) { e.preventDefault(); top.click(); }
    }
  });
  results.addEventListener('keydown', function (e) {
    var items = $$('.res-item', results);
    if (!items.length) return;
    var i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      (items[i + 1] || items[items.length - 1] || items[0]).focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i <= 0) qEl.focus(); else items[i - 1].focus();
    } else if (e.key === 'Home') {
      e.preventDefault(); items[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault(); items[items.length - 1].focus();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (i >= 0) items[i].click();
    } else if (e.key === 'Escape') {
      e.preventDefault(); hideResults(); qEl.blur();
    }
  });
  qClear.addEventListener('click', function () {
    qEl.value = ''; qClear.hidden = true; hideResults(); qEl.focus();
  });
  results.addEventListener('click', function (e) {
    var catBtn = e.target.closest('[data-open-cat]');
    var unitBtn = e.target.closest('[data-open-unit]');
    if (catBtn) {
      addPanel(catBtn.dataset.openCat);
      hideResults(); qEl.value = ''; qClear.hidden = true;
      return;
    }
    if (unitBtn) {
      var catId = unitBtn.dataset.cat, sym = unitBtn.dataset.openUnit;
      var st = panelById(catId) || addPanel(catId);
      if (st.pinned.indexOf(sym) < 0) { st.pinned.push(sym); sortPinned(st); }
      st.input = { unit: sym, raw: st.input.raw || '1' };
      if (st.mode === 'batch') st.batch.base = sym;
      renderGrid(); save();
      hideResults(); qEl.value = ''; qClear.hidden = true;
      var el = $('.panel[data-id="' + catId + '"]', grid);
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        flashPanel(catId);
        var inp = $('.u-val[data-unit="' + sym + '"]', el);
        if (inp) setTimeout(function () { try { inp.focus({ preventScroll: true }); inp.select(); } catch (err) { } }, 220);
      }
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.searchbox')) hideResults();
  });

  /* ---------------- toolbar ---------------- */
  $$('.chip', $('.sysfilter')).forEach(function (b) {
    b.addEventListener('click', function () {
      S.system = b.dataset.sys;
      applyStatic(); renderGrid(); save();
    });
  });

  $('#precSel').addEventListener('change', function () {
    S.sig = $('#precSel').value;
    renderGrid(); save();
  });

  $('#addBtn').addEventListener('click', openAdd);

  /* ---------------- help ---------------- */
  var helpDlg = $('#helpDlg');
  function renderHelp() {
    $('#helpTitle').textContent = T('helpTitle');
    $('#helpBtn').setAttribute('aria-label', T('helpTitle'));
    var rows = HELP[S.lang] || HELP.ko;
    $('#helpList').innerHTML = rows.map(function (r) {
      return '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>';
    }).join('');
  }
  if (helpDlg) {
    $('#helpBtn').addEventListener('click', function () {
      renderHelp();
      if (!helpDlg.open) helpDlg.showModal();
    });
  }

  $('#langBtn').addEventListener('click', function () {
    S.lang = S.lang === 'ko' ? 'en' : 'ko';
    applyStatic(); renderGrid(); save();
    if (addDlg.open) renderAddList(addQ.value);
    if (unitDlg.open) {
      $('#unitTitle').textContent = T('unitTitle') + ' — ' + catLabel(UC.cat(unitCatId));
      renderUnitList(unitQ.value);
    }
    if (helpDlg && helpDlg.open) renderHelp();
  });

  $('#themeBtn').addEventListener('click', function () {
    S.theme = resolvedTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(); save();
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMq = function () { if (S.theme === 'auto') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== qEl && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); qEl.focus();
    }
  });

  /* ---------------- PWA ---------------- */
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredPrompt = e;
    var b = $('#installBtn'); if (b) b.hidden = false;
  });
  var installBtn = $('#installBtn');
  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; installBtn.hidden = true; });
    });
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline install unavailable */ });
    });
  }

  /* ---------------- boot ---------------- */
  applyStatic();
  applyTheme();
  renderGrid();

  // expose a tiny API for end-to-end tests (read-only)
  window.__unitlab = {
    state: function () { return JSON.parse(JSON.stringify(S)); },
    convert: UC.convert,
    format: UC.format,
    cats: CATS.length,
    units: CATS.reduce(function (a, c) { return a + c.units.length; }, 0)
  };
})();
