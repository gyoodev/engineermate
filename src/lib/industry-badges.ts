export interface IndustryBadge {
  id: string;
  code: string;
  name: string;
  authority: string;
  description: string;
  colorClass: string;
  badgeClass: string;
  category: 'reliability' | 'automation' | 'electrical' | 'mechanical' | 'quality';
}

export const INDUSTRY_BADGES: Record<string, IndustryBadge> = {
  cmrp: {
    id: 'cmrp',
    code: 'CMRP',
    name: 'Certified Maintenance & Reliability Professional',
    authority: 'SMRP (Society for Maintenance & Reliability Professionals)',
    description: 'Accredited expertise in business management, manufacturing process reliability, equipment reliability, organization & leadership, and work management.',
    colorClass: 'text-amber-500 dark:text-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    category: 'reliability',
  },
  iso_vib: {
    id: 'iso_vib',
    code: 'ISO Vib Cat II/III',
    name: 'Vibration Analyst Cat II/III',
    authority: 'ISO 18436-2 (Vibration Institute / Mobius)',
    description: 'Certified in spectral vibration diagnosis, dynamic balancing, resonance analysis, and ISO 10816 machinery severity evaluation.',
    colorClass: 'text-blue-500 dark:text-blue-400',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
    category: 'mechanical',
  },
  plc_pro: {
    id: 'plc_pro',
    code: 'PLC/SCADA Pro',
    name: 'IEC 61131-3 Automation Specialist',
    authority: 'PLCopen & Industrial Automation Standards',
    description: 'Certified expertise in Ladder Logic (LD), Structured Text (SCL/ST), Function Block Diagrams (FBD), and fieldbus networking (PROFINET/Modbus).',
    colorClass: 'text-emerald-500 dark:text-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    category: 'automation',
  },
  master_elec: {
    id: 'master_elec',
    code: 'Master Electrician',
    name: 'Licensed Master Electrician & NFPA 70E',
    authority: 'National Electrical Code (NEC) & NFPA 70E',
    description: 'Licensed industrial electrician certified in high/low voltage switchgear, arc flash safety, motor control centers (MCC), and code compliance.',
    colorClass: 'text-orange-500 dark:text-orange-400',
    badgeClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
    category: 'electrical',
  },
  hydraulic_spec: {
    id: 'hydraulic_spec',
    code: 'Fluid Power Spec',
    name: 'Certified Fluid Power Specialist (CFPS)',
    authority: 'IFPS (International Fluid Power Society)',
    description: 'Expert in industrial hydraulic power units, proportional valving, hydrostatic drives, Darcy-Weisbach flow dynamics, and pneumatic automation.',
    colorClass: 'text-cyan-500 dark:text-cyan-400',
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
    category: 'mechanical',
  },
  thermo_l2: {
    id: 'thermo_l2',
    code: 'Thermographer L-II',
    name: 'Level II Certified Thermographer',
    authority: 'ASNT / ISO 18436-7 (Infrared Thermography)',
    description: 'Qualified in infrared thermal imaging diagnostics, electrical hotspot evaluation, and mechanical thermal anomaly detection.',
    colorClass: 'text-rose-500 dark:text-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    category: 'reliability',
  },
  six_sigma: {
    id: 'six_sigma',
    code: 'Six Sigma DMAIC',
    name: 'Lean Six Sigma Green/Black Belt',
    authority: 'ASQ / IASSC Quality Standard',
    description: 'Certified in Root Cause Analysis (RCA), FMEA risk matrixing, Weibull failure distribution modeling, and statistical process control.',
    colorClass: 'text-purple-500 dark:text-purple-400',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
    category: 'quality',
  },
  hvacr_spec: {
    id: 'hvacr_spec',
    code: 'HVAC/R Specialist',
    name: 'Industrial Chiller & HVAC/R Specialist',
    authority: 'ASHRAE / EPA Section 608 Universal',
    description: 'Certified in industrial centrifugal chillers, cooling towers, refrigerant management, psychrometrics, and thermodynamic heat exchangers.',
    colorClass: 'text-teal-500 dark:text-teal-400',
    badgeClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30',
    category: 'mechanical',
  },
};

export function getIndustryBadge(badgeId: string): IndustryBadge | undefined {
  return INDUSTRY_BADGES[badgeId];
}

export function getAllIndustryBadges(): IndustryBadge[] {
  return Object.values(INDUSTRY_BADGES);
}
