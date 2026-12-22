import { site } from './origin';

// A failed online navigation is handled by Capacitor's local errorPath.
// Never redirect automatically from the fallback: users may be mid-calculation.
location.replace(navigator.onLine ? site : './offline.html');
