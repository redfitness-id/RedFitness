import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANALYTICS_ORIGIN, approvedContainer, createAnalytics, isWhatsAppUrl, readCampaign,
} from '../src/analytics/events.ts';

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
  assert.equal(events.at(-1).page_referrer, '');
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
  analytics.visit('/', '');
  analytics.formStart('inline_free_trial');
  const complete = analytics.beginFormSubmit('inline_free_trial', club);
  analytics.visit('/membership','');
  complete('success');
  complete('request_failed');
  assert.equal(events.at(-1).event, 'free_trial_submit_success');
  assert.equal(events.at(-1).page_path, '/');
  assert.equal(events.at(-1).club_id, '');
  analytics.beginFormSubmit('sticky_free_trial', 'fixture@example.invalid')('unexpected_response');
  assert.equal(events.at(-1).event,'form_submit_error');
  assert.equal(events.at(-1).error_code,'unexpected_response');
  assert.equal(events.at(-1).club_id,'');
  assert.equal(events.filter((e)=>e.event === 'free_trial_submit_success').length, 1);
  assert.equal(events.some((e)=>e.event === 'generate_lead'),false);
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
  analytics.clubInquiryClick(destination, 'Citra 8 JKT', 'citra_8_jkt', 'Pilates Performer', 'pilates_performer');
  const clicks = events.filter(item => item.event === 'whatsapp_click');
  assert.equal(clicks.length, 1);
  const { club: name, service, page_path: path } = clicks[0];
  assert.equal(clicks[0].club_key, 'citra_8_jkt');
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
  for (const [label, id] of [['Membership', 'membership'], ['Personal Training', 'personal_training']]) {
    reloaded.clubInquiryClick('https://wa.me/6287700000000', 'Bogor', 'bogor', label, id);
    assert.deepEqual(
      [events.at(-1).club_key, events.at(-1).service_id, events.at(-1).campaign_source, events.at(-1).campaign_medium],
      ['bogor', id, 'google', 'cpc'],
    );
  }
});
