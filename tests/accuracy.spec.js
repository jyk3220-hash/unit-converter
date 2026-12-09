/* UnitLab v2 — exhaustive accuracy suite.
 *
 * Every expected number below is written out from its NIST SP 811 / BIPM
 * definition (or the defining engineering formula), NOT read back from units.js,
 * so a wrong factor in the catalogue fails the test.
 *
 * Runs in the browser (see tests/accuracy.py); exposes window.runAccuracy().
 */
(function (global) {
  'use strict';
  var UC = global.UC;

  var pass = 0, fail = 0, failures = [];
  function near(a, b, tol, label) {
    var d = Math.max(Math.abs(b), 1e-300);
    var rel = Math.abs(a - b) / d;
    if (!isFinite(a) || rel > tol) {
      fail++;
      failures.push(label + ' | got ' + a + ' | want ' + b + ' | rel ' + rel.toExponential(2));
    } else pass++;
  }
  function eq(a, b, label) {
    if (a !== b) { fail++; failures.push(label + ' | got ' + a + ' | want ' + b); }
    else pass++;
  }
  function ok(cond, label) {
    if (!cond) { fail++; failures.push(label); }
    else pass++;
  }

  /* ---------------- definition constants (independent of units.js) ---------------- */
  var IN = 0.0254, FT = 0.3048, YD = 0.9144, MI = 1609.344;
  var LB = 0.45359237, G0 = 9.80665, ATM = 101325;
  var CAL_TH = 4.184, CAL_IT = 4.1868;
  var BTU_IT = 1055.05585262, BTU_TH = 1054.3502644888888;
  var GAL_US = 0.003785411784, GAL_UK = 0.00454609;
  var HP_METRIC = 735.49875, EV = 1.602176634e-19;
  var C_LIGHT = 299792458, CI = 3.7e10, ROENTGEN = 2.58e-4, LBMOL = 453.59237;
  var LBF = LB * G0;                       // 4.4482216152605 N
  var LBF_FT = LBF * FT;                   // 1.3558179483314004 J
  var PSI = LBF / (IN * IN);               // 6894.757293168361 Pa
  var MMHG = 133.322387415;                // 13595.1 kg/m3 x g0 x mm
  var INHG = 13595.1 * G0 * IN;            // 3386.388640341 Pa
  var INH2O = 1000 * G0 * IN;              // 249.08891 Pa
  var TORR = ATM / 760;
  var FT3 = FT * FT * FT, IN3 = IN * IN * IN;
  var K_LBMOL = 453.59237;
  var STATC = 1 / (C_LIGHT * 10), STATV = C_LIGHT / 1e6;
  var STATF = 1e5 / (C_LIGHT * C_LIGHT), STATH = C_LIGHT * C_LIGHT / 1e5;
  var FC = 1 / (FT * FT);

  /* ---------------- expected factor to the category's base unit ---------------- */
  var F = {
    /* length → m */
    'length/m': 1, 'length/km': 1000, 'length/cm': 0.01, 'length/mm': 0.001,
    'length/µm': 1e-6, 'length/nm': 1e-9, 'length/Å': 1e-10,
    'length/in': IN, 'length/ft': FT, 'length/yd': YD, 'length/mi': MI,
    'length/nmi': 1852, 'length/mil': IN / 1000,
    /* area → m² */
    'area/m²': 1, 'area/cm²': 1e-4, 'area/mm²': 1e-6, 'area/km²': 1e6, 'area/ha': 1e4,
    'area/in²': IN * IN, 'area/ft²': FT * FT, 'area/yd²': YD * YD,
    'area/acre': 4046.8564224, 'area/mi²': MI * MI,
    /* volume → m³ */
    'volume/m³': 1, 'volume/L': 1e-3, 'volume/mL': 1e-6, 'volume/cm³': 1e-6, 'volume/mm³': 1e-9,
    'volume/ft³': FT3, 'volume/in³': IN3, 'volume/gal (US)': GAL_US, 'volume/gal (UK)': GAL_UK,
    'volume/qt (US)': GAL_US / 4, 'volume/pt (US)': GAL_US / 8, 'volume/fl oz (US)': GAL_US / 128,
    'volume/bbl (oil)': 42 * GAL_US,
    /* mass → kg */
    'mass/kg': 1, 'mass/g': 1e-3, 'mass/mg': 1e-6, 'mass/µg': 1e-9, 'mass/t': 1000,
    'mass/lbm': LB, 'mass/oz': LB / 16, 'mass/slug': LBF / FT, 'mass/gr': 6.479891e-5,
    'mass/ton(US)': 2000 * LB, 'mass/ton(UK)': 2240 * LB,
    /* time → s */
    'time/s': 1, 'time/ms': 1e-3, 'time/µs': 1e-6, 'time/min': 60, 'time/h': 3600,
    'time/d': 86400, 'time/wk': 604800,
    /* velocity → m/s */
    'velocity/m/s': 1, 'velocity/km/h': 1000 / 3600, 'velocity/mph': 0.44704,
    'velocity/ft/s': FT, 'velocity/ft/min': FT / 60, 'velocity/knot': 1852 / 3600, 'velocity/cm/s': 0.01,
    /* angle → rad */
    'angle/rad': 1, 'angle/mrad': 1e-3, 'angle/deg': Math.PI / 180, 'angle/grad': Math.PI / 200,
    'angle/arcmin': Math.PI / 10800, 'angle/arcsec': Math.PI / 648000, 'angle/rev': 2 * Math.PI,
    /* volumetric flow → m³/s */
    'volflow/m³/s': 1, 'volflow/m³/h': 1 / 3600, 'volflow/m³/min': 1 / 60,
    'volflow/L/s': 1e-3, 'volflow/L/min': 1e-3 / 60, 'volflow/L/h': 1e-3 / 3600,
    'volflow/mL/min': 1e-6 / 60, 'volflow/cm³/s': 1e-6,
    'volflow/ft³/s': FT3, 'volflow/ft³/min': FT3 / 60, 'volflow/ft³/h': FT3 / 3600,
    'volflow/gal/min (US)': GAL_US / 60, 'volflow/gal/h (US)': GAL_US / 3600,
    'volflow/bbl/day': 42 * GAL_US / 86400,
    /* pressure → Pa */
    'pressure/Pa': 1, 'pressure/kPa': 1e3, 'pressure/MPa': 1e6, 'pressure/bar': 1e5, 'pressure/mbar': 100,
    'pressure/atm': ATM, 'pressure/torr': TORR, 'pressure/mmHg': MMHG, 'pressure/psi': PSI,
    'pressure/kgf/cm²': G0 * 1e4, 'pressure/inH₂O': INH2O, 'pressure/ftH₂O': 12 * INH2O,
    'pressure/inHg': INHG, 'pressure/psf': LBF / (FT * FT),
    /* vacuum → Pa (absolute) */
    'vacuum/Pa': 1, 'vacuum/kPa': 1e3, 'vacuum/mbar': 100, 'vacuum/bar': 1e5, 'vacuum/atm': ATM,
    'vacuum/Torr': TORR, 'vacuum/mTorr': TORR / 1000, 'vacuum/mmHg': MMHG, 'vacuum/µmHg': MMHG / 1000,
    'vacuum/psi': PSI, 'vacuum/inHg': INHG,
    /* temperature difference → K */
    'deltatemp/ΔK': 1, 'deltatemp/Δ°C': 1, 'deltatemp/Δ°F': 5 / 9, 'deltatemp/Δ°R': 5 / 9,
    /* energy → J */
    'energy/J': 1, 'energy/kJ': 1e3, 'energy/MJ': 1e6,
    'energy/cal (th)': CAL_TH, 'energy/kcal (th)': 1000 * CAL_TH,
    'energy/cal (IT)': CAL_IT, 'energy/kcal (IT)': 1000 * CAL_IT,
    'energy/BTU (IT)': BTU_IT, 'energy/BTU (th)': BTU_TH,
    'energy/Wh': 3600, 'energy/kWh': 3.6e6, 'energy/eV': EV, 'energy/erg': 1e-7,
    'energy/ft·lbf': LBF_FT,
    /* power → W */
    'power/W': 1, 'power/kW': 1e3, 'power/MW': 1e6,
    'power/hp (mech)': 550 * LBF_FT, 'power/hp (metric)': HP_METRIC,
    'power/BTU/h': BTU_IT / 3600, 'power/kcal/h': 1000 * CAL_IT / 3600, 'power/cal/s': CAL_TH,
    'power/ft·lbf/s': LBF_FT, 'power/erg/s': 1e-7, 'power/TR': 12000 * BTU_IT / 3600,
    /* current → A */
    'current/A': 1, 'current/mA': 1e-3, 'current/µA': 1e-6, 'current/nA': 1e-9,
    'current/kA': 1e3, 'current/MA': 1e6, 'current/abA': 10, 'current/statA': STATC,
    /* voltage → V */
    'voltage/V': 1, 'voltage/mV': 1e-3, 'voltage/µV': 1e-6, 'voltage/kV': 1e3, 'voltage/MV': 1e6,
    'voltage/abV': 1e-8, 'voltage/statV': STATV,
    /* magnetic field strength → A/m */
    'magfield/A/m': 1, 'magfield/kA/m': 1e3, 'magfield/A/cm': 100, 'magfield/Oe': 1000 / (4 * Math.PI),
    /* capacitance → F */
    'capacitance/F': 1, 'capacitance/mF': 1e-3, 'capacitance/µF': 1e-6, 'capacitance/nF': 1e-9,
    'capacitance/pF': 1e-12, 'capacitance/abF': 1e9, 'capacitance/statF': STATF,
    /* charge → C */
    'charge/C': 1, 'charge/mC': 1e-3, 'charge/µC': 1e-6, 'charge/nC': 1e-9, 'charge/kC': 1e3,
    'charge/Ah': 3600, 'charge/mAh': 3.6, 'charge/abC': 10, 'charge/statC': STATC,
    /* magnetic flux → Wb */
    'magflux/Wb': 1, 'magflux/mWb': 1e-3, 'magflux/µWb': 1e-6, 'magflux/Mx': 1e-8,
    /* flux density → T */
    'magfluxdensity/T': 1, 'magfluxdensity/mT': 1e-3, 'magfluxdensity/µT': 1e-6,
    'magfluxdensity/G': 1e-4, 'magfluxdensity/kG': 0.1,
    /* angular velocity → rad/s */
    'angvelocity/rad/s': 1, 'angvelocity/deg/s': Math.PI / 180, 'angvelocity/deg/min': Math.PI / 10800,
    'angvelocity/rev/s': 2 * Math.PI, 'angvelocity/rev/min': 2 * Math.PI / 60,
    'angvelocity/rpm': 2 * Math.PI / 60,
    /* inductance → H */
    'inductance/H': 1, 'inductance/mH': 1e-3, 'inductance/µH': 1e-6, 'inductance/nH': 1e-9,
    'inductance/pH': 1e-12, 'inductance/abH': 1e-9, 'inductance/statH': STATH,
    /* illuminance → lx */
    'illuminance/lx': 1, 'illuminance/klx': 1e3, 'illuminance/mlx': 1e-3,
    'illuminance/fc': FC, 'illuminance/ph': 1e4,
    /* luminance → cd/m² */
    'luminance/cd/m²': 1, 'luminance/nt': 1, 'luminance/cd/cm²': 1e4, 'luminance/cd/ft²': FC,
    'luminance/fL': FC / Math.PI, 'luminance/L': 1e4 / Math.PI, 'luminance/sb': 1e4,
    /* force → N */
    'force/N': 1, 'force/kN': 1e3, 'force/dyn': 1e-5, 'force/kgf': G0, 'force/lbf': LBF,
    'force/kip': 1000 * LBF, 'force/pdl': LB * FT, 'force/ozf': LBF / 16,
    /* specific volume → m³/kg */
    'specvolume/m³/kg': 1, 'specvolume/L/kg': 1e-3, 'specvolume/cm³/g': 1e-3,
    'specvolume/mL/g': 1e-3, 'specvolume/ft³/lbm': FT3 / LB,
    'specvolume/in³/lbm': IN3 / LB, 'specvolume/gal (US)/lbm': GAL_US / LB,
    /* density → kg/m³ */
    'density/kg/m³': 1, 'density/g/cm³': 1e3, 'density/kg/L': 1e3, 'density/g/L': 1,
    'density/g/mL': 1e3, 'density/lbm/ft³': LB / FT3, 'density/lbm/in³': LB / IN3,
    'density/lbm/gal (US)': LB / GAL_US, 'density/lbm/gal (UK)': LB / GAL_UK,
    /* specific heat → J/(kg·K) */
    'spheat/J/(kg·K)': 1, 'spheat/kJ/(kg·K)': 1e3, 'spheat/J/(g·°C)': 1e3,
    'spheat/cal/(g·°C)': 1000 * CAL_TH, 'spheat/kcal/(kg·°C)': 1000 * CAL_IT,
    'spheat/BTU/(lbm·°F)': BTU_IT / LB / (5 / 9),
    /* acceleration → m/s² */
    'acceleration/m/s²': 1, 'acceleration/ft/s²': FT, 'acceleration/in/s²': IN,
    'acceleration/g': G0, 'acceleration/Gal': 0.01,
    /* surface tension → N/m */
    'surftension/N/m': 1, 'surftension/mN/m': 1e-3, 'surftension/dyn/cm': 1e-3,
    'surftension/erg/cm²': 1e-3, 'surftension/lbf/ft': LBF / FT,
    /* specific gravity (dimensionless base) */
    'specificgravity/SG': 1,
    /* torque → N·m */
    'torque/N·m': 1, 'torque/kN·m': 1e3, 'torque/kgf·m': G0, 'torque/kgf·cm': G0 / 100,
    'torque/lbf·ft': LBF_FT, 'torque/lbf·in': LBF_FT / 12, 'torque/ozf·in': LBF_FT / 192,
    'torque/dyn·cm': 1e-7,
    /* frequency → Hz */
    'frequency/Hz': 1, 'frequency/kHz': 1e3, 'frequency/MHz': 1e6, 'frequency/GHz': 1e9,
    'frequency/rpm': 1 / 60, 'frequency/rad/s': 1 / (2 * Math.PI),
    /* mass flow → kg/s */
    'massflow/kg/s': 1, 'massflow/kg/min': 1 / 60, 'massflow/kg/h': 1 / 3600,
    'massflow/g/s': 1e-3, 'massflow/t/h': 1000 / 3600,
    'massflow/lbm/s': LB, 'massflow/lbm/min': LB / 60, 'massflow/lbm/h': LB / 3600,
    'massflow/ton(US)/h': 2000 * LB / 3600, 'massflow/ton(UK)/h': 2240 * LB / 3600,
    /* enthalpy → J/kg */
    'enthalpy/J/kg': 1, 'enthalpy/kJ/kg': 1e3, 'enthalpy/MJ/kg': 1e6,
    'enthalpy/cal/g': CAL_TH / 1e-3, 'enthalpy/kcal/kg': 1000 * CAL_IT,
    'enthalpy/BTU/lbm': BTU_IT / LB, 'enthalpy/ft·lbf/lbm': LBF_FT / LB,
    'enthalpy/Wh/kg': 3600, 'enthalpy/kWh/kg': 3.6e6,
    /* entropy → J/(kg·K) */
    'entropy/J/(kg·K)': 1, 'entropy/kJ/(kg·K)': 1e3, 'entropy/cal/(g·K)': 1000 * CAL_TH,
    'entropy/kcal/(kg·K)': 1000 * CAL_IT, 'entropy/BTU/(lbm·°R)': BTU_IT / LB / (5 / 9),
    'entropy/ft·lbf/(lbm·°R)': LBF_FT / LB / (5 / 9),
    /* diffusivity → m²/s */
    'diffusivity/m²/s': 1, 'diffusivity/cm²/s': 1e-4, 'diffusivity/mm²/s': 1e-6,
    'diffusivity/in²/s': IN * IN, 'diffusivity/ft²/s': FT * FT, 'diffusivity/ft²/h': FT * FT / 3600,
    /* dynamic viscosity → Pa·s */
    'dynvisc/Pa·s': 1, 'dynvisc/mPa·s': 1e-3, 'dynvisc/µPa·s': 1e-6, 'dynvisc/P': 0.1,
    'dynvisc/cP': 1e-3, 'dynvisc/kgf·s/m²': G0, 'dynvisc/lbm/(ft·s)': LB / FT,
    'dynvisc/lbm/(ft·h)': LB / FT / 3600, 'dynvisc/lbf·s/ft²': LBF / (FT * FT),
    /* kinematic viscosity → m²/s */
    'kinvisc/m²/s': 1, 'kinvisc/mm²/s': 1e-6, 'kinvisc/cm²/s': 1e-4,
    'kinvisc/ft²/s': FT * FT, 'kinvisc/ft²/h': FT * FT / 3600, 'kinvisc/in²/s': IN * IN,
    /* thermal conductivity → W/(m·K) */
    'thermcond/W/(m·K)': 1, 'thermcond/mW/(m·K)': 1e-3, 'thermcond/W/(cm·°C)': 100,
    'thermcond/cal/(s·cm·°C)': CAL_TH / 0.01, 'thermcond/kcal/(h·m·°C)': 1000 * CAL_IT / 3600,
    'thermcond/BTU/(h·ft·°F)': BTU_IT / 3600 / FT * 1.8,
    'thermcond/BTU·in/(h·ft²·°F)': BTU_IT / 3600 / (FT * FT) * 1.8 * IN,
    /* permeation rate → kg/(m²·s) */
    'permeance/kg/(m²·s)': 1, 'permeance/g/(m²·s)': 1e-3, 'permeance/kg/(m²·h)': 1 / 3600,
    'permeance/g/(m²·h)': 1e-3 / 3600, 'permeance/g/(m²·day)': 1e-3 / 86400,
    'permeance/lb/(ft²·h)': LB / (FT * FT) / 3600,
    'permeance/oz/(yd²·day)': (LB / 16) / (YD * YD) / 86400,
    /* heat flux → W/m² */
    'heatflux/W/m²': 1, 'heatflux/kW/m²': 1e3, 'heatflux/MW/m²': 1e6, 'heatflux/W/cm²': 1e4,
    'heatflux/cal/(s·cm²)': CAL_TH * 1e4, 'heatflux/kcal/(h·m²)': 1000 * CAL_IT / 3600,
    'heatflux/BTU/(h·ft²)': BTU_IT / 3600 / (FT * FT),
    /* thermal resistance → K/W */
    'thermalres/K/W': 1, 'thermalres/K/kW': 1e-3, 'thermalres/°C/W': 1,
    'thermalres/h·°F/BTU': 3600 * (5 / 9) / BTU_IT, 'thermalres/h·K/kcal': 3600 / (1000 * CAL_IT),
    /* thermal resistivity → m·K/W */
    'thermalresistivity/m·K/W': 1, 'thermalresistivity/cm·K/W': 0.01,
    'thermalresistivity/m·h·°C/kcal': 3600 / (1000 * CAL_IT),
    'thermalresistivity/ft·h·°F/BTU': FT * 3600 * (5 / 9) / BTU_IT,
    'thermalresistivity/in·h·°F/BTU': IN * 3600 * (5 / 9) / BTU_IT,
    /* volumetric heat rate → W/m³ */
    'heatgen/W/m³': 1, 'heatgen/kW/m³': 1e3, 'heatgen/MW/m³': 1e6, 'heatgen/W/L': 1e3,
    'heatgen/cal/(s·cm³)': CAL_TH * 1e6, 'heatgen/kcal/(h·m³)': 1000 * CAL_IT / 3600,
    'heatgen/BTU/(h·ft³)': BTU_IT / 3600 / FT3,
    /* heat capacity → J/K */
    'heatcapacity/J/K': 1, 'heatcapacity/kJ/K': 1e3, 'heatcapacity/cal/K': CAL_TH,
    'heatcapacity/kcal/K': 1000 * CAL_IT, 'heatcapacity/BTU/°F': BTU_IT / (5 / 9),
    'heatcapacity/BTU/°R': BTU_IT / (5 / 9),
    /* heat transfer coefficient → W/(m²·K) */
    'htc/W/(m²·K)': 1, 'htc/kW/(m²·K)': 1e3, 'htc/cal/(s·cm²·°C)': CAL_TH / 1e-4,
    'htc/kcal/(h·m²·°C)': 1000 * CAL_IT / 3600,
    'htc/BTU/(h·ft²·°F)': BTU_IT / 3600 / (FT * FT) * 1.8,
    'htc/BTU/(h·ft²·°R)': BTU_IT / 3600 / (FT * FT) * 1.8,
    /* heat density → J/m³ */
    'heatdensity/J/m³': 1, 'heatdensity/kJ/m³': 1e3, 'heatdensity/MJ/m³': 1e6, 'heatdensity/J/L': 1e3,
    'heatdensity/kWh/m³': 3.6e6, 'heatdensity/cal/cm³': CAL_TH * 1e6,
    'heatdensity/kcal/m³': 1000 * CAL_IT, 'heatdensity/BTU/ft³': BTU_IT / FT3,
    /* thermal shielding (R-value) → m²·K/W */
    'heatshield/m²·K/W': 1, 'heatshield/m²·h·°C/kcal': 3600 / (1000 * CAL_IT),
    'heatshield/ft²·h·°F/BTU': FT * FT * 3600 * (5 / 9) / BTU_IT,
    'heatshield/in²·h·°F/BTU': IN * IN * 3600 * (5 / 9) / BTU_IT,
    'heatshield/cm²·s·°C/cal': 1e-4 / CAL_TH,
    /* molar flow → mol/s */
    'molflow/mol/s': 1, 'molflow/mol/min': 1 / 60, 'molflow/mol/h': 1 / 3600,
    'molflow/mmol/s': 1e-3, 'molflow/kmol/s': 1e3, 'molflow/kmol/h': 1000 / 3600,
    'molflow/lbmol/s': K_LBMOL, 'molflow/lbmol/h': K_LBMOL / 3600,
    /* molar mass → kg/kmol (= g/mol) */
    'molarmass/kg/kmol': 1, 'molarmass/g/mol': 1, 'molarmass/kg/mol': 1e3,
    'molarmass/g/kmol': 1e-3, 'molarmass/lb/lbmol': 1,
    /* molar concentration → mol/m³ */
    'concentration/mol/m³': 1, 'concentration/mol/L': 1e3, 'concentration/mmol/L': 1,
    'concentration/µmol/L': 1e-3, 'concentration/kmol/m³': 1e3,
    /* radioactivity → Bq */
    'activity/Bq': 1, 'activity/kBq': 1e3, 'activity/MBq': 1e6, 'activity/GBq': 1e9,
    'activity/TBq': 1e12, 'activity/dpm': 1 / 60, 'activity/Ci': CI,
    'activity/mCi': CI / 1e3, 'activity/µCi': CI / 1e6,
    /* exposure → C/kg */
    'exposure/C/kg': 1, 'exposure/mC/kg': 1e-3, 'exposure/µC/kg': 1e-6,
    'exposure/R': ROENTGEN, 'exposure/mR': ROENTGEN / 1e3, 'exposure/µR': ROENTGEN / 1e6,
    /* equivalent dose → Sv */
    'equivdose/Sv': 1, 'equivdose/mSv': 1e-3, 'equivdose/µSv': 1e-6,
    'equivdose/rem': 0.01, 'equivdose/mrem': 1e-5,
    /* absorbed dose → Gy */
    'absdose/Gy': 1, 'absdose/mGy': 1e-3, 'absdose/µGy': 1e-6,
    'absdose/rad': 0.01, 'absdose/mrad': 1e-5, 'absdose/krad': 10,
    /* surface contamination → Bq/m² */
    'surfcontam/Bq/m²': 1, 'surfcontam/Bq/cm²': 1e4, 'surfcontam/kBq/m²': 1e3,
    'surfcontam/MBq/m²': 1e6, 'surfcontam/dpm/cm²': 1e4 / 60, 'surfcontam/dpm/100cm²': 100 / 60,
    /* air contamination → Bq/m³ */
    'aircontam/Bq/m³': 1, 'aircontam/kBq/m³': 1e3, 'aircontam/MBq/m³': 1e6,
    'aircontam/Bq/L': 1e3, 'aircontam/pCi/L': CI * 1e-12 * 1e3, 'aircontam/pCi/m³': CI * 1e-12,
    /* activity concentration → Bq/kg */
    'radioconc/Bq/kg': 1, 'radioconc/Bq/g': 1e3, 'radioconc/kBq/kg': 1e3, 'radioconc/MBq/kg': 1e6,
    'radioconc/pCi/g': CI * 1e-12 * 1e3, 'radioconc/nCi/g': CI * 1e-9 * 1e3
  };

  /* ---------------- expected system badge per unit ---------------- */
  var SYS = {
    length: 'm:SI km:SI cm:CGS mm:SI µm:SI nm:SI Å:Common in:FPS ft:FPS yd:FPS mi:FPS nmi:Common mil:FPS',
    area: 'm²:SI cm²:CGS mm²:SI km²:SI ha:Common in²:FPS ft²:FPS yd²:FPS acre:FPS mi²:FPS',
    volume: 'm³:SI L:MKS mL:MKS cm³:CGS mm³:SI ft³:FPS in³:FPS gal (US):FPS gal (UK):FPS qt (US):FPS pt (US):FPS fl oz (US):FPS bbl (oil):Common',
    mass: 'kg:SI g:CGS mg:CGS µg:CGS t:MKS lbm:FPS oz:FPS slug:FPS gr:FPS ton(US):FPS ton(UK):FPS',
    time: 's:SI ms:SI µs:SI min:Common h:Common d:Common wk:Common',
    velocity: 'm/s:SI km/h:MKS mph:FPS ft/s:FPS ft/min:FPS knot:Common cm/s:CGS',
    angle: 'rad:SI mrad:SI deg:Common grad:Common arcmin:Common arcsec:Common rev:Common',
    volflow: 'm³/s:SI m³/h:MKS m³/min:MKS L/s:MKS L/min:MKS L/h:MKS mL/min:MKS cm³/s:CGS ft³/s:FPS ft³/min:FPS ft³/h:FPS gal/min (US):FPS gal/h (US):FPS bbl/day:Common',
    pressure: 'Pa:SI kPa:SI MPa:SI bar:MKS mbar:MKS atm:Common torr:Common mmHg:MKS psi:FPS kgf/cm²:MKS inH₂O:FPS ftH₂O:FPS inHg:FPS psf:FPS',
    vacuum: 'Pa:SI kPa:SI mbar:MKS bar:MKS atm:Common Torr:Common mTorr:Common mmHg:MKS µmHg:MKS psi:FPS inHg:FPS % vac:Common',
    temperature: '°C:SI °F:FPS K:SI °R:FPS',
    deltatemp: 'ΔK:SI Δ°C:SI Δ°F:FPS Δ°R:FPS',
    energy: 'J:SI kJ:SI MJ:SI cal (th):MKS kcal (th):MKS cal (IT):MKS kcal (IT):MKS BTU (IT):FPS BTU (th):FPS Wh:MKS kWh:MKS eV:SI erg:CGS ft·lbf:FPS',
    power: 'W:SI kW:SI MW:SI hp (mech):FPS hp (metric):MKS BTU/h:FPS kcal/h:MKS cal/s:MKS ft·lbf/s:FPS erg/s:CGS TR:Common',
    current: 'A:SI mA:SI µA:SI nA:SI kA:SI MA:SI abA:CGS statA:CGS',
    voltage: 'V:SI mV:SI µV:SI kV:SI MV:SI abV:CGS statV:CGS',
    magfield: 'A/m:SI kA/m:SI A/cm:CGS Oe:CGS',
    capacitance: 'F:SI mF:SI µF:SI nF:SI pF:SI abF:CGS statF:CGS',
    charge: 'C:SI mC:SI µC:SI nC:SI kC:SI Ah:MKS mAh:MKS abC:CGS statC:CGS',
    magflux: 'Wb:SI mWb:SI µWb:SI Mx:CGS',
    magfluxdensity: 'T:SI mT:SI µT:SI G:CGS kG:CGS',
    angvelocity: 'rad/s:SI deg/s:Common deg/min:Common rev/s:Common rev/min:Common rpm:Common',
    inductance: 'H:SI mH:SI µH:SI nH:SI pH:SI abH:CGS statH:CGS',
    illuminance: 'lx:SI klx:SI mlx:SI fc:FPS ph:CGS',
    luminance: 'cd/m²:SI nt:SI cd/cm²:CGS cd/ft²:FPS fL:FPS L:CGS sb:CGS',
    force: 'N:SI kN:SI dyn:CGS kgf:MKS lbf:FPS kip:FPS pdl:FPS ozf:FPS',
    specvolume: 'm³/kg:SI L/kg:MKS cm³/g:CGS mL/g:MKS ft³/lbm:FPS in³/lbm:FPS gal (US)/lbm:FPS',
    density: 'kg/m³:SI g/cm³:CGS kg/L:MKS g/L:MKS g/mL:MKS lbm/ft³:FPS lbm/in³:FPS lbm/gal (US):FPS lbm/gal (UK):FPS',
    spheat: 'J/(kg·K):SI kJ/(kg·K):SI J/(g·°C):SI cal/(g·°C):CGS kcal/(kg·°C):MKS BTU/(lbm·°F):FPS',
    acceleration: 'm/s²:SI ft/s²:FPS in/s²:FPS g:Common Gal:CGS',
    surftension: 'N/m:SI mN/m:SI dyn/cm:CGS erg/cm²:CGS lbf/ft:FPS',
    specificgravity: 'SG:SI °API:Common °Bé:Common °Bé (light):Common °Tw:Common',
    torque: 'N·m:SI kN·m:SI kgf·m:MKS kgf·cm:MKS lbf·ft:FPS lbf·in:FPS ozf·in:FPS dyn·cm:CGS',
    frequency: 'Hz:SI kHz:SI MHz:SI GHz:SI rpm:Common rad/s:SI',
    massflow: 'kg/s:SI kg/min:MKS kg/h:MKS g/s:CGS t/h:MKS lbm/s:FPS lbm/min:FPS lbm/h:FPS ton(US)/h:FPS ton(UK)/h:FPS',
    enthalpy: 'J/kg:SI kJ/kg:SI MJ/kg:SI cal/g:CGS kcal/kg:MKS BTU/lbm:FPS ft·lbf/lbm:FPS Wh/kg:MKS kWh/kg:MKS',
    entropy: 'J/(kg·K):SI kJ/(kg·K):SI cal/(g·K):CGS kcal/(kg·K):MKS BTU/(lbm·°R):FPS ft·lbf/(lbm·°R):FPS',
    diffusivity: 'm²/s:SI cm²/s:CGS mm²/s:SI in²/s:FPS ft²/s:FPS ft²/h:FPS',
    dynvisc: 'Pa·s:SI mPa·s:SI µPa·s:SI P:CGS cP:CGS kgf·s/m²:MKS lbm/(ft·s):FPS lbm/(ft·h):FPS lbf·s/ft²:FPS',
    kinvisc: 'm²/s:SI mm²/s:SI cm²/s:CGS ft²/s:FPS ft²/h:FPS in²/s:FPS',
    thermcond: 'W/(m·K):SI mW/(m·K):SI W/(cm·°C):CGS cal/(s·cm·°C):CGS kcal/(h·m·°C):MKS BTU/(h·ft·°F):FPS BTU·in/(h·ft²·°F):FPS',
    permeance: 'kg/(m²·s):SI g/(m²·s):CGS kg/(m²·h):MKS g/(m²·h):MKS g/(m²·day):MKS lb/(ft²·h):FPS oz/(yd²·day):FPS',
    heatflux: 'W/m²:SI kW/m²:SI MW/m²:SI W/cm²:CGS cal/(s·cm²):CGS kcal/(h·m²):MKS BTU/(h·ft²):FPS',
    thermalres: 'K/W:SI K/kW:SI °C/W:SI h·°F/BTU:FPS h·K/kcal:MKS',
    thermalresistivity: 'm·K/W:SI cm·K/W:CGS m·h·°C/kcal:MKS ft·h·°F/BTU:FPS in·h·°F/BTU:FPS',
    heatgen: 'W/m³:SI kW/m³:SI MW/m³:SI W/L:MKS cal/(s·cm³):CGS kcal/(h·m³):MKS BTU/(h·ft³):FPS',
    heatcapacity: 'J/K:SI kJ/K:SI cal/K:CGS kcal/K:MKS BTU/°F:FPS BTU/°R:FPS',
    htc: 'W/(m²·K):SI kW/(m²·K):SI cal/(s·cm²·°C):CGS kcal/(h·m²·°C):MKS BTU/(h·ft²·°F):FPS BTU/(h·ft²·°R):FPS',
    heatdensity: 'J/m³:SI kJ/m³:SI MJ/m³:SI J/L:MKS kWh/m³:MKS cal/cm³:CGS kcal/m³:MKS BTU/ft³:FPS',
    heatshield: 'm²·K/W:SI m²·h·°C/kcal:MKS ft²·h·°F/BTU:FPS in²·h·°F/BTU:FPS cm²·s·°C/cal:CGS',
    molflow: 'mol/s:SI mol/min:MKS mol/h:MKS mmol/s:SI kmol/s:SI kmol/h:MKS lbmol/s:FPS lbmol/h:FPS',
    molarmass: 'kg/kmol:SI g/mol:SI kg/mol:SI g/kmol:SI lb/lbmol:FPS',
    concentration: 'mol/m³:SI mol/L:MKS mmol/L:MKS µmol/L:MKS kmol/m³:SI',
    activity: 'Bq:SI kBq:SI MBq:SI GBq:SI TBq:SI dpm:Common Ci:Common mCi:Common µCi:Common',
    exposure: 'C/kg:SI mC/kg:SI µC/kg:SI R:Common mR:Common µR:Common',
    equivdose: 'Sv:SI mSv:SI µSv:SI rem:Common mrem:Common',
    absdose: 'Gy:SI mGy:SI µGy:SI rad:Common mrad:Common krad:Common',
    surfcontam: 'Bq/m²:SI Bq/cm²:SI kBq/m²:SI MBq/m²:SI dpm/cm²:Common dpm/100cm²:Common',
    aircontam: 'Bq/m³:SI kBq/m³:SI MBq/m³:SI Bq/L:MKS pCi/L:Common pCi/m³:Common',
    radioconc: 'Bq/kg:SI Bq/g:SI kBq/kg:SI MBq/kg:SI pCi/g:Common nCi/g:Common'
  };

  /* ---------------- affine / non-linear units: [input, expected base value] ---------------- */
  var AFFINE = {
    'temperature/°C': [[0, 273.15], [100, 373.15], [-40, 233.15], [-273.15, 0]],
    'temperature/°F': [[32, 273.15], [212, 373.15], [-40, 233.15], [98.6, 310.15]],
    'temperature/K': [[0, 0], [300, 300], [373.15, 373.15]],
    'temperature/°R': [[491.67, 273.15], [0, 0], [671.67, 373.15]],
    'vacuum/% vac': [[0, ATM], [100, 0], [90, ATM * 0.1]],
    'specificgravity/°API': [[10, 1], [35, 141.5 / 166.5], [0, 141.5 / 131.5]],
    'specificgravity/°Bé': [[0, 1], [45, 145 / 100]],
    'specificgravity/°Bé (light)': [[10, 1], [0, 140 / 130]],
    'specificgravity/°Tw': [[0, 1], [200, 2]]
  };

  /* "m³:SI L:MKS gal (US):FPS" — unit symbols may contain spaces, the badge may not */
  function systemsOf(str) {
    var out = {};
    var re = /([^:]+?):(SI|MKS|FPS|CGS|Common)(?=\s|$)/g, m;
    while ((m = re.exec(str))) {
      out[m[1].trim()] = m[2];
    }
    return out;
  }

  /* ================================================================== */
  function run() {
    var catalogUnits = 0, checkedUnits = 0;
    var catIds = {};

    /* ---------- 1. catalogue shape ---------- */
    eq(UC.cats.length, 60, 'catalogue has 60 categories');
    eq(UC.groups.length, 5, 'five sidebar groups');

    var groupIds = {};
    UC.groups.forEach(function (g) { groupIds[g.id] = 0; });

    UC.cats.forEach(function (c) {
      catIds[c.id] = true;
      ok(!!groupIds[c.g] || groupIds[c.g] === 0, 'category ' + c.id + ' has a known group');
      if (groupIds[c.g] >= 0) groupIds[c.g]++;
      ok(c.units.length >= 3, 'category ' + c.id + ' has at least 3 units');
      ok(!!c.base, 'category ' + c.id + ' has a base unit');
      if (c.base) eq(c.base.sys, 'SI', 'base unit of ' + c.id + ' is SI-coherent (' + c.base.sym + ')');
      ok(c.units.some(function (u) { return u.sys === 'SI'; }), 'category ' + c.id + ' keeps an SI unit');
      var syms = c.units.map(function (u) { return u.sym; });
      eq(new Set(syms).size, syms.length, 'unique unit symbols in ' + c.id);
      catalogUnits += c.units.length;
    });

    /* the five groups cover the classic V1.35 panel: 12 / 13 / 9 / 19 / 7 */
    var expectedGroupSizes = { b: 12, e: 13, m: 9, c: 19, r: 7 };
    Object.keys(expectedGroupSizes).forEach(function (g) {
      eq(groupIds[g], expectedGroupSizes[g], 'group ' + g + ' holds ' + expectedGroupSizes[g] + ' categories');
    });

    /* the categories the brief names explicitly must all exist */
    ['length', 'area', 'volume', 'mass', 'time', 'velocity', 'angle', 'volflow', 'pressure', 'vacuum',
      'temperature', 'deltatemp', 'energy', 'power', 'current', 'voltage', 'magfield', 'capacitance',
      'charge', 'magflux', 'angvelocity', 'inductance', 'illuminance', 'luminance', 'force', 'specvolume',
      'density', 'spheat', 'acceleration', 'surftension', 'specificgravity', 'torque', 'massflow',
      'enthalpy', 'entropy', 'diffusivity', 'dynvisc', 'kinvisc', 'thermcond', 'permeance', 'heatflux',
      'thermalres', 'thermalresistivity', 'heatgen', 'heatcapacity', 'htc', 'heatdensity', 'heatshield',
      'molflow', 'molarmass', 'concentration', 'activity', 'exposure', 'equivdose', 'absdose',
      'surfcontam', 'aircontam', 'radioconc', 'frequency'
    ].forEach(function (id) {
      ok(!!UC.cat(id), 'brief category present: ' + id);
    });

    /* names from the V1.35 screenshot, in Korean, exactly once each */
    var wantKo = ['길이', '면적', '체적', '질량', '시간', '속도', '각', '부피유량', '압력', '진공압력', '온도', '온도차',
      '에너지', '동력', '전류', '전압', '자기장', '정전용량', '전하량', '자속', '각속도', '인덕턴스', '조도', '휘도',
      '힘', '비체적', '밀도', '비열', '가속도', '표면장력', '비중', '토크',
      '질량유량', '엔탈피', '엔트로피', '확산계수', '점성계수', '동점성계수', '열전도율', '투과율', '열유속',
      '열저항', '열저항율', '열발생율', '열용량', '열전달계수', '열밀도', '열차폐', '몰유량', '몰질량', '몰농도',
      '방사능', '조사선량', '등가선량', '흡수선량', '표면오염도', '공기오염도', '방사능농도'];
    wantKo.forEach(function (ko) {
      var hits = UC.cats.filter(function (c) { return c.ko === ko; });
      eq(hits.length, 1, 'V1.35 도량형 "' + ko + '" appears exactly once');
    });

    /* the volumetric-flow category says which flow it is (질량유량·몰유량과 구분) */
    eq(UC.cat('volflow').ko, '부피유량', 'volflow is named 부피유량, not plain 유량');
    eq(UC.cat('volflow').en, 'Volumetric Flow', 'volflow English name says volumetric');
    ok(UC.cats.every(function (c) { return c.ko !== '유량'; }), 'no category is left with the bare name 유량');
    ['유량', '체적유량', '부피유량', 'flow', 'flow rate', 'volumetric flow'].forEach(function (q) {
      var hit = UC.search(q).cats.some(function (c) { return c.id === 'volflow'; });
      ok(hit, 'search "' + q + '" still finds the volume-flow category');
    });

    /* ---------- 2. every unit's factor ---------- */
    var missingFromTable = [], extraInTable = [];
    UC.cats.forEach(function (c) {
      c.units.forEach(function (u) {
        checkedUnits++;
        if (u.toB) {
          /* non-linear: checked through AFFINE anchors below */
          if (!AFFINE[c.id + '/' + u.sym]) missingFromTable.push(c.id + '/' + u.sym + ' (non-linear, no anchor)');
          return;
        }
        var key = c.id + '/' + u.sym;
        if (!(key in F)) { missingFromTable.push(key); return; }
        near(u.f, F[key], 1e-12, 'factor ' + key);
      });
    });
    Object.keys(F).forEach(function (k) {
      var parts = k.split('/');
      var c = UC.cat(parts[0]);
      var sym = parts.slice(1).join('/');
      if (!c || !c.unitBySym[sym]) extraInTable.push(k);
    });
    ok(!missingFromTable.length, 'every unit has an expected factor: missing ' + missingFromTable.join(', '));
    ok(!extraInTable.length, 'no stale entries in the expected table: ' + extraInTable.join(', '));
    eq(Object.keys(F).length, catalogUnits - Object.keys(AFFINE).length,
      'expected factor table covers every linear unit (' + Object.keys(F).length + ')');

    /* ---------- 3. system badges ---------- */
    var sysChecked = 0, sysBad = [];
    UC.cats.forEach(function (c) {
      var table = systemsOf(SYS[c.id] || '');
      ok(!!SYS[c.id], 'system table exists for ' + c.id);
      c.units.forEach(function (u) {
        sysChecked++;
        if (!table[u.sym]) { sysBad.push('no expected system for ' + c.id + '/' + u.sym); return; }
        if (table[u.sym] !== u.sys) sysBad.push(c.id + '/' + u.sym + ' got ' + u.sys + ' want ' + table[u.sym]);
        if (['SI', 'MKS', 'FPS', 'CGS', 'Common'].indexOf(u.sys) < 0) sysBad.push('bad badge ' + c.id + '/' + u.sym);
      });
      Object.keys(table).forEach(function (sym) {
        if (!c.unitBySym[sym]) sysBad.push('stale system entry ' + c.id + '/' + sym);
      });
    });
    ok(!sysBad.length, 'unit-system badges: ' + sysBad.slice(0, 6).join(' | '));
    eq(sysChecked, catalogUnits, 'every unit has a system badge');

    var sysTotals = {};
    UC.cats.forEach(function (c) {
      c.units.forEach(function (u) { sysTotals[u.sys] = (sysTotals[u.sys] || 0) + 1; });
    });
    ['MKS', 'FPS', 'CGS', 'Common'].forEach(function (s) {
      var n = UC.cats.filter(function (c) { return c.units.some(function (u) { return u.sys === s; }); }).length;
      ok(n >= 4, 'system ' + s + ' spans at least 4 categories (' + n + ')');
    });

    /* ---------- 4. non-linear units at their anchors ---------- */
    Object.keys(AFFINE).forEach(function (key) {
      var i = key.lastIndexOf('/');
      var cat = key.slice(0, i), sym = key.slice(i + 1);
      AFFINE[key].forEach(function (pair) {
        near(UC.toBase(cat, sym, pair[0]), pair[1], 1e-11, 'anchor ' + key + ' (' + pair[0] + ')');
        near(UC.fromBase(cat, sym, pair[1]), pair[0], 1e-9, 'anchor back ' + key + ' (' + pair[1] + ')');
      });
    });

    /* ---------- 5. round trip, every ordered pair, every category ---------- */
    var pairs = 0;
    var rtBad = [];
    UC.cats.forEach(function (c) {
      c.units.forEach(function (a) {
        c.units.forEach(function (b) {
          if (a === b) return;
          [0, 1, -7.25, 12345.6789, 3.14159e-9].forEach(function (v) {
            if (c.id === 'specificgravity' && (a.sym === 'SG' || b.sym === 'SG') && v <= 0) return;
            var back = UC.convert(c.id, b.sym, a.sym, UC.convert(c.id, a.sym, b.sym, v));
            pairs++;
            var err = (c.id === 'temperature' || c.id === 'specificgravity' || c.id === 'vacuum')
              ? Math.abs(back - v)
              : Math.abs(back - v) / Math.max(Math.abs(v), 1e-12);
            var tol = (c.id === 'temperature' || c.id === 'vacuum') ? 1e-9
              : c.id === 'specificgravity' ? 1e-6 : 1e-11;
            if (!(err < tol)) rtBad.push(c.id + ' ' + a.sym + '->' + b.sym + ' v=' + v + ' err=' + err.toExponential(2));
            else pass++;
          });
        });
      });
    });
    ok(!rtBad.length, 'round trips: ' + rtBad.slice(0, 5).join(' | '));

    /* ---------- 6. named definition checks (NIST SP 811 / definitions) ---------- */
    var cv = UC.convert;
    near(cv('length', 'in', 'm', 1), 0.0254, 1e-15, '1 in = 0.0254 m');
    near(cv('length', 'ft', 'm', 1), 0.3048, 1e-15, '1 ft = 0.3048 m');
    near(cv('length', 'mi', 'km', 1), 1.609344, 1e-15, '1 mi = 1.609344 km');
    near(cv('mass', 'lbm', 'kg', 1), 0.45359237, 1e-15, '1 lbm = 0.45359237 kg');
    near(cv('mass', 'slug', 'lbm', 1), 32.17404855643044, 1e-12, '1 slug = 32.17405 lbm');
    near(cv('pressure', 'bar', 'Pa', 1), 1e5, 1e-15, '1 bar = 1e5 Pa');
    near(cv('pressure', 'atm', 'Pa', 1), 101325, 1e-15, '1 atm = 101325 Pa');
    near(cv('pressure', 'psi', 'Pa', 1), 6894.757293168361, 1e-13, '1 psi = 6894.7573 Pa');
    near(cv('pressure', 'kgf/cm²', 'bar', 1), 0.980665, 1e-15, '1 kgf/cm² = 0.980665 bar');
    near(cv('pressure', 'inH₂O', 'Pa', 1), 249.08891, 1e-14, '1 inH2O = 249.08891 Pa');
    near(cv('pressure', 'inHg', 'Pa', 1), 3386.388640341, 1e-13, '1 inHg = 3386.3886 Pa');
    near(cv('energy', 'BTU (IT)', 'J', 1), 1055.05585262, 1e-15, '1 BTU(IT) = 1055.05585262 J');
    near(cv('energy', 'kcal (IT)', 'J', 1), 4186.8, 1e-15, '1 kcal(IT) = 4186.8 J');
    near(cv('energy', 'kWh', 'MJ', 1), 3.6, 1e-15, '1 kWh = 3.6 MJ');
    near(cv('power', 'hp (mech)', 'W', 1), 745.6998715822702, 1e-14, '1 hp = 745.6999 W');
    near(cv('power', 'hp (metric)', 'W', 1), 735.49875, 1e-15, '1 PS = 735.49875 W');
    near(cv('power', 'TR', 'kW', 1), 3.5168528420666666, 1e-14, '1 TR = 3.51685 kW');
    near(cv('force', 'lbf', 'N', 1), 4.4482216152605, 1e-15, '1 lbf = 4.4482216152605 N');
    near(cv('force', 'kgf', 'N', 1), 9.80665, 1e-15, '1 kgf = 9.80665 N');
    near(cv('volume', 'gal (US)', 'L', 1), 3.785411784, 1e-15, '1 US gal = 3.785411784 L');
    near(cv('volume', 'gal (UK)', 'L', 1), 4.54609, 1e-15, '1 UK gal = 4.54609 L');
    near(cv('volume', 'bbl (oil)', 'gal (US)', 1), 42, 1e-15, '1 bbl = 42 US gal');
    near(cv('area', 'acre', 'm²', 1), 4046.8564224, 1e-15, '1 acre = 4046.8564224 m²');
    near(cv('velocity', 'knot', 'km/h', 1), 1.852, 1e-14, '1 knot = 1.852 km/h');
    near(cv('density', 'g/cm³', 'kg/m³', 1), 1000, 1e-15, '1 g/cm³ = 1000 kg/m³');
    near(cv('volflow', 'gal/min (US)', 'L/min', 1), 3.785411784, 1e-14, '1 gpm = 3.7854 L/min');
    near(cv('volflow', 'ft³/min', 'm³/h', 1), 1.69901079552, 1e-13, '1 cfm = 1.6990108 m³/h');
    near(cv('massflow', 'lbm/h', 'kg/s', 1), 1.2599788055555556e-4, 1e-14, '1 lbm/h = 1.25998e-4 kg/s');
    near(cv('dynvisc', 'cP', 'Pa·s', 1), 0.001, 1e-15, '1 cP = 0.001 Pa·s');
    near(cv('kinvisc', 'mm²/s', 'm²/s', 1), 1e-6, 1e-15, '1 cSt = 1e-6 m²/s');
    near(cv('htc', 'BTU/(h·ft²·°F)', 'W/(m²·K)', 1), 5.678263341113487, 1e-13, '1 BTU/hft²F = 5.6783 W/m²K');
    near(cv('thermcond', 'cal/(s·cm·°C)', 'W/(m·K)', 1), 418.4, 1e-15, '1 cal/scmC = 418.4 W/mK');
    near(cv('thermcond', 'BTU/(h·ft·°F)', 'W/(m·K)', 1), 1.7307346664, 1e-9, '1 BTU/hftF = 1.7307 W/mK');
    near(cv('spheat', 'cal/(g·°C)', 'J/(kg·K)', 1), 4184, 1e-15, '1 cal/gC = 4184 J/kgK');
    near(cv('spheat', 'BTU/(lbm·°F)', 'J/(kg·K)', 1), 4186.8, 1e-13, '1 BTU/lbmF = 4186.8 J/kgK');
    near(cv('enthalpy', 'BTU/lbm', 'J/kg', 1), 2326.0, 1e-9, '1 BTU/lbm = 2326.0 J/kg');
    near(cv('entropy', 'BTU/(lbm·°R)', 'J/(kg·K)', 1), 4186.8, 1e-13, '1 BTU/lbmR = 4186.8 J/kgK');
    near(cv('concentration', 'mol/L', 'mol/m³', 1), 1000, 1e-15, '1 M = 1000 mol/m³');
    near(cv('torque', 'lbf·ft', 'N·m', 1), 1.3558179483314004, 1e-15, '1 lbf·ft = 1.3558179 N·m');
    near(cv('angle', 'deg', 'rad', 180), Math.PI, 1e-15, '180 deg = π rad');
    near(cv('frequency', 'rpm', 'Hz', 60), 1, 1e-15, '60 rpm = 1 Hz');
    near(cv('acceleration', 'g', 'm/s²', 1), 9.80665, 1e-15, '1 g = 9.80665 m/s²');
    near(cv('surftension', 'dyn/cm', 'mN/m', 1), 1, 1e-15, '1 dyn/cm = 1 mN/m');
    /* electrical / light / radiation */
    near(cv('current', 'abA', 'A', 1), 10, 1e-15, '1 abampere = 10 A');
    near(cv('charge', 'Ah', 'C', 1), 3600, 1e-15, '1 Ah = 3600 C');
    near(cv('voltage', 'statV', 'V', 1), 299.792458, 1e-15, '1 statvolt = 299.792458 V');
    near(cv('charge', 'statC', 'C', 1), 3.33564095198152e-10, 1e-14, '1 statcoulomb = 3.33564e-10 C');
    near(cv('capacitance', 'statF', 'F', 1), 1.11265005605362e-12, 1e-14, '1 statfarad = 1.11265e-12 F');
    near(cv('inductance', 'statH', 'H', 1), 8.98755178736818e11, 1e-14, '1 stathenry = 8.98755e11 H');
    near(cv('magflux', 'Mx', 'Wb', 1), 1e-8, 1e-15, '1 maxwell = 1e-8 Wb');
    near(cv('magfluxdensity', 'G', 'T', 1), 1e-4, 1e-15, '1 gauss = 1e-4 T');
    near(cv('magfield', 'Oe', 'A/m', 1), 79.57747154594767, 1e-14, '1 oersted = 1000/4π A/m');
    near(cv('illuminance', 'fc', 'lx', 1), 10.763910416709722, 1e-14, '1 foot-candle = 10.7639 lx');
    near(cv('luminance', 'fL', 'cd/m²', 1), 3.4262590996353905, 1e-13, '1 foot-lambert = 3.4263 cd/m²');
    near(cv('activity', 'Ci', 'Bq', 1), 3.7e10, 1e-15, '1 curie = 3.7e10 Bq');
    near(cv('activity', 'dpm', 'Bq', 60), 1, 1e-15, '60 dpm = 1 Bq');
    near(cv('exposure', 'R', 'C/kg', 1), 2.58e-4, 1e-15, '1 roentgen = 2.58e-4 C/kg');
    near(cv('equivdose', 'rem', 'Sv', 1), 0.01, 1e-15, '1 rem = 0.01 Sv');
    near(cv('absdose', 'rad', 'Gy', 1), 0.01, 1e-15, '1 rad = 0.01 Gy');
    near(cv('surfcontam', 'dpm/100cm²', 'Bq/m²', 1), 100 / 60, 1e-15, '1 dpm/100cm² = 1.6667 Bq/m²');
    near(cv('aircontam', 'pCi/L', 'Bq/m³', 1), 37, 1e-15, '1 pCi/L = 37 Bq/m³');
    near(cv('radioconc', 'pCi/g', 'Bq/kg', 1), 37, 1e-15, '1 pCi/g = 37 Bq/kg');
    /* non-linear engineering scales */
    near(cv('specificgravity', '°API', 'SG', 10), 1.0, 1e-14, '10 °API = SG 1.000');
    near(cv('specificgravity', 'SG', '°API', 0.85), 34.970588235294116, 1e-12, 'SG 0.85 = 34.9706 °API');
    near(cv('specificgravity', '°Bé', 'SG', 45), 1.45, 1e-14, '45 °Bé = SG 1.45');
    near(cv('vacuum', '% vac', 'kPa', 90), 10.1325, 1e-14, '90 % vacuum = 10.13 kPa abs');
    /* molar work */
    near(cv('molarmass', 'g/mol', 'kg/kmol', 1), 1, 1e-15, '1 g/mol = 1 kg/kmol');
    near(cv('molarmass', 'lb/lbmol', 'g/mol', 1), 1, 1e-15, '1 lb/lbmol = 1 g/mol');
    near(cv('molflow', 'lbmol/h', 'kmol/h', 1), 0.45359237, 1e-15, '1 lbmol/h = 0.4536 kmol/h');
    /* the exact case on the V1.35 screenshot: 604 ton(US)/hr */
    near(cv('massflow', 'ton(US)/h', 'kg/s', 604), 152.20545, 1e-6, 'photo: 604 ton(US)/hr = 152.2055 kg/sec');
    near(cv('massflow', 'ton(US)/h', 'kg/min', 604), 9132.3264, 1e-8, 'photo: = 9132.326 kg/min');
    near(cv('massflow', 'ton(US)/h', 'kg/h', 604), 547939.58, 1e-8, 'photo: = 547939.7 kg/hr');
    near(cv('massflow', 'ton(US)/h', 'g/s', 604), 152205.44, 1e-7, 'photo: = 152205.5 g/sec');
    near(cv('massflow', 'ton(US)/h', 't/h', 604), 547.93958, 1e-8, 'photo: = 547.9397 ton/hr');
    near(cv('massflow', 'ton(US)/h', 'lbm/s', 604), 335.55556, 1e-7, 'photo: = 335.5556 lb/sec');
    near(cv('massflow', 'ton(US)/h', 'lbm/min', 604), 20133.333, 1e-7, 'photo: = 20133.33 lb/min');
    near(cv('massflow', 'ton(US)/h', 'lbm/h', 604), 1208000, 1e-9, 'photo: = 1208000 lb/hr');
    near(cv('massflow', 'ton(US)/h', 'kg/s', 1200), 302.3949133, 1e-8, 'photo batch: 1200 ton(US)/hr = 302.3949 kg/s');

    /* ---------- 7. formatting ---------- */
    eq(UC.format(101325, 'auto'), '101325', 'format 101325');
    eq(UC.format(101325, 4), '101300', 'format 101325 @4');
    eq(UC.format(1 / 3, 4), '0.3333', 'format 1/3 @4');
    eq(UC.format(0, 'auto'), '0', 'format 0');
    eq(UC.format(6894.757293, 6), '6894.76', 'format psi @6');
    eq(UC.formatExp(547.93958), '5.4794E+002', 'exponential notation like V1.35');
    eq(UC.formatExp(0.000123456), '1.2346E-004', 'exponential for small values');
    eq(UC.formatExp(-1234567), '-1.2346E+006', 'exponential for negative values');
    eq(UC.formatExp(0), '', 'no exponential for zero');
    var P = UC.parseList('604, 1200');
    eq(JSON.stringify(P.nums), '[604,1200]', 'parse two values');
    eq(JSON.stringify(UC.parseList('100\n200\n300').nums), '[100,200,300]', 'parse line-separated values');
    eq(JSON.stringify(UC.parseList('10, abc, 30').invalid), '["abc"]', 'parse flags non-numeric tokens');

    /* ---------- 8. saturated steam, IAPWS-IF97 region 4 ---------- */
    var S = UC.steam;
    /* published saturation-table values (steam tables / IF97 verification table) */
    /* IAPWS-IF97 verification table (region 4) — these are the published check values */
    near(S.psat(275), 698.451167, 1e-5, 'steam: 275 K = 698.451 Pa');
    near(S.psat(300), 3536.58941, 1e-7, 'steam IF97: 300 K = 3536.58941 Pa');
    near(S.psat(500), 2638897.76, 1e-7, 'steam IF97: 500 K = 2.63889776 MPa');
    near(S.psat(600), 12344314.6, 1e-7, 'steam IF97: 600 K = 12.3443146 MPa');
    near(S.tsat(0.1e6), 372.755919, 1e-7, 'steam IF97: 0.1 MPa = 372.755919 K');
    near(S.tsat(1e6), 453.035632, 1e-7, 'steam IF97: 1 MPa = 453.035632 K');
    near(S.tsat(1e7), 584.149488, 1e-7, 'steam IF97: 10 MPa = 584.149488 K');
    /* everyday anchors every engineer knows */
    near(S.psat(273.16), 611.657, 1e-6, 'steam: 0.01 °C = 611.657 Pa (triple point)');
    near(S.psat(298.15) / 1000, 3.1699, 1e-4, 'steam: 25 °C = 3.1699 kPa');
    near(S.psat(373.15) / 1000, 101.418, 1e-4, 'steam: 100 °C = 101.418 kPa');
    near(S.psat(647.096) / 1e6, 22.064, 1e-6, 'steam: critical point 22.064 MPa');
    near(S.tsat(101325) - 273.15, 99.974, 1e-5, 'steam: 1 atm → 99.974 °C');
    near(S.tsat(1e6) - 273.15, 179.886, 1e-5, 'steam: 10 bar → 179.886 °C');
    near(S.tsat(1e7) - 273.15, 310.999, 1e-5, 'steam: 100 bar → 311.0 °C');
    near(S.tsat(22.064e6) - 273.15, 373.946, 1e-6, 'steam: 22.064 MPa → 373.946 °C');
    ok(isNaN(S.psat(700)), 'steam: above the critical temperature is refused');
    ok(isNaN(S.psat(-10)), 'steam: below 0 °C is refused');
    ok(isNaN(S.tsat(1e9)), 'steam: above the critical pressure is refused');
    var steamRt = 0;
    for (var i = 0; i < 60; i++) {
      var TK = 273.16 + i * 6.2;
      var back = S.tsat(S.psat(TK));
      steamRt = Math.max(steamRt, Math.abs(back - TK) / TK);
    }
    ok(steamRt < 1e-7, 'steam: T→p→T round trip closes (' + steamRt.toExponential(2) + ')');

    return {
      pass: pass, fail: fail, failures: failures.slice(0, 80),
      stats: {
        categories: UC.cats.length, units: catalogUnits, checkedUnits: checkedUnits,
        systems: sysChecked, pairs: pairs, sysTotals: sysTotals,
        steamRoundTrip: steamRt
      }
    };
  }

  global.runAccuracy = run;
})(typeof window !== 'undefined' ? window : this);
