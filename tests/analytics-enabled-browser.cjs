const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const fixture = new URL(process.env.MKT_TEST_URL || 'http://127.0.0.1:4293');
  assert.ok(['127.0.0.1', 'localhost'].includes(fixture.hostname));
  const browser = await chromium.launch({ executablePath: process.env.MKT_CHROMIUM_PATH });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: Number(process.env.MKT_VIEWPORT_WIDTH || 1440), height: 900 } });
    const origin = 'https://www.redfitness.co.id';
    const loaders = [];
    let attempts = 0;
    await context.route('**/*', async route => {
      const u = new URL(route.request().url());
      if (u.origin === origin && route.request().method() === 'GET') {
        const response = await route.fetch({url:fixture.origin + u.pathname + u.search, maxRedirects: 0});
        return route.fulfill({response});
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
          return route.fulfill({headers,json:{success:true}});
        }
        return route.fulfill({headers,json:route.request().headers().accept?.includes('vnd.pgrst.object')?null:[]});
      }
      return route.abort();
    });
    const page=await context.newPage();
    const items=()=>page.evaluate(()=>window.dataLayer?.filter(e=>typeof e.event==='string') ?? []);
    await page.goto(origin + '/?utm_source=google&utm_medium=cpc&gclid=private-click&email=secret%40example.invalid');
    const banner=page.getByRole('complementary',{name:'Preferensi analitik'});
    const preference=page.getByRole('button',{name:'Preferensi analitik'});
    const dialog=page.getByRole('dialog',{name:'Preferensi analitik'});
    const allow=dialog.getByRole('button',{name:'Izinkan'});
    const decline=dialog.getByRole('button',{name:'Tolak'});
    const savedChoice=()=>page.evaluate(()=>localStorage.getItem('redfitness:analytics-choice'));
    await banner.waitFor();
    const rect=await banner.boundingBox();
    assert.ok(rect.x>=0 && rect.y>=0 && rect.x+rect.width<=page.viewportSize().width+1);
    assert.ok(rect.y+rect.height<=page.viewportSize().height);
    assert.equal(await savedChoice(),null);
    await page.waitForFunction(() => window.dataLayer?.some(e => e.event === 'gtm.js'));
    await page.waitForLoadState('networkidle');
    assert.deepEqual(loaders, ['GTM-KZL3DGV9']);
    assert.deepEqual((await items()).map(e => e.event), ['gtm.js']);
    const consentCommands = () => page.evaluate(() => window.dataLayer
      .filter(entry => entry[0] === 'consent')
      .map(entry => [entry[1], entry[2]]));
    const denied = {
      analytics_storage: 'denied', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied',
    };
    assert.deepEqual((await consentCommands())[0], ['default', denied]);
    assert.equal(await page.evaluate(() => window.dataLayer[0][1]), 'default');
    if (page.viewportSize().width < 600) {
      await banner.getByRole('button',{name:'Izinkan'}).click();
    } else {
      await banner.getByRole('button',{name:'Tolak'}).click();
      await banner.waitFor({state:'hidden'});
      assert.equal(await savedChoice(),'denied');
      assert.deepEqual((await items()).map(e => e.event), ['gtm.js']);
      await preference.click();
      assert.equal(await decline.getAttribute('aria-pressed'), 'true');
      await allow.click();
    }
    await banner.waitFor({state:'hidden'});
    await dialog.waitFor({state:'hidden'});
    assert.equal(await savedChoice(),'granted');
    await preference.click();
    assert.equal(await allow.getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.textContent === 'Preferensi analitik');
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForFunction(()=>window.dataLayer?.some(e=>e.event==='page_view'));
    await page.locator('main').getByLabel(/^Email/).fill('trial@example.invalid');
    await page.getByLabel(/^Nama depan/).first().fill('Synthetic Tester');
    await page.getByRole('checkbox', { name: /bersedia dihubungi/i }).check();
    await page.getByRole('button',{name:'Kirim Pengajuan Free Trial',exact:true}).click();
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
    const whatsapp=page.getByRole('link',{name:'Buka WhatsApp'});
    await whatsapp.click();
    const events=await items();
    assert.deepEqual(await consentCommands(), [
      ['default', denied], ['update', { ...denied, analytics_storage: 'granted' }],
    ]);
    assert.deepEqual(loaders,['GTM-KZL3DGV9']);
    assert.deepEqual(events.filter(e=>e.event==='page_view').map(e=>e.page_path),['/','/clubs']);
    const clicks=events.filter(e=>e.event==='whatsapp_click');
    assert.equal(clicks.length,1);
    const {club,service,page_path}=clicks[0];
    assert.deepEqual([club,service,page_path],['Citra 8 JKT','Pilates Performer','/clubs']);
    const {club_key,service_id,campaign_source,campaign_medium}=clicks[0];
    assert.deepEqual([club_key,service_id,campaign_source,campaign_medium],['citra_8_jkt','pilates_performer','google','cpc']);
    assert.equal(events.filter(e=>e.event==='free_trial_submit_success').length,1);
    assert.equal(events.filter(e=>e.event==='generate_lead').length,0);
    assert.doesNotMatch(JSON.stringify(events),/example\.invalid|Synthetic Tester|6281717717706|wa\.me|private-click/);
    await preference.click();
    await decline.click();
    await dialog.waitFor({state:'hidden'});
    assert.equal(await savedChoice(),'denied');
    await whatsapp.click();
    assert.deepEqual(await items(),events);
    assert.deepEqual((await consentCommands()).at(-1), ['update', denied]);
    await page.reload({ waitUntil: 'networkidle' });
    await banner.waitFor({state:'hidden'});
    assert.equal(await savedChoice(),'denied');
    assert.deepEqual((await items()).map(e => e.event), ['gtm.js']);
    await preference.click();
    assert.equal(await decline.getAttribute('aria-pressed'), 'true');
    await allow.click();
    await page.reload({ waitUntil: 'networkidle' });
    await banner.waitFor({state:'hidden'});
    assert.equal(await savedChoice(),'granted');
    await preference.click();
    assert.equal(await allow.getAttribute('aria-pressed'), 'true');
    await dialog.getByRole('button',{name:'Tutup'}).click();
    assert.deepEqual((await items()).filter(e => e.event === 'page_view').map(e => e.page_path), ['/clubs']);
    assert.deepEqual(loaders, Array(3).fill('GTM-KZL3DGV9'));
    console.log('PASS enabled build: default denied, one startup loader per document, persisted Allow and Decline, two SPA page views, one mocked success and one safe WhatsApp click, withdrawal stops events');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
