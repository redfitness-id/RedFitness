import { sign } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const site = 'https://www.redfitness.co.id';
const snapshotPath = 'src/content/articles/published-snapshot.mjs';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const shaPattern = /^[a-f0-9]{40}$/;
const git = (args, options = {}) => execFileSync('git', args, { encoding: 'utf8', ...options }).trim();

export function validateRequest(release, id) {
  if (!uuid.test(id) || release.id !== id || release.outcome !== 'pending'
      || release.automation_state !== 'running' || !/^a\d{4,15}$/.test(release.article_id)
      || !['publish', 'unpublish'].includes(release.operation)
      || !Number.isSafeInteger(release.expected_revision) || release.expected_revision < 1
      || (release.base_release !== 'repository-v3' && !uuid.test(release.base_release))
      || release.payload?.article?.articleId !== release.article_id) {
    throw new Error('Invalid frozen release request.');
  }
}

export function verifyArticleOutput({ request, path, html, status, sitemap, marker }) {
  const url = site + path;
  if (marker.id !== request.id) return false;
  const locallyListed = sitemap.includes(`<loc>${url}</loc>`);
  const canonical = html.includes(`rel="canonical" href="${url}"`);
  if (request.operation === 'unpublish') {
    return (status === 404 || status === 410 || (status === 200 && html.includes('name="robots" content="noindex"')))
      && !locallyListed && !canonical && !html.includes('"@type":"Article"');
  }
  return status === 200 && locallyListed && canonical && html.includes('<article>')
    && html.includes('"@type":"Article"') && html.includes('"@type":"BreadcrumbList"');
}

async function request(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(15000), cache: 'no-store', redirect: 'error' });
}

function config() {
  const names = ['EDITORIAL_RELEASE_ID', 'GITHUB_RUN_ID', 'EDITORIAL_EDGE_URL', 'EDITORIAL_WORKER_SECRET',
    'EDITORIAL_GIT_APP_ID', 'EDITORIAL_GIT_INSTALLATION_ID', 'EDITORIAL_GIT_APP_PRIVATE_KEY', 'EDITORIAL_GIT_AUTHOR', 'EDITORIAL_GIT_EMAIL',
    'EDITORIAL_VERCEL_TOKEN', 'EDITORIAL_VERCEL_TEAM', 'EDITORIAL_VERCEL_PROJECT'];
  const values = Object.fromEntries(names.map(name => [name, process.env[name]]));
  if (names.some(name => !values[name])) throw new Error('Editorial workflow settings or secrets are missing.');
  if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co\/functions\/v1\/editorial-publish$/.test(values.EDITORIAL_EDGE_URL)
    || !/^\d+$/.test(values.EDITORIAL_GIT_APP_ID) || !/^\d+$/.test(values.EDITORIAL_GIT_INSTALLATION_ID)
    || !uuid.test(values.EDITORIAL_RELEASE_ID) || !/^\d{1,20}$/.test(values.GITHUB_RUN_ID)) {
    throw new Error('Invalid editorial workflow configuration.');
  }
  return values;
}

async function gitInstallationToken(settings) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const jwt = encode({ alg: 'RS256', typ: 'JWT' }) + '.' +
    encode({ iat: now - 60, exp: now + 480, iss: settings.EDITORIAL_GIT_APP_ID });
  const token = jwt + '.' + sign('RSA-SHA256', Buffer.from(jwt), settings.EDITORIAL_GIT_APP_PRIVATE_KEY).toString('base64url');
  const response = await request(
    `https://api.github.com/app/installations/${settings.EDITORIAL_GIT_INSTALLATION_ID}/access_tokens`, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
      body: JSON.stringify({ repositories: ['RedFitness'], permissions: { contents: 'write' } }),
    }
  );
  if (!response.ok) throw new Error('The editorial GitHub App could not obtain repository write access.');
  return (await response.json()).token;
}

const loadSnapshot = async () => (await import(pathToFileURL(join(process.cwd(), snapshotPath)).href + '?' + Date.now())).default;
function releasePath(snapshot, id) {
  const item = snapshot?.history?.[id];
  if (!item || ![item.rubricSlug, item.keywordSlug].every(segment => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment))) {
    throw new Error('The frozen canonical article path could not be resolved.');
  }
  return `/articles/${item.rubricSlug}/${id}/${item.keywordSlug}`;
}

async function run() {
  const settings = config();
  const id = settings.EDITORIAL_RELEASE_ID;
  const edge = async (action, body = {}) => {
    const response = await request(settings.EDITORIAL_EDGE_URL, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-editorial-worker': settings.EDITORIAL_WORKER_SECRET },
      body: JSON.stringify({ id, action, run: settings.GITHUB_RUN_ID, ...body }),
    });
    if (!response.ok) throw new Error('The publishing service could not synchronize the release.');
    return response.json();
  };
  const vercel = async (endpoint, query = {}) => {
    const search = new URLSearchParams({ teamId: settings.EDITORIAL_VERCEL_TEAM, ...query });
    const response = await request(`https://api.vercel.com/${endpoint}?${search}`, {
      headers: { authorization: 'Bearer ' + settings.EDITORIAL_VERCEL_TOKEN },
    });
    if (!response.ok) throw new Error('Vercel deployment verification is unavailable.');
    return response.json();
  };
  const liveDeployment = async () => {
    const alias = await vercel('v4/aliases/www.redfitness.co.id');
    const deploymentId = alias.deployment?.id ?? alias.deploymentId;
    if (!/^dpl_[A-Za-z0-9]+$/.test(deploymentId ?? '')) throw new Error('Could not identify the live Vercel deployment.');
    const deployment = await vercel('v13/deployments/' + deploymentId);
    if (deployment.projectId !== settings.EDITORIAL_VERCEL_PROJECT || deployment.target !== 'production'
      || deployment.readyState !== 'READY') throw new Error('The production alias is not on a READY deployment for this project.');
    return deployment.meta?.githubCommitSha ?? deployment.gitSource?.sha;
  };
  const publicOutput = async (release, path, sha) => {
    if (await liveDeployment() !== sha) return false;
    const [html, sitemap, marker] = await Promise.all(
      [path, '/sitemap.xml', '/editorial-release.json'].map(name => request(site + name))
    );
    if (!sitemap.ok || !marker.ok || /\bnoindex\b/i.test(html.headers.get('x-robots-tag') ?? '') && release.operation === 'publish') return false;
    return verifyArticleOutput({ request: release, path, status: html.status, html: await html.text(),
      sitemap: await sitemap.text(), marker: await marker.json() }) && await liveDeployment() === sha;
  };

  const { release } = await edge('claim');
  if (!release) return;
  const temp = mkdtempSync(join(tmpdir(), 'rf-editorial-'));
  let failure = 'The release could not be validated. Check the editorial fields and try again.';
  try {
    validateRequest(release, id);
    const baseHead = git(['rev-parse', 'HEAD']);
    const upstream = git(['ls-remote', 'origin', 'refs/heads/main']).split(/\s+/)[0];
    if (!shaPattern.test(baseHead) || upstream !== baseHead) throw new Error('Main changed while the release was starting.');
    const snapshot = await loadSnapshot();
    const liveSha = await liveDeployment();
    const previouslyPushed = snapshot?.id === id;
    if (previouslyPushed && liveSha === baseHead && await publicOutput(release, releasePath(snapshot, release.article_id), baseHead)) {
      await edge('finish', { state: 'deployed', sha: baseHead });
      return;
    }
    if (!previouslyPushed && (liveSha !== baseHead || (snapshot?.id ?? 'repository-v3') !== release.base_release)) {
      failure = 'The public release changed or another deployment is pending. Reload the editor before publishing.';
      throw new Error(failure);
    }
    if (!previouslyPushed) {
      const file = join(temp, 'release.json');
      writeFileSync(file, JSON.stringify(release), { mode: 0o600 });
      const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short' }).format(new Date());
      execFileSync(process.execPath, ['scripts/editorial-cms.mjs', 'prepare', file, date], { stdio: 'inherit' });
    }
    const next = await loadSnapshot();
    const path = releasePath(next, release.article_id);
    failure = 'Content, link, SEO or build validation failed. Check the editorial fields before retrying.';
    const buildEnv = { PATH: process.env.PATH, HOME: process.env.HOME, CI: 'true', VITE_SUPABASE_URL: 'https://fixture.invalid', VITE_SUPABASE_PUBLISHABLE_KEY: 'fixture-only' };
    execFileSync('npm', ['ci'], { stdio: 'inherit', env: buildEnv });
    execFileSync('npm', ['run', 'build'], { stdio: 'inherit', env: buildEnv });
    execFileSync(process.execPath, ['--test', 'tests/seo.test.mjs'], { stdio: 'inherit', env: buildEnv });
    const listed = readFileSync('dist/sitemap.xml', 'utf8');
    const html = readFileSync(`dist${path}.html`, 'utf8');
    const marker = JSON.parse(readFileSync('dist/editorial-release.json', 'utf8'));
    if (!verifyArticleOutput({ request: release, path, html, status: 200, sitemap: listed, marker })) throw new Error(failure);

    const changes = git(['status', '--porcelain', '--untracked-files=all']);
    if (changes !== (previouslyPushed ? '' : 'M ' + snapshotPath)) throw new Error('Refusing to commit unexpected files.');
    if (!previouslyPushed) git(['add', '--', snapshotPath]);
    git(['-c', 'user.name=' + settings.EDITORIAL_GIT_AUTHOR, '-c', 'user.email=' + settings.EDITORIAL_GIT_EMAIL,
      'commit', '--allow-empty', '-m', `Editorial ${release.operation} ${release.article_id} (${id})`]);
    const sha = git(['rev-parse', 'HEAD']);
    failure = 'The protected production branch rejected the release or changed during validation. Reload before retrying.';
    // Scope the write token to the push process. Never persist it in the checkout or command line.
    const pushToken = await gitInstallationToken(settings);
    execFileSync('git', ['push', 'origin', `${sha}:refs/heads/main`], {
      stdio: ['ignore', 'ignore', 'inherit'],
      env: { PATH: process.env.PATH, HOME: process.env.HOME, GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
        GIT_CONFIG_VALUE_0: 'AUTHORIZATION: basic ' + Buffer.from('x-access-token:' + pushToken).toString('base64') },
    });
    failure = 'Production did not verify the release. Retry the same request or share its ID with an administrator.';
    for (let attempt = 0; attempt < 75; attempt += 1) {
      let live = false;
      try { live = await publicOutput(release, path, sha); } catch { /* Wait for the production alias to settle. */ }
      if (live) {
        await edge('finish', { state: 'deployed', sha });
        return;
      }
      const { deployments } = await vercel('v6/deployments', { projectId: settings.EDITORIAL_VERCEL_PROJECT, target: 'production', sha, limit: '1' });
      if (deployments?.some(item => ['ERROR', 'CANCELED', 'BLOCKED'].includes(item.state))) throw new Error('Vercel rejected the editorial deployment.');
      await delay(12000);
    }
    throw new Error('Timed out waiting for the production alias and article.');
  } catch (error) {
    // User-visible feedback is fixed copy, while workflow logs retain the failed step.
    await edge('finish', { state: 'failed', feedback: failure });
    throw error;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
