import { approvedContainer, createAnalytics } from './events';

type Layer = unknown[];
type AnalyticsWindow = Window & { dataLayer?: Layer };

function storageDefaults() {
  // GTM's consent queue expects the gtag arguments object.
  function command(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params -- GTM consumes the gtag arguments object.
    return arguments;
  }
  return command('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
}

let layer: Layer | undefined;
const container = approvedContainer(import.meta.env.PROD, window.location.origin, import.meta.env.VITE_GTM_ENABLED);

export const analytics = createAnalytics(
  (event) => layer?.push(event),
  container ? () => window.sessionStorage : undefined,
  document.referrer
);

function installContainer() {
  if (!container) return;
  try {
    window.localStorage.removeItem('redfitness:analytics-choice');
  } catch {
    // An unavailable storage area must not affect the site.
  }

  const target = window as AnalyticsWindow;
  if (document.querySelector('script[src^="https://www.googletagmanager.com/gtm.js"]')
    || (target.dataLayer !== undefined && !Array.isArray(target.dataLayer))) return;

  target.dataLayer = target.dataLayer ?? [];
  layer = target.dataLayer;
  layer.push(storageDefaults());

  layer.push({ event: 'gtm.js', 'gtm.start': Date.now() });
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(container)}`;
  document.head.appendChild(script);
}

installContainer();
