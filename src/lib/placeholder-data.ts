export const equipmentData = [
  { id: 'PMP-001', name: 'Main Coolant Pump', type: 'Centrifugal Pump', lastMaintenance: '2024-05-15', status: 'Operational' },
  { id: 'MOT-003', name: 'Conveyor Belt Motor', type: 'AC Induction Motor', lastMaintenance: '2024-04-22', status: 'Operational' },
  { id: 'FAN-002', name: 'Exhaust Fan Unit', type: 'Axial Fan', lastMaintenance: '2024-06-01', status: 'Warning' },
  { id: 'CMP-001', name: 'Primary Air Compressor', type: 'Rotary Screw Compressor', lastMaintenance: '2024-03-10', status: 'Operational' },
  { id: 'MOT-007', name: 'Grinder Motor', type: 'DC Motor', lastMaintenance: '2024-05-30', status: 'Maintenance Due' },
];

export const communityThreads = {
  motors: [
    { id: 1, title: 'Troubleshooting VFD Faults on Siemens Drives', author: 'ElecMaster', replies: 12, lastPost: '2 hours ago' },
    { id: 2, title: 'Best practices for motor alignment?', author: 'MechGuru', replies: 8, lastPost: '1 day ago' },
    { id: 3, title: 'Sharing custom motor starter circuit diagram', author: 'CircuitWizard', replies: 5, lastPost: '3 days ago' },
  ],
  plcs: [
    { id: 1, title: 'Allen-Bradley vs. Siemens: Which is better for new projects?', author: 'PLC_Pro', replies: 25, lastPost: '5 hours ago' },
    { id: 2, title: 'Ladder Logic tips for beginners', author: 'AutoNewbie', replies: 15, lastPost: '2 days ago' },
  ],
  powerSystems: [
    { id: 1, title: 'Harmonic distortion from non-linear loads', author: 'PowerQuality', replies: 7, lastPost: '4 days ago' },
    { id: 2, title: 'Fuse sizing for transformer protection', author: 'SafeEngineer', replies: 11, lastPost: '1 week ago' },
  ],
};

export const referenceLibrary = {
  electrical: {
    title: 'Electrical Symbols',
    content: 'A comprehensive guide to common electrical symbols found in schematics and diagrams.',
    items: [
      { title: 'Resistors', content: 'Fixed, Variable, and Tapped resistor symbols.' },
      { title: 'Capacitors', content: 'Polarized and non-polarized capacitor symbols.' },
      { title: 'Inductors', content: 'Air core, iron core, and variable inductor symbols.' },
      { title: 'Switches', content: 'SPST, SPDT, DPST, DPDT, and push-button switch symbols.' },
    ],
  },
  plc: {
    title: 'PLC Basics',
    content: 'Fundamental concepts of Programmable Logic Controllers.',
    items: [
      { title: 'What is a PLC?', content: 'An overview of PLCs and their role in automation.' },
      { title: 'Basic Components', content: 'CPU, Input/Output modules, Power Supply, and Programming Device.' },
      { title: 'Ladder Logic', content: 'Introduction to the most common PLC programming language.' },
    ],
  },
  safety: {
    title: 'Safety Procedures',
    content: 'Essential safety guidelines for electrical and mechanical work.',
    items: [
      { title: 'Lockout/Tagout (LOTO)', content: 'Procedures for de-energizing equipment before maintenance.' },
      { title: 'Arc Flash Safety', content: 'Understanding and mitigating the risks of arc flash events.' },
      { title: 'Personal Protective Equipment (PPE)', content: 'Required PPE for various engineering tasks.' },
    ],
  },
};
