import {
  Calculator,
  Bolt,
  Cable,
  Scaling,
  Gauge,
  Cpu,
  Repeat,
  Zap,
  Wrench,
  Cog,
  Droplets,
  CircleDot,
  BellRing,
  ClipboardList,
  Activity,
  GitCommitHorizontal,
  Database,
  BrainCircuit,
  Book,
  Users
} from 'lucide-react';


export const calculators = [
  { name: "ohmsLaw", icon: Bolt, description: 'voltageCurrentResistance', href: '/tools/ohms-law' },
  { name: 'cableSizing', icon: Cable, description: 'calculateRequiredCableGauge', href: '/tools/cable-sizing' },
  { name: 'powerFactor', icon: Scaling, description: 'improveSystemEfficiency', href: '/tools/power-factor' },
  { name: 'threePhasePower', icon: Zap, description: 'kwKvaAndPowerCalculations', href: '/tools/three-phase-power' },
  { name: 'motorCurrent', icon: Gauge, description: 'fullLoadCurrentEstimations', href: '/tools/motor-current' },
  { name: 'plcIoAddressing', icon: Cpu, description: 'convertAddressesFormats', href: '/tools/plc-io' },
  { name: 'unitConverter', icon: Repeat, description: 'pressureLengthTempMore', href: '/tools/unit-converter' },
];

export const maintenanceUtilities = [
  { name: 'beltAndPulley', icon: Cog, description: 'calculateSpeedAndRatios', href: '/tools/belt-pulley-speed' },
  { name: 'pumpFlowAndEfficiency', icon: Droplets, description: 'analyzePumpPerformance', href: '/tools/pump-flow' },
  { name: 'bearingLife', icon: CircleDot, description: 'estimateBearingLifespan', href: '/tools/bearing-life' },
  { name: 'motorRPMCalculator', icon: Zap, description: 'determineMotorSpeed', href: '/tools/motor-rpm' },
  { name: 'vibrationAnalysis', icon: Activity, description: 'identifyPotentialIssues', href: '/tools/vibration-analysis' },
  { name: 'shaftAlignment', icon: GitCommitHorizontal, description: 'calculateAndCorrectMisalignment', href: '/tools/shaft-alignment' },
  { name: 'lubricationReminders', icon: BellRing, description: 'setAndManageSchedules', href: '#' },
  { name: 'inspectionChecklists', icon: ClipboardList, description: 'standardizeInspections', href: '#' },
];
