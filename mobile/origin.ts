import config from './capacitor.config.json';

// Keep the launch and retry URLs in sync with the native navigation allowlist.
export const site = `https://${config.server.allowNavigation[0]}`;
