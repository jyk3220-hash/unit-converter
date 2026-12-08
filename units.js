/* UnitLab — unit catalogue + conversion engine.
 * All factors are exact NIST SP 811 / BIPM values expressed from base constants.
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
    PI: Math.PI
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
  Object.freeze(C);

  /* ---------- unit systems ----------
   * Every unit carries the system it belongs to. The badge answers one question:
   * "which family is this unit defined in?" The rule is the base-unit family.
   *
   *   SI      metre·kilogram·second·kelvin·mol, SI prefixes and SI derived units
   *           → m, km, mm, µm, kg, m/s, N, Pa, J, W, Hz, rad, K, °C, eV
   *   CGS     centimetre·gram·second family
   *           → cm, g, mg, cm², cm³, cm/s, cm²/s, cm³/s, dyn, erg, P, cP, Gal, g/cm³
   *   MKS     metric engineering practice outside SI: kilogram-force, calorie, litre,
   *           bar, metric horsepower, watt-hour, and per-minute/hour metric rates
   *           → kgf, cal, kcal, L, mL, bar, mmHg, hp (metric), Wh, t, km/h, m³/h, kg/h
   *   FPS     foot·pound·second family → in, ft, lbm, slug, psi, BTU, hp (mech), °F, °R
   *   Common  belongs to no single family → atm, torr, min, h, d, deg, rpm, knot, ha, bbl
   *
   * A unit built from more than one family follows this order: litre, minute or hour
   * present → MKS (L/min, m³/h, kg/h, mol/L); otherwise the family of its defining unit
   * (J/(g·°C) is SI because it is a joule, cal/(g·°C) is CGS because it is a calorie).
   * Length/mass keep cm and g with CGS and m and kg with SI: 1 cm is the CGS base unit,
   * 1 mm is the SI millimetre. °C is SI (a derived unit with a shifted zero) and K is the
   * SI base unit; °F and °R are the FPS temperature scale. tests/accuracy.test.cjs
   * checks this table unit by unit.
   */
  function U(sym, ko, en, sys, f, al) {
    return { sym: sym, ko: ko, en: en, sys: sys, f: f, al: al || [] };
  }
  /* Affine (non-linear) unit, e.g. temperature */
  function A(sym, ko, en, sys, toB, fromB, al) {
    return { sym: sym, ko: ko, en: en, sys: sys, toB: toB, fromB: fromB, al: al || [] };
  }

  /* ---------- catalogue ---------- */
  var CATS = [
    {
      id: 'length', ko: '길이', en: 'Length', al: ['length', '길이', '거리'],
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
      id: 'mass', ko: '질량', en: 'Mass', al: ['mass', '무게', '질량'],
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
        U('ton(US)', '숏톤', 'short ton', 'FPS', 2000 * C.LB),
        U('ton(UK)', '롱톤', 'long ton', 'FPS', 2240 * C.LB)
      ]
    },
    {
      id: 'area', ko: '면적', en: 'Area', al: ['area', '면적'],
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
        U('acre', '에이커', 'acre', 'FPS', 4046.8564224),
        U('mi²', '제곱마일', 'square mile', 'FPS', C.MI * C.MI)
      ]
    },
    {
      id: 'volume', ko: '부피', en: 'Volume', al: ['volume', '부피', '체적'],
      defaults: ['m³', 'L', 'gal (US)', 'ft³'],
      units: [
        U('m³', '세제곱미터', 'cubic meter', 'SI', 1),
        U('L', '리터', 'liter', 'MKS', 0.001, ['l', 'liter', 'litre', '리터']),
        U('mL', '밀리리터', 'milliliter', 'MKS', 1e-6, ['ml']),
        U('cm³', '세제곱센티미터', 'cubic centimeter', 'CGS', 1e-6, ['cc', 'ccm']),
        U('mm³', '세제곱밀리미터', 'cubic millimeter', 'SI', 1e-9),
        U('ft³', '세제곱피트', 'cubic foot', 'FPS', C.FT * C.FT * C.FT),
        U('in³', '세제곱인치', 'cubic inch', 'FPS', C.IN * C.IN * C.IN),
        U('gal (US)', '미국 갤런', 'US gallon', 'FPS', C.GAL_US),
        U('gal (UK)', '영국 갤런', 'imperial gallon', 'FPS', C.GAL_UK),
        U('qt (US)', '미국 쿼트', 'US quart', 'FPS', C.GAL_US / 4),
        U('pt (US)', '미국 파인트', 'US pint', 'FPS', C.GAL_US / 8),
        U('fl oz (US)', '미국 액량온스', 'US fluid ounce', 'FPS', C.GAL_US / 128),
        U('bbl (oil)', '석유 배럴', 'oil barrel', 'Common', 42 * C.GAL_US)
      ]
    },
    {
      id: 'temperature', ko: '온도', en: 'Temperature', al: ['temperature', '온도', '온도변환'],
      defaults: ['°C', '°F', 'K', '°R'],
      units: [
        A('°C', '섭씨', 'Celsius', 'SI', function (v) { return v + 273.15; }, function (v) { return v - 273.15; }, ['℃', 'c', 'degC', '섭씨']),
        A('°F', '화씨', 'Fahrenheit', 'FPS', function (v) { return (v + 459.67) * 5 / 9; }, function (v) { return v * 9 / 5 - 459.67; }, ['℉', 'f', 'degF', '화씨']),
        A('K', '켈빈', 'Kelvin', 'SI', function (v) { return v; }, function (v) { return v; }, ['kelvin', '켈빈', '절대온도']),
        A('°R', '랭킨', 'Rankine', 'FPS', function (v) { return v * 5 / 9; }, function (v) { return v * 9 / 5; }, ['R', 'degR', '랭킨'])
      ]
    },
    {
      id: 'pressure', ko: '압력', en: 'Pressure', al: ['pressure', '압력'],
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
      id: 'velocity', ko: '속도', en: 'Velocity', al: ['velocity', 'speed', '속도', '유속'],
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
      id: 'force', ko: '힘', en: 'Force', al: ['force', '힘', '하중'],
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
      id: 'energy', ko: '에너지·열량', en: 'Energy / Heat', al: ['energy', 'heat', '에너지', '열량'],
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
      id: 'power', ko: '동력·일률', en: 'Power', al: ['power', '동력', '일률'],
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
      id: 'density', ko: '밀도', en: 'Density', al: ['density', '밀도', '비중'],
      defaults: ['kg/m³', 'g/cm³', 'kg/L', 'lbm/ft³'],
      units: [
        U('kg/m³', '킬로그램 매 세제곱미터', 'kilogram per cubic meter', 'SI', 1),
        U('g/cm³', '그램 매 세제곱센티미터', 'gram per cubic centimeter', 'CGS', 1000),
        U('kg/L', '킬로그램 매 리터', 'kilogram per liter', 'MKS', 1000),
        U('g/L', '그램 매 리터', 'gram per liter', 'MKS', 1),
        U('g/mL', '그램 매 밀리리터', 'gram per milliliter', 'MKS', 1000),
        U('lbm/ft³', '파운드 매 세제곱피트', 'pound per cubic foot', 'FPS', C.LB / (C.FT * C.FT * C.FT)),
        U('lbm/in³', '파운드 매 세제곱인치', 'pound per cubic inch', 'FPS', C.LB / (C.IN * C.IN * C.IN)),
        U('lbm/gal (US)', '파운드 매 미국갤런', 'pound per US gallon', 'FPS', C.LB / C.GAL_US),
        U('lbm/gal (UK)', '파운드 매 영국갤런', 'pound per imperial gallon', 'FPS', C.LB / C.GAL_UK)
      ]
    },
    {
      id: 'volflow', ko: '체적유량', en: 'Volumetric Flow', al: ['flow', '유량', '체적유량'],
      defaults: ['m³/h', 'L/min', 'ft³/min', 'gal/min (US)'],
      units: [
        U('m³/s', '세제곱미터 매 초', 'cubic meter per second', 'SI', 1),
        U('m³/h', '세제곱미터 매 시', 'cubic meter per hour', 'MKS', 1 / 3600),
        U('L/s', '리터 매 초', 'liter per second', 'MKS', 0.001),
        U('L/min', '리터 매 분', 'liter per minute', 'MKS', 1 / 60000, ['lpm']),
        U('L/h', '리터 매 시', 'liter per hour', 'MKS', 1 / 3.6e6),
        U('mL/min', '밀리리터 매 분', 'milliliter per minute', 'MKS', 1e-6 / 60),
        U('cm³/s', '세제곱센티미터 매 초', 'cubic centimeter per second', 'CGS', 1e-6),
        U('ft³/s', '세제곱피트 매 초', 'cubic foot per second', 'FPS', C.FT * C.FT * C.FT, ['cfs']),
        U('ft³/min', '세제곱피트 매 분', 'cubic foot per minute', 'FPS', C.FT * C.FT * C.FT / 60, ['cfm']),
        U('ft³/h', '세제곱피트 매 시', 'cubic foot per hour', 'FPS', C.FT * C.FT * C.FT / 3600),
        U('gal/min (US)', '미국 갤런 매 분', 'US gallon per minute', 'FPS', C.GAL_US / 60, ['gpm']),
        U('gal/h (US)', '미국 갤런 매 시', 'US gallon per hour', 'FPS', C.GAL_US / 3600, ['gph']),
        U('bbl/day', '배럴 매 일', 'barrel per day', 'Common', 42 * C.GAL_US / 86400, ['bpd'])
      ]
    },
    {
      id: 'massflow', ko: '질량유량', en: 'Mass Flow', al: ['mass flow', '질량유량'],
      defaults: ['kg/h', 'kg/s', 't/h', 'lbm/h'],
      units: [
        U('kg/s', '킬로그램 매 초', 'kilogram per second', 'SI', 1),
        U('kg/min', '킬로그램 매 분', 'kilogram per minute', 'MKS', 1 / 60),
        U('kg/h', '킬로그램 매 시', 'kilogram per hour', 'MKS', 1 / 3600),
        U('g/s', '그램 매 초', 'gram per second', 'CGS', 0.001),
        U('t/h', '톤 매 시', 'metric ton per hour', 'MKS', 1000 / 3600),
        U('lbm/s', '파운드 매 초', 'pound per second', 'FPS', C.LB),
        U('lbm/min', '파운드 매 분', 'pound per minute', 'FPS', C.LB / 60),
        U('lbm/h', '파운드 매 시', 'pound per hour', 'FPS', C.LB / 3600),
        U('ton(US)/h', '숏톤 매 시', 'short ton per hour', 'FPS', 2000 * C.LB / 3600)
      ]
    },
    {
      id: 'dynvisc', ko: '절대점도', en: 'Dynamic Viscosity', al: ['viscosity', '점도', '절대점도'],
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
      id: 'kinvisc', ko: '동점도', en: 'Kinematic Viscosity', al: ['kinematic', '동점도'],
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
      id: 'htc', ko: '열전달계수', en: 'Heat Transfer Coeff.', al: ['heat transfer', '열전달', '열전달계수', 'U값'],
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
      id: 'thermcond', ko: '열전도도', en: 'Thermal Conductivity', al: ['conductivity', '열전도', '열전도도', 'k값'],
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
      id: 'spheat', ko: '비열', en: 'Specific Heat', al: ['specific heat', '비열', '열용량'],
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
      id: 'concentration', ko: '몰농도', en: 'Molar Concentration', al: ['concentration', '농도', '몰농도', 'molarity'],
      defaults: ['mol/L', 'mmol/L', 'µmol/L', 'mol/m³'],
      units: [
        U('mol/m³', '몰 매 세제곱미터', 'mole per cubic meter', 'SI', 1),
        U('mol/L', '몰 매 리터 (M)', 'mole per liter (M)', 'MKS', 1000, ['M', 'molar']),
        U('mmol/L', '밀리몰 매 리터 (mM)', 'millimole per liter (mM)', 'MKS', 1, ['mM']),
        U('µmol/L', '마이크로몰 매 리터 (µM)', 'micromole per liter (µM)', 'MKS', 0.001, ['uM']),
        U('kmol/m³', '킬로몰 매 세제곱미터', 'kilomole per cubic meter', 'SI', 1000)
      ]
    },
    {
      id: 'torque', ko: '토크', en: 'Torque', al: ['torque', '토크', '회전력'],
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
      id: 'angle', ko: '각도', en: 'Angle', al: ['angle', '각도', '각'],
      defaults: ['rad', 'deg', 'grad', 'rev'],
      units: [
        U('rad', '라디안', 'radian', 'SI', 1),
        U('mrad', '밀리라디안', 'milliradian', 'SI', 1e-3),
        U('deg', '도', 'degree', 'Common', C.PI / 180, ['°', 'degree']),
        U('grad', '그레이드', 'gradian', 'Common', C.PI / 200, ['gon']),
        U('arcmin', '분', 'arcminute', 'Common', C.PI / 10800),
        U('arcsec', '초', 'arcsecond', 'Common', C.PI / 648000),
        U('rev', '회전', 'revolution', 'Common', 2 * C.PI, ['turn', '회전'])
      ]
    },
    {
      id: 'time', ko: '시간', en: 'Time', al: ['time', '시간'],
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
      id: 'frequency', ko: '주파수', en: 'Frequency', al: ['frequency', '주파수', '회전수'],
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
    {
      id: 'acceleration', ko: '가속도', en: 'Acceleration', al: ['acceleration', '가속도'],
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
      id: 'surftension', ko: '표면장력', en: 'Surface Tension', al: ['surface tension', '표면장력'],
      defaults: ['mN/m', 'N/m', 'dyn/cm', 'lbf/ft'],
      units: [
        U('N/m', '뉴턴 매 미터', 'newton per meter', 'SI', 1),
        U('mN/m', '밀리뉴턴 매 미터', 'millinewton per meter', 'SI', 0.001),
        U('dyn/cm', '다인 매 센티미터', 'dyne per centimeter', 'CGS', 0.001),
        U('erg/cm²', '에르그 매 제곱센티미터', 'erg per square centimeter', 'CGS', 0.001),
        U('lbf/ft', '파운드힘 매 피트', 'pound-force per foot', 'FPS', C.LBF / C.FT)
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
    sysInfo: SYS_INFO,
    byId: BY_ID,
    cat: cat,
    unit: unit,
    toBase: toBase,
    fromBase: fromBase,
    convert: convert,
    format: format,
    parseNumber: parseNumber,
    parseList: parseList,
    search: search,
    systems: ['all', 'SI', 'MKS', 'FPS', 'CGS'],
    version: '1.0.0'
  };

  root.UC = UC;
  if (typeof module !== 'undefined' && module.exports) module.exports = UC;
})(typeof globalThis !== 'undefined' ? globalThis : this);
