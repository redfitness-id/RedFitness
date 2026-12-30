import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANALYTICS_ORIGIN, approvedContainer, createAnalytics, isWhatsAppUrl, readCampaign,
} from '../src/analytics/events.ts';

const { clubPages } = await import('../src/content/club-pages.mjs');
const bogor = clubPages.find(item => item.slug === 'bogor');
const club = '12345678-1234-4567-9abc-123456789abc';

function fixture() {
  const events = [];
  const analytics = createAnalytics((event) => events.push(event));
  return { analytics, events };
}

test('only an opted-in production build on the canonical host can load the fixed container', () => {
  assert.equal(approvedContainer(true, ANALYTICS_ORIGIN, 'true'), 'GTM-KZL3DGV9');
  for (const args of [
    [true, ANALYTICS_ORIGIN, undefined],
    [true, 'https://preview.example.invalid', 'true'],
    [false, ANALYTICS_ORIGIN, 'true'],
    [true, ANALYTICS_ORIGIN, 'false'],
  ]) assert.equal(approvedContainer(...args), undefined);
});

test('automatic events deduplicate SPA page views', () => {
  const { analytics, events } = fixture();
  analytics.visit('/', '');
  analytics.heroMembershipClick();
  assert.deepEqual(events.map(event => event.event), ['page_view', 'cta_click']);
  analytics.visit('/', '?utm_source=google');
  analytics.visit('/membership/', '');
  analytics.visit('/Membership', '');
  analytics.visit('/personal-training', '');
  analytics.visit('/rf-admin/registrations', '');
  analytics.visit('/clubs', '');
  analytics.visit('/membership', '');
  assert.deepEqual(events.filter((e) => e.event === 'page_view').map((e) => e.page_path),
    ['/', '/membership', '/personal-training', '/clubs', '/membership']);
  assert.deepEqual(events.filter((e) => e.event === 'service_view').map((e) => e.service_id),
    ['membership', 'personal_training', 'membership']);
  assert.equal(events.find((e) => e.event === 'club_view').cta_location, 'club_directory');
  analytics.visit('/pilates-performer','');
  assert.equal(events.at(-1).campaign_source, 'google');
  assert.equal(events.at(-1).service_id, 'pilates_performer');
});

test('Highlights keeps its navigation and page event identifiers at the canonical URL', () => {
  const { analytics, events } = fixture();
  analytics.visit('/', '');
  analytics.navigationClick('/highlight', 'desktop_nav');
  analytics.visit('/highligth', '');
  analytics.visit('/highlight', '?utm_source=google&utm_medium=cpc&gclid=fixture');
  assert.deepEqual(events.map(event => event.event), ['page_view', 'cta_click', 'page_view']);
  assert.equal(events[1].cta_id, 'nav_highlights');
  assert.deepEqual(
    [events[2].page_path, events[2].page_name, events[2].page_location,
      events[2].campaign_source, events[2].campaign_medium],
    ['/highlight', 'highlights', ANALYTICS_ORIGIN + '/highlight', 'google', 'cpc'],
  );
});

test('campaign signals are fixed classifications without raw campaign or click values', () => {
  assert.deepEqual(readCampaign('?utm_source=Google&utm_medium=CPC&gclid=raw-click'),
    {campaign_tagged:'yes',campaign_source:'google',campaign_medium:'cpc'});
  const { analytics, events } = fixture();
  analytics.visit('/', '?utm_source=fixture%40example.invalid&utm_medium=cpc&utm_campaign=private&gclid=raw-click&email=private');
  analytics.visit('/red-seitai', '');
  const serialized = JSON.stringify(events);
  assert.doesNotMatch(serialized, /example\.invalid|raw-click|private|utm_|\?/);
  assert.equal(events.at(-1).campaign_medium,'cpc');
  assert.equal(events.at(-1).campaign_tagged,'yes');
  assert.equal(events.at(-1).page_location, `${ANALYTICS_ORIGIN}/red-seitai`);
  assert.equal(events.at(-1).page_referrer, `${ANALYTICS_ORIGIN}/`);
});

test('landing attribution exposes only external origins and approved UTM pairs', () => {
  for (const [raw, expected] of [
    ['https://www.google.com/search?q=private#secret', 'https://www.google.com'],
    ['https://www.redfitness.co.id/membership?email=private', ''],
    ['https://private:secret@example.com/', ''],
    ['file:///private', ''],
    ['', ''],
  ]) {
    const events = [];
    const analytics = createAnalytics(event => events.push(event), undefined, raw);
    analytics.visit('/', '?utm_source=Google&utm_medium=CPC&utm_campaign=private&gclid=secret');
    analytics.visit('/membership', '?utm_source=bing&utm_medium=cpc');
    const views = events.filter(event => event.event === 'page_view');
    assert.equal(views[0].page_referrer, expected);
    assert.equal(views[0].page_location, ANALYTICS_ORIGIN + '/?utm_source=google&utm_medium=cpc');
    assert.equal(views[1].page_referrer, ANALYTICS_ORIGIN + '/');
    assert.equal(views[1].page_location, ANALYTICS_ORIGIN + '/membership');
    assert.doesNotMatch(JSON.stringify(events), /private|secret/);
  }
});

test('captures known CTA and club context and only validated wa.me destinations', () => {
  const { analytics, events } = fixture();
  analytics.visit('/', '');
  analytics.navigationClick('/pilates-performer', 'mobile_nav');
  analytics.navigationClick('https://example.invalid/unsafe', 'mobile_nav');
  analytics.clubCardView(club);
  analytics.clubCardView('fixture@example.invalid');
  for (const url of ['https://wa.me.evil.invalid/12345678', 'https://wa.me/user', 'http://wa.me/12345678']) {
    assert.equal(isWhatsAppUrl(url), false);
    analytics.whatsappClick(url, club);
  }
  analytics.whatsappClick('https://wa.me/12345678?text=fixture', club);
  assert.deepEqual(events.map((e)=>e.event), ['page_view','cta_click','club_view','whatsapp_click']);
  assert.equal(events[1].service_id,'pilates_performer');
  assert.equal(events[2].club_id,club);
  assert.equal(events[3].club_id,club);
  assert.doesNotMatch(JSON.stringify(events), /12345678\?text|wa\.me|example\.invalid/);
});

test('form completion is once per attempt, tied to its initiating route', () => {
  const { analytics, events } = fixture();
  analytics.visit('/membership', '?utm_source=google&utm_medium=organic&email=sensitive');
  analytics.formStart('inline_free_trial');
  const complete = analytics.beginFormSubmit('inline_free_trial', bogor.id);
  analytics.visit('/pilates-performer', '?utm_source=instagram&utm_medium=organic_social');
  complete('success');
  complete('success');
  complete('request_failed');
  const success = events.at(-1);
  const attempt = events.find(event => event.event === 'form_submit_attempt');
  assert.deepEqual(success, { ...attempt, event: 'free_trial_submit_success' });
  assert.deepEqual([success.page_path, success.club_id, success.club_key, success.service_id,
    success.cta_location, success.form_id, success.campaign_source, success.campaign_medium],
  ['/membership', bogor.id, 'bogor', 'membership', 'inline_free_trial', 'inline_free_trial', 'google', 'organic']);

  analytics.visit('/clubs/citra-8', '');
  analytics.beginFormSubmit('sticky_free_trial', 'fixture@example.invalid')('unexpected_response');
  const error = events.at(-1);
  assert.deepEqual([error.event, error.error_code, error.club_id, error.club_key, error.service_id,
    error.cta_location, error.form_id, error.page_path],
  ['form_submit_error', 'unexpected_response', '', '', '', 'sticky_free_trial', 'sticky_free_trial', '/clubs/citra-8']);
  assert.equal(events.filter(event => event.event === 'free_trial_submit_success').length, 1);
  assert.equal(events.some(event => event.event === 'generate_lead'), false);
  assert.doesNotMatch(JSON.stringify(events), /sensitive|example\.invalid/);
});

test('trial acknowledgment and errors classify the observable contract', async () => {
  const { classifyTrialOutcome } = await import('../src/analytics/trial-outcome.ts');
  assert.equal(classifyTrialOutcome({ success: true }, null), 'success');
  assert.equal(classifyTrialOutcome({ success: 'true' }, null), 'unexpected_response');
  assert.equal(classifyTrialOutcome(undefined, null), 'unexpected_response');
  assert.equal(classifyTrialOutcome(null, new TypeError('fixture transport failed')), 'request_failed');
  assert.equal(classifyTrialOutcome({ success: true }, new Error('fixture persisted before mail error')), 'request_failed');
});

test('every public route is tracked, including a newly published catalog entry', async () => {
  const { articles, articlePath } = await import('../src/content/articles/index.mjs');
  const { publicPaths } = await import('../src/seo/routes.mjs');
  const dynamic = { ...articles[0], articleId: 'a9999', keywordSlug: 'runtime-fixture' };
  articles.push(dynamic);
  try {
    const { analytics, events } = fixture();
    for (const path of publicPaths()) analytics.visit(path, '?email=private@example.invalid');
    const pageViews = events.filter(event => event.event === 'page_view');
    assert.deepEqual(pageViews.map(event => event.page_path), publicPaths());
    assert.equal(pageViews.find(event => event.page_path === articlePath(dynamic)).page_name, 'article');
    for (const path of ['/rf-admin/articles', '/404', '/articles/gym-membership/a9998/private-user']) {
      analytics.visit(path, '');
    }
    assert.equal(events.filter(event => event.event === 'page_view').length, pageViews.length);
    assert.doesNotMatch(JSON.stringify(events), /example\.invalid|private-user|\?/);
  } finally {
    articles.pop();
  }
});

test('one club inquiry click emits the selected club and service without link contents', () => {
  const { analytics, events } = fixture();
  const destination = 'https://wa.me/6287700000000?text=private-message';
  analytics.visit('/clubs', '?email=person@example.invalid');
  analytics.clubInquiryClick(destination, 'citra_8_jkt', 'pilates');
  analytics.clubInquiryClick(destination, 'bogor', 'pilates');
  const clicks = events.filter(item => item.event === 'whatsapp_click');
  assert.equal(clicks.length, 1);
  const { club: name, service, page_path: path } = clicks[0];
  assert.equal(clicks[0].club_key, 'citra_8_jkt');
  assert.equal(clicks[0].cta_location, 'club_directory');
  assert.equal(clicks[0].service_id, 'pilates_performer');
  assert.deepEqual([name, service, path], ['Citra 8 JKT', 'Pilates Performer', '/clubs']);
  assert.doesNotMatch(JSON.stringify(clicks), /6287700000000|private-message|example\.invalid/);

});

test('campaign classification survives a reload and excludes raw input', () => {
  const values = new Map();
  const storage = () => ({
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
  });
  const events = [];
  const client = () => createAnalytics(event => events.push(event), storage);
  const first = client();
  first.visit('/membership', '?utm_source=google&utm_medium=cpc&gclid=private-click');
  assert.doesNotMatch([...values.values()][0], /private-click/);
  const reloaded = client();
  reloaded.visit('/clubs', '');
  for (const [service, id] of [['membership', 'membership'], ['personalTraining', 'personal_training']]) {
    reloaded.clubInquiryClick('https://wa.me/6287700000000', 'bogor', service);
    assert.deepEqual(
      [events.at(-1).club_key, events.at(-1).service_id, events.at(-1).campaign_source, events.at(-1).campaign_medium],
      ['bogor', id, 'google', 'cpc'],
    );
  }
});

test('home club interactions and branch views use the same verified branch key', () => {
  const { analytics, events } = fixture();
  const destination = 'https://wa.me/6287700000000';
  analytics.visit('/', '');
  analytics.clubCardView(bogor.id);
  analytics.whatsappClick(destination, bogor.id);
  analytics.visit('/clubs/bogor', '?service=personalTraining');
  analytics.clubInquiryClick(destination, 'citra_8_jkt', 'membership');
  analytics.clubInquiryClick(destination, 'bogor', 'personalTraining');
  assert.deepEqual(events.slice(1).map(event => [event.event, event.club_key, event.service_id, event.cta_location]), [
    ['club_view', 'bogor', '', 'home_club_carousel'],
    ['whatsapp_click', 'bogor', '', 'home_whatsapp'],
    ['page_view', 'bogor', '', ''],
    ['whatsapp_click', 'bogor', 'personal_training', 'club_detail'],
  ]);
});
