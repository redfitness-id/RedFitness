const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const site = 'https://www.redfitness.co.id';
const headers = {
  'access-control-allow-origin': site,
  'access-control-allow-headers': 'authorization, apikey, x-client-info, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
  'cache-control': 'no-store',
};

const reply = (status: number, value: unknown) => Response.json(value, { status, headers });
const env = (name: string) => Deno.env.get(name) ?? '';

function database(path: string, key: string, authorization: string, body: unknown, method = 'POST') {
  return fetch(env('SUPABASE_URL') + '/rest/v1/' + path, {
    method,
    headers: { apikey: key, authorization, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
}

async function workerAuthorized(token: string) {
  const secret = env('EDITORIAL_WORKER_SECRET');
  if (secret.length < 32 || !token) return false;
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const input = bytes.encode('editorial-worker');
  const signature = await crypto.subtle.sign('HMAC', key, input);
  const candidate = await crypto.subtle.importKey('raw', bytes.encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('HMAC', candidate, signature, input);
}

const workflow = 'https://api.github.com/repos/redfitness-id/RedFitness/actions/workflows/editorial-release.yml';

function githubWorkflow(token: string, dispatch?: object) {
  return fetch(workflow + (dispatch ? '/dispatches' : ''), {
    method: dispatch ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', accept: 'application/vnd.github+json' },
    body: dispatch ? JSON.stringify(dispatch) : undefined,
    signal: AbortSignal.timeout(10000),
  });
}

async function githubFailure(response: Response) {
  const { status } = response;
  const details = await response.json().catch(() => null);
  const message = typeof details?.message === 'string' ? details.message : '';
  if (status === 401) return 'authentication_rejected';
  if (status === 429 || (status === 403 &&
    (response.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(message)))) return 'rate_limited';
  if (status === 403 && /resource not accessible|permission denied/i.test(message)) return 'permission_denied';
  if (status === 403) return 'access_denied';
  if (status === 404) return 'workflow_not_found_or_token_denied';
  if (status === 422) return 'validation_rejected';
  if (status >= 500) return 'github_unavailable';
  return 'request_rejected';
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply(405, { message: 'Use POST.' });
  if (env('EDITORIAL_PUBLISH_ENABLED') !== 'true') return reply(503, { message: 'Direct publishing is disabled.' });
  try {
    const raw = await request.text();
    if (raw.length > 2000) return reply(413, { message: 'Invalid release details.' });
    const input = JSON.parse(raw);
    if (!input || typeof input !== 'object') return reply(400, { message: 'Invalid request.' });
    if (input.action === 'claim' || input.action === 'finish') {
      if (!(await workerAuthorized(request.headers.get('x-editorial-worker') ?? ''))) return reply(403, { message: 'Worker access denied.' });
      if (!uuid.test(input.id ?? '') || !/^\d{1,20}$/.test(input.run ?? '')) return reply(400, { message: 'Invalid release ID.' });
      const key = env('SUPABASE_SERVICE_ROLE_KEY');
      if (input.action === 'claim') {
        const response = await database('rpc/editorial_claim', key, 'Bearer ' + key, { p_id: input.id, p_run: input.run });
        if (!response.ok) return reply(502, { message: 'Could not claim the release.' });
        const [release] = await response.json();
        return reply(200, { release: release ?? null });
      }
      const deployed = input.state === 'deployed' && /^[a-f0-9]{40}$/.test(input.sha ?? '');
      const failed = input.state === 'failed' && typeof input.feedback === 'string' && input.feedback.trim().length > 0;
      if (!deployed && !failed) return reply(400, { message: 'Invalid release result.' });
      const response = await database('editorial_release_requests?id=eq.' + input.id + '&automation_state=eq.running&worker_run_id=eq.' + input.run + '&select=id',
        key, 'Bearer ' + key, {
          automation_state: deployed ? 'deployed' : 'failed',
          deployed_sha: deployed ? input.sha : null,
          verified_at: deployed ? new Date().toISOString() : null,
          feedback: deployed ? null : input.feedback.slice(0, 500),
        }, 'PATCH');
      if (!response.ok || (await response.json()).length !== 1) return reply(409, { message: 'No running release matched.' });
      return reply(200, { ok: true });
    }

    const authorization = request.headers.get('authorization') ?? '';
    const dispatch = env('EDITORIAL_DISPATCH_TOKEN');
    if (!dispatch) return reply(503, { message: 'Publishing is awaiting configuration.' });
    if (!/^Bearer \S+$/.test(authorization)) return reply(401, { message: 'Sign in before publishing.' });
    if (input.action === 'check_dispatch') {
      const access = await database('rpc/editorial_role', env('SUPABASE_ANON_KEY'), authorization, {});
      if (!access.ok || await access.json() !== 'admin') return reply(403, { message: 'Administrator access required.' });
      const lookup = await githubWorkflow(dispatch);
      if (!lookup.ok) return reply(200, {
        stage: 'workflow_lookup', githubStatus: lookup.status, classification: await githubFailure(lookup),
      });
      if ((await lookup.json()).state !== 'active') return reply(200, {
        stage: 'workflow_lookup', githubStatus: lookup.status, classification: 'workflow_inactive',
      });
      // GitHub requires a ref. Sending neither a ref nor inputs cannot start a run.
      const probe = await githubWorkflow(dispatch, {});
      return reply(200, {
        stage: 'dispatch_probe', githubStatus: probe.status,
        classification: probe.ok ? 'unexpected_probe_response' : await githubFailure(probe),
      });
    }
    if (input.action !== 'start' || !/^a\d{4,15}$/.test(input.articleId ?? '')
      || !['publish', 'unpublish'].includes(input.operation) || !Number.isSafeInteger(input.revision)
      || input.revision < 1 || (input.base !== 'repository-v3' && !uuid.test(input.base ?? ''))) {
      return reply(400, { message: 'Invalid release details.' });
    }
    // PostgREST validates the user's JWT and the RPC checks the user's database role.
    const response = await database('rpc/editorial_enqueue', env('SUPABASE_ANON_KEY'), authorization, {
      p_article: input.articleId, p_operation: input.operation, p_revision: input.revision, p_base: input.base,
    });
    if (!response.ok) {
      const failure = await response.json();
      const denied = [401, 403].includes(response.status);
      return reply(denied ? response.status : 409, { message: denied ? 'Publishing permission required.' :
        failure.code === 'P0001' ? failure.message : 'The release could not be queued. Refresh and try again.' });
    }
    const [release] = await response.json();
    if (release.automation_state !== 'queued') return reply(200, release);
    const result = await githubWorkflow(dispatch, { ref: 'main', inputs: { release_id: release.id } });
    if (!result.ok) {
      const classification = await githubFailure(result);
      const failure = { githubStatus: result.status, classification };
      console.warn('Editorial workflow dispatch rejected', { releaseId: release.id, ...failure });
      return reply(502, {
        message: `GitHub rejected dispatch (HTTP ${result.status}). The same release is still queued.`,
        id: release.id, ...failure,
      });
    }
    return reply(202, release);
  } catch {
    return reply(502, { message: 'Publishing service unavailable. Retry the same request shortly.' });
  }
});
