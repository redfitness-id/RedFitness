import assert from 'node:assert/strict';
import test from 'node:test';

test('GitHub dispatch diagnostics are sanitized and the admin probe cannot submit a release', async () => {
  const id = '12345678-1234-1234-1234-123456789abc';
  let handle;
  let role = 'admin';
  let lookupState = 'active';
  let upstreamStatus = 403;
  let upstreamMessage = 'Resource not accessible by integration';
  let calls = [];
  const oldFetch = globalThis.fetch;
  const oldWarn = console.warn;
  globalThis.Deno = {
    serve: callback => { handle = callback; },
    env: { get: name => ({
      EDITORIAL_PUBLISH_ENABLED: 'true', EDITORIAL_DISPATCH_TOKEN: 'test-token',
      SUPABASE_URL: 'https://fixture.invalid', SUPABASE_ANON_KEY: 'fixture-key',
    }[name]) },
  };
  const warnings = [];
  console.warn = (...args) => warnings.push(args);
  globalThis.fetch = async (url, options) => {
    calls.push([url, options.body]);
    if (url.endsWith('editorial_role')) return Response.json(role);
    if (url.endsWith('editorial_enqueue')) return Response.json([{ id, automation_state: 'queued' }]);
    if (url.endsWith('editorial-release.yml')) return Response.json({ state: lookupState });
    if (upstreamStatus === 204) return new Response(null, { status: 204 });
    return Response.json({ message: upstreamMessage, extra: 'opaque-upstream-data' }, { status: upstreamStatus });
  };
  try {
    await import('../supabase/functions/editorial-publish/index.ts');
    const request = body => handle(new Request('https://fixture.invalid', {
      method: 'POST', headers: { authorization: 'Bearer fixture' }, body: JSON.stringify(body),
    }));
    const publish = { action: 'start', articleId: 'a0009', operation: 'publish', revision: 1, base: 'repository-v3' };
    const rejected = await request(publish);
    assert.equal(rejected.status, 502);
    const rejection = await rejected.json();
    assert.equal(rejection.id, id);
    assert.equal(rejection.githubStatus, 403);
    assert.equal(rejection.classification, 'permission_denied');
    assert.deepEqual(JSON.parse(calls.at(-1)[1]), { ref: 'main', inputs: { release_id: id } });
    assert.doesNotMatch(JSON.stringify({ rejection, warnings }), /test-token|opaque-upstream-data|Resource not accessible/);

    upstreamStatus = 204;
    const retry = await request(publish);
    assert.equal(retry.status, 202);
    assert.equal((await retry.json()).id, id);
    assert.deepEqual(JSON.parse(calls.at(-1)[1]), { ref: 'main', inputs: { release_id: id } });

    calls = [];
    role = 'publisher';
    assert.equal((await request({ action: 'check_dispatch' })).status, 403);
    assert.equal(calls.length, 1);

    calls = [];
    role = 'admin';
    lookupState = 'disabled_manually';
    const inactive = await request({ action: 'check_dispatch' });
    assert.equal((await inactive.json()).classification, 'workflow_inactive');
    assert.equal(calls.length, 2);

    calls = [];
    lookupState = 'active';
    upstreamStatus = 422;
    upstreamMessage = 'Invalid request';
    const probe = await request({ action: 'check_dispatch', articleId: 'a0009', ref: 'main' });
    assert.deepEqual(await probe.json(), {
      stage: 'dispatch_probe', githubStatus: 422, classification: 'validation_rejected',
    });
    assert.equal(calls.length, 3);
    assert.ok(calls.every(([url]) => !url.endsWith('editorial_enqueue')));
    assert.deepEqual(JSON.parse(calls.at(-1)[1]), {});
  } finally {
    globalThis.fetch = oldFetch;
    console.warn = oldWarn;
    delete globalThis.Deno;
  }
});
