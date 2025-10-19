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
      { title: 'Ohm\'s Law', content: 'Defines the relationship between voltage (V), current (I), and resistance (R).\n\nFormula: V = I * R\n- V: Voltage in Volts (V)\n- I: Current in Amperes (A)\n- R: Resistance in Ohms (Ω)\n\nThis is the cornerstone of circuit analysis. It can be rearranged to solve for any variable (I = V / R, R = V / I).' },
      { title: 'Kirchhoff\'s Laws', content: '1. Current Law (KCL): The sum of currents entering a junction (or node) equals the sum of currents leaving it. This is based on the conservation of charge. (ΣI_in = ΣI_out)\n\n2. Voltage Law (KVL): The sum of all voltage drops around any closed loop in a circuit is equal to the sum of the voltage rises in that same loop. This is based on the conservation of energy. (ΣV_rises = ΣV_drops)' },
      { title: 'Resistors', content: 'Passive components that create resistance in the flow of electric current. Standard resistor color codes use bands to indicate resistance value and tolerance. For a 4-band resistor: Bands 1 & 2 are significant digits, Band 3 is the multiplier, and Band 4 is the tolerance.' },
      { title: 'Capacitors', content: 'Components that store electrical energy in an electric field. The ability to store energy is called capacitance, measured in Farads (F). Symbols distinguish between polarized (e.g., electrolytic) and non-polarized capacitors. Polarized capacitors must be connected in the correct polarity.' },
      { title: 'Inductors', content: 'Components that store energy in a magnetic field when electric current flows through it. This property is called inductance, measured in Henrys (H). They resist changes in current. Symbols include air core, iron core, and variable inductors.' },
      { title: 'Switches', content: 'Devices for making and breaking the connection in an electric circuit. Common types: \n- SPST (Single Pole, Single Throw): Simple on/off.\n- SPDT (Single Pole, Double Throw): Selects between two paths.\n- DPDT (Double Pole, Double Throw): Two independent SPDT switches in one.\n- Push-button switches can be normally open (NO) or normally closed (NC).' },
      { title: 'Three-Phase Power', content: 'A common method of alternating-current electric power generation, transmission, and distribution. It provides more constant power delivery than single-phase. Common configurations are Wye (Star), which has a neutral point, and Delta, which does not.' },
    ],
  },
  plc: {
    title: 'PLC Fundamentals',
    content: 'An introduction to Programmable Logic Controllers, their architecture, and programming.',
    items: [
      { title: 'What is a PLC?', content: 'A ruggedized industrial computer used to automate specific processes, machine functions, or even an entire production line. It continuously monitors the state of input devices and makes decisions based upon a custom program to control the state of output devices.' },
      { title: 'PLC Architecture', content: 'Core components include: \n- Central Processing Unit (CPU): The brain of the PLC, executes the program and makes logic decisions.\n- Input/Output (I/O) Modules: Interface between the CPU and physical devices. Input modules read signals from sensors, switches, etc. Output modules send signals to motors, lights, valves, etc.\n- Power Supply: Provides regulated DC power to the CPU and I/O modules.\n- Programming Device: A computer used to write, download, and monitor the program to the PLC.' },
      { title: 'Ladder Logic (LAD)', content: 'The most common PLC programming language, resembling electrical relay logic schematics. It consists of "rungs" of logic, read from left to right. Key elements are contacts (representing inputs or internal bits) and coils (representing outputs or internal bits). Rungs are evaluated sequentially as part of the PLC scan cycle.' },
      { title: 'Function Block Diagram (FBD)', content: 'A graphical language that shows signal and data flows through function blocks. Blocks are pre-defined operations (e.g., timers, counters, PID controllers). It is useful for representing complex control algorithms and continuous processes.' },
      { title: 'PLC Scan Cycle', content: 'The repetitive process a PLC follows: \n1. Read Inputs: Checks the state of all physical input devices and updates the input image table.\n2. Execute Program: Runs the user-written logic one rung at a time, using the input image table and updating the output image table.\n3. Update Outputs: Energizes or de-energizes physical output devices based on the updated output image table.\n4. Communication & Diagnostics: Manages communication with other devices and performs internal self-checks.' },
      { title: 'Timers and Counters', content: 'Fundamental function blocks in PLC programming.\n- Timers: Used to control actions for a specific duration. Common types are On-Delay (TON), Off-Delay (TOF), and Retentive Timer On (RTO). They have a Preset value (target time) and an Accumulator value (elapsed time).\n- Counters: Used to count events. Common types are Count-Up (CTU), Count-Down (CTD), and Count-Up/Down (CTUD). They have a Preset value (target count) and an Accumulator value (current count).' },
      { title: 'Data Types', content: 'PLCs use various data types to store information:\n- BOOL: A single bit, representing 0 (false) or 1 (true).\n- INT: Integer (16-bit signed number).\n- DINT: Double Integer (32-bit signed number).\n- REAL: Floating-point number (32-bit) for representing numbers with decimal points.\n- STRING: A sequence of characters.\n- TIMER/COUNTER: Special structures that hold all data associated with a timer or counter instruction (preset, accumulator, status bits).' },
      { title: 'PID Control', content: 'Proportional-Integral-Derivative (PID) control is a widely used feedback control algorithm. PLCs often have a dedicated PID function block to control process variables like temperature, pressure, or flow.\n- Proportional (P): Reacts to the current error.\n- Integral (I): Reacts to the accumulation of past errors.\n- Derivative (D): Reacts to the rate of change of the error.\nTuning a PID loop involves adjusting these three parameters to achieve a fast, stable response.' },
    ],
  },
  safety: {
    title: 'Industrial Safety Procedures',
    content: 'Essential safety guidelines and standards for electrical and mechanical work environments.',
    items: [
      { title: 'Lockout/Tagout (LOTO)', content: 'A critical safety procedure used to ensure that dangerous machines are properly shut off and not able to be started up again prior to the completion of maintenance or servicing work. It involves placing a lock and a tag on an energy-isolating device (e.g., circuit breaker, valve) to prevent the release of hazardous energy.' },
      { title: 'Arc Flash Safety (NFPA 70E)', content: 'Standards for electrical safety in the workplace. An arc flash is a dangerous condition caused by the release of energy from an electric arc. Key steps include risk assessment, establishing arc flash boundaries (Limited, Restricted, Arc Flash Boundary), and using appropriate Personal Protective Equipment (PPE) rated for the potential incident energy.' },
      { title: 'Personal Protective Equipment (PPE)', content: 'Equipment worn to minimize exposure to hazards. The selection of PPE is based on the specific hazards present. Examples include: \n- Hard hats for head protection from falling objects.\n- Safety glasses/goggles for eye protection from impacts or splashes.\n- Voltage-rated insulated gloves and footwear for electrical work.\n- Hearing protection (earplugs/earmuffs) in high-noise environments.' },
      { title: 'Machine Guarding', content: 'The use of guards (barriers, covers, light curtains, etc.) to protect personnel from hazards created by moving machinery parts, such as pinch points, rotating parts, and flying chips or sparks. Any guard that can be removed must be interlocked to stop the machine if it is opened or removed.' },
    ],
  },
  mechanical: {
    title: 'Mechanical Principles',
    content: 'Fundamental concepts related to mechanical components, systems, and materials.',
    items: [
      { title: 'Types of Bearings', content: 'Bearings reduce friction between moving parts. Common types include: \n- Ball Bearings: Use balls to separate bearing races, suitable for high-speed, lower-load applications. Deep-groove ball bearings handle both radial and axial loads.\n- Roller Bearings: Use cylinders instead of balls, ideal for high radial load applications. Types include cylindrical, spherical, tapered, and needle roller bearings.\n- Thrust Bearings: Designed specifically to support axial loads.' },
      { title: 'Gear Types and Ratios', content: 'Gears transmit torque and change speed. Common types: \n- Spur Gears: Straight teeth, for parallel shafts. Simple and common.\n- Helical Gears: Angled teeth, for smoother, quieter operation at high speeds.\n- Bevel Gears: Cone-shaped, for changing the direction of rotation, typically at a 90-degree angle.\n- Worm Gears: Used for large gear reductions in a small space.\n- Gear Ratio: (Number of teeth on driven gear) / (Number of teeth on driver gear). A ratio > 1 reduces speed and increases torque.' },
      { title: 'Fluid Power: Hydraulics vs. Pneumatics', content: 'Hydraulics use incompressible liquids (like oil) to transmit force, offering high power density, high force, and precise control. Used in heavy equipment.\nPneumatics use compressible gas (like air), which is faster, cleaner, and less expensive, but less precise and powerful due to gas compressibility. Used in factory automation.' },
      { title: 'Material Properties', content: 'Key properties to consider when selecting materials: \n- Strength: Ability to withstand an applied load without failure. (Tensile, Compressive, Shear strength)\n- Hardness: Resistance to localized plastic deformation such as scratching or indentation.\n- Toughness: Ability to absorb energy and plastically deform without fracturing. It is the opposite of brittleness.\n- Ductility: Ability to deform under tensile stress (e.g., be drawn into a wire). Measured by percent elongation.' },
    ]
  }
};
