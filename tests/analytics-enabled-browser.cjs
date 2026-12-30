const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const fixture = new URL(process.env.MKT_TEST_URL || 'http://127.0.0.1:4293');
  assert.ok(['127.0.0.1', 'localhost'].includes(fixture.hostname));
  const { articles, articlePath } = await import('../src/content/articles/index.mjs');
  const { clubPages } = await import('../src/content/club-pages.mjs');
  const bogor = clubPages.find(club => club.slug === 'bogor');
  const { authors } = await import('../src/content/articles/authors.mjs');
  const { renderEditorialHtml } = await import('../scripts/prerender-editorial.mjs');
  const dynamic = { ...articles[0], articleId: 'a9999', keywordSlug: 'runtime-fixture', title: 'Runtime fixture' };
  const catalog = { articles: [...articles, dynamic], authors };
  const browser = await chromium.launch({ executablePath: process.env.MKT_CHROMIUM_PATH });
  let closing = false;
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: Number(process.env.MKT_VIEWPORT_WIDTH || 1440), height: 900 } });
    const origin = 'https://www.redfitness.co.id';
    const loaders = [];
    let attempts = 0;
    await context.addInitScript(() => {
      if (!sessionStorage.getItem('choice-fixture-initialized')) {
        sessionStorage.setItem('choice-fixture-initialized', '1');
        localStorage.setItem('redfitness:analytics-choice', 'denied');
      }
    });
    await context.route('**/*', async route => {
      const u = new URL(route.request().url());
      if (u.origin === origin && route.request().method() === 'GET') {
        if (u.pathname === '/api/editorial' && u.searchParams.get('path') === 'catalog') return route.fulfill({json:catalog});
        try {
          if (u.pathname === articlePath(dynamic)) {
            // The deployed editorial function renders this document from the catalog.
            const shell = await route.fetch({url:fixture.origin + '/app.html'});
            assert.equal(shell.status(), 200);
            return await route.fulfill({
              contentType:'text/html',
              body:await renderEditorialHtml(await shell.text(), u.pathname, catalog),
            });
          }
          const response = await route.fetch({url:fixture.origin + u.pathname + u.search, maxRedirects: 0});
          return await route.fulfill({response});
        } catch (error) {
          // Requests still in flight when the fixture closes are cancelled by Chromium.
          if (!closing) throw error;
        }
        return;
      }
      if (u.origin === 'https://www.googletagmanager.com' && u.pathname === '/gtm.js') {
        loaders.push(u.searchParams.get('id'));
        return route.fulfill({contentType:'application/javascript',body:''});
      }
      if (u.hostname === 'fixture.invalid') {
        const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};
        if (route.request().method() === 'OPTIONS') return route.fulfill({headers,status:204});
        if (u.pathname === '/functions/v1/send-registration-email') {
          attempts++;
          assert.equal(route.request().postDataJSON().club_id, bogor.id);
          return route.fulfill({headers,json:{success:true}});
        }
        if (u.pathname.endsWith('/clubs')) return route.fulfill({ headers, json: [bogor] });
        return route.fulfill({headers,json:route.request().headers().accept?.includes('vnd.pgrst.object')?null:[]});
      }
      return route.abort();
    });
    for (const referrer of ['', 'https://www.google.com/search?q=private-query']) {
      const landing = await context.newPage();
      await landing.goto(origin + '/', referrer ? { referer: referrer } : {});
      await landing.waitForFunction(() => window.dataLayer?.some(e => e.event === 'page_view'));
      const view = await landing.evaluate(() => window.dataLayer.find(e => e.event === 'page_view'));
      assert.equal(view.page_referrer, referrer ? 'https://www.google.com' : '');
      assert.equal(view.page_location, origin + '/');
      await landing.waitForFunction(() => document.querySelector('script[src*="googletagmanager.com/gtm.js"]'));
      await landing.waitForLoadState('networkidle');
      await landing.close();
    }
    loaders.length = 0;
    const page=await context.newPage();
    const items=()=>page.evaluate(()=>window.dataLayer?.filter(e=>typeof e.event==='string') ?? []);
    await page.goto(origin + '/?utm_source=google&utm_medium=cpc&gclid=private-click&email=secret%40example.invalid');
    await page.waitForFunction(()=>window.dataLayer?.some(e=>e.event==='page_view'));
    assert.equal(await page.getByText(/Preferensi analitik|Allow analytics|Decline analytics/i).count(),0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('redfitness:analytics-choice')),null);
    assert.deepEqual((await items()).map(e=>e.event),['gtm.js','page_view']);
    assert.equal((await items()).at(-1).page_location, origin + '/?utm_source=google&utm_medium=cpc');
    assert.doesNotMatch(JSON.stringify(await items()), /private-click|example\.invalid/);
    const storageDefaults = await page.evaluate(() => Array.from(window.dataLayer[0]));
    assert.deepEqual(storageDefaults, ['consent', 'default', {
      analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied',
    }]);
    const trialEmail = page.locator('main').getByLabel(/^Email/);
    await trialEmail.fill('invalid-email');
    await page.getByLabel(/^Nama depan/).first().fill('Synthetic Tester');
    await page.getByRole('checkbox', { name: /bersedia dihubungi/i }).check();
    const trialSubmit = page.getByRole('button',{name:'Kirim Pengajuan Free Trial',exact:true});
    await trialSubmit.click();
    await page.getByRole('alert').filter({ hasText: 'Masukkan alamat email yang valid.' }).waitFor();
    assert.equal(attempts,0);
    await trialEmail.fill('trial@example.invalid');
    await page.locator('main').locator('[aria-haspopup=listbox]').click();
    await page.getByRole('option', { name: bogor.name, exact: true }).click();
    await trialSubmit.click();
    await page.waitForFunction(()=>window.dataLayer.some(e=>e.event==='free_trial_submit_success'));
    assert.equal(attempts,1);
    await page.locator('header').getByRole('link',{name:'Club Finder',exact:true}).click();
    await page.waitForURL(/\/clubs/);
    const controls=page.getByRole('heading',{name:'Hubungi Klub via WhatsApp'}).locator('..').locator('[aria-haspopup=listbox]');
    await controls.nth(0).click();
    await page.getByRole('option',{name:'Pilates Performer',exact:true}).click();
    await controls.nth(1).click();
    await page.getByRole('option',{name:'Citra 8 JKT',exact:true}).click();
    await page.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://wa.me/"]'))e.preventDefault();},true));
    const whatsapp=page.getByRole('link',{name:'Tanya Pilates Performer via WhatsApp'});
    await whatsapp.click();
    const events=await items();
    assert.deepEqual(loaders,['GTM-KZL3DGV9']);
    assert.deepEqual(events.filter(e=>e.event==='page_view').map(e=>e.page_path),['/','/clubs']);
    const spaView = events.find(e => e.event === 'page_view' && e.page_path === '/clubs');
    assert.equal(spaView.page_location, origin + '/clubs');
    assert.equal(spaView.page_referrer, origin + '/');
    const clicks=events.filter(e=>e.event==='whatsapp_click');
    assert.equal(clicks.length,1);
    const {club,service,page_path}=clicks[0];
    assert.deepEqual([club,service,page_path],['Citra 8 JKT','Pilates Performer','/clubs']);
    const {club_key,service_id,campaign_source,campaign_medium}=clicks[0];
    assert.deepEqual([club_key,service_id,campaign_source,campaign_medium],['citra_8_jkt','pilates_performer','google','cpc']);
    const trialSuccess = events.filter(e => e.event === 'free_trial_submit_success');
    assert.equal(trialSuccess.length, 1);
    assert.deepEqual(
      [trialSuccess[0].form_id, trialSuccess[0].cta_location, trialSuccess[0].club_key,
        trialSuccess[0].service_id, trialSuccess[0].page_path, trialSuccess[0].campaign_source],
      ['inline_free_trial', 'inline_free_trial', 'bogor', '', '/', 'google'],
    );
    assert.equal(clicks[0].cta_location, 'club_directory');
    assert.equal(events.filter(e=>e.event==='generate_lead').length,0);
    assert.doesNotMatch(JSON.stringify(events),/example\.invalid|Synthetic Tester|6281717717706|wa\.me|private-click/);
    await page.goto(origin + '/clubs/citra-8?service=personalTraining&utm_source=google&utm_medium=cpc');
    await page.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://wa.me/"]'))e.preventDefault();},true));
    await page.getByRole('link',{name:'Tanya Personal Training via WhatsApp'}).click();
    const branchClicks = (await items()).filter(event => event.event === 'whatsapp_click');
    assert.equal(branchClicks.length,1);
    assert.deepEqual(
      [branchClicks[0].page_path, branchClicks[0].club_key, branchClicks[0].service_id,
        branchClicks[0].cta_location, branchClicks[0].campaign_source, branchClicks[0].campaign_medium],
      ['/clubs/citra-8','citra_8_jkt','personal_training','club_detail','google','cpc'],
    );
    await page.getByRole('button', { name: 'AJUKAN FREE TRIAL', exact: true }).click();
    const panel = page.getByRole('region', { name: 'Free Trial' });
    await panel.getByLabel(/^Nama depan/).fill('Synthetic Sticky');
    await panel.getByLabel(/^Email/).fill('sticky@example.invalid');
    await panel.getByLabel(/^Nomor telepon/).fill('081234567890');
    await panel.locator('[aria-haspopup=listbox]').click();
    await page.getByRole('option', { name: bogor.name, exact: true }).click();
    await panel.getByRole('button', { name: 'Kirim Pengajuan Free Trial', exact: true }).click();
    await page.waitForFunction(() => window.dataLayer.some(e => e.event === 'free_trial_submit_success'));
    const stickySuccess = (await items()).filter(e => e.event === 'free_trial_submit_success');
    assert.equal(attempts, 2);
    assert.equal(stickySuccess.length, 1);
    assert.deepEqual(
      [stickySuccess[0].form_id, stickySuccess[0].cta_location, stickySuccess[0].club_key,
        stickySuccess[0].service_id, stickySuccess[0].page_path, stickySuccess[0].campaign_source],
      ['sticky_free_trial', 'sticky_free_trial', 'bogor', '', '/clubs/citra-8', 'google'],
    );
    assert.doesNotMatch(JSON.stringify(stickySuccess), /Synthetic Sticky|example\.invalid|081234567890/);
    assert.equal((await items()).some(e => e.event === 'generate_lead'), false);
    await page.goto(origin + '/articles');
    await page.getByRole('link',{name:dynamic.title,exact:true}).click();
    await page.waitForURL(origin + articlePath(dynamic));
    await page.waitForFunction(path=>window.dataLayer?.some(e=>e.event==='page_view' && e.page_path===path),articlePath(dynamic));
    assert.deepEqual((await items()).filter(e=>e.event==='page_view').map(e=>e.page_path),['/articles',articlePath(dynamic)]);
    await page.reload({waitUntil:'networkidle'});
    await page.waitForFunction(path => window.dataLayer?.some(e => e.event === 'page_view' && e.page_path === path),
      articlePath(dynamic));
    assert.deepEqual((await items()).filter(e=>e.event==='page_view').map(e=>e.page_path),[articlePath(dynamic)]);
    assert.deepEqual(loaders, Array(4).fill('GTM-KZL3DGV9'));
    console.log('PASS enabled build: automatic commercial and runtime article events, legacy key removal, no consent UI, one GTM load per document, inline and sticky Free Trial attribution and one WhatsApp click per action');
  } finally {
    closing = true;
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
