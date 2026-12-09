/* UnitLab — unit catalogue + conversion engine (v2).
 * Every factor is an exact NIST SP 811 / BIPM value expressed from base constants,
 * or a defined engineering conversion (API gravity, Baumé, Twaddell, gas permeance).
 * Runs as a classic <script> (defines window.UC) and as a CommonJS module for tests.
 */
(function (root) {
  'use strict';

  /* ---------- exact base constants ---------- */
  var C = ({
    IN: 0.0254,                    // international inch (exact)
    FT: 0.3048,                    // international foot (exact)
    YD: 0.9144,
    MI: 1609.344,
    LB: 0.45359237,                // international avoirdupois pound (exact)
    G0: 9.80665,                   // standard gravity (exact)
    ATM: 101325,                   // standard atmosphere (exact)
    CAL_TH: 4.184,                 // thermochemical calorie (exact)
    CAL_IT: 4.1868,                // International Table calorie (exact)
    BTU_IT: 1055.05585262,         // International Table BTU (exact)
    BTU_TH: 1054.3502644888888,    // thermochemical BTU
    GAL_US: 0.003785411784,        // US liquid gallon = 231 in^3 (exact)
    GAL_UK: 0.00454609,            // imperial gallon (exact)
    HP_METRIC: 735.49875,          // metric horsepower (exact)
    EV: 1.602176634e-19,           // electron volt (exact, SI 2019)
    PI: Math.PI,
    /* electrostatics / radiation / photometry definitions */
    LBMOL: 453.59237,              // mol per pound-mole (exact: 1 lbmol = 453.59237 mol)
    C_LIGHT: 299792458,            // m/s (exact)
    CI: 3.7e10,                    // Bq per curie (exact)
    ROENTGEN: 2.58e-4,             // C/kg per roentgen (exact)
    WATER_60F: 999.016             // kg/m3, water at 60 °F (API gravity reference)
  });
  /* derived exact constants (same object, frozen at the end) */
  C.LBF = C.LB * C.G0;             // pound-force = 4.4482216152605 N
  C.LBF_FT = C.LBF * C.FT;         // 1.3558179483314004 J
  C.HP_MECH = 550 * C.LBF_FT;      // mechanical horsepower
  C.PSI = C.LBF / (C.IN * C.IN);
  C.MMHG = 133.322387415;          // conventional millimetre of mercury (13595.1 kg/m3 x g0 x mm)
  C.INHG = 13595.1 * C.G0 * C.IN;  // conventional inch of mercury
  C.INH2O = 1000 * C.G0 * C.IN;    // inch of water at 4 degC (rho = 1000 kg/m3)
  C.TORR = C.ATM / 760;            // torr = 1/760 atm (exact by definition)
  C.TON_US = 2000 * C.LB;
  C.TON_UK = 2240 * C.LB;
  C.FT3 = C.FT * C.FT * C.FT;
  C.IN3 = C.IN * C.IN * C.IN;
  C.ACRE = 4046.8564224;           // international acre (exact)
  /* CGS electrostatic / electromagnetic units (esu/emu, defined from c) */
  C.STATC = 1 / (C.C_LIGHT * 10);               // 1/(2.99792458e9) C = 3.33564095198152e-10 C
  C.STATV = C.C_LIGHT / 1e6;                    // 299.792458 V (statV = c x 1e-8 m/s)
  C.STATF = 1e5 / (C.C_LIGHT * C.C_LIGHT);      // 1.11265005605362e-12 F (= 1 statC / 1 statV)
  C.STATH = C.C_LIGHT * C.C_LIGHT / 1e5;        // 8.98755178736818e11 H  (= 1 statV s / 1 statA)
  /* photometry */
  C.FOOTCANDLE = 1 / (C.FT * C.FT);             // 10.7639104167097 lx
  C.FOOTLAMBERT = C.FOOTCANDLE / C.PI;          // 3.42625909963539 cd/m2
  C.LAMBERT = 1e4 / C.PI;                       // 3183.09886183791 cd/m2
  Object.freeze(C);

  /* ---------- unit systems ----------
   * Every unit carries the system it belongs to. The badge answers one question:
   * "which family is this unit defined in?" The rule is the base-unit family.
   *
   *   SI      metre·kilogram·second·ampere·kelvin·mol·candela, SI prefixes and derived units
   *   CGS     centimetre·gram·second family, plus the esu/emu electrical units
   *           (statC, abA, G, Mx, P, erg), cm²/s, dyn, Gal
   *   MKS     metric engineering practice outside SI: kilogram-force, calorie, litre,
   *           bar, metric horsepower, watt-hour, per-hour rates, mmHg, kgf/cm²
   *   FPS     foot·pound·second family → in, ft, lbm, slug, psi, BTU, hp (mech), °F, °R,
   *           fc, fL, R (roentgen), rad, rem, Ci
   *   Common  belongs to no single family → atm, torr, min, h, d, deg, rpm, knot, ha, bbl,
   *           Sv, Gy, Bq, API, Baumé
   *
   * A unit built from one family follows that family; a litre, minute or hour present
   * makes it MKS (L/min, m³/h, kg/h, mol/L). tests/accuracy.spec.js checks this table
   * unit by unit.
   */
  function U(sym, ko, en, sys, f, al) {
    return { sym: sym, ko: ko, en: en, sys: sys, f: f, al: al || [] };
  }
  /* Affine (non-linear) unit, e.g. temperature, API gravity, % vacuum */
  function A(sym, ko, en, sys, toB, fromB, al) {
    return { sym: sym, ko: ko, en: en, sys: sys, toB: toB, fromB: fromB, al: al || [] };
  }

  /* ---------- sidebar groups (mirrors the classic V1.35 layout) ---------- */
  var GROUPS = [
    { id: 'b', ko: '기본 및 자주 사용하는 도량형', en: 'Basic & frequently used', short: '기본' },
    { id: 'e', ko: '에너지 / 전기 / 빛', en: 'Energy / electric / light', short: '전기·빛' },
    { id: 'm', ko: '물리 / 기계', en: 'Physics / mechanical', short: '물리·기계' },
    { id: 'c', ko: '기계·화공공학', en: 'Mechanical / chemical engineering', short: '화공' },
    { id: 'r', ko: '방사선', en: 'Radiation', short: '방사선' }
  ];

  /* ---------- catalogue ---------- */
  var CATS = [
    /* ================= group b — basic ================= */
    {
      id: 'length', g: 'b', ko: '길이', en: 'Length', al: ['length', '길이', '거리', '변위'],
      defaults: ['m', 'mm', 'cm', 'km', 'in', 'ft'],
      units: [
        U('m', '미터', 'meter', 'SI', 1),
        U('km', '킬로미터', 'kilometer', 'SI', 1000),
        U('cm', '센티미터', 'centimeter', 'CGS', 0.01),
        U('mm', '밀리미터', 'millimeter', 'SI', 0.001),
        U('µm', '마이크로미터', 'micrometer', 'SI', 1e-6, ['um', 'micron', '마이크론']),
        U('nm', '나노미터', 'nanometer', 'SI', 1e-9),
        U('Å', '옹스트롬', 'angstrom', 'Common', 1e-10, ['angstrom', 'A']),
        U('in', '인치', 'inch', 'FPS', C.IN, ['inch', 'inches', '"']),
        U('ft', '피트', 'foot', 'FPS', C.FT, ['feet', 'foot', "'"]),
        U('yd', '야드', 'yard', 'FPS', C.YD),
        U('mi', '마일', 'mile', 'FPS', C.MI),
        U('nmi', '해리', 'nautical mile', 'Common', 1852),
        U('mil', '밀', 'mil (1/1000 in)', 'FPS', C.IN / 1000)
      ]
    },
    {
      id: 'area', g: 'b', ko: '면적', en: 'Area', al: ['area', '면적'],
      defaults: ['m²', 'cm²', 'ft²', 'in²'],
      units: [
        U('m²', '제곱미터', 'square meter', 'SI', 1),
        U('cm²', '제곱센티미터', 'square centimeter', 'CGS', 1e-4),
        U('mm²', '제곱밀리미터', 'square millimeter', 'SI', 1e-6),
        U('km²', '제곱킬로미터', 'square kilometer', 'SI', 1e6),
        U('ha', '헥타르', 'hectare', 'Common', 1e4),
        U('in²', '제곱인치', 'square inch', 'FPS', C.IN * C.IN),
        U('ft²', '제곱피트', 'square foot', 'FPS', C.FT * C.FT),
        U('yd²', '제곱야드', 'square yard', 'FPS', C.YD * C.YD),
        U('acre', '에이커', 'acre', 'FPS', C.ACRE),
        U('mi²', '제곱마일', 'square mile', 'FPS', C.MI * C.MI)
      ]
    },
    {
      id: 'volume', g: 'b', ko: '체적', en: 'Volume', al: ['volume', '체적', '부피'],
      defaults: ['m³', 'L', 'gal (US)', 'ft³'],
      units: [
        U('m³', '세제곱미터', 'cubic meter', 'SI', 1),
        U('L', '리터', 'liter', 'MKS', 0.001, ['l', 'liter', 'litre', '리터']),
        U('mL', '밀리리터', 'milliliter', 'MKS', 1e-6, ['ml']),
        U('cm³', '세제곱센티미터', 'cubic centimeter', 'CGS', 1e-6, ['cc', 'ccm']),
        U('mm³', '세제곱밀리미터', 'cubic millimeter', 'SI', 1e-9),
        U('ft³', '세제곱피트', 'cubic foot', 'FPS', C.FT3),
        U('in³', '세제곱인치', 'cubic inch', 'FPS', C.IN3),
        U('gal (US)', '미국 갤런', 'US gallon', 'FPS', C.GAL_US),
        U('gal (UK)', '영국 갤런', 'imperial gallon', 'FPS', C.GAL_UK),
        U('qt (US)', '미국 쿼트', 'US quart', 'FPS', C.GAL_US / 4),
        U('pt (US)', '미국 파인트', 'US pint', 'FPS', C.GAL_US / 8),
        U('fl oz (US)', '미국 액량온스', 'US fluid ounce', 'FPS', C.GAL_US / 128),
        U('bbl (oil)', '석유 배럴', 'oil barrel', 'Common', 42 * C.GAL_US)
      ]
    },
    {
      id: 'mass', g: 'b', ko: '질량', en: 'Mass', al: ['mass', '무게', '질량'],
      defaults: ['kg', 'g', 't', 'lbm', 'oz'],
      units: [
        U('kg', '킬로그램', 'kilogram', 'SI', 1),
        U('g', '그램', 'gram', 'CGS', 0.001),
        U('mg', '밀리그램', 'milligram', 'CGS', 1e-6),
        U('µg', '마이크로그램', 'microgram', 'CGS', 1e-9),
        U('t', '톤(미터법)', 'metric ton', 'MKS', 1000, ['tonne', '톤']),
        U('lbm', '파운드(질량)', 'pound-mass', 'FPS', C.LB, ['lb', 'pound', '파운드']),
        U('oz', '온스', 'ounce', 'FPS', C.LB / 16),
        U('slug', '슬러그', 'slug', 'FPS', C.LBF / C.FT),
        U('gr', '그레인', 'grain', 'FPS', 6.479891e-5),
        U('ton(US)', '숏톤', 'short ton', 'FPS', C.TON_US),
        U('ton(UK)', '롱톤', 'long ton', 'FPS', C.TON_UK)
      ]
    },
    {
      id: 'time', g: 'b', ko: '시간', en: 'Time', al: ['time', '시간'],
      defaults: ['s', 'min', 'h', 'd'],
      units: [
        U('s', '초', 'second', 'SI', 1, ['sec']),
        U('ms', '밀리초', 'millisecond', 'SI', 1e-3),
        U('µs', '마이크로초', 'microsecond', 'SI', 1e-6, ['us']),
        U('min', '분', 'minute', 'Common', 60),
        U('h', '시', 'hour', 'Common', 3600, ['hr']),
        U('d', '일', 'day', 'Common', 86400),
        U('wk', '주', 'week', 'Common', 604800)
      ]
    },
    {
      id: 'velocity', g: 'b', ko: '속도', en: 'Velocity', al: ['velocity', 'speed', '속도', '유속'],
      defaults: ['m/s', 'km/h', 'mph', 'ft/s'],
      units: [
        U('m/s', '미터 매 초', 'meter per second', 'SI', 1),
        U('km/h', '킬로미터 매 시', 'kilometer per hour', 'MKS', 1 / 3.6, ['kph']),
        U('mph', '마일 매 시', 'mile per hour', 'FPS', 0.44704),
        U('ft/s', '피트 매 초', 'foot per second', 'FPS', C.FT, ['fps']),
        U('ft/min', '피트 매 분', 'foot per minute', 'FPS', C.FT / 60, ['fpm']),
        U('knot', '노트', 'knot', 'Common', 1852 / 3600, ['kn', '노트']),
        U('cm/s', '센티미터 매 초', 'centimeter per second', 'CGS', 0.01)
      ]
    },
    {
      id: 'angle', g: 'b', ko: '각', en: 'Angle', al: ['angle', '각도', '각'],
      defaults: ['rad', 'deg', 'grad', 'rev'],
      units: [
        U('rad', '라디안', 'radian', 'SI', 1),
        U('mrad', '밀리라디안', 'milliradian', 'SI', 1e-3),
        U('deg', '도', 'degree', 'Common', C.PI / 180, ['°', 'degree', '도']),
        U('grad', '그레이드', 'gradian', 'Common', C.PI / 200, ['gon']),
        U('arcmin', '분(각)', 'arcminute', 'Common', C.PI / 10800),
        U('arcsec', '초(각)', 'arcsecond', 'Common', C.PI / 648000),
        U('rev', '회전', 'revolution', 'Common', 2 * C.PI, ['turn'])
      ]
    },
    {
      id: 'volflow', g: 'b', ko: '부피유량', en: 'Volumetric Flow', al: ['flow', 'flow rate', '유량', '체적유량', '부피유량', 'volume flow', 'volumetric flow'],
      defaults: ['m³/h', 'L/min', 'ft³/min', 'gal/min (US)'],
      units: [
        U('m³/s', '세제곱미터 매 초', 'cubic meter per second', 'SI', 1),
        U('m³/h', '세제곱미터 매 시', 'cubic meter per hour', 'MKS', 1 / 3600),
        U('m³/min', '세제곱미터 매 분', 'cubic meter per minute', 'MKS', 1 / 60),
        U('L/s', '리터 매 초', 'liter per second', 'MKS', 0.001),
        U('L/min', '리터 매 분', 'liter per minute', 'MKS', 1 / 60000, ['lpm']),
        U('L/h', '리터 매 시', 'liter per hour', 'MKS', 1 / 3.6e6),
        U('mL/min', '밀리리터 매 분', 'milliliter per minute', 'MKS', 1e-6 / 60),
        U('cm³/s', '세제곱센티미터 매 초', 'cubic centimeter per second', 'CGS', 1e-6),
        U('ft³/s', '세제곱피트 매 초', 'cubic foot per second', 'FPS', C.FT3, ['cfs']),
        U('ft³/min', '세제곱피트 매 분', 'cubic foot per minute', 'FPS', C.FT3 / 60, ['cfm']),
        U('ft³/h', '세제곱피트 매 시', 'cubic foot per hour', 'FPS', C.FT3 / 3600),
        U('gal/min (US)', '미국 갤런 매 분', 'US gallon per minute', 'FPS', C.GAL_US / 60, ['gpm']),
        U('gal/h (US)', '미국 갤런 매 시', 'US gallon per hour', 'FPS', C.GAL_US / 3600, ['gph']),
        U('bbl/day', '배럴 매 일', 'barrel per day', 'Common', 42 * C.GAL_US / 86400, ['bpd'])
      ]
    },
    {
      id: 'pressure', g: 'b', ko: '압력', en: 'Pressure', al: ['pressure', '압력'],
      defaults: ['Pa', 'kPa', 'bar', 'atm', 'psi'],
      units: [
        U('Pa', '파스칼', 'pascal', 'SI', 1),
        U('kPa', '킬로파스칼', 'kilopascal', 'SI', 1000),
        U('MPa', '메가파스칼', 'megapascal', 'SI', 1e6),
        U('bar', '바', 'bar', 'MKS', 1e5, ['바']),
        U('mbar', '밀리바', 'millibar', 'MKS', 100),
        U('atm', '기압', 'atmosphere', 'Common', C.ATM, ['기압', '대기압']),
        U('torr', '토르', 'torr', 'Common', C.TORR),
        U('mmHg', '수은주밀리미터', 'millimeter of mercury', 'MKS', C.MMHG, ['mmhg']),
        U('psi', '제곱인치당 파운드', 'pound per square inch', 'FPS', C.PSI, ['lbf/in²']),
        U('kgf/cm²', '제곱센티미터당 킬로그램힘', 'kilogram-force per square centimeter', 'MKS', C.G0 * 1e4),
        U('inH₂O', '수주인치', 'inch of water (4 °C)', 'FPS', C.INH2O, ['inH2O', 'in wg', 'iwg']),
        U('ftH₂O', '수주피트', 'foot of water (4 °C)', 'FPS', 12 * C.INH2O, ['ftH2O']),
        U('inHg', '수은주인치', 'inch of mercury', 'FPS', C.INHG),
        U('psf', '제곱피트당 파운드', 'pound per square foot', 'FPS', C.LBF / (C.FT * C.FT), ['lbf/ft²'])
      ]
    },
    {
      id: 'vacuum', g: 'b', ko: '진공압력', en: 'Vacuum Pressure', al: ['vacuum', '진공', '진공압력', '절대압'],
      defaults: ['Pa', 'Torr', 'mbar', 'mTorr'],
      units: [
        U('Pa', '파스칼(절대)', 'pascal (absolute)', 'SI', 1),
        U('kPa', '킬로파스칼(절대)', 'kilopascal (absolute)', 'SI', 1000),
        U('mbar', '밀리바(절대)', 'millibar (absolute)', 'MKS', 100),
        U('bar', '바(절대)', 'bar (absolute)', 'MKS', 1e5),
        U('atm', '기압(절대)', 'atmosphere (absolute)', 'Common', C.ATM),
        U('Torr', '토르', 'torr', 'Common', C.TORR),
        U('mTorr', '밀리토르', 'millitorr', 'Common', C.TORR / 1000),
        U('mmHg', '수은주밀리미터', 'millimeter of mercury', 'MKS', C.MMHG),
        U('µmHg', '수은주마이크로미터', 'micrometer of mercury', 'MKS', C.MMHG / 1000, ['micron Hg']),
        U('psi', '제곱인치당 파운드', 'pound per square inch', 'FPS', C.PSI),
        U('inHg', '수은주인치', 'inch of mercury', 'FPS', C.INHG),
        A('% vac', '진공도(대기압 기준)', 'vacuum (% below atmosphere)', 'Common',
          function (v) { return C.ATM * (1 - v / 100); },
          function (p) { return 100 * (1 - p / C.ATM); }, ['vacuum %', '진공도'])
      ]
    },
    {
      id: 'temperature', g: 'b', ko: '온도', en: 'Temperature', al: ['temperature', '온도', '온도변환'],
      defaults: ['°C', '°F', 'K', '°R'],
      units: [
        A('°C', '섭씨', 'Celsius', 'SI', function (v) { return v + 273.15; }, function (v) { return v - 273.15; }, ['℃', 'c', 'degC', '섭씨']),
        A('°F', '화씨', 'Fahrenheit', 'FPS', function (v) { return (v + 459.67) * 5 / 9; }, function (v) { return v * 9 / 5 - 459.67; }, ['℉', 'f', 'degF', '화씨']),
        A('K', '켈빈', 'Kelvin', 'SI', function (v) { return v; }, function (v) { return v; }, ['kelvin', '켈빈', '절대온도']),
        A('°R', '랭킨', 'Rankine', 'FPS', function (v) { return v * 5 / 9; }, function (v) { return v * 9 / 5; }, ['R', 'degR', '랭킨'])
      ]
    },
    {
      id: 'deltatemp', g: 'b', ko: '온도차', en: 'Temperature Difference', al: ['temperature difference', '온도차', 'delta t'],
      defaults: ['ΔK', 'Δ°C', 'Δ°F', 'Δ°R'],
      units: [
        U('ΔK', '켈빈 온도차', 'kelvin difference', 'SI', 1, ['dK']),
        U('Δ°C', '섭씨 온도차', 'celsius difference', 'SI', 1, ['dC']),
        U('Δ°F', '화씨 온도차', 'fahrenheit difference', 'FPS', 5 / 9, ['dF']),
        U('Δ°R', '랭킨 온도차', 'rankine difference', 'FPS', 5 / 9, ['dR'])
      ]
    },

    /* ================= group e — energy / electric / light ================= */
    {
      id: 'energy', g: 'e', ko: '에너지', en: 'Energy', al: ['energy', 'heat', '에너지', '열량'],
      defaults: ['J', 'kJ', 'kcal (IT)', 'BTU (IT)', 'kWh'],
      units: [
        U('J', '줄', 'joule', 'SI', 1),
        U('kJ', '킬로줄', 'kilojoule', 'SI', 1000),
        U('MJ', '메가줄', 'megajoule', 'SI', 1e6),
        U('cal (th)', '칼로리(열화학)', 'calorie (thermochemical)', 'MKS', C.CAL_TH, ['cal']),
        U('kcal (th)', '킬로칼로리(열화학)', 'kilocalorie (thermochemical)', 'MKS', 1000 * C.CAL_TH, ['kcal']),
        U('cal (IT)', '칼로리(IT)', 'calorie (IT)', 'MKS', C.CAL_IT),
        U('kcal (IT)', '킬로칼로리(IT)', 'kilocalorie (IT)', 'MKS', 1000 * C.CAL_IT),
        U('BTU (IT)', '영국열량단위(IT)', 'British thermal unit (IT)', 'FPS', C.BTU_IT, ['btu']),
        U('BTU (th)', '영국열량단위(열화학)', 'British thermal unit (th)', 'FPS', C.BTU_TH),
        U('Wh', '와트시', 'watt-hour', 'MKS', 3600),
        U('kWh', '킬로와트시', 'kilowatt-hour', 'MKS', 3.6e6),
        U('eV', '전자볼트', 'electronvolt', 'SI', C.EV),
        U('erg', '에르그', 'erg', 'CGS', 1e-7),
        U('ft·lbf', '피트파운드힘', 'foot-pound force', 'FPS', C.LBF_FT, ['ft-lbf'])
      ]
    },
    {
      id: 'power', g: 'e', ko: '동력', en: 'Power', al: ['power', '동력', '일률'],
      defaults: ['W', 'kW', 'hp (mech)', 'BTU/h'],
      units: [
        U('W', '와트', 'watt', 'SI', 1),
        U('kW', '킬로와트', 'kilowatt', 'SI', 1000),
        U('MW', '메가와트', 'megawatt', 'SI', 1e6),
        U('hp (mech)', '마력(기계)', 'horsepower (mechanical)', 'FPS', C.HP_MECH, ['hp']),
        U('hp (metric)', '미터법 마력', 'horsepower (metric)', 'MKS', C.HP_METRIC, ['PS']),
        U('BTU/h', '시간당 BTU', 'BTU per hour', 'FPS', C.BTU_IT / 3600),
        U('kcal/h', '시간당 킬로칼로리', 'kilocalorie per hour', 'MKS', 1000 * C.CAL_IT / 3600),
        U('cal/s', '초당 칼로리', 'calorie per second', 'MKS', C.CAL_TH),
        U('ft·lbf/s', '초당 피트파운드힘', 'foot-pound per second', 'FPS', C.LBF_FT),
        U('erg/s', '초당 에르그', 'erg per second', 'CGS', 1e-7),
        U('TR', '냉동톤', 'ton of refrigeration', 'Common', 12000 * C.BTU_IT / 3600, ['냉동톤'])
      ]
    },
    {
      id: 'current', g: 'e', ko: '전류', en: 'Electric Current', al: ['current', '전류', 'ampere'],
      defaults: ['A', 'mA', 'µA', 'kA'],
      units: [
        U('A', '암페어', 'ampere', 'SI', 1, ['amp', '암페어']),
        U('mA', '밀리암페어', 'milliampere', 'SI', 1e-3),
        U('µA', '마이크로암페어', 'microampere', 'SI', 1e-6, ['uA']),
        U('nA', '나노암페어', 'nanoampere', 'SI', 1e-9),
        U('kA', '킬로암페어', 'kiloampere', 'SI', 1e3),
        U('MA', '메가암페어', 'megaampere', 'SI', 1e6),
        U('abA', '아브암페어', 'abampere (emu)', 'CGS', 10, ['abamp', 'Bi', 'biot']),
        U('statA', '스탯암페어', 'statampere (esu)', 'CGS', C.STATC)
      ]
    },
    {
      id: 'voltage', g: 'e', ko: '전압', en: 'Voltage', al: ['voltage', '전압', '전위차', 'volt'],
      defaults: ['V', 'mV', 'kV', 'µV'],
      units: [
        U('V', '볼트', 'volt', 'SI', 1, ['볼트']),
        U('mV', '밀리볼트', 'millivolt', 'SI', 1e-3),
        U('µV', '마이크로볼트', 'microvolt', 'SI', 1e-6, ['uV']),
        U('kV', '킬로볼트', 'kilovolt', 'SI', 1e3),
        U('MV', '메가볼트', 'megavolt', 'SI', 1e6),
        U('abV', '아브볼트', 'abvolt (emu)', 'CGS', 1e-8),
        U('statV', '스탯볼트', 'statvolt (esu)', 'CGS', C.STATV)
      ]
    },
    {
      id: 'magfield', g: 'e', ko: '자기장', en: 'Magnetic Field Strength', al: ['magnetic field', '자기장', '자계'],
      defaults: ['A/m', 'Oe', 'kA/m', 'A/cm'],
      units: [
        U('A/m', '암페어 매 미터', 'ampere per meter', 'SI', 1),
        U('kA/m', '킬로암페어 매 미터', 'kiloampere per meter', 'SI', 1000),
        U('A/cm', '암페어 매 센티미터', 'ampere per centimeter', 'CGS', 100),
        U('Oe', '에르스테드', 'oersted', 'CGS', 1000 / (4 * C.PI), ['oersted'])
      ]
    },
    {
      id: 'capacitance', g: 'e', ko: '정전용량', en: 'Capacitance', al: ['capacitance', '정전용량', '콘덴서', 'farad'],
      defaults: ['F', 'µF', 'nF', 'pF'],
      units: [
        U('F', '패럿', 'farad', 'SI', 1),
        U('mF', '밀리패럿', 'millifarad', 'SI', 1e-3),
        U('µF', '마이크로패럿', 'microfarad', 'SI', 1e-6, ['uF']),
        U('nF', '나노패럿', 'nanofarad', 'SI', 1e-9),
        U('pF', '피코패럿', 'picofarad', 'SI', 1e-12),
        U('abF', '아브패럿', 'abfarad (emu)', 'CGS', 1e9),
        U('statF', '스탯패럿', 'statfarad (esu)', 'CGS', C.STATF)
      ]
    },
    {
      id: 'charge', g: 'e', ko: '전하량', en: 'Electric Charge', al: ['charge', '전하량', '전하', 'coulomb'],
      defaults: ['C', 'mC', 'µC', 'Ah'],
      units: [
        U('C', '쿨롱', 'coulomb', 'SI', 1),
        U('mC', '밀리쿨롱', 'millicoulomb', 'SI', 1e-3),
        U('µC', '마이크로쿨롱', 'microcoulomb', 'SI', 1e-6, ['uC']),
        U('nC', '나노쿨롱', 'nanocoulomb', 'SI', 1e-9),
        U('kC', '킬로쿨롱', 'kilocoulomb', 'SI', 1e3),
        U('Ah', '암페어시', 'ampere-hour', 'MKS', 3600),
        U('mAh', '밀리암페어시', 'milliampere-hour', 'MKS', 3.6),
        U('abC', '아브쿨롱', 'abcoulomb (emu)', 'CGS', 10),
        U('statC', '스탯쿨롱', 'statcoulomb (esu)', 'CGS', C.STATC, ['esu'])
      ]
    },
    {
      id: 'magflux', g: 'e', ko: '자속', en: 'Magnetic Flux', al: ['flux', '자속', 'weber'],
      defaults: ['Wb', 'mWb', 'Mx'],
      units: [
        U('Wb', '웨버', 'weber', 'SI', 1),
        U('mWb', '밀리웨버', 'milliweber', 'SI', 1e-3),
        U('µWb', '마이크로웨버', 'microweber', 'SI', 1e-6, ['uWb']),
        U('Mx', '맥스웰', 'maxwell', 'CGS', 1e-8, ['maxwell'])
      ]
    },
    {
      id: 'magfluxdensity', g: 'e', ko: '자속밀도', en: 'Magnetic Flux Density', al: ['flux density', '자속밀도', 'tesla', 'gauss'],
      defaults: ['T', 'mT', 'G', 'µT'],
      units: [
        U('T', '테슬라', 'tesla', 'SI', 1, ['Wb/m²']),
        U('mT', '밀리테슬라', 'millitesla', 'SI', 1e-3),
        U('µT', '마이크로테슬라', 'microtesla', 'SI', 1e-6, ['uT']),
        U('G', '가우스', 'gauss', 'CGS', 1e-4, ['gauss']),
        U('kG', '킬로가우스', 'kilogauss', 'CGS', 0.1)
      ]
    },
    {
      id: 'angvelocity', g: 'e', ko: '각속도', en: 'Angular Velocity', al: ['angular velocity', '각속도'],
      defaults: ['rad/s', 'rpm', 'deg/s', 'rev/s'],
      units: [
        U('rad/s', '라디안 매 초', 'radian per second', 'SI', 1),
        U('deg/s', '도 매 초', 'degree per second', 'Common', C.PI / 180),
        U('deg/min', '도 매 분', 'degree per minute', 'Common', C.PI / 10800),
        U('rev/s', '회전 매 초', 'revolution per second', 'Common', 2 * C.PI),
        U('rev/min', '회전 매 분', 'revolution per minute', 'Common', 2 * C.PI / 60),
        U('rpm', '분당 회전수', 'revolutions per minute', 'Common', 2 * C.PI / 60, ['r/min'])
      ]
    },
    {
      id: 'inductance', g: 'e', ko: '인덕턴스', en: 'Inductance', al: ['inductance', '인덕턴스', 'henry'],
      defaults: ['H', 'mH', 'µH', 'nH'],
      units: [
        U('H', '헨리', 'henry', 'SI', 1),
        U('mH', '밀리헨리', 'millihenry', 'SI', 1e-3),
        U('µH', '마이크로헨리', 'microhenry', 'SI', 1e-6, ['uH']),
        U('nH', '나노헨리', 'nanohenry', 'SI', 1e-9),
        U('pH', '피코헨리', 'picohenry', 'SI', 1e-12),
        U('abH', '아브헨리', 'abhenry (emu)', 'CGS', 1e-9),
        U('statH', '스탯헨리', 'stathenry (esu)', 'CGS', C.STATH)
      ]
    },
    {
      id: 'illuminance', g: 'e', ko: '조도', en: 'Illuminance', al: ['illuminance', '조도', 'lux'],
      defaults: ['lx', 'klx', 'fc'],
      units: [
        U('lx', '럭스', 'lux', 'SI', 1, ['lux', 'lm/m²']),
        U('klx', '킬로럭스', 'kilolux', 'SI', 1e3),
        U('mlx', '밀리럭스', 'millilux', 'SI', 1e-3),
        U('fc', '풋캔들', 'foot-candle', 'FPS', C.FOOTCANDLE, ['foot candle', 'footcandle']),
        U('ph', '포토', 'phot', 'CGS', 1e4)
      ]
    },
    {
      id: 'luminance', g: 'e', ko: '휘도', en: 'Luminance', al: ['luminance', '휘도', '밝기'],
      defaults: ['cd/m²', 'nt', 'fL', 'sb'],
      units: [
        U('cd/m²', '칸델라 매 제곱미터', 'candela per square meter', 'SI', 1, ['nit']),
        U('nt', '니트', 'nit', 'SI', 1),
        U('cd/cm²', '칸델라 매 제곱센티미터', 'candela per square centimeter', 'CGS', 1e4),
        U('cd/ft²', '칸델라 매 제곱피트', 'candela per square foot', 'FPS', C.FOOTCANDLE),
        U('fL', '풋램버트', 'foot-lambert', 'FPS', C.FOOTLAMBERT, ['foot lambert']),
        U('L', '램버트', 'lambert', 'CGS', C.LAMBERT),
        U('sb', '스틸브', 'stilb', 'CGS', 1e4, ['stilb'])
      ]
    },

    /* ================= group m — physics / mechanical ================= */
    {
      id: 'force', g: 'm', ko: '힘', en: 'Force', al: ['force', '힘', '하중'],
      defaults: ['N', 'kN', 'kgf', 'lbf'],
      units: [
        U('N', '뉴턴', 'newton', 'SI', 1),
        U('kN', '킬로뉴턴', 'kilonewton', 'SI', 1000),
        U('dyn', '다인', 'dyne', 'CGS', 1e-5),
        U('kgf', '킬로그램힘', 'kilogram-force', 'MKS', C.G0, ['kp']),
        U('lbf', '파운드힘', 'pound-force', 'FPS', C.LBF),
        U('kip', '킬로파운드힘', 'kip', 'FPS', 1000 * C.LBF),
        U('pdl', '파운달', 'poundal', 'FPS', C.LB * C.FT),
        U('ozf', '온스힘', 'ounce-force', 'FPS', C.LBF / 16)
      ]
    },
    {
      id: 'specvolume', g: 'm', ko: '비체적', en: 'Specific Volume', al: ['specific volume', '비체적'],
      defaults: ['m³/kg', 'cm³/g', 'ft³/lbm'],
      units: [
        U('m³/kg', '세제곱미터 매 킬로그램', 'cubic meter per kilogram', 'SI', 1),
        U('L/kg', '리터 매 킬로그램', 'liter per kilogram', 'MKS', 1e-3),
        U('cm³/g', '세제곱센티미터 매 그램', 'cubic centimeter per gram', 'CGS', 1e-3),
        U('mL/g', '밀리리터 매 그램', 'milliliter per gram', 'MKS', 1e-3),
        U('ft³/lbm', '세제곱피트 매 파운드', 'cubic foot per pound', 'FPS', C.FT3 / C.LB),
        U('in³/lbm', '세제곱인치 매 파운드', 'cubic inch per pound', 'FPS', C.IN3 / C.LB),
        U('gal (US)/lbm', '미국 갤런 매 파운드', 'US gallon per pound', 'FPS', C.GAL_US / C.LB)
      ]
    },
    {
      id: 'density', g: 'm', ko: '밀도', en: 'Density', al: ['density', '밀도'],
      defaults: ['kg/m³', 'g/cm³', 'kg/L', 'lbm/ft³'],
      units: [
        U('kg/m³', '킬로그램 매 세제곱미터', 'kilogram per cubic meter', 'SI', 1),
        U('g/cm³', '그램 매 세제곱센티미터', 'gram per cubic centimeter', 'CGS', 1000),
        U('kg/L', '킬로그램 매 리터', 'kilogram per liter', 'MKS', 1000),
        U('g/L', '그램 매 리터', 'gram per liter', 'MKS', 1),
        U('g/mL', '그램 매 밀리리터', 'gram per milliliter', 'MKS', 1000),
        U('lbm/ft³', '파운드 매 세제곱피트', 'pound per cubic foot', 'FPS', C.LB / C.FT3),
        U('lbm/in³', '파운드 매 세제곱인치', 'pound per cubic inch', 'FPS', C.LB / C.IN3),
        U('lbm/gal (US)', '파운드 매 미국갤런', 'pound per US gallon', 'FPS', C.LB / C.GAL_US),
        U('lbm/gal (UK)', '파운드 매 영국갤런', 'pound per imperial gallon', 'FPS', C.LB / C.GAL_UK)
      ]
    },
    {
      id: 'spheat', g: 'm', ko: '비열', en: 'Specific Heat', al: ['specific heat', '비열'],
      defaults: ['J/(kg·K)', 'kJ/(kg·K)', 'cal/(g·°C)', 'BTU/(lbm·°F)'],
      units: [
        U('J/(kg·K)', '줄 매 킬로그램켈빈', 'joule per kilogram kelvin', 'SI', 1),
        U('kJ/(kg·K)', '킬로줄 매 킬로그램켈빈', 'kilojoule per kilogram kelvin', 'SI', 1000),
        U('J/(g·°C)', '줄 매 그램섭씨', 'joule per gram celsius', 'SI', 1000),
        U('cal/(g·°C)', '칼로리 매 그램섭씨', 'calorie per gram celsius', 'CGS', 1000 * C.CAL_TH),
        U('kcal/(kg·°C)', '킬로칼로리 매 킬로그램섭씨', 'kilocalorie per kilogram celsius', 'MKS', 1000 * C.CAL_IT),
        U('BTU/(lbm·°F)', 'BTU 매 파운드화씨', 'BTU per pound fahrenheit', 'FPS', C.BTU_IT / C.LB * 1.8)
      ]
    },
    {
      id: 'acceleration', g: 'm', ko: '가속도', en: 'Acceleration', al: ['acceleration', '가속도'],
      defaults: ['m/s²', 'ft/s²', 'g'],
      units: [
        U('m/s²', '미터 매 제곱초', 'meter per second squared', 'SI', 1),
        U('ft/s²', '피트 매 제곱초', 'foot per second squared', 'FPS', C.FT),
        U('in/s²', '인치 매 제곱초', 'inch per second squared', 'FPS', C.IN),
        U('g', '표준중력', 'standard gravity', 'Common', C.G0, ['g-force', '중력']),
        U('Gal', '갈', 'gal (cm/s²)', 'CGS', 0.01)
      ]
    },
    {
      id: 'surftension', g: 'm', ko: '표면장력', en: 'Surface Tension', al: ['surface tension', '표면장력'],
      defaults: ['mN/m', 'N/m', 'dyn/cm', 'lbf/ft'],
      units: [
        U('N/m', '뉴턴 매 미터', 'newton per meter', 'SI', 1),
        U('mN/m', '밀리뉴턴 매 미터', 'millinewton per meter', 'SI', 0.001),
        U('dyn/cm', '다인 매 센티미터', 'dyne per centimeter', 'CGS', 0.001),
        U('erg/cm²', '에르그 매 제곱센티미터', 'erg per square centimeter', 'CGS', 0.001),
        U('lbf/ft', '파운드힘 매 피트', 'pound-force per foot', 'FPS', C.LBF / C.FT)
      ]
    },
    {
      id: 'specificgravity', g: 'm', ko: '비중', en: 'Specific Gravity', al: ['specific gravity', '비중', 'API', 'Baume'],
      defaults: ['SG', '°API', '°Bé'],
      units: [
        U('SG', '비중 (물 4 °C 기준)', 'specific gravity (water 4 °C)', 'SI', 1, ['specific gravity', '비중']),
        A('°API', 'API 비중', 'API gravity', 'Common',
          function (v) { return 141.5 / (v + 131.5); },
          function (sg) { return 141.5 / sg - 131.5; }, ['api']),
        A('°Bé', '보메 비중(중액용)', 'Baumé (heavy, SG > 1)', 'Common',
          function (v) { return 145 / (145 - v); },
          function (sg) { return 145 - 145 / sg; }, ['be', 'baumé']),
        A('°Bé (light)', '보메 비중(경액용)', 'Baumé (light, SG < 1)', 'Common',
          function (v) { return 140 / (130 + v); },
          function (sg) { return 140 / sg - 130; }, ['be light']),
        A('°Tw', '트와들 비중', 'Twaddell', 'Common',
          function (v) { return 1 + v / 200; },
          function (sg) { return (sg - 1) * 200; }, ['twaddell'])
      ]
    },
    {
      id: 'torque', g: 'm', ko: '토크', en: 'Torque', al: ['torque', '토크', '회전력'],
      defaults: ['N·m', 'kgf·m', 'lbf·ft', 'lbf·in'],
      units: [
        U('N·m', '뉴턴미터', 'newton meter', 'SI', 1),
        U('kN·m', '킬로뉴턴미터', 'kilonewton meter', 'SI', 1000),
        U('kgf·m', '킬로그램힘미터', 'kilogram-force meter', 'MKS', C.G0),
        U('kgf·cm', '킬로그램힘센티미터', 'kilogram-force centimeter', 'MKS', C.G0 / 100),
        U('lbf·ft', '파운드힘피트', 'pound-force foot', 'FPS', C.LBF_FT),
        U('lbf·in', '파운드힘인치', 'pound-force inch', 'FPS', C.LBF_FT / 12),
        U('ozf·in', '온스힘인치', 'ounce-force inch', 'FPS', C.LBF_FT / 192),
        U('dyn·cm', '다인센티미터', 'dyne centimeter', 'CGS', 1e-7)
      ]
    },
    {
      id: 'frequency', g: 'm', ko: '주파수', en: 'Frequency', al: ['frequency', '주파수', '회전수'],
      defaults: ['Hz', 'kHz', 'MHz', 'rpm'],
      units: [
        U('Hz', '헤르츠', 'hertz', 'SI', 1),
        U('kHz', '킬로헤르츠', 'kilohertz', 'SI', 1000),
        U('MHz', '메가헤르츠', 'megahertz', 'SI', 1e6),
        U('GHz', '기가헤르츠', 'gigahertz', 'SI', 1e9),
        U('rpm', '분당 회전수', 'revolutions per minute', 'Common', 1 / 60, ['r/min']),
        U('rad/s', '라디안 매 초', 'radian per second', 'SI', 1 / (2 * C.PI))
      ]
    },

    /* ================= group c — mechanical / chemical engineering ================= */
    {
      id: 'massflow', g: 'c', ko: '질량유량', en: 'Mass Flow', al: ['mass flow', '질량유량'],
      defaults: ['kg/h', 'kg/s', 't/h', 'lbm/h'],
      units: [
        U('kg/s', '킬로그램 매 초', 'kilogram per second', 'SI', 1),
        U('kg/min', '킬로그램 매 분', 'kilogram per minute', 'MKS', 1 / 60),
        U('kg/h', '킬로그램 매 시', 'kilogram per hour', 'MKS', 1 / 3600),
        U('g/s', '그램 매 초', 'gram per second', 'CGS', 0.001),
        U('t/h', '톤 매 시', 'metric ton per hour', 'MKS', 1000 / 3600, ['ton/h', 'ton/hr']),
        U('lbm/s', '파운드 매 초', 'pound per second', 'FPS', C.LB),
        U('lbm/min', '파운드 매 분', 'pound per minute', 'FPS', C.LB / 60),
        U('lbm/h', '파운드 매 시', 'pound per hour', 'FPS', C.LB / 3600, ['lb/hr']),
        U('ton(US)/h', '숏톤 매 시', 'short ton per hour', 'FPS', C.TON_US / 3600, ['ton(US)/hr']),
        U('ton(UK)/h', '롱톤 매 시', 'long ton per hour', 'FPS', C.TON_UK / 3600, ['ton(UK)/hr'])
      ]
    },
    {
      id: 'enthalpy', g: 'c', ko: '엔탈피', en: 'Enthalpy (per mass)', al: ['enthalpy', '엔탈피', '열량', 'kcal/kg'],
      defaults: ['kJ/kg', 'kcal/kg', 'BTU/lbm', 'cal/g'],
      units: [
        U('J/kg', '줄 매 킬로그램', 'joule per kilogram', 'SI', 1),
        U('kJ/kg', '킬로줄 매 킬로그램', 'kilojoule per kilogram', 'SI', 1000),
        U('MJ/kg', '메가줄 매 킬로그램', 'megajoule per kilogram', 'SI', 1e6),
        U('cal/g', '칼로리 매 그램', 'calorie per gram', 'CGS', C.CAL_TH / 1e-3),
        U('kcal/kg', '킬로칼로리 매 킬로그램', 'kilocalorie per kilogram', 'MKS', 1000 * C.CAL_IT),
        U('BTU/lbm', 'BTU 매 파운드', 'BTU per pound', 'FPS', C.BTU_IT / C.LB, ['btu/lb']),
        U('ft·lbf/lbm', '피트파운드힘 매 파운드', 'foot-pound per pound', 'FPS', C.LBF_FT / C.LB),
        U('Wh/kg', '와트시 매 킬로그램', 'watt-hour per kilogram', 'MKS', 3600),
        U('kWh/kg', '킬로와트시 매 킬로그램', 'kilowatt-hour per kilogram', 'MKS', 3.6e6)
      ]
    },
    {
      id: 'entropy', g: 'c', ko: '엔트로피', en: 'Entropy (per mass)', al: ['entropy', '엔트로피'],
      defaults: ['kJ/(kg·K)', 'J/(kg·K)', 'kcal/(kg·K)', 'BTU/(lbm·°R)'],
      units: [
        U('J/(kg·K)', '줄 매 킬로그램켈빈', 'joule per kilogram kelvin', 'SI', 1),
        U('kJ/(kg·K)', '킬로줄 매 킬로그램켈빈', 'kilojoule per kilogram kelvin', 'SI', 1000),
        U('cal/(g·K)', '칼로리 매 그램켈빈', 'calorie per gram kelvin', 'CGS', 1000 * C.CAL_TH),
        U('kcal/(kg·K)', '킬로칼로리 매 킬로그램켈빈', 'kilocalorie per kilogram kelvin', 'MKS', 1000 * C.CAL_IT),
        U('BTU/(lbm·°R)', 'BTU 매 파운드랭킨', 'BTU per pound rankine', 'FPS', C.BTU_IT / C.LB * 1.8),
        U('ft·lbf/(lbm·°R)', '피트파운드힘 매 파운드랭킨', 'foot-pound per pound rankine', 'FPS', C.LBF_FT / C.LB * 1.8)
      ]
    },
    {
      id: 'diffusivity', g: 'c', ko: '확산계수', en: 'Diffusion Coefficient', al: ['diffusivity', '확산계수', '확산도'],
      defaults: ['m²/s', 'cm²/s', 'ft²/h'],
      units: [
        U('m²/s', '제곱미터 매 초', 'square meter per second', 'SI', 1),
        U('cm²/s', '제곱센티미터 매 초', 'square centimeter per second', 'CGS', 1e-4),
        U('mm²/s', '제곱밀리미터 매 초', 'square millimeter per second', 'SI', 1e-6),
        U('in²/s', '제곱인치 매 초', 'square inch per second', 'FPS', C.IN * C.IN),
        U('ft²/s', '제곱피트 매 초', 'square foot per second', 'FPS', C.FT * C.FT),
        U('ft²/h', '제곱피트 매 시', 'square foot per hour', 'FPS', C.FT * C.FT / 3600)
      ]
    },
    {
      id: 'dynvisc', g: 'c', ko: '점성계수', en: 'Dynamic Viscosity', al: ['viscosity', '점도', '점성계수', '절대점도'],
      defaults: ['mPa·s', 'Pa·s', 'cP', 'lbm/(ft·h)'],
      units: [
        U('Pa·s', '파스칼초', 'pascal second', 'SI', 1),
        U('mPa·s', '밀리파스칼초', 'millipascal second', 'SI', 0.001),
        U('µPa·s', '마이크로파스칼초', 'micropascal second', 'SI', 1e-6),
        U('P', '푸아즈', 'poise', 'CGS', 0.1),
        U('cP', '센티푸아즈', 'centipoise', 'CGS', 0.001),
        U('kgf·s/m²', '제곱미터당 킬로그램힘초', 'kilogram-force second per square meter', 'MKS', C.G0),
        U('lbm/(ft·s)', '파운드 매 피트초', 'pound per foot second', 'FPS', C.LB / C.FT),
        U('lbm/(ft·h)', '파운드 매 피트시', 'pound per foot hour', 'FPS', C.LB / C.FT / 3600),
        U('lbf·s/ft²', '제곱피트당 파운드힘초', 'pound-force second per square foot', 'FPS', C.LBF / (C.FT * C.FT))
      ]
    },
    {
      id: 'kinvisc', g: 'c', ko: '동점성계수', en: 'Kinematic Viscosity', al: ['kinematic', '동점도', '동점성계수'],
      defaults: ['mm²/s', 'm²/s', 'cm²/s', 'ft²/s'],
      units: [
        U('m²/s', '제곱미터 매 초', 'square meter per second', 'SI', 1),
        U('mm²/s', '제곱밀리미터 매 초', 'square millimeter per second', 'SI', 1e-6, ['cSt', 'cst']),
        U('cm²/s', '제곱센티미터 매 초', 'square centimeter per second', 'CGS', 1e-4, ['St', 'stokes']),
        U('ft²/s', '제곱피트 매 초', 'square foot per second', 'FPS', C.FT * C.FT),
        U('ft²/h', '제곱피트 매 시', 'square foot per hour', 'FPS', C.FT * C.FT / 3600),
        U('in²/s', '제곱인치 매 초', 'square inch per second', 'FPS', C.IN * C.IN)
      ]
    },
    {
      id: 'thermcond', g: 'c', ko: '열전도율', en: 'Thermal Conductivity', al: ['conductivity', '열전도', '열전도율', 'k값'],
      defaults: ['W/(m·K)', 'kcal/(h·m·°C)', 'BTU/(h·ft·°F)', 'cal/(s·cm·°C)'],
      units: [
        U('W/(m·K)', '와트 매 미터켈빈', 'watt per meter kelvin', 'SI', 1),
        U('mW/(m·K)', '밀리와트 매 미터켈빈', 'milliwatt per meter kelvin', 'SI', 0.001),
        U('W/(cm·°C)', '와트 매 센티미터섭씨', 'watt per centimeter celsius', 'CGS', 100),
        U('cal/(s·cm·°C)', '칼로리 매 초센티미터섭씨', 'calorie per second centimeter celsius', 'CGS', C.CAL_TH / 0.01),
        U('kcal/(h·m·°C)', '킬로칼로리 매 시미터섭씨', 'kilocalorie per hour meter celsius', 'MKS', 1000 * C.CAL_IT / 3600),
        U('BTU/(h·ft·°F)', 'BTU 매 시피트화씨', 'BTU per hour foot fahrenheit', 'FPS', C.BTU_IT / 3600 / C.FT * 1.8),
        U('BTU·in/(h·ft²·°F)', 'BTU인치 매 시제곱피트화씨', 'BTU inch per hour square foot fahrenheit', 'FPS', C.BTU_IT / 3600 / (C.FT * C.FT) * 1.8 * C.IN)
      ]
    },
    {
      id: 'permeance', g: 'c', ko: '투과율', en: 'Permeation Rate', al: ['permeance', '투과율', '투과도', '수증기투과'],
      defaults: ['g/(m²·day)', 'g/(m²·h)', 'kg/(m²·h)', 'lb/(ft²·h)'],
      units: [
        U('kg/(m²·s)', '킬로그램 매 제곱미터초', 'kilogram per square meter second', 'SI', 1),
        U('g/(m²·s)', '그램 매 제곱미터초', 'gram per square meter second', 'CGS', 1e-3),
        U('kg/(m²·h)', '킬로그램 매 제곱미터시', 'kilogram per square meter hour', 'MKS', 1 / 3600),
        U('g/(m²·h)', '그램 매 제곱미터시', 'gram per square meter hour', 'MKS', 1e-3 / 3600),
        U('g/(m²·day)', '그램 매 제곱미터일', 'gram per square meter day', 'MKS', 1e-3 / 86400),
        U('lb/(ft²·h)', '파운드 매 제곱피트시', 'pound per square foot hour', 'FPS', C.LB / (C.FT * C.FT) / 3600),
        U('oz/(yd²·day)', '온스 매 제곱야드일', 'ounce per square yard day', 'FPS', (C.LB / 16) / (C.YD * C.YD) / 86400)
      ]
    },
    {
      id: 'heatflux', g: 'c', ko: '열유속', en: 'Heat Flux', al: ['heat flux', '열유속', '열선속'],
      defaults: ['W/m²', 'kcal/(h·m²)', 'BTU/(h·ft²)'],
      units: [
        U('W/m²', '와트 매 제곱미터', 'watt per square meter', 'SI', 1),
        U('kW/m²', '킬로와트 매 제곱미터', 'kilowatt per square meter', 'SI', 1000),
        U('MW/m²', '메가와트 매 제곱미터', 'megawatt per square meter', 'SI', 1e6),
        U('W/cm²', '와트 매 제곱센티미터', 'watt per square centimeter', 'CGS', 1e4),
        U('cal/(s·cm²)', '칼로리 매 초제곱센티미터', 'calorie per second square centimeter', 'CGS', C.CAL_TH * 1e4),
        U('kcal/(h·m²)', '킬로칼로리 매 시제곱미터', 'kilocalorie per hour square meter', 'MKS', 1000 * C.CAL_IT / 3600),
        U('BTU/(h·ft²)', 'BTU 매 시제곱피트', 'BTU per hour square foot', 'FPS', C.BTU_IT / 3600 / (C.FT * C.FT))
      ]
    },
    {
      id: 'thermalres', g: 'c', ko: '열저항', en: 'Thermal Resistance', al: ['thermal resistance', '열저항'],
      defaults: ['K/W', '°C/W', 'K/kW', 'h·°F/BTU'],
      units: [
        U('K/W', '켈빈 매 와트', 'kelvin per watt', 'SI', 1),
        U('K/kW', '켈빈 매 킬로와트', 'kelvin per kilowatt', 'SI', 1e-3),
        U('°C/W', '섭씨 매 와트', 'celsius per watt', 'SI', 1),
        U('h·°F/BTU', '시화씨 매 BTU', 'hour-fahrenheit per BTU', 'FPS', 3600 * 5 / 9 / C.BTU_IT),
        U('h·K/kcal', '시켈빈 매 킬로칼로리', 'hour-kelvin per kilocalorie', 'MKS', 3600 / (1000 * C.CAL_IT))
      ]
    },
    {
      id: 'thermalresistivity', g: 'c', ko: '열저항율', en: 'Thermal Resistivity', al: ['thermal resistivity', '열저항율'],
      defaults: ['m·K/W', 'cm·K/W', 'ft·h·°F/BTU'],
      units: [
        U('m·K/W', '미터켈빈 매 와트', 'meter kelvin per watt', 'SI', 1),
        U('cm·K/W', '센티미터켈빈 매 와트', 'centimeter kelvin per watt', 'CGS', 0.01),
        U('m·h·°C/kcal', '미터시섭씨 매 킬로칼로리', 'meter hour celsius per kilocalorie', 'MKS', 3600 / (1000 * C.CAL_IT)),
        U('ft·h·°F/BTU', '피트시화씨 매 BTU', 'foot hour fahrenheit per BTU', 'FPS', C.FT * 3600 * 5 / 9 / C.BTU_IT),
        U('in·h·°F/BTU', '인치시화씨 매 BTU', 'inch hour fahrenheit per BTU', 'FPS', C.IN * 3600 * 5 / 9 / C.BTU_IT)
      ]
    },
    {
      id: 'heatgen', g: 'c', ko: '열발생율', en: 'Volumetric Heat Rate', al: ['heat generation', '열발생율', '발열량'],
      defaults: ['W/m³', 'kW/m³', 'cal/(s·cm³)', 'BTU/(h·ft³)'],
      units: [
        U('W/m³', '와트 매 세제곱미터', 'watt per cubic meter', 'SI', 1),
        U('kW/m³', '킬로와트 매 세제곱미터', 'kilowatt per cubic meter', 'SI', 1000),
        U('MW/m³', '메가와트 매 세제곱미터', 'megawatt per cubic meter', 'SI', 1e6),
        U('W/L', '와트 매 리터', 'watt per liter', 'MKS', 1000),
        U('cal/(s·cm³)', '칼로리 매 초세제곱센티미터', 'calorie per second cubic centimeter', 'CGS', C.CAL_TH * 1e6),
        U('kcal/(h·m³)', '킬로칼로리 매 시세제곱미터', 'kilocalorie per hour cubic meter', 'MKS', 1000 * C.CAL_IT / 3600),
        U('BTU/(h·ft³)', 'BTU 매 시세제곱피트', 'BTU per hour cubic foot', 'FPS', C.BTU_IT / 3600 / C.FT3)
      ]
    },
    {
      id: 'heatcapacity', g: 'c', ko: '열용량', en: 'Heat Capacity', al: ['heat capacity', '열용량'],
      defaults: ['J/K', 'kJ/K', 'cal/K', 'BTU/°F'],
      units: [
        U('J/K', '줄 매 켈빈', 'joule per kelvin', 'SI', 1),
        U('kJ/K', '킬로줄 매 켈빈', 'kilojoule per kelvin', 'SI', 1000),
        U('cal/K', '칼로리 매 켈빈', 'calorie per kelvin', 'CGS', C.CAL_TH),
        U('kcal/K', '킬로칼로리 매 켈빈', 'kilocalorie per kelvin', 'MKS', 1000 * C.CAL_IT),
        U('BTU/°F', 'BTU 매 화씨', 'BTU per fahrenheit', 'FPS', C.BTU_IT / (5 / 9)),
        U('BTU/°R', 'BTU 매 랭킨', 'BTU per rankine', 'FPS', C.BTU_IT / (5 / 9))
      ]
    },
    {
      id: 'htc', g: 'c', ko: '열전달계수', en: 'Heat Transfer Coeff.', al: ['heat transfer', '열전달', '열전달계수', 'U값'],
      defaults: ['W/(m²·K)', 'BTU/(h·ft²·°F)', 'kcal/(h·m²·°C)'],
      units: [
        U('W/(m²·K)', '와트 매 제곱미터켈빈', 'watt per square meter kelvin', 'SI', 1),
        U('kW/(m²·K)', '킬로와트 매 제곱미터켈빈', 'kilowatt per square meter kelvin', 'SI', 1000),
        U('cal/(s·cm²·°C)', '칼로리 매 초제곱센티미터섭씨', 'calorie per second square centimeter celsius', 'CGS', C.CAL_TH / 1e-4),
        U('kcal/(h·m²·°C)', '킬로칼로리 매 시제곱미터섭씨', 'kilocalorie per hour square meter celsius', 'MKS', 1000 * C.CAL_IT / 3600),
        U('BTU/(h·ft²·°F)', 'BTU 매 시제곱피트화씨', 'BTU per hour square foot fahrenheit', 'FPS', C.BTU_IT / 3600 / (C.FT * C.FT) * 1.8),
        U('BTU/(h·ft²·°R)', 'BTU 매 시제곱피트랭킨', 'BTU per hour square foot rankine', 'FPS', C.BTU_IT / 3600 / (C.FT * C.FT) * 1.8)
      ]
    },
    {
      id: 'heatdensity', g: 'c', ko: '열밀도', en: 'Heat Density', al: ['heat density', '열밀도', '에너지밀도'],
      defaults: ['MJ/m³', 'J/m³', 'kcal/m³', 'BTU/ft³'],
      units: [
        U('J/m³', '줄 매 세제곱미터', 'joule per cubic meter', 'SI', 1),
        U('kJ/m³', '킬로줄 매 세제곱미터', 'kilojoule per cubic meter', 'SI', 1000),
        U('MJ/m³', '메가줄 매 세제곱미터', 'megajoule per cubic meter', 'SI', 1e6),
        U('J/L', '줄 매 리터', 'joule per liter', 'MKS', 1000),
        U('kWh/m³', '킬로와트시 매 세제곱미터', 'kilowatt-hour per cubic meter', 'MKS', 3.6e6),
        U('cal/cm³', '칼로리 매 세제곱센티미터', 'calorie per cubic centimeter', 'CGS', C.CAL_TH * 1e6),
        U('kcal/m³', '킬로칼로리 매 세제곱미터', 'kilocalorie per cubic meter', 'MKS', 1000 * C.CAL_IT),
        U('BTU/ft³', 'BTU 매 세제곱피트', 'BTU per cubic foot', 'FPS', C.BTU_IT / C.FT3)
      ]
    },
    {
      id: 'heatshield', g: 'c', ko: '열차폐', en: 'Thermal Shielding (R-value)', al: ['heat shield', '열차폐', '단열', 'R-value'],
      defaults: ['m²·K/W', 'ft²·h·°F/BTU'],
      units: [
        U('m²·K/W', '제곱미터켈빈 매 와트 (RSI)', 'square meter kelvin per watt (RSI)', 'SI', 1),
        U('m²·h·°C/kcal', '제곱미터시섭씨 매 킬로칼로리', 'square meter hour celsius per kilocalorie', 'MKS', 3600 / (1000 * C.CAL_IT)),
        U('ft²·h·°F/BTU', '제곱피트시화씨 매 BTU (R-value)', 'square foot hour fahrenheit per BTU', 'FPS', C.FT * C.FT * 3600 * 5 / 9 / C.BTU_IT, ['R-value']),
        U('in²·h·°F/BTU', '제곱인치시화씨 매 BTU', 'square inch hour fahrenheit per BTU', 'FPS', C.IN * C.IN * 3600 * 5 / 9 / C.BTU_IT),
        U('cm²·s·°C/cal', '제곱센티미터초섭씨 매 칼로리', 'square centimeter second celsius per calorie', 'CGS', 1e-4 / C.CAL_TH)
      ]
    },
    {
      id: 'molflow', g: 'c', ko: '몰유량', en: 'Molar Flow', al: ['molar flow', '몰유량', 'kmol/h'],
      defaults: ['kmol/h', 'mol/s', 'mol/h', 'lbmol/h'],
      units: [
        U('mol/s', '몰 매 초', 'mole per second', 'SI', 1),
        U('mol/min', '몰 매 분', 'mole per minute', 'MKS', 1 / 60),
        U('mol/h', '몰 매 시', 'mole per hour', 'MKS', 1 / 3600),
        U('mmol/s', '밀리몰 매 초', 'millimole per second', 'SI', 1e-3),
        U('kmol/s', '킬로몰 매 초', 'kilomole per second', 'SI', 1000),
        U('kmol/h', '킬로몰 매 시', 'kilomole per hour', 'MKS', 1000 / 3600),
        U('lbmol/s', '파운드몰 매 초', 'pound-mole per second', 'FPS', C.LBMOL),
        U('lbmol/h', '파운드몰 매 시', 'pound-mole per hour', 'FPS', C.LBMOL / 3600)
      ]
    },
    {
      id: 'molarmass', g: 'c', ko: '몰질량', en: 'Molar Mass', al: ['molar mass', '몰질량', '분자량'],
      defaults: ['kg/kmol', 'g/mol', 'lb/lbmol'],
      units: [
        U('kg/kmol', '킬로그램 매 킬로몰', 'kilogram per kilomole', 'SI', 1),
        U('g/mol', '그램 매 몰', 'gram per mole', 'SI', 1),
        U('kg/mol', '킬로그램 매 몰', 'kilogram per mole', 'SI', 1000),
        U('g/kmol', '그램 매 킬로몰', 'gram per kilomole', 'SI', 1e-3),
        /* 1 lb/lbmol = 0.45359237 kg / 453.59237 mol = 1 g/mol = 1 kg/kmol exactly */
        U('lb/lbmol', '파운드 매 파운드몰', 'pound per pound-mole', 'FPS', 1)
      ]
    },
    {
      id: 'concentration', g: 'c', ko: '몰농도', en: 'Molar Concentration', al: ['concentration', '농도', '몰농도', 'molarity'],
      defaults: ['mol/L', 'mmol/L', 'µmol/L', 'mol/m³'],
      units: [
        U('mol/m³', '몰 매 세제곱미터', 'mole per cubic meter', 'SI', 1),
        U('mol/L', '몰 매 리터 (M)', 'mole per liter (M)', 'MKS', 1000, ['M', 'molar']),
        U('mmol/L', '밀리몰 매 리터 (mM)', 'millimole per liter (mM)', 'MKS', 1, ['mM']),
        U('µmol/L', '마이크로몰 매 리터 (µM)', 'micromole per liter (µM)', 'MKS', 0.001, ['uM']),
        U('kmol/m³', '킬로몰 매 세제곱미터', 'kilomole per cubic meter', 'SI', 1000)
      ]
    },

    /* ================= group r — radiation ================= */
    {
      id: 'activity', g: 'r', ko: '방사능', en: 'Radioactivity', al: ['radioactivity', '방사능', 'becquerel', 'curie'],
      defaults: ['Bq', 'kBq', 'MBq', 'µCi'],
      units: [
        U('Bq', '베크렐', 'becquerel', 'SI', 1, ['dps']),
        U('kBq', '킬로베크렐', 'kilobecquerel', 'SI', 1e3),
        U('MBq', '메가베크렐', 'megabecquerel', 'SI', 1e6),
        U('GBq', '기가베크렐', 'gigabecquerel', 'SI', 1e9),
        U('TBq', '테라베크렐', 'terabecquerel', 'SI', 1e12),
        U('dpm', '분당 붕괴', 'disintegrations per minute', 'Common', 1 / 60),
        U('Ci', '퀴리', 'curie', 'Common', C.CI, ['curie']),
        U('mCi', '밀리퀴리', 'millicurie', 'Common', C.CI / 1e3),
        U('µCi', '마이크로퀴리', 'microcurie', 'Common', C.CI / 1e6, ['uCi'])
      ]
    },
    {
      id: 'exposure', g: 'r', ko: '조사선량', en: 'Exposure', al: ['exposure', '조사선량', 'roentgen'],
      defaults: ['C/kg', 'mR', 'R'],
      units: [
        U('C/kg', '쿨롱 매 킬로그램', 'coulomb per kilogram', 'SI', 1),
        U('mC/kg', '밀리쿨롱 매 킬로그램', 'millicoulomb per kilogram', 'SI', 1e-3),
        U('µC/kg', '마이크로쿨롱 매 킬로그램', 'microcoulomb per kilogram', 'SI', 1e-6, ['uC/kg']),
        U('R', '뢴트겐', 'roentgen', 'Common', C.ROENTGEN, ['roentgen']),
        U('mR', '밀리뢴트겐', 'milliroentgen', 'Common', C.ROENTGEN / 1e3),
        U('µR', '마이크로뢴트겐', 'microroentgen', 'Common', C.ROENTGEN / 1e6, ['uR'])
      ]
    },
    {
      id: 'equivdose', g: 'r', ko: '등가선량', en: 'Equivalent Dose', al: ['equivalent dose', '등가선량', 'sievert'],
      defaults: ['Sv', 'mSv', 'µSv', 'mrem'],
      units: [
        U('Sv', '시버트', 'sievert', 'SI', 1, ['sievert']),
        U('mSv', '밀리시버트', 'millisievert', 'SI', 1e-3),
        U('µSv', '마이크로시버트', 'microsievert', 'SI', 1e-6, ['uSv']),
        U('rem', '렘', 'rem', 'Common', 0.01),
        U('mrem', '밀리렘', 'millirem', 'Common', 1e-5)
      ]
    },
    {
      id: 'absdose', g: 'r', ko: '흡수선량', en: 'Absorbed Dose', al: ['absorbed dose', '흡수선량', 'gray'],
      defaults: ['Gy', 'mGy', 'rad', 'mrad'],
      units: [
        U('Gy', '그레이', 'gray', 'SI', 1, ['gray']),
        U('mGy', '밀리그레이', 'milligray', 'SI', 1e-3),
        U('µGy', '마이크로그레이', 'microgray', 'SI', 1e-6, ['uGy']),
        U('rad', '래드', 'rad', 'Common', 0.01),
        U('mrad', '밀리래드', 'millirad', 'Common', 1e-5),
        U('krad', '킬로래드', 'kilorad', 'Common', 10)
      ]
    },
    {
      id: 'surfcontam', g: 'r', ko: '표면오염도', en: 'Surface Contamination', al: ['surface contamination', '표면오염도', '오염도'],
      defaults: ['Bq/cm²', 'Bq/m²', 'dpm/cm²', 'dpm/100cm²'],
      units: [
        U('Bq/m²', '베크렐 매 제곱미터', 'becquerel per square meter', 'SI', 1),
        U('Bq/cm²', '베크렐 매 제곱센티미터', 'becquerel per square centimeter', 'SI', 1e4),
        U('kBq/m²', '킬로베크렐 매 제곱미터', 'kilobecquerel per square meter', 'SI', 1e3),
        U('MBq/m²', '메가베크렐 매 제곱미터', 'megabecquerel per square meter', 'SI', 1e6),
        U('dpm/cm²', '분당붕괴 매 제곱센티미터', 'disintegrations per minute per square centimeter', 'Common', 1e4 / 60),
        U('dpm/100cm²', '분당붕괴 매 100제곱센티미터', 'disintegrations per minute per 100 square centimeters', 'Common', 100 / 60)
      ]
    },
    {
      id: 'aircontam', g: 'r', ko: '공기오염도', en: 'Air Contamination', al: ['air contamination', '공기오염도', '공기중 방사능'],
      defaults: ['Bq/m³', 'Bq/L', 'pCi/L'],
      units: [
        U('Bq/m³', '베크렐 매 세제곱미터', 'becquerel per cubic meter', 'SI', 1),
        U('kBq/m³', '킬로베크렐 매 세제곱미터', 'kilobecquerel per cubic meter', 'SI', 1e3),
        U('MBq/m³', '메가베크렐 매 세제곱미터', 'megabecquerel per cubic meter', 'SI', 1e6),
        U('Bq/L', '베크렐 매 리터', 'becquerel per liter', 'MKS', 1000),
        U('pCi/L', '피코퀴리 매 리터', 'picocurie per liter', 'Common', C.CI * 1e-12 * 1000),
        U('pCi/m³', '피코퀴리 매 세제곱미터', 'picocurie per cubic meter', 'Common', C.CI * 1e-12)
      ]
    },
    {
      id: 'radioconc', g: 'r', ko: '방사능농도', en: 'Activity Concentration', al: ['activity concentration', '방사능농도', '방사능 비'],
      defaults: ['Bq/kg', 'Bq/g', 'kBq/kg', 'pCi/g'],
      units: [
        U('Bq/kg', '베크렐 매 킬로그램', 'becquerel per kilogram', 'SI', 1),
        U('Bq/g', '베크렐 매 그램', 'becquerel per gram', 'SI', 1000),
        U('kBq/kg', '킬로베크렐 매 킬로그램', 'kilobecquerel per kilogram', 'SI', 1000),
        U('MBq/kg', '메가베크렐 매 킬로그램', 'megabecquerel per kilogram', 'SI', 1e6),
        U('pCi/g', '피코퀴리 매 그램', 'picocurie per gram', 'Common', C.CI * 1e-12 * 1000),
        U('nCi/g', '나노퀴리 매 그램', 'nanocurie per gram', 'Common', C.CI * 1e-9 * 1000)
      ]
    }
  ];

  /* base unit of each category: the SI coherent unit */
  var BY_ID = {};
  CATS.forEach(function (c) {
    BY_ID[c.id] = c;
    var baseSeen = false;
    c.units.forEach(function (u, i) {
      u.cat = c.id;
      u.idx = i;
      u.base = false;
      if (!u.toB && u.f === 1 && !baseSeen) { u.base = true; baseSeen = true; }
    });
    if (c.id === 'temperature') {
      c.units.forEach(function (u) { u.base = (u.sym === 'K'); });
    }
    c.base = c.units.filter(function (u) { return u.base; })[0];
    c.unitBySym = {};
    c.units.forEach(function (u) { c.unitBySym[u.sym] = u; });
  });

  function cat(id) { return BY_ID[id] || null; }
  function unit(catId, sym) {
    var c = BY_ID[catId];
    if (!c) return null;
    return c.unitBySym[sym] || null;
  }

  function toBase(catId, sym, v) {
    var u = unit(catId, sym);
    if (!u) return NaN;
    return u.toB ? u.toB(v) : v * u.f;
  }
  function fromBase(catId, sym, v) {
    var u = unit(catId, sym);
    if (!u) return NaN;
    return u.fromB ? u.fromB(v) : v / u.f;
  }
  function convert(catId, from, to, v) {
    return fromBase(catId, to, toBase(catId, from, v));
  }

  /* ---------- number formatting ---------- */
  function trimNum(s) {
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  function format(v, sig) {
    if (v === null || v === undefined || v === '' || typeof v !== 'number') return '';
    if (isNaN(v)) return '';
    if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (v === 0) return '0';
    var p = (sig === 'auto' || !sig) ? 8 : Number(sig);
    if (!(p >= 1 && p <= 15)) p = 8;
    var a = Math.abs(v);
    if (a >= 1e10 || a < 1e-5) {
      var e = v.toExponential(Math.max(0, p - 1));
      var parts = e.split('e');
      var mant = trimNum(parts[0]);
      var exp = Number(parts[1]);
      return mant + 'e' + (exp >= 0 ? '+' : '-') + Math.abs(exp);
    }
    var decimals = p - 1 - Math.floor(Math.log10(a));
    if (decimals < 0) {
      var pow = Math.pow(10, -decimals);
      return trimNum((Math.round(v / pow) * pow).toFixed(0));
    }
    if (decimals > 14) decimals = 14;
    return trimNum(v.toFixed(decimals));
  }

  /* engineering exponential notation in the classic converter style: 5.4794E+002 */
  function formatExp(v, sig) {
    if (v === null || v === undefined || typeof v !== 'number' || !isFinite(v) || v === 0) return '';
    var p = 5;
    if (sig && sig !== 'auto') p = Math.min(6, Math.max(3, Number(sig)));
    var e = v.toExponential(p - 1);
    var parts = e.split('e');
    var mant = trimNum(parts[0]);
    var exp = Number(parts[1]);
    var digits = String(Math.abs(exp));
    while (digits.length < 3) digits = '0' + digits;
    return mant + 'E' + (exp < 0 ? '-' : '+') + digits;
  }

  /* ---------- multi-value input parsing ---------- */
  var NUM_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
  function parseNumber(tok) {
    var t = String(tok).trim().replace(/,/g, '').replace(/\s+/g, '');
    if (!t) return NaN;
    if (!NUM_RE.test(t)) return NaN;
    return Number(t);
  }
  function parseList(text) {
    var raw = String(text || '').split(/[\s,;，、]+/);
    var nums = [], invalid = [];
    for (var i = 0; i < raw.length; i++) {
      var t = raw[i].trim();
      if (!t) continue;
      var n = parseNumber(t);
      if (isNaN(n)) invalid.push(t);
      else nums.push(n);
    }
    return { nums: nums, invalid: invalid };
  }

  /* ---------- saturated steam (IAPWS-IF97 region 4) ----------
   * T in K  (273.15 … 647.096)   → psat in MPa
   * p in MPa (0.000611213 … 22.064) → Tsat in K
   * Relative accuracy of the fitted equations is below 1e-8, well inside the six
   * digits shown. Out-of-range input returns NaN so the UI can say so.
   */
  var IF97 = [0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2,
    0.12020824702470e5, -0.32325550322333e7, 0.14915108613530e2,
    -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849, 0.65017534844798e3];
  var STEAM = { tMin: 273.15, tMax: 647.096, pMin: 611.0, pMax: 22.064e6, tCrit: 647.096 };

  function psatMPa(T) {
    if (!isFinite(T) || T < STEAM.tMin || T > STEAM.tMax) return NaN;
    var n = IF97;
    var th = T + n[8] / (T - n[9]);
    var Aa = th * th + n[0] * th + n[1];
    var Bb = n[2] * th * th + n[3] * th + n[4];
    var Cc = n[5] * th * th + n[6] * th + n[7];
    var disc = Bb * Bb - 4 * Aa * Cc;
    if (disc < 0) return NaN;
    var x = 2 * Cc / (-Bb + Math.sqrt(disc));
    return Math.pow(x, 4);
  }
  function tsatMPa(p) {
    if (!isFinite(p) || p <= 0 || p < STEAM.pMin / 1e6 || p > STEAM.pMax / 1e6) return NaN;
    var n = IF97;
    var b = Math.pow(p, 0.25);
    var E = b * b + n[2] * b + n[5];
    var F = n[0] * b * b + n[3] * b + n[6];
    var G = n[1] * b * b + n[4] * b + n[7];
    var disc = F * F - 4 * E * G;
    if (disc < 0) return NaN;
    var D = 2 * G / (-F - Math.sqrt(disc));
    var q = n[9] + D;
    return (q - Math.sqrt(q * q - 4 * (n[8] + n[9] * D))) / 2;
  }
  function psat(TK) { var m = psatMPa(TK); return isNaN(m) ? NaN : m * 1e6; }  // Pa
  function tsat(Pa) { var m = tsatMPa(Pa / 1e6); return isNaN(m) ? NaN : m; }  // K

  /* ---------- search ---------- */
  function has(hay, needle) { return !!hay && String(hay).toLowerCase().indexOf(needle) >= 0; }
  function search(q) {
    var s = String(q || '').trim().toLowerCase();
    if (!s) return { cats: [], units: [] };
    var cats = [], units = [];
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      var catHit = has(c.ko, s) || has(c.en, s) || has(c.id, s) ||
        (c.al || []).some(function (a) { return has(a, s); });
      if (catHit) cats.push(c);
      for (var j = 0; j < c.units.length; j++) {
        var u = c.units[j];
        var hit = has(u.sym, s) || has(u.ko, s) || has(u.en, s) ||
          (u.al || []).some(function (a) { return has(a, s); });
        if (hit) units.push({ cat: c, unit: u });
      }
    }
    return { cats: cats, units: units };
  }

  /* what each badge means — shown as a tooltip and in the help dialog */
  var SYS_INFO = {
    SI: { ko: '국제단위계', en: 'International System', note: 'm · kg · s · K · mol', noteEn: 'metre, kilogram, second', shortKo: '국제단위계', shortEn: 'SI' },
    MKS: { ko: '미터법 실무 단위', en: 'Metric engineering', note: 'kgf · cal · L · bar · h', noteEn: 'kgf, calorie, litre, bar, hour', shortKo: '실무 미터법', shortEn: 'metric' },
    CGS: { ko: 'cm·g·s 계열', en: 'Centimetre–gram–second', note: 'dyn · erg · P · Gal', noteEn: 'dyne, erg, poise, gal', shortKo: 'cm·g·s', shortEn: 'cm·g·s' },
    FPS: { ko: '피트·파운드·초 계열', en: 'Foot–pound–second', note: 'ft · lbm · psi · BTU', noteEn: 'foot, pound, psi, BTU', shortKo: '피트·파운드·초', shortEn: 'ft·lb·s' },
    Common: { ko: '계열 공통 관용 단위', en: 'Common (no single system)', note: 'atm · min · ° · rpm', noteEn: 'atm, minute, degree, rpm', shortKo: '계열 공통', shortEn: 'common' }
  };

  var UC = {
    C: C,
    cats: CATS,
    groups: GROUPS,
    sysInfo: SYS_INFO,
    byId: BY_ID,
    cat: cat,
    unit: unit,
    toBase: toBase,
    fromBase: fromBase,
    convert: convert,
    format: format,
    formatExp: formatExp,
    parseNumber: parseNumber,
    parseList: parseList,
    search: search,
    systems: ['all', 'SI', 'MKS', 'FPS', 'CGS'],
    steam: {
      psat: psat,        // K → Pa
      tsat: tsat,        // Pa → K
      psatMPa: psatMPa,
      tsatMPa: tsatMPa,
      limits: STEAM
    },
    /* quick tabs shown on a first visit — every one can be replaced by the user */
    defaultQuick: ['length', 'area', 'volflow', 'pressure', 'temperature', 'enthalpy', 'force'],
    version: '2.0.0'
  };

  root.UC = UC;
  if (typeof module !== 'undefined' && module.exports) module.exports = UC;
})(typeof globalThis !== 'undefined' ? globalThis : this);
