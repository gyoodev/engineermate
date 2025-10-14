export const equipmentData = [
  { id: 'PMP-001', name: 'Main Coolant Pump', type: 'Centrifugal Pump', lastMaintenance: '2024-05-15', status: 'Operational' },
  { id: 'MOT-003', name: 'Conveyor Belt Motor', type: 'AC Induction Motor', lastMaintenance: '2024-04-22', status: 'Operational' },
  { id: 'FAN-002', name: 'Exhaust Fan Unit', type: 'Axial Fan', lastMaintenance: '2024-06-01', status: 'Warning' },
  { id: 'CMP-001', name: 'Primary Air Compressor', type: 'Rotary Screw Compressor', lastMaintenance: '2024-03-10', status: 'Operational' },
  { id: 'MOT-007', name: 'Grinder Motor', type: 'DC Motor', lastMaintenance: '2024-05-30', status: 'Maintenance Due' },
];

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
