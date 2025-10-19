
import {
  Bolt,
  Cable,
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
  Scaling,
  Timer,
  Palette,
  Combine,
  RotateCw,
  Thermometer,
  Ruler,
} from 'lucide-react';


export const electricalCalculators = [
  { name: "ohmsLaw", icon: Bolt, description: 'voltageCurrentResistance', href: '/tools/ohms-law' },
  { name: 'cableSizing', icon: Cable, description: 'calculateRequiredCableGauge', href: '/tools/cable-sizing' },
  { name: 'threePhasePower', icon: Zap, description: 'kwKvaAndPowerCalculations', href: '/tools/three-phase-power' },
  { name: 'motorCurrent', icon: Cpu, description: 'fullLoadCurrentEstimations', href: '/tools/motor-current' },
  { name: 'powerFactor', icon: Scaling, description: 'improveSystemEfficiency', href: '/tools/power-factor' },
  { name: 'plcIoAddressing', icon: Cpu, description: 'convertAddressesFormats', href: '/tools/plc-io' },
  { name: 'plcTimerConverter', icon: Timer, description: 'convertPresetToDuration', href: '/tools/plc-timer-converter' },
  { name: 'resistorColorCode', icon: Palette, description: 'readResistorValues', href: '/tools/resistor-color-code' },
  { name: 'seriesParallelCalculator', icon: Combine, description: 'calculateCombinedResistance', href: '/tools/series-parallel-calculator' },
  { name: 'unitConverter', icon: Repeat, description: 'pressureLengthTempMore', href: '/tools/unit-converter' },
];

export const maintenanceUtilities = [
  { name: 'beltAndPulley', icon: Cog, description: 'calculateSpeedAndRatios', href: '/tools/belt-pulley-speed' },
  { name: 'pumpFlowAndEfficiency', icon: Droplets, description: 'analyzePumpPerformance', href: '/tools/pump-flow' },
  { name: 'bearingLife', icon: CircleDot, description: 'estimateBearingLifespan', href: '/tools/bearing-life' },
  { name: 'motorRPMCalculator', icon: Zap, description: 'determineMotorSpeed', href: '/tools/motor-rpm' },
  { name: 'vibrationAnalysis', icon: Activity, description: 'identifyPotentialIssues', href: '/tools/vibration-analysis' },
  { name: 'shaftAlignment', icon: GitCommitHorizontal, description: 'calculateAndCorrectMisalignment', href: '/tools/shaft-alignment' },
  { name: 'torqueConverter', icon: RotateCw, description: 'convertTorqueUnits', href: '/tools/torque-converter' },
  { name: 'beltLengthCalculator', icon: Ruler, description: 'calculateBeltLength', href: '/tools/belt-length-calculator' },
  { name: 'thermalExpansion', icon: Thermometer, description: 'calculateThermalExpansion', href: '/tools/thermal-expansion' },
  { name: 'lubricationReminders', icon: BellRing, description: 'setAndManageSchedules', href: '#' },
  { name: 'inspectionChecklists', icon: ClipboardList, description: 'standardizeInspections', href: '#' },
];
