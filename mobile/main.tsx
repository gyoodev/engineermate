import { useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ChevronRight, WifiOff } from 'lucide-react';
import { LanguageProvider, SUPPORTED_LANGUAGES, useLanguage, useTranslation, useUiText } from '@/hooks/use-translation';
import { site } from './origin';
import { electricalCalculators, maintenanceUtilities } from '@/lib/app-data';
import { requiredPlan } from '@/lib/tool-catalog';
import { Toaster } from '@/components/ui/toaster';
import Ohms from '@/app/tools/ohms-law/page';
import Power from '@/app/tools/three-phase-power/page';
import Current from '@/app/tools/motor-current/page';
import Modbus from '@/app/tools/modbus-calculator/page';
import Scaling from '@/app/tools/analog-signal-scaling/page';
import IO from '@/app/tools/plc-io/page';
import Timer from '@/app/tools/plc-timer-converter/page';
import Trace from '@/app/tools/pcb-trace-width/page';
import Smd from '@/app/tools/smd-code-calculator/page';
import Resistor from '@/app/tools/resistor-color-code/page';
import Series from '@/app/tools/series-parallel-calculator/page';
import Units from '@/app/tools/unit-converter/page';
import Pulley from '@/app/tools/belt-pulley-speed/page';
import RPM from '@/app/tools/motor-rpm/page';
import Torque from '@/app/tools/torque-converter/page';
import Belt from '@/app/tools/belt-length-calculator/page';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@/app/globals.css';
import '@/app/design.css';
import './mobile.css';

const pages = new Map<string, ComponentType>([
  ['ohmsLaw', Ohms], ['threePhasePower', Power], ['motorCurrent', Current],
  ['modbusCalculator', Modbus], ['analogSignalScaling', Scaling], ['plcIoAddressing', IO],
  ['plcTimerConverter', Timer], ['pcbTraceWidth', Trace], ['smdDecoder', Smd],
  ['resistorColorCode', Resistor], ['seriesParallelCalculator', Series], ['unitConverter', Units],
  ['beltAndPulley', Pulley], ['motorRPMCalculator', RPM], ['torqueConverter', Torque],
  ['beltLengthCalculator', Belt],
]);
for (const name of pages.keys()) {
  if (requiredPlan(name) !== 'free') pages.delete(name);
}

function Group({ namespace, tools }: { namespace: string; tools: typeof electricalCalculators }) {
  const { t } = useTranslation(namespace);
  return <section className="catalog">
    <h2>{t('title')}</h2>
    {tools.filter(item => pages.has(item.name)).map(({ name, icon: Icon }) =>
      <a key={name} href={`#${name}`}>
        <Icon size={21}/><span>{t(name)}</span><ChevronRight size={17}/>
      </a>)}
  </section>;
}

function Mobile() {
  const { lang, setLanguage } = useLanguage();
  const ui = useUiText();
  const [route, setRoute] = useState(location.hash.slice(1));
  useEffect(() => {
    const change = () => {
      setRoute(location.hash.slice(1));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const Page = pages.get(route);
  return <>
    <header className="mobile-bar">
      <a href="#" onClick={event => {
        if (Page && history.length > 1) {
          event.preventDefault();
          history.back();
        }
      }}>
        {Page ? <ArrowLeft/> : <img src={new URL('../public/mark.svg', import.meta.url).href} width="32" alt=""/>}
        <span dir="ltr">Tech<b>Mate</b></span>
      </a>
      <select aria-label="Language" value={lang} onChange={event => setLanguage(event.target.value)}>
        {SUPPORTED_LANGUAGES.map(item => <option key={item.code} value={item.code}>{item.nativeName}</option>)}
      </select>
    </header>
    <main>{Page ? <Page/> : <>
      <aside className="offline-notice">
        <WifiOff size={20}/><span>{ui("Offline calculators")}</span>
        <a href={site}>{ui("Retry")}</a>
      </aside>
      <Group namespace="calculators" tools={electricalCalculators}/>
      <Group namespace="maintenance" tools={maintenanceUtilities}/>
    </>}</main>
    <Toaster/>
  </>;
}

createRoot(document.getElementById('root')!).render(<LanguageProvider><Mobile/></LanguageProvider>);
