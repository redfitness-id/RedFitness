import { SITE_ORIGIN } from '../src/seo/routes.mjs';

export const INDEXNOW_KEY_PATH = '/indexnow-key.txt';
const endpoint = 'https://api.indexnow.org/indexnow';

export function productionIndexNowKey(environment) {
  const key = environment.INDEXNOW_KEY;
  return environment.VERCEL_ENV === 'production' && typeof key === 'string' && /^[a-f0-9]{32}$/.test(key)
    ? key : undefined;
}

export function notifyIndexNow({ key, path, articleId, action, fetcher, defer }) {
  if (!key || !/^\/articles\/[a-z0-9-]+\/a\d{4,15}\/[a-z0-9-]+$/.test(path ?? '')) return;
  const record = (outcome, status) => {
    const message = JSON.stringify({ event: 'editorial_indexnow', article_id: articleId, action, outcome, status });
    if (outcome === 'accepted' || outcome === 'verification_pending') console.info(message);
    else console.warn(message);
  };

  let scheduled = false;
  try {
    const task = Promise.resolve().then(async () => {
      if (!scheduled) return;
      const signal = AbortSignal.timeout(3000);
      try {
        const response = await fetcher(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            host: new URL(SITE_ORIGIN).hostname,
            key,
            keyLocation: SITE_ORIGIN + INDEXNOW_KEY_PATH,
            urlList: [SITE_ORIGIN + path],
          }),
          redirect: 'error',
          signal,
        });
        record(response.status === 200 ? 'accepted' : response.status === 202 ? 'verification_pending' : 'rejected',
          response.status);
      } catch {
        record(signal.aborted ? 'timeout' : 'request_failed');
      }
    });
    defer(task);
    scheduled = true;
  } catch {
    record('scheduling_failed');
  }
}
