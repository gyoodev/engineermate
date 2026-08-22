import fs from 'fs';
import path from 'path';

const toolMappings = [
  { file: 'src/app/tools/ohms-law/page.tsx', key: 'ohmsLaw' },
  { file: 'src/app/tools/three-phase-power/page.tsx', key: 'threePhasePower' },
  { file: 'src/app/tools/cable-sizing/page.tsx', key: 'cableSizing' },
  { file: 'src/app/tools/motor-current/page.tsx', key: 'motorCurrent' },
  { file: 'src/app/tools/motor-rpm/page.tsx', key: 'motorRpm' },
  { file: 'src/app/tools/power-factor/page.tsx', key: 'powerFactor' },
  { file: 'src/app/tools/resistor-color-code/page.tsx', key: 'resistorColorCode' },
  { file: 'src/app/tools/series-parallel-calculator/page.tsx', key: 'seriesParallel' },
  { file: 'src/app/tools/plc-io/page.tsx', key: 'plcIo' },
  { file: 'src/app/tools/plc-timer-converter/page.tsx', key: 'plcTimerConverter' },
  { file: 'src/app/tools/unit-converter/page.tsx', key: 'unitConverter' },
  { file: 'src/app/tools/bearing-life/page.tsx', key: 'bearingLife' },
  { file: 'src/app/tools/belt-length-calculator/page.tsx', key: 'beltLength' },
  { file: 'src/app/tools/belt-pulley-speed/page.tsx', key: 'beltPulleySpeed' },
  { file: 'src/app/tools/pump-flow/page.tsx', key: 'pumpFlow' },
  { file: 'src/app/tools/torque-converter/page.tsx', key: 'torqueConverter' },
  { file: 'src/app/tools/thermal-expansion/page.tsx', key: 'thermalExpansion' },
  { file: 'src/app/tools/shaft-alignment/page.tsx', key: 'shaftAlignment' },
  { file: 'src/app/tools/vibration-analysis/page.tsx', key: 'vibrationAnalysis' },
  { file: 'src/app/tools/hydraulic-simulator/page.tsx', key: 'hydraulicSimulator' },
  { file: 'src/app/tools/ai-copilot/page.tsx', key: 'aiCopilot' },
  { file: 'src/app/tools/part-recognizer/page.tsx', key: 'partRecognizer' },
  { file: 'src/app/tools/barcode-scanner/page.tsx', key: 'barcodeScanner' },
  { file: 'src/app/tools/reliability-mtbf-mttr/page.tsx', key: 'reliabilityMtbfMttr' },
  { file: 'src/app/predictive-maintenance/page.tsx', key: 'predictiveMaintenance' },
];

for (const { file, key } of toolMappings) {
  const filePath = path.resolve(file);
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    continue;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('<ToolHelpBanner')) {
    // If not already having toolKey
    if (!content.includes(`toolKey="${key}"`)) {
      content = content.replace('<ToolHelpBanner', `<ToolHelpBanner\n        toolKey="${key}"`);
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated ${file} with toolKey="${key}"`);
    } else {
      console.log(`Already has toolKey: ${file}`);
    }
  } else {
    console.warn(`No <ToolHelpBanner in ${file}`);
  }
}

console.log('Done updating toolKey props!');
