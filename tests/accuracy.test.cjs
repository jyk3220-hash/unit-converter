/* Exhaustive accuracy test for units.js against independent NIST SP 811 / BIPM values.
 * Run:  node tests/accuracy.test.cjs
 */
'use strict';
const UC = require('../units.js');

let pass = 0, fail = 0;
const failures = [];

function near(actual, expected, relTol, label) {
  const denom = Math.max(Math.abs(expected), 1e-300);
  const rel = Math.abs(actual - expected) / denom;
  if (!isFinite(actual) || rel > relTol) {
    fail++;
    failures.push(`${label}\n    got      ${actual}\n    expected ${expected}\n    rel.err  ${rel.toExponential(3)} > ${relTol}`);
  } else pass++;
}
function exact(actual, expected, label) {
  if (actual !== expected) {
    fail++;
    failures.push(`${label}\n    got      ${actual}\n    expected ${expected}`);
  } else pass++;
}

/* ------------------------------------------------------------------ *
 * 1. Independent factor table: every unit in the catalogue is checked
 *    against a value written out here (not derived from units.js).
 *    key = "category/unit symbol", value = [factor to category base, relTol]
 * ------------------------------------------------------------------ */
const F = {
  // length (base m)
  'length/m': 1, 'length/km': 1000, 'length/cm': 0.01, 'length/mm': 0.001,
  'length/µm': 1e-6, 'length/nm': 1e-9, 'length/Å': 1e-10,
  'length/in': 0.0254, 'length/ft': 0.3048, 'length/yd': 0.9144,
  'length/mi': 1609.344, 'length/nmi': 1852, 'length/mil': 2.54e-5,
  // mass (base kg)
  'mass/kg': 1, 'mass/g': 0.001, 'mass/mg': 1e-6, 'mass/µg': 1e-9,
  'mass/t': 1000, 'mass/lbm': 0.45359237, 'mass/oz': 0.028349523125,
  'mass/slug': 14.593902937206364, 'mass/gr': 6.479891e-5,
  'mass/ton(US)': 907.18474, 'mass/ton(UK)': 1016.0469088,
  // area (base m2)
  'area/m²': 1, 'area/cm²': 1e-4, 'area/mm²': 1e-6, 'area/km²': 1e6,
  'area/ha': 1e4, 'area/in²': 6.4516e-4, 'area/ft²': 0.09290304,
  'area/yd²': 0.83612736, 'area/acre': 4046.8564224, 'area/mi²': 2589988.110336,
  // volume (base m3)
  'volume/m³': 1, 'volume/L': 1e-3, 'volume/mL': 1e-6, 'volume/cm³': 1e-6,
  'volume/mm³': 1e-9, 'volume/ft³': 0.028316846592, 'volume/in³': 1.6387064e-5,
  'volume/gal (US)': 0.003785411784, 'volume/gal (UK)': 0.00454609,
  'volume/qt (US)': 9.46352946e-4, 'volume/pt (US)': 4.73176473e-4,
  'volume/fl oz (US)': 2.95735295625e-5, 'volume/bbl (oil)': 0.158987294928,
  // pressure (base Pa)
  'pressure/Pa': 1, 'pressure/kPa': 1000, 'pressure/MPa': 1e6,
  'pressure/bar': 1e5, 'pressure/mbar': 100, 'pressure/atm': 101325,
  'pressure/torr': 133.32236842105263, 'pressure/mmHg': 133.322387415,
  'pressure/psi': 6894.757293168361, 'pressure/kgf/cm²': 98066.5,
  'pressure/inH₂O': 249.08891, 'pressure/ftH₂O': 2989.06692,
  'pressure/inHg': 3386.388640341, 'pressure/psf': 47.88025898033584,
  // velocity (base m/s)
  'velocity/m/s': 1, 'velocity/km/h': 1 / 3.6, 'velocity/mph': 0.44704,
  'velocity/ft/s': 0.3048, 'velocity/ft/min': 0.00508,
  'velocity/knot': 0.5144444444444445, 'velocity/cm/s': 0.01,
  // force (base N)
  'force/N': 1, 'force/kN': 1000, 'force/dyn': 1e-5, 'force/kgf': 9.80665,
  'force/lbf': 4.4482216152605, 'force/kip': 4448.2216152605,
  'force/pdl': 0.138254954376, 'force/ozf': 0.27801385095378125,
  // energy (base J)
  'energy/J': 1, 'energy/kJ': 1000, 'energy/MJ': 1e6,
  'energy/cal (th)': 4.184, 'energy/kcal (th)': 4184,
  'energy/cal (IT)': 4.1868, 'energy/kcal (IT)': 4186.8,
  'energy/BTU (IT)': 1055.05585262, 'energy/BTU (th)': 1054.3502644888888,
  'energy/Wh': 3600, 'energy/kWh': 3.6e6, 'energy/eV': 1.602176634e-19,
  'energy/erg': 1e-7, 'energy/ft·lbf': 1.3558179483314004,
  // power (base W)
  'power/W': 1, 'power/kW': 1000, 'power/MW': 1e6,
  'power/hp (mech)': 745.6998715822702, 'power/hp (metric)': 735.49875,
  'power/BTU/h': 0.2930710701722222, 'power/kcal/h': 1.163,
  'power/cal/s': 4.184, 'power/ft·lbf/s': 1.3558179483314004,
  'power/erg/s': 1e-7, 'power/TR': 3516.852842066667,
  // density (base kg/m3)
  'density/kg/m³': 1, 'density/g/cm³': 1000, 'density/kg/L': 1000,
  'density/g/L': 1, 'density/g/mL': 1000,
  'density/lbm/ft³': 16.018463373960142, 'density/lbm/in³': 27679.90471020312,
  'density/lbm/gal (US)': 119.82642731689663, 'density/lbm/gal (UK)': 99.7763726631017,
  // volumetric flow (base m3/s)
  'volflow/m³/s': 1, 'volflow/m³/h': 1 / 3600, 'volflow/L/s': 0.001,
  'volflow/L/min': 1 / 60000, 'volflow/L/h': 1 / 3.6e6,
  'volflow/mL/min': 1.6666666666666667e-8, 'volflow/cm³/s': 1e-6,
  'volflow/ft³/s': 0.028316846592, 'volflow/ft³/min': 4.719474432e-4,
  'volflow/ft³/h': 7.86579072e-6, 'volflow/gal/min (US)': 6.30901964e-5,
  'volflow/gal/h (US)': 1.0515032733333333e-6, 'volflow/bbl/day': 1.8401307283333336e-6,
  // mass flow (base kg/s)
  'massflow/kg/s': 1, 'massflow/kg/min': 1 / 60, 'massflow/kg/h': 1 / 3600,
  'massflow/g/s': 0.001, 'massflow/t/h': 0.2777777777777778,
  'massflow/lbm/s': 0.45359237, 'massflow/lbm/min': 0.007559872833333333,
  'massflow/lbm/h': 1.2599788055555556e-4, 'massflow/ton(US)/h': 0.2519957611111111,
  // dynamic viscosity (base Pa.s)
  'dynvisc/Pa·s': 1, 'dynvisc/mPa·s': 0.001, 'dynvisc/µPa·s': 1e-6,
  'dynvisc/P': 0.1, 'dynvisc/cP': 0.001, 'dynvisc/kgf·s/m²': 9.80665,
  'dynvisc/lbm/(ft·s)': 1.4881639435695537, 'dynvisc/lbm/(ft·h)': 4.1337887321376494e-4,
  'dynvisc/lbf·s/ft²': 47.88025898033584,
  // kinematic viscosity (base m2/s)
  'kinvisc/m²/s': 1, 'kinvisc/mm²/s': 1e-6, 'kinvisc/cm²/s': 1e-4,
  'kinvisc/ft²/s': 0.09290304, 'kinvisc/ft²/h': 2.58064e-5, 'kinvisc/in²/s': 6.4516e-4,
  // heat transfer coefficient (base W/m2K)
  'htc/W/(m²·K)': 1, 'htc/kW/(m²·K)': 1000,
  'htc/cal/(s·cm²·°C)': 41840, 'htc/kcal/(h·m²·°C)': 1.163,
  'htc/BTU/(h·ft²·°F)': 5.678263341113487, 'htc/BTU/(h·ft²·°R)': 5.678263341113487,
  // thermal conductivity (base W/mK)
  'thermcond/W/(m·K)': 1, 'thermcond/mW/(m·K)': 0.001, 'thermcond/W/(cm·°C)': 100,
  'thermcond/cal/(s·cm·°C)': 418.4, 'thermcond/kcal/(h·m·°C)': 1.163,
  'thermcond/BTU/(h·ft·°F)': 1.730734666371391, 'thermcond/BTU·in/(h·ft²·°F)': 0.14422788886428256,
  // specific heat (base J/kgK)
  'spheat/J/(kg·K)': 1, 'spheat/kJ/(kg·K)': 1000, 'spheat/J/(g·°C)': 1000,
  'spheat/cal/(g·°C)': 4184, 'spheat/kcal/(kg·°C)': 4186.8,
  'spheat/BTU/(lbm·°F)': 4186.8,
  // molar concentration (base mol/m3)
  'concentration/mol/m³': 1, 'concentration/mol/L': 1000,
  'concentration/mmol/L': 1, 'concentration/µmol/L': 0.001, 'concentration/kmol/m³': 1000,
  // torque (base N.m)
  'torque/N·m': 1, 'torque/kN·m': 1000, 'torque/kgf·m': 9.80665,
  'torque/kgf·cm': 0.0980665, 'torque/lbf·ft': 1.3558179483314004,
  'torque/lbf·in': 0.1129848290276167, 'torque/ozf·in': 0.007061551814226,
  'torque/dyn·cm': 1e-7,
  // angle (base rad)
  'angle/rad': 1, 'angle/mrad': 1e-3, 'angle/deg': Math.PI / 180,
  'angle/grad': Math.PI / 200, 'angle/arcmin': Math.PI / 10800,
  'angle/arcsec': Math.PI / 648000, 'angle/rev': 2 * Math.PI,
  // time (base s)
  'time/s': 1, 'time/ms': 1e-3, 'time/µs': 1e-6, 'time/min': 60,
  'time/h': 3600, 'time/d': 86400, 'time/wk': 604800,
  // frequency (base Hz)
  'frequency/Hz': 1, 'frequency/kHz': 1000, 'frequency/MHz': 1e6,
  'frequency/GHz': 1e9, 'frequency/rpm': 1 / 60, 'frequency/rad/s': 1 / (2 * Math.PI),
  // acceleration (base m/s2)
  'acceleration/m/s²': 1, 'acceleration/ft/s²': 0.3048, 'acceleration/in/s²': 0.0254,
  'acceleration/g': 9.80665, 'acceleration/Gal': 0.01,
  // surface tension (base N/m)
  'surftension/N/m': 1, 'surftension/mN/m': 0.001, 'surftension/dyn/cm': 0.001,
  'surftension/erg/cm²': 0.001, 'surftension/lbf/ft': 14.593902937206364
};

let checkedUnits = 0, catalogUnits = 0;
const seenKeys = new Set();

for (const c of UC.cats) {
  for (const u of c.units) {
    catalogUnits++;
    const key = `${c.id}/${u.sym}`;
    seenKeys.add(key);
    if (c.id === 'temperature') { checkedUnits++; continue; } // affine units: section 3
    if (!(key in F)) {
      fail++;
      failures.push(`missing expected value for ${key}`);
      continue;
    }
    checkedUnits++;
    const exp = F[key];
    const got = UC.toBase(c.id, u.sym, 1);
    near(got, exp, 2e-12, `factor ${key}`);
  }
}
for (const k of Object.keys(F)) {
  if (!seenKeys.has(k)) { fail++; failures.push(`expected table has unknown unit ${k}`); }
}

/* ------------------------------------------------------------------ *
 * 1b. Unit-system classification — every one of the 213 units against a
 *     hand-written table, independent of units.js.
 *
 *     Rule (documented in units.js): a unit belongs to the family of the
 *     unit it is defined from; a compound of several families follows
 *     L / min / h -> MKS, otherwise its defining unit.
 *       SI      metre·kilogram·second·kelvin·mol, SI prefixes, SI derived units
 *       CGS     centimetre·gram·second family: cm, g, cm², cm³, dyn, erg, P, cP, Gal
 *       MKS     metric engineering outside SI: kgf, cal, L, bar, mmHg, hp (metric),
 *               Wh, t, and per-minute / per-hour metric rates
 *       FPS     foot·pound·second
 *       Common  no single family: atm, torr, min/h, deg, rpm, knot, ha, bbl
 * ------------------------------------------------------------------ */
const SYS = {
  length: {
    'm': 'SI',
    'km': 'SI',
    'cm': 'CGS',
    'mm': 'SI',
    'µm': 'SI',
    'nm': 'SI',
    'Å': 'Common',
    'in': 'FPS',
    'ft': 'FPS',
    'yd': 'FPS',
    'mi': 'FPS',
    'nmi': 'Common',
    'mil': 'FPS'
  },
  mass: {
    'kg': 'SI',
    'g': 'CGS',
    'mg': 'CGS',
    'µg': 'CGS',
    't': 'MKS',
    'lbm': 'FPS',
    'oz': 'FPS',
    'slug': 'FPS',
    'gr': 'FPS',
    'ton(US)': 'FPS',
    'ton(UK)': 'FPS'
  },
  area: {
    'm²': 'SI',
    'cm²': 'CGS',
    'mm²': 'SI',
    'km²': 'SI',
    'ha': 'Common',
    'in²': 'FPS',
    'ft²': 'FPS',
    'yd²': 'FPS',
    'acre': 'FPS',
    'mi²': 'FPS'
  },
  volume: {
    'm³': 'SI',
    'L': 'MKS',
    'mL': 'MKS',
    'cm³': 'CGS',
    'mm³': 'SI',
    'ft³': 'FPS',
    'in³': 'FPS',
    'gal (US)': 'FPS',
    'gal (UK)': 'FPS',
    'qt (US)': 'FPS',
    'pt (US)': 'FPS',
    'fl oz (US)': 'FPS',
    'bbl (oil)': 'Common'
  },
  temperature: {
    '°C': 'SI',
    '°F': 'FPS',
    'K': 'SI',
    '°R': 'FPS'
  },
  pressure: {
    'Pa': 'SI',
    'kPa': 'SI',
    'MPa': 'SI',
    'bar': 'MKS',
    'mbar': 'MKS',
    'atm': 'Common',
    'torr': 'Common',
    'mmHg': 'MKS',
    'psi': 'FPS',
    'kgf/cm²': 'MKS',
    'inH₂O': 'FPS',
    'ftH₂O': 'FPS',
    'inHg': 'FPS',
    'psf': 'FPS'
  },
  velocity: {
    'm/s': 'SI',
    'km/h': 'MKS',
    'mph': 'FPS',
    'ft/s': 'FPS',
    'ft/min': 'FPS',
    'knot': 'Common',
    'cm/s': 'CGS'
  },
  force: {
    'N': 'SI',
    'kN': 'SI',
    'dyn': 'CGS',
    'kgf': 'MKS',
    'lbf': 'FPS',
    'kip': 'FPS',
    'pdl': 'FPS',
    'ozf': 'FPS'
  },
  energy: {
    'J': 'SI',
    'kJ': 'SI',
    'MJ': 'SI',
    'cal (th)': 'MKS',
    'kcal (th)': 'MKS',
    'cal (IT)': 'MKS',
    'kcal (IT)': 'MKS',
    'BTU (IT)': 'FPS',
    'BTU (th)': 'FPS',
    'Wh': 'MKS',
    'kWh': 'MKS',
    'eV': 'SI',
    'erg': 'CGS',
    'ft·lbf': 'FPS'
  },
  power: {
    'W': 'SI',
    'kW': 'SI',
    'MW': 'SI',
    'hp (mech)': 'FPS',
    'hp (metric)': 'MKS',
    'BTU/h': 'FPS',
    'kcal/h': 'MKS',
    'cal/s': 'MKS',
    'ft·lbf/s': 'FPS',
    'erg/s': 'CGS',
    'TR': 'Common'
  },
  density: {
    'kg/m³': 'SI',
    'g/cm³': 'CGS',
    'kg/L': 'MKS',
    'g/L': 'MKS',
    'g/mL': 'MKS',
    'lbm/ft³': 'FPS',
    'lbm/in³': 'FPS',
    'lbm/gal (US)': 'FPS',
    'lbm/gal (UK)': 'FPS'
  },
  volflow: {
    'm³/s': 'SI',
    'm³/h': 'MKS',
    'L/s': 'MKS',
    'L/min': 'MKS',
    'L/h': 'MKS',
    'mL/min': 'MKS',
    'cm³/s': 'CGS',
    'ft³/s': 'FPS',
    'ft³/min': 'FPS',
    'ft³/h': 'FPS',
    'gal/min (US)': 'FPS',
    'gal/h (US)': 'FPS',
    'bbl/day': 'Common'
  },
  massflow: {
    'kg/s': 'SI',
    'kg/min': 'MKS',
    'kg/h': 'MKS',
    'g/s': 'CGS',
    't/h': 'MKS',
    'lbm/s': 'FPS',
    'lbm/min': 'FPS',
    'lbm/h': 'FPS',
    'ton(US)/h': 'FPS'
  },
  dynvisc: {
    'Pa·s': 'SI',
    'mPa·s': 'SI',
    'µPa·s': 'SI',
    'P': 'CGS',
    'cP': 'CGS',
    'kgf·s/m²': 'MKS',
    'lbm/(ft·s)': 'FPS',
    'lbm/(ft·h)': 'FPS',
    'lbf·s/ft²': 'FPS'
  },
  kinvisc: {
    'm²/s': 'SI',
    'mm²/s': 'SI',
    'cm²/s': 'CGS',
    'ft²/s': 'FPS',
    'ft²/h': 'FPS',
    'in²/s': 'FPS'
  },
  htc: {
    'W/(m²·K)': 'SI',
    'kW/(m²·K)': 'SI',
    'cal/(s·cm²·°C)': 'CGS',
    'kcal/(h·m²·°C)': 'MKS',
    'BTU/(h·ft²·°F)': 'FPS',
    'BTU/(h·ft²·°R)': 'FPS'
  },
  thermcond: {
    'W/(m·K)': 'SI',
    'mW/(m·K)': 'SI',
    'W/(cm·°C)': 'CGS',
    'cal/(s·cm·°C)': 'CGS',
    'kcal/(h·m·°C)': 'MKS',
    'BTU/(h·ft·°F)': 'FPS',
    'BTU·in/(h·ft²·°F)': 'FPS'
  },
  spheat: {
    'J/(kg·K)': 'SI',
    'kJ/(kg·K)': 'SI',
    'J/(g·°C)': 'SI',
    'cal/(g·°C)': 'CGS',
    'kcal/(kg·°C)': 'MKS',
    'BTU/(lbm·°F)': 'FPS'
  },
  concentration: {
    'mol/m³': 'SI',
    'mol/L': 'MKS',
    'mmol/L': 'MKS',
    'µmol/L': 'MKS',
    'kmol/m³': 'SI'
  },
  torque: {
    'N·m': 'SI',
    'kN·m': 'SI',
    'kgf·m': 'MKS',
    'kgf·cm': 'MKS',
    'lbf·ft': 'FPS',
    'lbf·in': 'FPS',
    'ozf·in': 'FPS',
    'dyn·cm': 'CGS'
  },
  angle: {
    'rad': 'SI',
    'mrad': 'SI',
    'deg': 'Common',
    'grad': 'Common',
    'arcmin': 'Common',
    'arcsec': 'Common',
    'rev': 'Common'
  },
  time: {
    's': 'SI',
    'ms': 'SI',
    'µs': 'SI',
    'min': 'Common',
    'h': 'Common',
    'd': 'Common',
    'wk': 'Common'
  },
  frequency: {
    'Hz': 'SI',
    'kHz': 'SI',
    'MHz': 'SI',
    'GHz': 'SI',
    'rpm': 'Common',
    'rad/s': 'SI'
  },
  acceleration: {
    'm/s²': 'SI',
    'ft/s²': 'FPS',
    'in/s²': 'FPS',
    'g': 'Common',
    'Gal': 'CGS'
  },
  surftension: {
    'N/m': 'SI',
    'mN/m': 'SI',
    'dyn/cm': 'CGS',
    'erg/cm²': 'CGS',
    'lbf/ft': 'FPS'
  },
};
const SYS_OK = new Set(['SI', 'MKS', 'FPS', 'CGS', 'Common']);
let sysChecked = 0;

for (const c of UC.cats) {
  const table = SYS[c.id];
  if (!table) { fail++; failures.push(`no system table for category ${c.id}`); continue; }
  const seen = new Set();
  for (const u of c.units) {
    sysChecked++;
    seen.add(u.sym);
    if (!SYS_OK.has(u.sys)) { fail++; failures.push(`bad system "${u.sys}" on ${c.id}/${u.sym}`); continue; }
    if (!(u.sym in table)) { fail++; failures.push(`no expected system for ${c.id}/${u.sym}`); continue; }
    if (table[u.sym] !== u.sys) {
      fail++;
      failures.push(`system ${c.id}/${u.sym}: got ${u.sys}, expected ${table[u.sym]}`);
    } else pass++;
  }
  for (const sym of Object.keys(table)) {
    if (!seen.has(sym)) { fail++; failures.push(`system table lists unknown unit ${c.id}/${sym}`); }
  }
}

/* every category keeps an SI unit, every system spans several categories,
   the base of every category is the SI coherent unit, symbols are unique */
for (const c of UC.cats) {
  if (!c.units.some(u => u.sys === 'SI')) { fail++; failures.push(`category ${c.id} has no SI unit`); }
  else pass++;
  exact(c.base.sys, 'SI', `base unit of ${c.id} is SI (${c.base.sym})`);
  const syms = c.units.map(u => u.sym);
  exact(new Set(syms).size, syms.length, `unique unit symbols in ${c.id}`);
}
for (const sys of ['MKS', 'FPS', 'CGS', 'Common']) {
  const n = UC.cats.filter(c => c.units.some(u => u.sys === sys)).length;
  if (n < 4) { fail++; failures.push(`system ${sys} appears in only ${n} categories`); }
  else pass++;
}
const sysTotals = {};
for (const c of UC.cats) for (const u of c.units) sysTotals[u.sys] = (sysTotals[u.sys] || 0) + 1;

/* ------------------------------------------------------------------ *
 * 2. Named NIST/definition checks (values read from the brief + NIST SP 811)
 * ------------------------------------------------------------------ */
const conv = (c, a, b, v) => UC.convert(c, a, b, v);
near(conv('length', 'in', 'm', 1), 0.0254, 1e-15, '1 in = 0.0254 m');
near(conv('length', 'ft', 'm', 1), 0.3048, 1e-15, '1 ft = 0.3048 m');
near(conv('length', 'mi', 'km', 1), 1.609344, 1e-15, '1 mi = 1.609344 km');
near(conv('mass', 'lbm', 'kg', 1), 0.45359237, 1e-15, '1 lbm = 0.45359237 kg');
near(conv('mass', 'oz', 'g', 1), 28.349523125, 1e-15, '1 oz = 28.349523125 g');
near(conv('mass', 'slug', 'lbm', 1), 32.17404855643044, 1e-12, '1 slug = 32.17405 lbm');
near(conv('pressure', 'bar', 'Pa', 1), 1e5, 1e-15, '1 bar = 1e5 Pa');
near(conv('pressure', 'atm', 'Pa', 1), 101325, 1e-15, '1 atm = 101325 Pa');
near(conv('pressure', 'psi', 'Pa', 1), 6894.757293168361, 1e-13, '1 psi = 6894.757 Pa');
near(conv('pressure', 'mmHg', 'Pa', 1), 133.322387415, 1e-15, '1 mmHg = 133.322387415 Pa');
near(conv('pressure', 'torr', 'Pa', 1), 133.32236842105263, 1e-14, '1 torr = 101325/760 Pa');
near(conv('pressure', 'kgf/cm²', 'bar', 1), 0.980665, 1e-15, '1 kgf/cm2 = 0.980665 bar');
near(conv('pressure', 'inH₂O', 'Pa', 1), 249.08891, 1e-15, '1 inH2O = 249.08891 Pa');
near(conv('pressure', 'inHg', 'Pa', 1), 3386.389, 1e-6, '1 inHg = 3386.389 Pa');
near(conv('pressure', 'atm', 'bar', 1), 1.01325, 1e-15, '1 atm = 1.01325 bar');
near(conv('energy', 'BTU (IT)', 'J', 1), 1055.05585262, 1e-15, '1 BTU(IT) = 1055.05585262 J');
near(conv('energy', 'kcal (IT)', 'J', 1), 4186.8, 1e-15, '1 kcal(IT) = 4186.8 J');
near(conv('energy', 'kWh', 'MJ', 1), 3.6, 1e-15, '1 kWh = 3.6 MJ');
near(conv('energy', 'ft·lbf', 'J', 1), 1.3558179483314004, 1e-15, '1 ft.lbf = 1.3558179483 J');
near(conv('power', 'hp (mech)', 'W', 1), 745.6998715822702, 1e-14, '1 hp = 745.6999 W');
near(conv('power', 'hp (metric)', 'W', 1), 735.49875, 1e-15, '1 PS = 735.49875 W');
near(conv('power', 'TR', 'kW', 1), 3.5168528420666666, 1e-14, '1 TR = 3.51685 kW');
near(conv('force', 'lbf', 'N', 1), 4.4482216152605, 1e-15, '1 lbf = 4.4482216152605 N');
near(conv('force', 'kgf', 'N', 1), 9.80665, 1e-15, '1 kgf = 9.80665 N');
near(conv('volume', 'gal (US)', 'L', 1), 3.785411784, 1e-15, '1 US gal = 3.785411784 L');
near(conv('volume', 'gal (UK)', 'L', 1), 4.54609, 1e-15, '1 UK gal = 4.54609 L');
near(conv('volume', 'ft³', 'L', 1), 28.316846592, 1e-14, '1 ft3 = 28.316846592 L');
near(conv('volume', 'bbl (oil)', 'gal (US)', 1), 42, 1e-15, '1 bbl = 42 US gal');
near(conv('area', 'acre', 'm²', 1), 4046.8564224, 1e-15, '1 acre = 4046.8564224 m2');
near(conv('velocity', 'knot', 'km/h', 1), 1.852, 1e-14, '1 knot = 1.852 km/h');
near(conv('velocity', 'mph', 'm/s', 1), 0.44704, 1e-15, '1 mph = 0.44704 m/s');
near(conv('density', 'g/cm³', 'kg/m³', 1), 1000, 1e-15, '1 g/cm3 = 1000 kg/m3');
near(conv('volflow', 'gal/min (US)', 'L/min', 1), 3.785411784, 1e-14, '1 gpm = 3.7854 L/min');
near(conv('volflow', 'ft³/min', 'm³/h', 1), 1.69901079552, 1e-14, '1 cfm = 1.6990108 m3/h');
near(conv('massflow', 'lbm/h', 'kg/s', 1), 1.2599788055555556e-4, 1e-14, '1 lbm/h = 1.25998e-4 kg/s');
near(conv('dynvisc', 'cP', 'Pa·s', 1), 0.001, 1e-15, '1 cP = 0.001 Pa.s');
near(conv('dynvisc', 'P', 'mPa·s', 1), 100, 1e-15, '1 P = 100 mPa.s');
near(conv('kinvisc', 'mm²/s', 'm²/s', 1), 1e-6, 1e-15, '1 cSt = 1e-6 m2/s');
near(conv('htc', 'BTU/(h·ft²·°F)', 'W/(m²·K)', 1), 5.678263341113487, 1e-13, '1 BTU/hft2F = 5.6783 W/m2K');
near(conv('thermcond', 'BTU/(h·ft·°F)', 'W/(m·K)', 1), 1.7307346664, 1e-9, '1 BTU/hftF = 1.7307 W/mK');
near(conv('thermcond', 'cal/(s·cm·°C)', 'W/(m·K)', 1), 418.4, 1e-15, '1 cal/scmC = 418.4 W/mK');
near(conv('spheat', 'cal/(g·°C)', 'J/(kg·K)', 1), 4184, 1e-15, '1 cal/gC = 4184 J/kgK');
near(conv('spheat', 'BTU/(lbm·°F)', 'J/(kg·K)', 1), 4186.8, 1e-13, '1 BTU/lbmF = 4186.8 J/kgK');
near(conv('concentration', 'mol/L', 'mol/m³', 1), 1000, 1e-15, '1 M = 1000 mol/m3');
near(conv('torque', 'lbf·ft', 'N·m', 1), 1.3558179483314004, 1e-15, '1 lbf.ft = 1.3558179 N.m');
near(conv('torque', 'N·m', 'lbf·ft', 1), 0.7375621492772654, 1e-13, '1 N.m = 0.73756 lbf.ft');
near(conv('angle', 'deg', 'rad', 180), Math.PI, 1e-15, '180 deg = pi rad');
near(conv('frequency', 'rpm', 'Hz', 60), 1, 1e-15, '60 rpm = 1 Hz');
near(conv('frequency', 'rad/s', 'rpm', 1), 9.549296585513721, 1e-13, '1 rad/s = 9.5493 rpm');
near(conv('acceleration', 'g', 'm/s²', 1), 9.80665, 1e-15, '1 g = 9.80665 m/s2');
near(conv('surftension', 'dyn/cm', 'mN/m', 1), 1, 1e-15, '1 dyn/cm = 1 mN/m');

/* ------------------------------------------------------------------ *
 * 3. Temperature: non-linear conversions, both directions, exact anchors
 * ------------------------------------------------------------------ */
const T = (a, b, v) => UC.convert('temperature', a, b, v);
exact(T('°C', 'K', 0), 273.15, '0 °C = 273.15 K');
near(T('°C', '°F', 0), 32, 1e-14, '0 °C = 32 °F');
near(T('°C', '°F', 100), 212, 1e-14, '100 °C = 212 °F');
near(T('°C', '°F', -40), -40, 1e-14, '-40 °C = -40 °F');
near(T('°F', '°C', 98.6), 37, 1e-13, '98.6 °F = 37 °C');
near(T('°C', 'K', -273.15), 0, 1e-15, '-273.15 °C = 0 K');
near(T('K', '°R', 273.15), 491.67, 1e-13, '273.15 K = 491.67 °R');
near(T('°F', '°R', 32), 491.67, 1e-13, '32 °F = 491.67 °R');
near(T('°R', 'K', 0), 0, 1e-15, '0 °R = 0 K');
near(T('°C', '°R', 25), 536.67, 1e-13, '25 °C = 536.67 °R');
near(T('°R', '°C', 491.67), 0, 1e-12, '491.67 °R = 0 °C');
near(T('K', '°F', 310.92777777777775), 100, 1e-12, '310.9278 K = 100 °F');
// standard boiling point of water at 1 atm in every temperature unit
near(T('°C', '°F', 100), 212, 1e-14, 'water boils 212 °F');
near(T('°C', 'K', 100), 373.15, 1e-14, 'water boils 373.15 K');
near(T('°C', '°R', 100), 671.67, 1e-13, 'water boils 671.67 °R');

/* ------------------------------------------------------------------ *
 * 4. Round-trip property test, every ordered pair in every category
 * ------------------------------------------------------------------ */
let pairs = 0;
for (const c of UC.cats) {
  for (const a of c.units) {
    for (const b of c.units) {
      if (a === b) continue;
      for (const v of [0, 1, -7.25, 12345.6789, 3.14159e-9]) {
        const back = UC.convert(c.id, b.sym, a.sym, UC.convert(c.id, a.sym, b.sym, v));
        pairs++;
        /* temperature is affine: judge absolute error in the category base (K),
           everywhere else judge relative error */
        const err = c.id === 'temperature'
          ? Math.abs(back - v)
          : Math.abs(back - v) / Math.max(Math.abs(v), 1e-12);
        const tol = c.id === 'temperature' ? 1e-9 : 1e-11;
        if (!(err < tol)) {
          fail++;
          failures.push(`round trip ${c.id} ${a.sym}->${b.sym}->${a.sym} v=${v}: ${back} (err ${err.toExponential(2)})`);
        } else pass++;
      }
    }
  }
}

/* ------------------------------------------------------------------ *
 * 5. Monotonic + physical sanity for temperature in display range
 * ------------------------------------------------------------------ */
for (let c = -200; c <= 500; c += 0.5) {
  const f = T('°C', '°F', c);
  if (!(f > T('°C', '°F', c - 0.5))) { fail++; failures.push(`temperature not monotonic at ${c} °C`); }
  else pass++;
}

/* ------------------------------------------------------------------ *
 * 6. Formatting + list parsing
 * ------------------------------------------------------------------ */
const fmt = UC.format;
exact(fmt(101325, 'auto'), '101325', 'format 101325 auto');
exact(fmt(101325, 4), '101300', 'format 101325 @4 sig');
exact(fmt(0.0001234567, 4), '0.0001235', 'format small @4 sig');
exact(fmt(1 / 3, 4), '0.3333', 'format 1/3 @4 sig');
exact(fmt(0, 'auto'), '0', 'format zero');
exact(fmt(-0, 'auto'), '0', 'format -0');
exact(fmt(6894.757293, 6), '6894.76', 'format psi @6');
exact(fmt(1e12, 'auto'), '1e+12', 'format 1e12 exponential');
exact(fmt(1.602e-19, 4), '1.602e-19', 'format eV exponential');
const P = UC.parseList('10, 25, 50');
exact(JSON.stringify(P.nums), '[10,25,50]', 'parse comma list');
exact(JSON.stringify(UC.parseList('100\n200\n300').nums), '[100,200,300]', 'parse newline list');
exact(JSON.stringify(UC.parseList(' 1e3  2.5e-2 ; 7 ').nums), '[1000,0.025,7]', 'parse mixed separators + sci');
exact(JSON.stringify(UC.parseList('10, abc, 30').invalid), '["abc"]', 'parse invalid token');

/* ------------------------------------------------------------------ *
 * report
 * ------------------------------------------------------------------ */
console.log('UnitLab accuracy test');
console.log('  categories      :', UC.cats.length);
console.log('  units checked   :', checkedUnits, '/', catalogUnits);
console.log('  systems checked :', sysChecked, JSON.stringify(sysTotals));
console.log('  ordered pairs   :', pairs, 'round trips');
console.log('  assertions pass :', pass);
console.log('  assertions fail :', fail);
if (fail) {
  console.log('\nFAILURES');
  failures.slice(0, 40).forEach(f => console.log(' - ' + f));
  if (failures.length > 40) console.log(` ... and ${failures.length - 40} more`);
  process.exit(1);
}
console.log('\nALL PASS');
