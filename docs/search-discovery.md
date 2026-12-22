# Search discovery handoff

Canonical site **https://www.redfitness.co.id**  
Sitemap **https://www.redfitness.co.id/sitemap.xml**

## Google Search Console

1. In the company Google account, open Search Console and select **Add property → Domain**. Enter `redfitness.co.id`. If the Domain property is already verified, have its existing owner grant access to the Marketing account.
2. Copy the exact TXT value Google supplies to the authoritative DNS provider. Use the apex host, normally `@` or a blank name as the provider requires. Keep the existing DNS and verification records. Select **Verify** once the new record resolves, then retain it.
3. In **Sitemaps**, submit `https://www.redfitness.co.id/sitemap.xml` and check for **Success** and the last read date. Use **URL inspection → Test live URL** for the homepage, a club detail page, and a recently published article. Check the canonical Google selects as well as the declared canonical. Use **Request indexing** for priority changed URLs when appropriate.
4. Review **Page indexing** for exclusions and indexing errors, **Settings → Crawl stats** for fetch problems, and **Performance → Search results** for impressions, clicks, CTR and queries. Compare a consistent date range and segment commercial, club and article pages by URL. Use the sitemap as a discovery and QA list, not as a count of indexed pages. [Google ownership verification](https://support.google.com/webmasters/answer/9008080) · [Sitemaps report](https://support.google.com/webmasters/answer/7451001)

## Bing Webmaster Tools

1. Sign in with the Marketing account. Import the verified Search Console property, or add `https://www.redfitness.co.id` manually and follow the exact DNS verification instructions supplied for that account. Use shared company access so ownership can be handed over.
2. In **Sitemaps**, submit the same canonical XML URL. Confirm the submission status. Use **URL Inspection** and **Site Explorer** to check the homepage, a club page, a published article, and any reported crawl errors. Review **Search Performance** for trends in impressions, clicks and queries. [Bing Webmaster Tools help](https://www.bing.com/webmasters/help/webmaster-help-center-490fc580)

## IndexNow Production configuration

1. Generate 16 random bytes as 32 lowercase hexadecimal characters on a trusted local machine with `openssl rand -hex 16`. In **Vercel → red-fitness → Settings → Environment Variables**, enter the result as the server-side sensitive variable `INDEXNOW_KEY` scoped to **Production**. Use the existing system-defined `VERCEL_ENV`. Keep the key out of source, chat and logs. The protocol publishes this key in a verification file as proof of site control. It is separate from every authentication credential.
2. Release the approved application through the existing workflow. On the canonical host, check that [the verification file](https://www.redfitness.co.id/indexnow-key.txt) returns HTTP 200 as plain text and that it matches the configured value. The function returns 404 while the key is missing or invalid, including on Preview. To rotate it, replace the value and redeploy through the existing workflow.
3. On the next legitimate editorial publication or update, check Vercel Runtime Logs for `editorial_indexnow` and match the article ID and action. An `accepted` result records HTTP 200. `verification_pending` records HTTP 202 and means the key is awaiting verification. `rejected` includes the HTTP status. A 403 usually warrants checking the key file and a 429 warrants checking submission volume. `timeout`, `request_failed` and `scheduling_failed` identify delivery failures. Logs exclude the key, payload and provider response body.
4. Verify the canonical URL and its sitemap entry, using the existing publication date or the latest verified update as `lastmod`. On a legitimate withdrawal, confirm its canonical URL returns 404 and disappears from the sitemap. The committed withdrawal also sends that canonical URL to IndexNow. Use the protocol troubleshooting instructions for an intentional manual resubmission after fixing a failed setup. [IndexNow protocol and response codes](https://www.indexnow.org/documentation)

IndexNow is a best-effort discovery notification. The database commit is the source of truth. The Function uses Vercel `waitUntil` with a three-second request limit and a single submission for each successful catalog change. Drafts, uncommitted review revisions, conflicts and repeated actions that do not change the catalog send nothing. There is no durable retry queue, so a Function interruption or provider outage can leave a notification undelivered. Use the sitemap and inspection workflow for those cases.

## Crawler and AI visibility

Production robots policy permits crawling by Googlebot, Bingbot and OAI-SearchBot. The audit used these user-agent strings and checked initial HTML, HTTP status, canonicals and indexing directives. These checks establish technical accessibility. Search engines choose whether and when to index, and AI search products choose whether to cite. OAI-SearchBot controls OpenAI search crawling and is separate from GPTBot training controls. IndexNow only reaches participating search engines. [OpenAI crawler documentation](https://platform.openai.com/docs/bots)

Track referrals and known cited URLs as directional signals. Repeat representative brand, service and location searches periodically and record cited canonical URLs where visible. Citation displays vary by query, product and time, and absence in a spot check cannot establish that a page is never cited. Search Console and Bing performance reports cover their own reporting surfaces and do not provide comprehensive AI citation counts.

Ownership verification, receiving crawls and search indexing remain account-side checks for Marketing. The Preview and isolated test results do not establish those outcomes.
