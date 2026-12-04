export const CONSENT_EVENT = 'redfitness:analytics-consent';
export const CONSENT_READY_EVENT = 'redfitness:analytics-consent-ready';

export function listenForAnalyticsConsent(target: EventTarget, apply: (value: 'granted' | 'denied') => void) {
  const listener = (event: Event) => {
    const choice: unknown = (event as CustomEvent<unknown>).detail;
    if (choice === 'granted' || choice === 'denied') apply(choice);
  };
  target.addEventListener(CONSENT_EVENT, listener);
  return () => target.removeEventListener(CONSENT_EVENT, listener);
}

const CHOICE_KEY = 'redfitness:analytics-choice';
type Choice = 'granted' | 'denied';

export function readAnalyticsChoice(): Choice | undefined {
  try {
    const value = window.localStorage.getItem(CHOICE_KEY);
    return value === 'granted' || value === 'denied' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function saveAnalyticsChoice(value: Choice) {
  try {
    window.localStorage.setItem(CHOICE_KEY, value);
  } catch {
    // Consent still applies to the current page when storage is unavailable.
  }
}
