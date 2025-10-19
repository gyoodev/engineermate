
export const equipmentData = [
  { id: 'PMP-001', name: 'Main Coolant Pump', type: 'Centrifugal Pump', lastMaintenance: '2024-05-15', status: 'Operational' },
  { id: 'MOT-003', name: 'Conveyor Belt Motor', type: 'AC Induction Motor', lastMaintenance: '2024-04-22', status: 'Operational' },
  { id: 'FAN-002', name: 'Exhaust Fan Unit', type: 'Axial Fan', lastMaintenance: '2024-06-01', status: 'Warning' },
  { id: 'CMP-001', name: 'Primary Air Compressor', type: 'Rotary Screw Compressor', lastMaintenance: '2024-03-10', status: 'Operational' },
  { id: 'MOT-007', name: 'Grinder Motor', type: 'DC Motor', lastMaintenance: '2024-05-30', status: 'Maintenance Due' },
];

// This data is now managed by translation files (en.json, bg.json)
// The reference/page.tsx component will pull content from there.
export const referenceLibrary = {};
