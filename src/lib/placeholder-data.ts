export const equipmentData = [
  { id: 'PMP-001', name: 'Main Coolant Pump', type: 'Centrifugal Pump', lastMaintenance: '2024-05-15', status: 'Operational' },
  { id: 'MOT-003', name: 'Conveyor Belt Motor', type: 'AC Induction Motor', lastMaintenance: '2024-04-22', status: 'Operational' },
  { id: 'FAN-002', name: 'Exhaust Fan Unit', type: 'Axial Fan', lastMaintenance: '2024-06-01', status: 'Warning' },
  { id: 'CMP-001', name: 'Primary Air Compressor', type: 'Rotary Screw Compressor', lastMaintenance: '2024-03-10', status: 'Operational' },
  { id: 'MOT-007', name: 'Grinder Motor', type: 'DC Motor', lastMaintenance: '2024-05-30', status: 'Maintenance Due' },
];

export const referenceLibrary = {
  electrical: {
    title: 'Electrical Engineering Principles',
    content: 'A comprehensive guide to common electrical symbols, laws, and components used in schematics and diagrams.',
    items: [
      { title: 'Ohm\'s Law', content: 'Defines the relationship between voltage (V), current (I), and resistance (R). Formula: V = I * R. This is the cornerstone of circuit analysis.' },
      { title: 'Kirchhoff\'s Laws', content: '1. Current Law (KCL): The sum of currents entering a junction equals the sum of currents leaving it.\n2. Voltage Law (KVL): The sum of all voltages around a closed loop in a circuit is zero.' },
      { title: 'Resistors', content: 'Passive components that create resistance in the flow of electric current. Symbols include fixed, variable (potentiometer), and tapped resistors.' },
      { title: 'Capacitors', content: 'Components that store electrical energy in an electric field. Symbols distinguish between polarized (e.g., electrolytic) and non-polarized capacitors.' },
      { title: 'Inductors', content: 'Components that store energy in a magnetic field when electric current flows through it. Symbols include air core, iron core, and variable inductors.' },
      { title: 'Switches', content: 'Devices for making and breaking the connection in an electric circuit. Common types: SPST (Single Pole, Single Throw), SPDT (Single Pole, Double Throw), and push-button switches.' },
      { title: 'Three-Phase Power', content: 'A common method of alternating-current electric power generation, transmission, and distribution. It is more economical than single-phase as it uses less conductor material to transmit the same amount of power.' },
    ],
  },
  plc: {
    title: 'PLC Fundamentals',
    content: 'An introduction to Programmable Logic Controllers, their architecture, and programming.',
    items: [
      { title: 'What is a PLC?', content: 'A ruggedized industrial computer used to automate specific processes, machine functions, or even an entire production line.' },
      { title: 'PLC Architecture', content: 'Core components include: \n- Central Processing Unit (CPU): The brain of the PLC.\n- Input/Output (I/O) Modules: Interface between the CPU and physical devices (sensors, switches, motors).\n- Power Supply: Provides power to the CPU and I/O modules.\n- Programming Device: A computer used to write and download the program to the PLC.' },
      { title: 'Ladder Logic (LAD)', content: 'The most common PLC programming language, resembling electrical relay logic schematics. It consists of "rungs" of logic, read from left to right.' },
      { title: 'Function Block Diagram (FBD)', content: 'A graphical language that shows signal and data flows through function blocks (pre-defined operations). It is useful for representing complex control algorithms.' },
      { title: 'PLC Scan Cycle', content: 'The repetitive process a PLC follows: \n1. Read Inputs: Checks the state of all input devices.\n2. Execute Program: Runs the user-written logic.\n3. Update Outputs: Energizes or de-energizes output devices based on the program logic.\n4. Communication & Diagnostics.' },
    ],
  },
  safety: {
    title: 'Industrial Safety Procedures',
    content: 'Essential safety guidelines and standards for electrical and mechanical work environments.',
    items: [
      { title: 'Lockout/Tagout (LOTO)', content: 'A critical safety procedure used to ensure that dangerous machines are properly shut off and not able to be started up again prior to the completion of maintenance or servicing work. It involves placing a lock and a tag on an energy-isolating device.' },
      { title: 'Arc Flash Safety (NFPA 70E)', content: 'Standards for electrical safety in the workplace. Arc flash is a dangerous condition associated with the release of energy caused by an electric arc. Key steps include risk assessment, establishing arc flash boundaries, and using appropriate Personal Protective Equipment (PPE).' },
      { title: 'Personal Protective Equipment (PPE)', content: 'Equipment worn to minimize exposure to hazards. Examples include: \n- Hard hats for head protection.\n- Safety glasses/goggles for eye protection.\n- Insulated gloves and footwear for electrical work.\n- Hearing protection in loud environments.' },
      { title: 'Machine Guarding', content: 'The use of guards (barriers, covers, etc.) to protect personnel from hazards created by moving machinery parts, such as pinch points, rotating parts, and flying chips or sparks.' },
    ],
  },
  mechanical: {
    title: 'Mechanical Principles',
    content: 'Fundamental concepts related to mechanical components, systems, and materials.',
    items: [
      { title: 'Types of Bearings', content: 'Bearings reduce friction between moving parts. Common types include: \n- Ball Bearings: Use balls to separate bearing races, suitable for high-speed applications.\n- Roller Bearings: Use cylinders, good for high radial loads.\n- Thrust Bearings: Designed to support axial loads.' },
      { title: 'Gear Types and Ratios', content: 'Gears transmit torque and change speed. Common types: \n- Spur Gears: Straight teeth, for parallel shafts.\n- Helical Gears: Angled teeth, for smoother operation at high speeds.\n- Bevel Gears: Cone-shaped, for changing the direction of rotation.\n- Gear Ratio: The ratio of the number of teeth on the driven gear to the driver gear, determining speed and torque multiplication.' },
      { title: 'Fluid Power: Hydraulics vs. Pneumatics', content: 'Hydraulics use incompressible liquids (like oil) to transmit force, offering high power and precision.\nPneumatics use compressible gas (like air), which is faster and cleaner but less precise and powerful.' },
      { title: 'Material Properties', content: 'Key properties to consider when selecting materials: \n- Strength: Ability to withstand an applied load without failure.\n- Hardness: Resistance to localized plastic deformation such as scratching or indentation.\n- Toughness: Ability to absorb energy and plastically deform without fracturing.\n- Ductility: Ability to deform under tensile stress.' },
    ]
  }
};
