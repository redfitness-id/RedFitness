import { approvedContainer, createAnalytics } from './events';
import { listenForAnalyticsConsent, readAnalyticsChoice } from './consent';

type Layer = unknown[];
type AnalyticsWindow = Window & { dataLayer?: Layer };

function consentCommand(action: 'default' | 'update', granted: boolean) {
  // GTM's consent queue expects the gtag arguments object.
  function command(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params -- GTM consumes the gtag arguments object.
    return arguments;
  }
  return command('consent', action, {
    analytics_storage: granted ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
}

let layer: Layer | undefined;
let consent: 'granted' | 'denied' = 'denied';

export const analytics = createAnalytics((event) => layer?.push(event), () => window.sessionStorage);

function configuredContainer() {
  return approvedContainer(
    import.meta.env.PROD,
    window.location.origin,
    import.meta.env.VITE_GTM_ENABLED
  );
}

export function isAnalyticsEnabled() {
  return Boolean(configuredContainer());
}

function setAnalyticsConsent(value: 'granted' | 'denied') {
  if (!layer || value === consent) return;
  consent = value;
  layer.push(consentCommand('update', value === 'granted'));
  analytics.setConsent(value);
}

function installContainer() {
  const id = configuredContainer();
  if (!id) return;

  const target = window as AnalyticsWindow;
  if (document.querySelector('script[src^="https://www.googletagmanager.com/gtm.js"]')
    || (target.dataLayer !== undefined && !Array.isArray(target.dataLayer))) return;

  target.dataLayer = target.dataLayer ?? [];
  layer = target.dataLayer;
  layer.push(consentCommand('default', false));
  if (readAnalyticsChoice() === 'granted') setAnalyticsConsent('granted');
  else analytics.setConsent('denied');

  layer.push({ event: 'gtm.js', 'gtm.start': Date.now() });
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

installContainer();
listenForAnalyticsConsent(window, setAnalyticsConsent);
