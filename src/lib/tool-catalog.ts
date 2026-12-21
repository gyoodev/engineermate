import { electricalCalculators, maintenanceUtilities } from './app-data';
import { resolvePlan, type ToolPlan } from './tool-access';

// Several catalog entries open the same solver. Keep a single setting per page,
// including the original Firestore document IDs used before the catalog grew.
const rams = '/tools/reliability-mtbf-mttr';
export const matePlusListings = [
  [rams, 'MTTR Calculator', 'Average repair duration and maintainability KPI.'],
  [rams, 'MTBF Calculator', 'Mean operating time between failures.'],
  [rams, 'Failure Rate (λ) Calculator', 'Failure frequency, FIT rate and annualized failure probability.'],
  [rams, 'Industrial RAMS Suite', 'MTBF, MTTR, MTTF, availability and mission reliability curves.'],
  ['/tools/ai-copilot', 'AI Engineering Diagnostics Co-Pilot', 'Failure-mode ranking and corrective maintenance SOP guidance.'],
  ['/tools/hydraulic-simulator', 'Hydraulic & Pipe Flow Simulator', 'Darcy-Weisbach losses, Reynolds regime and pump power sizing.'],
  ['/predictive-maintenance', 'Predictive Failure Analysis', 'Telemetry-based degradation and maintenance-window analysis.'],
  ['/tools/part-recognizer', 'AI Component & Part Recognizer', 'Identify machinery parts and review likely specifications.'],
  ['/tools/vibration-analysis', 'ISO 10816 Vibration Analyzer', 'RMS vibration severity classification for rotating equipment.'],
  ['/tools/shaft-alignment', 'Precision Shaft Alignment Solver', 'Rim-and-face alignment and shim correction calculations.'],
  ['/tools/bearing-life', 'ISO 281 Bearing Life', 'L10 and L10h bearing fatigue-life estimation.'],
  ['/tools/belt-pulley-speed', 'Pulley & Belt Speed Calculator', 'Transmission speed, torque ratio and belt geometry.'],
  ['/tools/pump-flow', 'Centrifugal Pump Curves', 'Pump performance, hydraulic power and total dynamic head.'],
  ['/tools/thermal-expansion', 'Thermal Expansion Calculator', 'Shaft growth and clearance changes across temperature.'],
  ['/tools/ai-maintenance-report', 'AI Maintenance Report Generator', 'Field symptoms, measurements and photos into a structured report.'],
  ['/tools/machine-health-score', 'Machine Health Score Dashboard', 'Weighted asset health score from telemetry and failure history.'],
  ['/tools/sensor-anomaly-detector', 'Sensor Trend & Anomaly Detector', 'CSV sensor analysis with trend and two-sigma anomaly detection.'],
  ['/tools/spare-parts-optimizer', 'Spare Parts Optimization', 'Safety stock, reorder point, criticality and inventory value.'],
  ['/tools/plc-modbus-diagnostics', 'PLC / Modbus Diagnostic Assistant', 'Alarm codes, registers, I/O status and troubleshooting sequence.'],
  ['/tools/electrical-fault-analyzer', 'Electrical Fault Analyzer', 'Three-phase short-circuit current and breaker capacity estimate.'],
  ['/tools/pump-system-optimizer', 'Pump System Curve Optimizer', 'System head, pump head margin, velocity and hydraulic power.'],
  ['/tools/maintenance-sop-builder', 'Digital Maintenance SOP Builder', 'Safety controls, work steps and print-ready SOP export.'],
] as const;

export const unpublishedTools = [
  { href: '/tools/harmonic-distortion', title: 'IEEE 519 THD Analyzer' },
  { href: '/tools/cable-thermal-derating', title: 'IEC 60364 Cable Thermal Derating' },
];

export type Tool = {
  id: string;
  href: string;
  title: string;
  category: 'electrical' | 'maintenance' | 'mateplus' | 'workbench';
  detail?: string;
  descriptionKey?: string;
};

const byPath = new Map<string, Tool>();
for (const item of [...electricalCalculators, ...maintenanceUtilities]) {
  if (item.href === '#') continue;
  byPath.set(item.href, {
    id: item.name, href: item.href,
    title: item.href.slice('/tools/'.length).replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase()),
    category: electricalCalculators.includes(item) ? 'electrical' : 'maintenance',
    descriptionKey: item.description,
  });
}
for (const [href, title, detail] of matePlusListings) {
  byPath.set(href, {
    id: byPath.get(href)?.id ?? href.split('/').pop()!,
    href, title, detail, category: 'mateplus',
  });
}
for (const [slug, title] of [['barcode-scanner', 'Barcode & QR Scanner'], ['power-factor', 'Power Factor']]) {
  const href = `/tools/${slug}`;
  byPath.set(href, { href, title, id: slug, category: 'mateplus' });
}
export const pageTools = Array.from(byPath.values());

// Preserve actual access before overrides: cable sizing had a premium guard,
// while the pulley calculator was public despite being listed in the Mate+ hub.
const premiumDefaults = new Set(pageTools
  .filter(tool => (tool.category === 'mateplus' && tool.id !== 'beltAndPulley') || tool.id === 'cableSizing')
  .map(tool => tool.id));

export type Plans = ReadonlyMap<string, ToolPlan>;
export function requiredPlan(id: string, override?: unknown) {
  return resolvePlan(override, premiumDefaults.has(id) ? 'mate+' : 'free');
}

export function planForUrl(href: string, plans: Plans): ToolPlan {
  const id = toolId(href);
  return id ? requiredPlan(id, plans.get(id)) : 'free';
}

export function toolId(url: string) {
  const path = url.split('?')[0];
  if (path.startsWith('/workbench#')) return `workbench-${path.slice('/workbench#'.length)}`;
  return byPath.get(path.split('#')[0].replace(/\/+$/, ''))?.id;
}

export function available(url: string, disabled: ReadonlySet<string> | null) {
  if (unpublishedTools.some(tool => tool.href === url)) return false;
  const id = toolId(url);
  return !id || (!!disabled && !disabled.has(id));
}
