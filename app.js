/* UnitLab v2 — UI logic. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  var UC = window.UC;
  var CATS = UC.cats;
  var LS_KEY = 'unitlab.state.v2';

  /* ---------------- i18n ---------------- */
  var I18N = {
    ko: {
      tagline: 'SI · MKS · FPS 공학·화공 단위변환',
      search: '단위·기호·도량형 검색  (예: psi, 점도, 엔탈피)',
      all: '전체', sig: '유효숫자',
      fromTitle: '변환 전', toTitle: '변환 후',
      swap: '맞바꾸기', swapTip: '변환 전 단위와 변환 후 단위를 맞바꿉니다',
      copyVal: '복사', copied: '복사했습니다', copyRow: '값 복사',
      fromUnit: '변환 전 단위', toUnit: '변환 후 단위',
      rawHint: '여러 값은 쉼표 · 공백 · 줄바꿈으로 구분해 한 번에 바꿀 수 있습니다.',
      catTitle: '도량형 선택', catMore: '도량형 전체',
      quickEdit: '빠른 탭 편집', quickTitle: '빠른 탭 편집',
      quickLead: '위쪽 빠른 탭에 두고 싶은 도량형을 골라 두세요. 이 기기에 저장됩니다.',
      quickReset: '기본값', quickEmpty: '빠른 탭이 비어 있습니다 · “빠른 탭 편집”에서 추가하세요',
      quickCount: '{n}개 선택', add: '추가', added: '추가했습니다', goTo: '이동',
      valuesN: '{n}개 값', unitsN: '{n}개 단위',
      tsv: 'TSV 복사', csv: 'CSV 복사', copyTsv: 'TSV {r}×{c} 복사했습니다', copyCsv: 'CSV {r}×{c} 복사했습니다',
      batchInfo: '여러 값 모드 · {n}개 값을 {m}개 단위로 계산합니다',
      cmpTitle: '비교 카드', cmpHint: '여러 도량형을 동시에 — 끌어서 순서를 바꿉니다',
      cmpAdd: '비교 카드 추가', cmpEmpty: '아직 비교 카드가 없습니다. 다른 도량형을 나란히 두고 함께 보려면 추가하세요.',
      unitChip: '단위 {n}/{t}', pickTitle: '표시할 단위 고르기 — 전체 {t}개 중 {n}개',
      unitTitle: '단위 선택', unitSearch: '단위 검색', reset: '기본값', done: '완료',
      selAll: '전체 선택', selNone: '전체 해제', selCount: '{n}/{t} 선택',
      minOne: '단위는 최소 1개 이상 보여야 합니다.',
      menu: '카드 메뉴', moveUp: '위로 이동', moveDown: '아래로 이동', removeCard: '카드 닫기', reorder: '끌어서 순서 바꾸기',
      baseTag: '기준',
      warnAbsZero: '절대영도(0 K)보다 낮은 값입니다 — -273.15 °C 미만은 물리적으로 불가능합니다',
      warnInvalid: '숫자가 아닌 값: {v}', invalidTokens: '숫자 아님: {v}',
      noNumbers: '변환할 숫자가 없습니다.', emptyValue: '값이 비어 있습니다.',
      steamBtn: '포화 T↔P', steamTitle: '포화온도 / 포화압력 (물·수증기)',
      stTemp: '온도', stPress: '압력', stPressOut: '포화압력', stTempOut: '포화온도',
      steamTtoP: '포화압력 (온도에서)', steamPtoT: '포화온도 (압력에서)',
      steamNote: 'IAPWS-IF97 포화선(영역 4). 순수 물 기준으로 임계점 647.096 K / 22.064 MPa 까지 계산합니다.',
      steamRangeT: '범위를 벗어났습니다 — 온도는 {a} ~ {b} 입니다.',
      steamRangeP: '범위를 벗어났습니다 — 압력은 {a} ~ {b} 입니다.',
      steamNoNum: '숫자를 입력하세요.',
      footer: 'SI 기준 · NIST SP 811 / BIPM 상수로 계산합니다. 포화물성은 IAPWS-IF97. 설정과 입력값은 이 기기에만 저장됩니다.',
      install: '앱 설치', theme: '테마', lang: 'English로 보기', noResults: '결과 없음',
      cats: '도량형', units: '단위', searchKeys: '↑↓ 이동 · Enter 선택', helpTitle: '도움말', close: '닫기',
      expLabel: '지수 표기', toEditable: '이 값을 고치면 왼쪽 기준값이 역산됩니다',
      pickCat: '도량형 검색', noMatch: '해당하는 단위가 없습니다.'
    },
    en: {
      tagline: 'Engineering & chemical unit converter',
      search: 'Search units, symbols, categories  (e.g. psi, viscosity)',
      all: 'All', sig: 'Sig figs',
      fromTitle: 'From', toTitle: 'To',
      swap: 'Swap', swapTip: 'Swap the from and to units',
      copyVal: 'Copy', copied: 'Copied', copyRow: 'Copy value',
      fromUnit: 'From unit', toUnit: 'To unit',
      rawHint: 'Separate several values with commas, spaces or line breaks to convert them at once.',
      catTitle: 'Categories', catMore: 'All categories',
      quickEdit: 'Edit quick tabs', quickTitle: 'Edit quick tabs',
      quickLead: 'Pick the categories you want to keep in the quick tab bar. Saved on this device.',
      quickReset: 'Defaults', quickEmpty: 'No quick tabs — add some from “Edit quick tabs”',
      quickCount: '{n} selected', add: 'Add', added: 'Added', goTo: 'Open',
      valuesN: '{n} values', unitsN: '{n} units',
      tsv: 'Copy TSV', csv: 'Copy CSV', copyTsv: 'TSV {r}×{c} copied', copyCsv: 'CSV {r}×{c} copied',
      batchInfo: 'Multi-value mode · {n} values across {m} units',
      cmpTitle: 'Comparison cards', cmpHint: 'Several categories at once — drag to reorder',
      cmpAdd: 'Add comparison card', cmpEmpty: 'No comparison cards yet. Add one to keep another category in view.',
      unitChip: 'Units {n}/{t}', pickTitle: 'Choose visible units — {n} of {t} shown',
      unitTitle: 'Select units', unitSearch: 'Search units', reset: 'Defaults', done: 'Done',
      selAll: 'Select all', selNone: 'Select none', selCount: '{n}/{t} selected',
      minOne: 'At least one unit must stay visible.',
      menu: 'Card menu', moveUp: 'Move up', moveDown: 'Move down', removeCard: 'Close card', reorder: 'Drag to reorder',
      baseTag: 'BASE',
      warnAbsZero: 'Below absolute zero (0 K) — below -273.15 °C is not physically possible',
      warnInvalid: 'Not a number: {v}', invalidTokens: 'Not numeric: {v}',
      noNumbers: 'No numeric values found.', emptyValue: 'Nothing to copy.',
      steamBtn: 'Sat. T↔P', steamTitle: 'Saturation temperature / pressure (water & steam)',
      stTemp: 'Temperat.', stPress: 'Pressure', stPressOut: 'Sat. pressure', stTempOut: 'Sat. temperature',
      steamTtoP: 'Saturation pressure (from temperature)', steamPtoT: 'Saturation temperature (from pressure)',
      steamNote: 'IAPWS-IF97 saturation line (region 4), pure water, up to the critical point 647.096 K / 22.064 MPa.',
      steamRangeT: 'Out of range — temperature must be {a} to {b}.',
      steamRangeP: 'Out of range — pressure must be {a} to {b}.',
      steamNoNum: 'Enter a number.',
      footer: 'Calculated from NIST SP 811 / BIPM constants, saturation properties from IAPWS-IF97. Settings and inputs stay on this device.',
      install: 'Install app', theme: 'Theme', lang: '한국어로 보기', noResults: 'No results',
      cats: 'Categories', units: 'Units', searchKeys: '↑↓ move · Enter select', helpTitle: 'Help', close: 'Close',
      expLabel: 'Exponential', toEditable: 'Edit this value to compute the left side back',
      pickCat: 'Search categories', noMatch: 'No unit matches.'
    }
  };

  var HELP = {
    ko: [
      ['두 단 와 맞바꾸기', '<b>변환 전</b>에 값을 넣고 왼쪽 목록에서 단위를 고르면 오른쪽에 그 도량형의 <b>모든 단위 결과</b>가 나옵니다. <b>⇄ 맞바꾸기</b>는 두 단위를 한 번에 교환합니다.'],
      ['역산', '오른쪽 큰 값이나 결과 목록의 값을 직접 고치면 왼쪽 기준값과 나머지 단위가 거꾸로 계산됩니다.'],
      ['여러 숫자', '변환 전 칸에 <b>604, 1200</b>처럼 쉼표·공백·줄바꿈으로 여러 값을 넣으면 모든 단위의 표로 한 번에 계산하고 TSV/CSV로 복사할 수 있습니다.'],
      ['빠른 탭', '위쪽 빠른 탭은 <b>빠른 탭 편집</b>에서 원하는 도량형만 골라 바꿀 수 있고, 그 선택은 이 기기에 저장됩니다. 도량형 선택 패널의 점은 지금 빠른 탭에 있는 도량형입니다.'],
      ['도량형', '기본·전기·빛, 물리·기계, 화공, 방사선까지 60개 도량형 440개 단위를 담았습니다. 왼쪽 패널이나 <b>도량형 전체</b>에서 고릅니다.'],
      ['단위계 배지', '<b>SI</b> 국제단위계 · <b>MKS</b> kgf·cal·L·bar 같은 실무 미터법 · <b>CGS</b> cm·g·s 계열 · <b>FPS</b> 피트·파운드·초 · <b>Common</b> 계열 공통. 위쪽 필터로 한 계열만 볼 수 있습니다.'],
      ['비교 카드', '온도·압력·유량처럼 함께 봐야 하는 도량형을 <b>비교 카드</b>로 아래에 띄워 두고, 끌어서 순서를 바꿉니다.'],
      ['포화 T↔P', '물·수증기의 포화온도와 포화압력을 IAPWS-IF97로 상호 계산합니다(임계점 647.096 K / 22.064 MPa까지).'],
      ['검색', '<kbd>/</kbd> 키로 검색창에 이동합니다. ↑↓로 결과를 고르고 Enter로 엽니다.'],
      ['저장·정확도', '설정과 입력값은 이 기기에만 저장되고 오프라인에서도 동작합니다. 모든 계수는 NIST SP 811 / BIPM 정의값에서 계산합니다.']
    ],
    en: [
      ['Two columns & swap', 'Type in <b>From</b> and pick a unit in the left list — the right side shows <b>every unit</b> of that category. <b>⇄ Swap</b> exchanges both units at once.'],
      ['Reverse calculation', 'Edit the large value on the right, or any value in the result list, and the left-side value is computed back from it.'],
      ['Several numbers', 'Put <b>604, 1200</b> (comma, space or line break separated) into the From field to convert them all at once, shown as a table and copyable as TSV/CSV.'],
      ['Quick tabs', 'The quick tab bar is yours: <b>Edit quick tabs</b> adds or removes categories and the choice is stored on this device. A dot in the category panel marks the ones already there.'],
      ['Categories', '60 categories and 440 units covering basic, electric & light, physics & mechanical, chemical engineering and radiation. Pick from the left panel or <b>All categories</b>.'],
      ['System badges', '<b>SI</b> international · <b>MKS</b> metric engineering (kgf, cal, L, bar) · <b>CGS</b> cm·g·s · <b>FPS</b> foot·pound·second · <b>Common</b> no single family. Filter above to show one system.'],
      ['Comparison cards', 'Keep related categories (temperature, pressure, flow) visible in <b>comparison cards</b> below and drag to reorder them.'],
      ['Saturation T↔P', 'Saturated water/steam temperature and pressure from IAPWS-IF97 (up to the critical point 647.096 K / 22.064 MPa).'],
      ['Search', 'Press <kbd>/</kbd> to jump to search, use ↑↓ to pick a result and Enter to open it.'],
      ['Storage & accuracy', 'Settings and inputs stay on this device and the app works offline. Every factor is derived from NIST SP 811 / BIPM defined constants.']
    ]
  };

  var ICON = {
    copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5A1.5 1.5 0 0 0 5.5 15"/></svg>',
    grip: '<svg viewBox="0 0 16 24" width="10" height="18" fill="currentColor"><circle cx="5" cy="6" r="1.4"/><circle cx="11" cy="6" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="11" cy="12" r="1.4"/><circle cx="5" cy="18" r="1.4"/><circle cx="11" cy="18" r="1.4"/></svg>'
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
  function defCmp() {
    return [
      { id: 'temperature', pinned: ['°C', '°F', 'K', '°R'], unit: '°C', raw: '25' },
      { id: 'pressure', pinned: ['Pa', 'kPa', 'bar', 'atm', 'psi'], unit: 'bar', raw: '1' },
      { id: 'volflow', pinned: ['m³/h', 'L/min', 'ft³/min', 'gal/min (US)'], unit: 'm³/h', raw: '10' }
    ];
  }
  function defaultState() {
    return {
      lang: 'ko', theme: 'auto', sig: 'auto', system: 'all',
      quick: UC.defaultQuick.slice(),
      cat: 'massflow',
      cats: { massflow: { from: 'ton(US)/h', to: 't/h', raw: '604' } },
      cmp: defCmp()
    };
  }

  function normalizeCatEntry(id, e) {
    var c = UC.cat(id);
    if (!c) return null;
    var from = (e && c.unitBySym[e.from]) ? e.from : (c.defaults[0] || c.base.sym);
    var to = (e && c.unitBySym[e.to]) ? e.to : (c.defaults[1] || c.defaults[0] || c.base.sym);
    var raw = (e && e.raw != null) ? String(e.raw) : '1';
    return { from: from, to: to, raw: raw };
  }

  function normalizeCard(p) {
    var c = p && UC.cat(p.id);
    if (!c) return null;
    var pinned = (p.pinned || []).filter(function (s) { return c.unitBySym[s]; });
    if (!pinned.length) pinned = c.defaults.slice();
    var unit = c.unitBySym[p.unit] ? p.unit : pinned[0];
    return { id: p.id, pinned: pinned, unit: unit, raw: p.raw == null ? '1' : String(p.raw) };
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

    /* quick tabs: user's own list, unknown ids dropped, order kept */
    var q = Array.isArray(s.quick) ? s.quick.filter(function (id, i, a) {
      return UC.cat(id) && a.indexOf(id) === i;
    }) : d.quick.slice();
    out.quick = q;

    var cats = {};
    if (s.cats && typeof s.cats === 'object') {
      Object.keys(s.cats).forEach(function (id) {
        var e = normalizeCatEntry(id, s.cats[id]);
        if (e) cats[id] = e;
      });
    }
    out.cats = cats;
    out.cat = UC.cat(s.cat) ? s.cat : d.cat;
    if (!out.cats[out.cat]) out.cats[out.cat] = normalizeCatEntry(out.cat, null);

    var cards = Array.isArray(s.cmp) ? s.cmp.map(normalizeCard).filter(Boolean) : d.cmp;
    var seen = {};
    out.cmp = cards.filter(function (p) { if (seen[p.id]) return false; seen[p.id] = 1; return true; });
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
    saveTimer = setTimeout(saveNow, 160);
  }
  window.addEventListener('pagehide', saveNow);

  /* ---------------- state helpers ---------------- */
  function cur() {
    var c = UC.cat(S.cat);
    var st = S.cats[S.cat];
    if (!st) {
      st = S.cats[S.cat] = normalizeCatEntry(S.cat, null);
    }
    if (!c.unitBySym[st.from]) st.from = c.base.sym;
    if (!c.unitBySym[st.to]) st.to = c.base.sym;
    return st;
  }
  function catLabel(c) { return S.lang === 'en' ? c.en : c.ko; }
  function unitLabel(u) { return S.lang === 'en' ? u.en : u.ko; }
  function groupLabel(g) { return S.lang === 'en' ? g.en : g.ko; }
  function sysTitle(sys) {
    var i = UC.sysInfo && UC.sysInfo[sys];
    if (!i) return sys;
    return sys + ' — ' + (S.lang === 'en' ? i.en : i.ko) +
      ' (' + (S.lang === 'en' ? i.noteEn : i.note) + ')';
  }
  /* the system filter is a lens over the list; the units in use are never hidden */
  function listUnits(catId, keep) {
    var c = UC.cat(catId);
    if (!c) return [];
    if (S.system === 'all') return c.units.slice();
    var out = c.units.filter(function (u) {
      return u.sys === S.system || (keep && keep.indexOf(u.sym) >= 0);
    });
    return out.length ? out : c.units.slice();
  }
  function fmt(v) { return UC.format(v, S.sig); }
  function valClass(v) {
    var n = String(v == null ? '' : v).length;
    return n > 15 ? ' xs' : n > 11 ? ' long' : '';
  }
  function conv(fromSym, toSym, v) { return UC.convert(S.cat, fromSym, toSym, v); }

  /* ---------------- rendering: quick tabs + categories ---------------- */
  var qtabs = $('#qtabs');

  function renderQuick() {
    var q = S.quick.filter(function (id) { return UC.cat(id); });
    if (!q.length) {
      qtabs.innerHTML = '<span class="qt-empty">' + esc(T('quickEmpty')) + '</span>';
      return;
    }
    qtabs.innerHTML = q.map(function (id) {
      var c = UC.cat(id);
      var on = id === S.cat;
      return '<button class="qtab' + (on ? ' on' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') +
        '" data-quick="' + esc(id) + '" title="' + esc(catLabel(c)) + '">' + esc(catLabel(c)) + '</button>';
    }).join('');
    var active = $('.qtab.on', qtabs);
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
    }
  }

  function catButtonsHTML() {
    return UC.groups.map(function (g) {
      var list = CATS.filter(function (c) { return c.g === g.id; });
      if (!list.length) return '';
      return '<div class="cgroup"><div class="cgroup-h">' + esc(groupLabel(g)) + '</div><div class="cgrid">' +
        list.map(function (c) {
          var on = c.id === S.cat;
          var pinned = S.quick.indexOf(c.id) >= 0;
          return '<button class="cbtn' + (on ? ' on' : '') + '" type="button" data-pick="' + esc(c.id) + '"' +
            ' title="' + esc(catLabel(c) + ' · ' + c.units.length + ' ' + T('units')) + '"' +
            (on ? ' aria-current="true"' : '') + '>' + esc(catLabel(c)) +
            (pinned ? '<i class="pin" aria-hidden="true"></i>' : '') + '</button>';
        }).join('') + '</div></div>';
    }).join('');
  }

  function renderCats() {
    var html = catButtonsHTML();
    var a = $('#catPane'); if (a) a.innerHTML = html;
    var b = $('#catDlgBody'); if (b) b.innerHTML = html;
  }

  /* ---------------- rendering: converter ---------------- */
  var rawIn = $('#rawIn'), rawHint = $('#rawHint'), toVal = $('#toVal'), toMulti = $('#toMulti'),
    toExp = $('#toExp'), fromSym = $('#fromSym'), fromName = $('#fromName'),
    toSym = $('#toSym'), toName = $('#toName'), fromList = $('#fromList'),
    toList = $('#toList'), valueCount = $('#valueCount'), batchBar = $('#batchBar'),
    batchInfo = $('#batchInfo');

  var lastMulti = null, lastCount = -1;

  function metaHTML(u) {
    return '<span class="umeta">' +
      '<span class="utop"><span class="usym">' + esc(u.sym) + '</span>' +
      '<span class="badge ' + esc(u.sys) + '" title="' + esc(sysTitle(u.sys)) + '">' + esc(u.sys) + '</span></span>' +
      '<span class="uname">' + esc(unitLabel(u)) + '</span></span>';
  }

  function fromRowHTML(u, active) {
    return '<button class="urow' + (active ? ' on' : '') + '" type="button" role="option" aria-selected="' + (active ? 'true' : 'false') +
      '" data-sel="' + esc(u.sym) + '">' + metaHTML(u) +
      '<span class="tick" aria-hidden="true">' + (active ? '✓' : '') + '</span></button>';
  }

  function toRowHTML(u, value, active) {
    return '<div class="urow' + (active ? ' on' : '') + '" data-unit="' + esc(u.sym) + '"' + (active ? ' aria-current="true"' : '') + '>' +
      '<button class="usel" type="button" role="option" aria-selected="' + (active ? 'true' : 'false') + '" data-sel="' + esc(u.sym) + '">' +
      metaHTML(u) + '</button>' +
      '<input class="u-val' + valClass(value) + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" ' +
      'data-edit="' + esc(u.sym) + '" value="' + esc(value) + '" aria-label="' + esc(u.sym + ' ' + unitLabel(u)) + '">' +
      '<button class="copy" type="button" data-copy="' + esc(u.sym) + '" title="' + esc(T('copyRow')) + '" aria-label="' +
      esc(T('copyRow') + ' ' + u.sym) + '">' + ICON.copy + '</button></div>';
  }

  function multiTableHTML(nums, units, toS) {
    var head = '<tr><th class="c0">' + esc(T('units')) + '</th>' + nums.map(function (n, i) {
      return '<th>' + (i + 1) + '</th>';
    }).join('') + '</tr>';
    var body = units.map(function (u) {
      return '<tr' + (u.sym === toS ? ' class="on"' : '') + '><th class="c0"><span class="usym">' + esc(u.sym) + '</span>' +
        '<span class="badge ' + esc(u.sys) + '">' + esc(u.sys) + '</span></th>' +
        nums.map(function (n) {
          return '<td>' + esc(fmt(conv(cur().from, u.sym, n))) + '</td>';
        }).join('') + '</tr>';
    }).join('');
    return '<div class="mtablewrap"><table class="mtable"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function renderConv() {
    var c = UC.cat(S.cat);
    var st = cur();
    var fromU = c.unitBySym[st.from], toU = c.unitBySym[st.to];

    if (document.activeElement !== rawIn) rawIn.value = st.raw;

    fromSym.textContent = st.from;
    fromName.textContent = unitLabel(fromU);
    toSym.textContent = st.to;
    toName.textContent = unitLabel(toU);

    /* left: unit chooser (like V1.35 the left column lists units only) */
    var fu = listUnits(S.cat, [st.from, st.to]);
    fromList.innerHTML = fu.map(function (u) { return fromRowHTML(u, u.sym === st.from); }).join('');

    var p = UC.parseList(st.raw);
    var nums = p.nums;
    var multi = nums.length > 1;
    var tu = listUnits(S.cat, [st.from, st.to]);

    if (multi) {
      toList.innerHTML = multiTableHTML(nums, tu, st.to);
    } else {
      toList.innerHTML = tu.map(function (u) {
        var v = nums.length ? fmt(conv(st.from, u.sym, nums[0])) : '';
        return toRowHTML(u, v, u.sym === st.to);
      }).join('');
    }

    /* big value */
    if (multi) {
      toVal.hidden = true;
      toMulti.hidden = false;
      toMulti.innerHTML = nums.map(function (n) {
        return '<span class="mchip">' + esc(fmt(conv(st.from, st.to, n))) + '</span>';
      }).join('');
      toExp.textContent = UC.formatExp(conv(st.from, st.to, nums[0]));
      valueCount.textContent = tpl(T('valuesN'), { n: nums.length });
    } else {
      toVal.hidden = false;
      toMulti.hidden = true;
      toMulti.innerHTML = '';
      toVal.value = nums.length ? fmt(conv(st.from, st.to, nums[0])) : '';
      toVal.className = 'bigval' + valClass(toVal.value);
      toExp.textContent = nums.length ? UC.formatExp(conv(st.from, st.to, nums[0])) : '';
      valueCount.textContent = '';
    }

    /* multi-value bar */
    batchBar.hidden = !multi;
    if (multi) {
      batchInfo.innerHTML = tpl(T('batchInfo'), { n: nums.length, m: tu.length }) +
        (p.invalid.length ? ' · <span style="color:var(--danger)">' + esc(tpl(T('invalidTokens'), { v: p.invalid.slice(0, 3).join(', ') })) + '</span>' : '');
    }

    applyWarn(p);
    autosize();
    lastMulti = multi;
    lastCount = nums.length;
  }

  /* only absolute-temperature scales have a physical floor at 0 K */
  function belowAbsoluteZero(catId, sym, v) {
    return catId === 'temperature' && UC.toBase(catId, sym, v) < -1e-9;
  }
  function applyWarn(p) {
    var st = cur();
    var msg = '';
    if (p.invalid.length) {
      msg = tpl(T('warnInvalid'), {
        v: p.invalid.slice(0, 3).join(', ') + (p.invalid.length > 3 ? ' …' : '')
      });
    } else if (p.nums.some(function (n) { return belowAbsoluteZero(S.cat, st.from, n); })) {
      msg = T('warnAbsZero');
    }
    var bad = !!msg;
    if (bad) rawIn.setAttribute('aria-invalid', 'true');
    else rawIn.removeAttribute('aria-invalid');
    rawHint.textContent = msg || T('rawHint');
    rawHint.classList.toggle('bad', bad);
  }

  function autosize() {
    if (!rawIn) return;
    rawIn.style.height = 'auto';
    var h = Math.min(Math.max(rawIn.scrollHeight, 62), 148);
    rawIn.style.height = h + 'px';
  }

  /* in-place refresh while typing (keeps the caret where it is) */
  function syncTo(skipEl) {
    var c = UC.cat(S.cat), st = cur();
    var p = UC.parseList(st.raw);
    var nums = p.nums;
    var multi = nums.length > 1;
    var first = nums.length ? conv(st.from, st.to, nums[0]) : NaN;

    if (document.activeElement !== toVal) {
      toVal.value = (nums.length && !multi) ? fmt(first) : '';
      toVal.className = 'bigval' + valClass(toVal.value);
    }
    toExp.textContent = nums.length ? UC.formatExp(first) : '';

    if (multi) {
      /* chips and the units × values table are refreshed in place */
      $$('#toMulti .mchip').forEach(function (chip, i) {
        if (nums[i] == null) return;
        chip.textContent = fmt(conv(st.from, st.to, nums[i]));
      });
      $$('#toList table.mtable tbody tr').forEach(function (tr) {
        var symEl = tr.querySelector('.usym');
        if (!symEl) return;
        var sym = symEl.textContent;
        var tds = tr.querySelectorAll('td');
        for (var i = 0; i < tds.length && i < nums.length; i++) {
          tds[i].textContent = fmt(conv(st.from, sym, nums[i]));
        }
        tr.classList.toggle('on', sym === st.to);
      });
    } else {
      $$('.urow[data-unit]', toList).forEach(function (row) {
        var sym = row.dataset.unit;
        var inp = $('.u-val', row);
        var on = sym === st.to;
        row.classList.toggle('on', on);
        if (on) row.setAttribute('aria-current', 'true'); else row.removeAttribute('aria-current');
        var sel = $('.usel', row);
        if (sel) sel.setAttribute('aria-selected', on ? 'true' : 'false');
        var next = nums.length ? fmt(conv(st.from, sym, nums[0])) : '';
        if (inp && inp !== skipEl) {
          inp.value = next;
          inp.className = 'u-val' + valClass(next);
        }
      });
    }
    valueCount.textContent = multi ? tpl(T('valuesN'), { n: nums.length }) : '';
    if (multi) {
      batchInfo.innerHTML = tpl(T('batchInfo'), { n: nums.length, m: c.units.length }) +
        (p.invalid.length ? ' · <span style="color:var(--danger)">' + esc(tpl(T('invalidTokens'), { v: p.invalid.slice(0, 3).join(', ') })) + '</span>' : '');
    }
    toSym.textContent = st.to;
    toName.textContent = unitLabel(c.unitBySym[st.to]);
    applyWarn(p);
  }

  /* reverse direction: a value typed on the right drives the left */
  function reverseFrom(valueStr, sym, skipEl) {
    var v = UC.parseNumber(valueStr);
    if (isNaN(v)) return false;
    var st = cur();
    if (sym) st.to = sym;
    st.raw = fmt(conv(st.to, st.from, v));
    rawIn.value = st.raw;
    autosize();
    syncTo(skipEl);
    save();
    return true;
  }

  /* ---------------- rendering: comparison cards ---------------- */
  var cmpGrid = $('#cmpGrid');

  function cardHTML(p) {
    var c = UC.cat(p.id);
    var units = listUnits(p.id, p.pinned.concat([p.unit]));
    if (S.system === 'all') {
      units = c.units.filter(function (u) { return p.pinned.indexOf(u.sym) >= 0; });
    }
    var baseV = UC.parseNumber(p.raw);
    var rows = units.map(function (u) {
      var v = p.unit === u.sym ? p.raw : (isNaN(baseV) ? '' : fmt(UC.convert(p.id, p.unit, u.sym, baseV)));
      var on = p.unit === u.sym;
      return '<div class="urow' + (on ? ' on' : '') + '" data-unit="' + esc(u.sym) + '">' +
        '<button class="usel" type="button" data-sel="' + esc(u.sym) + '">' + metaHTML(u) + '</button>' +
        '<input class="u-val' + valClass(v) + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" ' +
        'data-edit="' + esc(u.sym) + '" value="' + esc(v) + '" aria-label="' + esc(u.sym + ' ' + unitLabel(u)) + '">' +
        '<button class="copy" type="button" data-copy="' + esc(u.sym) + '" aria-label="' + esc(T('copyRow') + ' ' + u.sym) + '">' + ICON.copy + '</button>' +
        '</div>';
    }).join('');
    return '<section class="ccard" data-id="' + esc(p.id) + '" aria-label="' + esc(catLabel(c)) + '">' +
      '<header class="ccard-h">' +
      '<span class="handle" draggable="true" title="' + esc(T('reorder')) + '" aria-hidden="true">' + ICON.grip + '</span>' +
      '<h3 class="ccard-t">' + esc(catLabel(c)) + '</h3>' +
      '<button class="upick" type="button" data-act="units" aria-haspopup="dialog" title="' +
      esc(tpl(T('pickTitle'), { n: p.pinned.length, t: c.units.length })) + '">' +
      esc(tpl(T('unitChip'), { n: p.pinned.length, t: c.units.length })) +
      '<svg viewBox="0 0 10 6" width="8" height="5" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>' +
      '<button class="more" type="button" data-act="menu" aria-haspopup="menu" aria-expanded="false" title="' + esc(T('menu')) +
      '" aria-label="' + esc(T('menu')) + '">⋯</button>' +
      '<div class="pmenu" hidden role="menu" aria-label="' + esc(T('menu')) + '">' +
      '<button type="button" role="menuitem" data-act="up">' + esc(T('moveUp')) + '</button>' +
      '<button type="button" role="menuitem" data-act="down">' + esc(T('moveDown')) + '</button>' +
      '<div class="pmenu-sep" role="separator"></div>' +
      '<button type="button" role="menuitem" class="danger" data-act="remove">' + esc(T('removeCard')) + '</button>' +
      '</div></header>' +
      '<div class="ulist">' + rows + '</div>' +
      '</section>';
  }

  function renderCmp() {
    if (!S.cmp.length) {
      cmpGrid.innerHTML = '<div class="cmp-empty">' + esc(T('cmpEmpty')) + '</div>';
      return;
    }
    cmpGrid.innerHTML = S.cmp.map(cardHTML).join('');
    updateMoveButtons();
  }

  function updateMoveButtons() {
    $$('.ccard', cmpGrid).forEach(function (el, i) {
      var up = $('[data-act="up"]', el), dn = $('[data-act="down"]', el);
      if (up) up.disabled = (i === 0);
      if (dn) dn.disabled = (i === S.cmp.length - 1);
    });
  }

  function cardById(id) {
    for (var i = 0; i < S.cmp.length; i++) if (S.cmp[i].id === id) return S.cmp[i];
    return null;
  }

  function updateCard(el, p, skipEl) {
    var baseV = UC.parseNumber(p.raw);
    $$('.urow[data-unit]', el).forEach(function (row) {
      var sym = row.dataset.unit;
      var inp = $('.u-val', row);
      var on = sym === p.unit;
      row.classList.toggle('on', on);
      var v = sym === p.unit ? p.raw : (isNaN(baseV) ? '' : fmt(UC.convert(p.id, p.unit, sym, baseV)));
      if (inp && inp !== skipEl) { inp.value = v; inp.className = 'u-val' + valClass(v); }
    });
  }

  /* ---------------- static text / theme ---------------- */
  function applyStatic() {
    document.documentElement.lang = S.lang;
    $$('[data-i18n]').forEach(function (el) { el.textContent = T(el.getAttribute('data-i18n')); });
    $('#q').placeholder = T('search');
    $('#q').setAttribute('aria-label', T('search'));
    $('#unitQ').placeholder = T('unitSearch');
    $('#cmpAddQ').placeholder = T('pickCat');
    $$('.chip', $('.sysfilter')).forEach(function (b) {
      var s = b.dataset.sys;
      b.classList.toggle('on', s === S.system);
      b.textContent = s === 'all' ? T('all') : s;
      if (s !== 'all' && UC.sysInfo[s]) b.title = sysTitle(s);
    });
    var lg = $('#legend');
    if (lg) {
      lg.innerHTML = ['SI', 'MKS', 'CGS', 'FPS', 'Common'].map(function (s) {
        var i = UC.sysInfo[s];
        return '<span class="lg"><span class="badge ' + s + '" title="' + esc(sysTitle(s)) + '">' + s + '</span>' +
          esc(S.lang === 'en' ? i.shortEn : i.shortKo) + '</span>';
      }).join('');
    }
    $('#langBtn').textContent = S.lang === 'en' ? 'EN' : 'KO';
    $('#langBtn').title = T('lang');
    $('#helpBtn').setAttribute('aria-label', T('helpTitle'));
    $('#swapBtn').title = T('swapTip');
    $('#toVal').title = T('toEditable');
    $('#precSel').value = String(S.sig === 'auto' ? 'auto' : S.sig);
    $('#qtEdit').setAttribute('aria-label', T('quickEdit'));
    $('#catOpen').setAttribute('aria-label', T('catMore'));
    document.title = 'UnitLab — ' + (S.lang === 'en' ? 'Engineering unit converter' : '공학·화공 단위변환');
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

  /* ---------------- category switching ---------------- */
  function setCat(id, unitSym) {
    if (!UC.cat(id)) return;
    S.cat = id;
    var st = cur();
    if (unitSym && UC.cat(id).unitBySym[unitSym]) {
      if (st.from === unitSym && st.to === unitSym) st.to = UC.cat(id).defaults[0] || st.from;
      st.from = unitSym;
    }
    if (UC.cat(id).unitBySym[st.from] && UC.cat(id).unitBySym[st.to] && st.from === st.to) {
      var alt = UC.cat(id).defaults.filter(function (s) { return s !== st.from; })[0];
      if (alt) st.to = alt;
    }
    lastMulti = null;
    renderQuick(); renderCats(); renderConv(); save();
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

  /* multi-value table as TSV / CSV */
  function tableMatrix() {
    var st = cur();
    var p = UC.parseList(st.raw);
    var units = listUnits(S.cat, [st.from, st.to]);
    var head = [T('units')].concat(p.nums.map(function (n, i) { return String(i + 1); }));
    var rows = units.map(function (u) {
      return [u.sym].concat(p.nums.map(function (n) { return fmt(conv(st.from, u.sym, n)); }));
    });
    return { head: head, rows: rows, nums: p.nums, units: units };
  }

  /* ---------------- converter events ---------------- */
  rawIn.addEventListener('input', function () {
    var st = cur();
    st.raw = rawIn.value;
    var p = UC.parseList(st.raw);
    var multi = p.nums.length > 1;
    if (p.nums.length !== lastCount) {
      /* the list has to change shape (rows <-> table, one more column) */
      renderConv();
      rawIn.focus();
      try { rawIn.setSelectionRange(rawIn.value.length, rawIn.value.length); } catch (e) { }
    } else {
      syncTo(null);
    }
    save();
  });

  toVal.addEventListener('input', function () {
    var v = UC.parseNumber(toVal.value);
    if (isNaN(v)) return;
    var st = cur();
    st.raw = fmt(conv(st.to, st.from, v));
    rawIn.value = st.raw;
    autosize();
    $$('.urow[data-unit] .u-val', toList).forEach(function (inp) {
      var sym = inp.dataset.edit;
      var next = fmt(conv(st.from, sym, UC.parseNumber(st.raw)));
      if (isNaN(UC.parseNumber(st.raw))) next = '';
      inp.value = next;
      inp.className = 'u-val' + valClass(next);
    });
    toExp.textContent = UC.formatExp(conv(st.from, st.to, UC.parseNumber(st.raw)));
    save();
  });

  toList.addEventListener('input', function (e) {
    var inp = e.target.closest ? e.target.closest('[data-edit]') : null;
    if (!inp) return;
    reverseFrom(inp.value, inp.dataset.edit, inp);
  });

  $('#copyBig').addEventListener('click', function () {
    var st = cur();
    var p = UC.parseList(st.raw);
    if (!p.nums.length) { toast(T('noNumbers')); return; }
    if (p.nums.length > 1) {
      copyText(p.nums.map(function (n) { return fmt(conv(st.from, st.to, n)); }).join('\n'));
    } else {
      copyText(toVal.value || fmt(conv(st.from, st.to, p.nums[0])));
    }
  });

  $('#swapBtn').addEventListener('click', function () {
    var st = cur();
    var v = UC.parseNumber(st.raw);
    if (!isNaN(v)) st.raw = fmt(conv(st.from, st.to, v));
    var t = st.from; st.from = st.to; st.to = t;
    lastMulti = null;
    renderConv(); save();
    toast(T('swap'));
  });

  $('#copyTsv').addEventListener('click', function () {
    var m = tableMatrix();
    if (!m.nums.length) { toast(T('noNumbers')); return; }
    var txt = [m.head.join('\t')].concat(m.rows.map(function (r) { return r.join('\t'); })).join('\n');
    copyText(txt, tpl(T('copyTsv'), { r: m.rows.length, c: m.head.length }));
  });
  $('#copyCsv').addEventListener('click', function () {
    var m = tableMatrix();
    if (!m.nums.length) { toast(T('noNumbers')); return; }
    function q(v) { return /[",\n\t]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var txt = [m.head.map(q).join(',')].concat(m.rows.map(function (r) { return r.map(q).join(','); })).join('\n');
    copyText(txt, tpl(T('copyCsv'), { r: m.rows.length, c: m.head.length }));
  });

  document.addEventListener('click', function (e) {
    var cop = e.target.closest ? e.target.closest('[data-copy]') : null;
    if (cop) {
      var host = cop.closest('.ccard') || cop.closest('.ccol') || document;
      var card = cop.closest('.ccard');
      var id = card && card.dataset.id;
      var inp = $('.urow[data-unit="' + cssq(cop.dataset.copy) + '"] .u-val', host);
      copyText(inp ? inp.value : '');
      return;
    }
    var sel = e.target.closest ? e.target.closest('[data-sel]') : null;
    if (sel) {
      var cardEl = sel.closest('.ccard');
      if (cardEl) {
        var p = cardById(cardEl.dataset.id);
        if (p) {
          var bv = UC.parseNumber(p.raw);
          if (!isNaN(bv)) {
            /* keep the number attached to its unit when the base unit changes */
            if (p.unit !== sel.dataset.sel) p.raw = fmt(UC.convert(p.id, p.unit, sel.dataset.sel, bv));
          }
          p.unit = sel.dataset.sel;
          updateCard(cardEl, p, null); save();
        }
        return;
      }
      var st = cur();
      if (sel.closest('.to-list')) {
        st.to = sel.dataset.sel;
        $$('.urow[data-unit]', toList).forEach(function (row) {
          var on = row.dataset.unit === st.to;
          row.classList.toggle('on', on);
          var s = $('.usel', row);
          if (s) s.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        toSym.textContent = st.to;
        toName.textContent = unitLabel(UC.cat(S.cat).unitBySym[st.to]);
        var p2 = UC.parseList(st.raw);
        if (p2.nums.length === 1) {
          toVal.value = fmt(conv(st.from, st.to, p2.nums[0]));
          toVal.className = 'bigval' + valClass(toVal.value);
          toExp.textContent = UC.formatExp(conv(st.from, st.to, p2.nums[0]));
        }
        save();
      } else {
        /* left list: the from unit changes, the typed number stays */
        st.from = sel.dataset.sel;
        lastMulti = null;
        renderConv(); save();
      }
      return;
    }
  });

  function cssq(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  /* ---------------- compare cards events ---------------- */
  cmpGrid.addEventListener('click', function (e) {
    var panelEl = e.target.closest ? e.target.closest('.ccard') : null;
    if (!panelEl) { closeMenus(); return; }
    var p = cardById(panelEl.dataset.id);
    if (!p) return;
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.dataset.act;
    if (a === 'menu') { toggleMenu(act, panelEl); return; }
    closeMenus();
    if (a === 'up' || a === 'down') {
      var i = S.cmp.indexOf(p);
      var j = i + (a === 'up' ? -1 : 1);
      if (j < 0 || j >= S.cmp.length) return;
      var tmp = S.cmp[i]; S.cmp[i] = S.cmp[j]; S.cmp[j] = tmp;
      renderCmp(); save();
      return;
    }
    if (a === 'remove') {
      S.cmp = S.cmp.filter(function (x) { return x !== p; });
      renderCmp(); save(); toast(T('removeCard'));
      return;
    }
    if (a === 'units') { openUnits(p.id); return; }
  });

  cmpGrid.addEventListener('input', function (e) {
    var inp = e.target.closest ? e.target.closest('[data-edit]') : null;
    if (!inp) return;
    var cardEl = inp.closest('.ccard');
    if (!cardEl) return;
    var p = cardById(cardEl.dataset.id);
    if (!p) return;
    p.unit = inp.dataset.edit;
    p.raw = inp.value;
    updateCard(cardEl, p, inp);
    save();
  });

  /* ----- card menu keyboard ----- */
  function closeMenus(except) {
    $$('.pmenu').forEach(function (m) {
      if (m === except) return;
      m.hidden = true;
      var owner = m.closest('.ccard');
      var b = owner && $('[data-act="menu"]', owner);
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  function toggleMenu(btn, panelEl) {
    var menu = $('.pmenu', panelEl);
    if (!menu) return;
    var open = menu.hidden;
    closeMenus(menu);
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var first = $('button:not(:disabled)', menu);
      if (first) first.focus({ preventScroll: true });
    }
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.pmenu') && !e.target.closest('[data-act="menu"]')) closeMenus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = $$('.pmenu').filter(function (m) { return !m.hidden; })[0];
    if (!open) return;
    var owner = open.closest('.ccard');
    open.hidden = true;
    var b = owner && $('[data-act="menu"]', owner);
    if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
  });

  /* ----- compare card drag & drop ----- */
  var dragId = null, dragDone = false;
  cmpGrid.addEventListener('dragstart', function (e) {
    var panelEl = e.target.closest('.ccard');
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
  cmpGrid.addEventListener('dragover', function (e) {
    if (!dragId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    var over = e.target.closest('.ccard');
    if (!over) return;
    var src = $('.ccard.dragging', cmpGrid);
    if (!src || over === src || over.dataset.id === dragId) return;
    var r = over.getBoundingClientRect();
    var after = (e.clientY - r.top) > r.height / 2;
    if (after) over.parentNode.insertBefore(src, over.nextSibling);
    else over.parentNode.insertBefore(src, over);
  });
  function finishDrag() {
    if (!dragId || dragDone) return;
    dragDone = true;
    var src = $('.ccard.dragging', cmpGrid);
    if (src) src.classList.remove('dragging');
    var order = $$('.ccard', cmpGrid).map(function (el) { return el.dataset.id; });
    var byId = {};
    S.cmp.forEach(function (p) { byId[p.id] = p; });
    var next = order.map(function (id) { return byId[id]; }).filter(Boolean);
    if (next.length === S.cmp.length) S.cmp = next;
    dragId = null;
    renderCmp(); save();
  }
  cmpGrid.addEventListener('drop', function (e) { e.preventDefault(); finishDrag(); });
  cmpGrid.addEventListener('dragend', finishDrag);

  /* ---------------- toolbar ---------------- */
  function setSystem(sys) {
    if (UC.systems.indexOf(sys) < 0) sys = 'all';
    S.system = sys;
    lastMulti = null;
    applyStatic(); renderConv(); renderCmp(); save();
  }
  $$('.chip', $('.sysfilter')).forEach(function (b) {
    b.addEventListener('click', function () { setSystem(b.dataset.sys); });
  });
  $('#precSel').addEventListener('change', function () {
    S.sig = $('#precSel').value;
    lastMulti = null;
    renderConv(); renderCmp(); save();
  });

  /* ---------------- dialogs ---------------- */
  var catDlg = $('#catDlg'), quickDlg = $('#quickDlg'), unitDlg = $('#unitDlg'),
    cmpAddDlg = $('#cmpAddDlg'), steamDlg = $('#steamDlg'), helpDlg = $('#helpDlg');

  $$('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { b.closest('dialog').close(); });
  });

  $('#catOpen').addEventListener('click', function () {
    renderCats();
    if (!catDlg.open) catDlg.showModal();
  });
  qtabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quick]');
    if (!b) return;
    setCat(b.dataset.quick);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]');
    if (!b) return;
    setCat(b.dataset.pick);
    if (catDlg.open) catDlg.close();
  });

  /* quick tab editor */
  function renderQuickList() {
    var html = UC.groups.map(function (g) {
      var list = CATS.filter(function (c) { return c.g === g.id; });
      return '<div class="qgroup-h">' + esc(groupLabel(g)) + '</div>' + list.map(function (c) {
        var on = S.quick.indexOf(c.id) >= 0;
        return '<button class="qopt' + (on ? ' on' : '') + '" type="button" data-qadd="' + esc(c.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="qopt-star" aria-hidden="true">★</span>' +
          '<span class="qopt-name">' + esc(catLabel(c)) + '<span class="qopt-en"> · ' + esc(S.lang === 'en' ? c.ko : c.en) + '</span></span>' +
          '</button>';
      }).join('');
    }).join('');
    $('#quickList').innerHTML = html;
    $('#quickCount').textContent = tpl(T('quickCount'), { n: S.quick.length });
  }
  $('#qtEdit').addEventListener('click', function () {
    renderQuickList();
    if (!quickDlg.open) quickDlg.showModal();
  });
  $('#quickList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-qadd]');
    if (!b) return;
    var id = b.dataset.qadd;
    var i = S.quick.indexOf(id);
    if (i >= 0) S.quick.splice(i, 1);
    else S.quick.push(id);
    b.classList.toggle('on', i < 0);
    b.setAttribute('aria-pressed', i < 0 ? 'true' : 'false');
    $('#quickCount').textContent = tpl(T('quickCount'), { n: S.quick.length });
    renderQuick(); renderCats(); save();
  });
  $('#quickReset').addEventListener('click', function () {
    S.quick = UC.defaultQuick.slice();
    renderQuickList(); renderQuick(); renderCats(); save();
    toast(T('quickReset'));
  });

  /* add comparison card */
  function renderCmpAdd(filter) {
    var f = (filter || '').trim().toLowerCase();
    var groups = UC.groups.map(function (g) {
      var list = CATS.filter(function (c) {
        if (c.g !== g.id) return false;
        if (!f) return true;
        return (c.ko + ' ' + c.en + ' ' + c.id).toLowerCase().indexOf(f) >= 0;
      });
      if (!list.length) return '';
      return '<div class="qgroup-h">' + esc(groupLabel(g)) + '</div>' + list.map(function (c) {
        var added = !!cardById(c.id);
        return '<button class="catrow' + (added ? ' is-on' : '') + '" type="button" data-catadd="' + esc(c.id) + '">' +
          '<span class="cat-name"><span class="cat-ko">' + esc(catLabel(c)) + '</span>' +
          '<span class="cat-en">' + esc(S.lang === 'en' ? c.ko : c.en) + '</span></span>' +
          '<span class="cat-side">' + esc(added ? T('goTo') : T('add')) + '</span>' +
          '<span class="cat-prev">' + esc(c.units.slice(0, 5).map(function (u) { return u.sym; }).join(' · ')) +
          (c.units.length > 5 ? ' …' : '') + '</span></button>';
      }).join('');
    }).join('');
    $('#cmpAddList').innerHTML = groups || '<div class="res-empty">' + esc(T('noResults')) + '</div>';
  }
  $('#cmpAdd').addEventListener('click', function () {
    renderCmpAdd('');
    $('#cmpAddQ').value = '';
    if (!cmpAddDlg.open) cmpAddDlg.showModal();
  });
  $('#cmpAddQ').addEventListener('input', function () { renderCmpAdd($('#cmpAddQ').value); });
  $('#cmpAddList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-catadd]');
    if (!b) return;
    var id = b.dataset.catadd;
    var c = UC.cat(id);
    if (!cardById(id)) {
      S.cmp.push({ id: id, pinned: c.defaults.slice(), unit: c.defaults[0] || c.base.sym, raw: '1' });
      renderCmp(); save();
    }
    cmpAddDlg.close();
    var el = $('.ccard[data-id="' + cssq(id) + '"]', cmpGrid);
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      el.classList.add('flash');
      setTimeout(function () { el.classList.remove('flash'); }, 1500);
    }
  });

  /* unit picker for a comparison card */
  var unitCardId = null;
  function openUnits(id) {
    unitCardId = id;
    var c = UC.cat(id), p = cardById(id);
    $('#unitTitle').textContent = T('unitTitle') + ' — ' + catLabel(c);
    renderUnitList('');
    $('#unitQ').value = '';
    if (!unitDlg.open) unitDlg.showModal();
  }
  function unitMatches(u, f) {
    if (!f) return true;
    return (u.sym + ' ' + u.ko + ' ' + u.en).toLowerCase().indexOf(f) >= 0;
  }
  function renderUnitList(filter) {
    var c = UC.cat(unitCardId), p = cardById(unitCardId);
    if (!c || !p) return;
    var f = (filter || '').trim().toLowerCase();
    $('#unitCount').textContent = tpl(T('selCount'), { n: p.pinned.length, t: c.units.length });
    var rows = c.units.filter(function (u) { return unitMatches(u, f); });
    if (!rows.length) { $('#unitList').innerHTML = '<div class="res-empty">' + esc(T('noMatch')) + '</div>'; return; }
    $('#unitList').innerHTML = rows.map(function (u) {
      var on = p.pinned.indexOf(u.sym) >= 0;
      return '<label class="uopt"><input type="checkbox" data-utoggle="' + esc(u.sym) + '"' + (on ? ' checked' : '') + '>' +
        '<span class="uopt-sym">' + esc(u.sym) + '</span>' +
        '<span class="uopt-name">' + esc(unitLabel(u)) + '</span>' +
        '<span class="badge ' + esc(u.sys) + '">' + esc(u.sys) + '</span></label>';
    }).join('');
  }
  $('#unitList').addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-utoggle]');
    if (!cb) return;
    var sym = cb.dataset.utoggle;
    var p = cardById(unitCardId);
    if (!p) return;
    if (cb.checked) {
      if (p.pinned.indexOf(sym) < 0) p.pinned.push(sym);
    } else {
      if (p.pinned.length <= 1) { cb.checked = true; toast(T('minOne')); return; }
      p.pinned = p.pinned.filter(function (s) { return s !== sym; });
      if (p.unit === sym) p.unit = p.pinned[0];
    }
    var c = UC.cat(unitCardId);
    p.pinned.sort(function (a, b) { return c.unitBySym[a].idx - c.unitBySym[b].idx; });
    renderCmp(); save();
  });
  $('#unitReset').addEventListener('click', function () {
    var p = cardById(unitCardId);
    var c = UC.cat(unitCardId);
    if (!p) return;
    p.pinned = c.defaults.slice();
    if (p.pinned.indexOf(p.unit) < 0) p.unit = p.pinned[0];
    renderUnitList($('#unitQ').value);
    renderCmp(); save();
  });
  function bulkUnits(on) {
    var c = UC.cat(unitCardId), p = cardById(unitCardId);
    if (!c || !p) return;
    var f = ($('#unitQ').value || '').trim().toLowerCase();
    var inList = c.units.filter(function (u) { return unitMatches(u, f); });
    if (on) {
      inList.forEach(function (u) { if (p.pinned.indexOf(u.sym) < 0) p.pinned.push(u.sym); });
    } else {
      var keep = inList.map(function (u) { return u.sym; });
      var next = p.pinned.filter(function (s) { return keep.indexOf(s) < 0; });
      if (!next.length) { next = [p.pinned[0]]; toast(T('minOne')); }
      p.pinned = next;
      if (p.pinned.indexOf(p.unit) < 0) p.unit = p.pinned[0];
    }
    p.pinned.sort(function (a, b) { return c.unitBySym[a].idx - c.unitBySym[b].idx; });
    renderUnitList($('#unitQ').value);
    renderCmp(); save();
  }
  $('#unitAll').addEventListener('click', function () { bulkUnits(true); });
  $('#unitNone').addEventListener('click', function () { bulkUnits(false); });
  $('#unitQ').addEventListener('input', function () { renderUnitList($('#unitQ').value); });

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
      html += '<div class="res-group">' + esc(T('cats')) + '</div>' + r.cats.slice(0, 6).map(function (c) {
        return '<button class="res-item" type="button" data-open-cat="' + esc(c.id) + '">' +
          '<span class="res-sym">' + esc(catLabel(c)) + '</span>' +
          '<span class="res-name">' + esc(S.lang === 'en' ? c.ko : c.en) + '</span>' +
          '<span class="res-cat">' + c.units.length + ' ' + esc(T('units')) + '</span></button>';
      }).join('');
    }
    var us = r.units.slice(0, 16);
    if (us.length) {
      html += '<div class="res-group">' + esc(T('units')) + '</div>' + us.map(function (x) {
        return '<button class="res-item" type="button" data-open-unit="' + esc(x.unit.sym) + '" data-cat="' + esc(x.cat.id) + '">' +
          '<span class="res-sym">' + esc(x.unit.sym) + '</span>' +
          '<span class="res-name">' + esc(unitLabel(x.unit)) + '</span>' +
          '<span class="res-cat">' + esc(catLabel(x.cat)) + '</span></button>';
      }).join('');
    }
    if (!html) html = '<div class="res-empty">' + esc(T('noResults')) + '</div>';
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
    if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) qEl.focus(); else items[i - 1].focus(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (i >= 0) items[i].click(); }
    else if (e.key === 'Escape') { hideResults(); qEl.blur(); }
  });
  qClear.addEventListener('click', function () { qEl.value = ''; qClear.hidden = true; hideResults(); qEl.focus(); });
  results.addEventListener('click', function (e) {
    var catBtn = e.target.closest('[data-open-cat]');
    var unitBtn = e.target.closest('[data-open-unit]');
    if (catBtn) {
      setCat(catBtn.dataset.openCat);
      hideResults(); qEl.value = ''; qClear.hidden = true;
      return;
    }
    if (unitBtn) {
      setCat(unitBtn.dataset.cat, unitBtn.dataset.openUnit);
      hideResults(); qEl.value = ''; qClear.hidden = true;
      var el = $('.ccol-from');
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.searchbox')) hideResults();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== qEl && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); qEl.focus();
    }
  });

  /* ---------------- steam tool ---------------- */
  var ST = { tu: '°C', pu: 'bar' };
  var T_UNITS = ['°C', 'K', '°F', '°R'];
  var P_UNITS = ['kPa', 'MPa', 'bar', 'atm', 'psi', 'mmHg', 'torr'];

  function initSteamSelects() {
    $('#stTU').innerHTML = T_UNITS.map(function (u) {
      return '<option value="' + esc(u) + '"' + (u === ST.tu ? ' selected' : '') + '>' + esc(u) + '</option>';
    }).join('');
    $('#stPU').innerHTML = P_UNITS.map(function (u) {
      return '<option value="' + esc(u) + '"' + (u === ST.pu ? ' selected' : '') + '>' + esc(u) + '</option>';
    }).join('');
  }

  function steamRangeT() {
    return tpl(T('steamRangeT'), { a: '0 °C', b: '373.946 °C' });
  }
  function steamRangeP() {
    return tpl(T('steamRangeP'), { a: '0.0061 kPa', b: '22 064 kPa' });
  }

  function stGroup(title, list) {
    return '<div class="stgroup">' + esc(title) + '</div>' + list.map(function (r) {
      return '<div class="strow"><span class="st-unit">' + esc(r[0]) + '</span>' +
        '<span class="st-val">' + esc(r[1]) + '</span></div>';
    }).join('');
  }
  function pressureRows(pa) {
    return P_UNITS.map(function (u) { return [u, fmt(UC.convert('pressure', 'Pa', u, pa))]; });
  }
  function tempRows(k) {
    return T_UNITS.map(function (u) { return [u, fmt(UC.convert('temperature', 'K', u, k))]; });
  }

  /* one renderer for both directions: the lists below never fight each other */
  function renderSteam() {
    var warn = $('#stWarn'), outP = $('#stP'), outT = $('#stTi');
    var msgs = [], html = '';

    var tv = UC.parseNumber($('#stT').value);
    if (isNaN(tv)) { outP.textContent = '—'; msgs.push(T('steamNoNum')); }
    else {
      var k = UC.convert('temperature', ST.tu, 'K', tv);
      var pa = UC.steam.psat(k);
      if (isNaN(pa)) { outP.textContent = '—'; msgs.push(steamRangeT()); }
      else {
        outP.textContent = fmt(UC.convert('pressure', 'Pa', 'kPa', pa)) + ' kPa';
        html += stGroup(T('steamTtoP'), pressureRows(pa));
      }
    }

    var pv = UC.parseNumber($('#stPi').value);
    if (isNaN(pv)) { outT.textContent = '—'; msgs.push(T('steamNoNum')); }
    else {
      var paP = UC.convert('pressure', ST.pu, 'Pa', pv);
      var kt = UC.steam.tsat(paP);
      if (isNaN(kt)) { outT.textContent = '—'; msgs.push(steamRangeP()); }
      else {
        outT.textContent = fmt(UC.convert('temperature', 'K', '°C', kt)) + ' °C';
        html += stGroup(T('steamPtoT'), tempRows(kt));
      }
    }

    warn.textContent = msgs.join(' ');
    $('#stList').innerHTML = html;
  }

  $('#steamBtn').addEventListener('click', function () {
    initSteamSelects();
    if (!steamDlg.open) steamDlg.showModal();
    renderSteam();
  });
  $('#stT').addEventListener('input', renderSteam);
  $('#stPi').addEventListener('input', renderSteam);
  $('#stTU').addEventListener('change', function () { ST.tu = $('#stTU').value; renderSteam(); });
  $('#stPU').addEventListener('change', function () { ST.pu = $('#stPU').value; renderSteam(); });

  /* ---------------- help ---------------- */
  function renderHelp() {
    $('#helpTitle').textContent = T('helpTitle');
    $('#helpList').innerHTML = (HELP[S.lang] || HELP.ko).map(function (r) {
      return '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>';
    }).join('');
  }
  $('#helpBtn').addEventListener('click', function () {
    renderHelp();
    if (!helpDlg.open) helpDlg.showModal();
  });

  /* ---------------- language / theme ---------------- */
  function rerenderAll() {
    applyStatic();
    renderQuick(); renderCats(); renderConv(); renderCmp();
    if (quickDlg.open) renderQuickList();
    if (cmpAddDlg.open) renderCmpAdd($('#cmpAddQ').value);
    if (unitDlg.open) {
      $('#unitTitle').textContent = T('unitTitle') + ' — ' + catLabel(UC.cat(unitCardId));
      renderUnitList($('#unitQ').value);
    }
    if (helpDlg.open) renderHelp();
    if (steamDlg.open) renderSteam();
  }
  $('#langBtn').addEventListener('click', function () {
    S.lang = S.lang === 'ko' ? 'en' : 'ko';
    rerenderAll(); save();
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
      navigator.serviceWorker.register('sw.js').catch(function () { });
    });
  }

  /* ---------------- boot ---------------- */
  applyStatic();
  applyTheme();
  renderQuick();
  renderCats();
  renderConv();
  renderCmp();
  initSteamSelects();

  window.__unitlab = {
    state: function () { return JSON.parse(JSON.stringify(S)); },
    convert: UC.convert,
    format: UC.format,
    formatExp: UC.formatExp,
    steam: UC.steam,
    cats: CATS.length,
    units: CATS.reduce(function (a, c) { return a + c.units.length; }, 0),
    setCat: setCat
  };
})();
