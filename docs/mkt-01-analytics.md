# MKT-01 measurement contract

## Production verification

The last Production browser check loaded GTM `GTM-KZL3DGV9` and saw app events in the data layer, with no GA4 collection request. The published container response did not contain the literal destination `G-9F3YF39QDN` or the trial success trigger name. Verify the current workspace and published version during the handoff below. A passing app test establishes data-layer delivery only.

## Events

| Event | Trigger | Specific fields |
|---|---|---|
| `page_view` | Initial public route, or transition to a different eligible normalized pathname. Query, fragment and trailing-slash changes alone do not count. A return to a route counts as a new view. The public Article Hub, published canonical articles and public author pages are included. Admin pages, unknown paths and unpublished articles emit nothing. | Page fields and optional service context. |
| `service_view` | Eligible page view for membership, personal training, Pilates Performer or RED Seitai. | `service_id`. This is a separate event from page_view. |
| `cta_click` | Activation of an approved mapping on the desktop/mobile service navigation or the existing homepage primary membership CTA. | `cta_id`, `cta_location`; `service_id` is CTA intent where applicable. |
| `club_view` | Opening the public directory, or explicitly moving the homepage club carousel to another card. | `cta_location` is `club_directory` or `home_club_carousel`. Club UUID is present on a valid selected card. Directory has no specific club. |
| `whatsapp_click` | Homepage club contact or service-specific club directory action with a valid HTTPS wa.me destination. | Directory sends `club_key`, `service_id`, display labels, and `cta_location=club_directory`. The homepage sends the available club UUID and `cta_location=home_whatsapp` with no inferred service. Measures outbound intent only. |
| `form_start` | First tracked edit per inline or sticky trial form cycle. | `form_id`. No field/value data. |
| `form_submit_attempt` | Existing client validation passes and a trial function invocation is about to start. | `form_id` and optional validated `club_id`. |
| `free_trial_submit_success` | Existing function call resolves without a transport error and response contains boolean `success: true`. | Initiating page and campaign context. One event per acknowledged attempt. There is no `form_submit_success` alias or `generate_lead` mapping. |
| `form_submit_error` | Invocation fails or lacks the explicit success acknowledgment. | Fixed `error_code` values `request_failed` and `unexpected_response`. The UI keeps the entered fields, shows an unconfirmed message, and disables repeat submission for that mounted form. An error does not establish whether a record exists. |

## Parameter dictionary

- `page_path`, `page_name`, `page_location`: approved route, fixed route name and canonical origin plus that route. Article and author paths are accepted only if they resolve against the published catalog. Never use the raw browser URL, raw referrer or an unrecognized path. `page_referrer` is deliberately empty.
- `service_id`: fixed service identifier from the route or approved CTA. `club_id`: validated UUID of a club selected or supplied by existing public club data. `club_key` is a fixed directory club code. The directory includes the configured club and service display labels. No customer identifiers or user-entered values are sent.
- `cta_id`, `cta_location`, `form_id`, `error_code`: fixed code values only. Non-applicable keys are cleared to empty strings to prevent stale GTM data-layer values.
- `campaign_tagged`: yes/no presence of supported campaign keys. `campaign_source` and `campaign_medium`: normalized values from the fixed allowlists in events.ts. Raw UTM content, click IDs, and referrers are excluded. The most recent eligible classification persists through internal navigation and reloads in the same tab. This is aggregate context, with no reliable campaign-level or paid-click matching.
- Form outcomes use the initiating route. Repeated completion calls emit no duplicate confirmation. No names, emails, phone numbers, WhatsApp destination or message, error strings, or raw query strings enter the app event payload.

## GTM handoff for Marketing

Apply and validate these settings in the existing `GTM-KZL3DGV9` workspace before releasing the app and container together.

1. Point the single **Google tag** to `G-9F3YF39QDN`. Set `send_page_view` to `false`. Initialize it only for the public analytics flow, for example as the setup tag on the app `page_view` event tag with the Google tag set to fire once per page.
2. For the Google tag and approved **Google Analytics: GA4 Event** tags, open **Advanced Settings → Consent Settings → Additional Consent Checks**. Replace a requirement for `analytics_storage` with **No additional consent required** when it is the only additional check. Preserve built-in checks. Remove trigger conditions or exceptions that wait on the old consent choice, and retire any GA4-only initializer that overrides `analytics_storage` to denied. The app queues `analytics_storage: granted` and keeps `ad_storage`, `ad_user_data` and `ad_personalization` denied. Leave advertising tags and consent rules alone.
3. Trigger GA4 events only on the matching app Custom Events in the table, once per event. Keep the existing names, including `free_trial_submit_success`. In the GA4 web stream, disable Enhanced Measurement for this flow so automatic page views, history changes, form events and outbound link collection do not duplicate or bypass these tags. Remove any separate GTM All Pages or History Change page-view tags.
4. Use Data Layer Variables for `page_location` and `page_referrer` on the Google tag and GA4 event tags. Use only approved data-layer fields from the table. Remove built-in Page URL, Referrer, Click URL, form field and raw campaign mappings. Keep advertising features, Google signals and ads personalization off for this measurement setup.
5. In Tag Assistant and GA4 DebugView, check a first visit, one SPA transition, a published article, a club WhatsApp action and an approved Free Trial test. Require one `page_view` per document/path transition, one matching action event and delivery to `G-9F3YF39QDN`. Inspect the actual collection payload to verify canonical paths without query strings, no PII or WhatsApp content, and denied advertising storage. Keep Preview and other hosts inert. Publish only the verified GA4 changes.

## Trial outcome limits

| Observed result | UI and analytics |
|---|---|
| No invocation error and boolean success true | Confirmation, form reset, and `free_trial_submit_success`. |
| Missing or false acknowledgment without an invocation error | Unconfirmed alert, values preserved, submit locked for this mounted form, and form_submit_error with unexpected_response. |
| Network exception or function invocation error, including possible persistence before email failure | Unconfirmed alert, values preserved, submit locked for this mounted form, and form_submit_error with request_failed. No assertion about persistence. |

The lock prevents repeat submission in that form instance. Browser reloads, other form instances and devices are outside its scope. Durable duplicate protection and a persisted-lead acknowledgment belong to a later backend workstream.

## Later attribution design

- **Engagement now** uses fixed aggregate campaign classifications. Current events cannot resolve campaign names, paid-click attribution or lead quality.
- **Campaign and paid attribution later** needs an approved first-party campaign taxonomy, retention and access rules, and a clean boundary for mapping incoming campaign data to approved campaign keys. Review paid-click handling and vendor terms before designing any import. This PR forwards no raw UTM or click ID values.
- **Persisted leads later** require a server acknowledgment that is independent of email, a stable opaque reference, and deduplication. Browser success and WhatsApp opens remain separate from durable leads.
- **Qualified leads and sales later** require an approved club or CRM disposition workflow and restricted joining to first-party lead references. Review attribution and privacy before sending any eligible outcome to an ad platform.

## Local QA

Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/analytics.test.mjs` on Node 24. Build or serve with `VITE_SUPABASE_URL=https://fixture.invalid` and a dummy publishable key. Browser harness requires Playwright in the QA environment. Use `MKT_MOCK_TRANSPORT=1` against Vite dev to record events in memory, and leave it unset against production-build preview to verify the real loader remains off on loopback. Set `MKT_TEST_URL` and optionally `MKT_CHROMIUM_PATH`. The harness intercepts synthetic Supabase requests and blocks external destinations.
