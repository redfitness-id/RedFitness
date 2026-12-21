# MKT-01 measurement contract

## Production verification

- The canonical Production site loaded GTM `GTM-KZL3DGV9` with HTTP 200. Analytics consent defaulted to denied, Allow emitted the expected app events, and Decline set analytics consent back to denied. Advertising permissions stayed denied.
- No GA4 collection request was observed during the granted Production browser session. Marketing must verify the published Google tag, GA4 stream, and app event triggers in Tag Assistant and DebugView before using the reports.
- The directory routes Membership and Personal Training to all eight configured clubs and Pilates Performer to four. Marketing still needs to confirm the example-labeled Taman Palem contact and ownership of the configured destinations.

## Measurement with analytics declined

Declined or unanswered consent leaves eligible page, service and club views, CTA and WhatsApp clicks, Free Trial starts and outcomes, and campaign breakdowns out of the app analytics sample. Visitors can still submit a trial request or open WhatsApp. An outbound click measures intent, and an acknowledged trial request measures a separate step from qualification or a sale.

Keep GA4 opt-in and advertising consent denied. Use existing Search Console totals for organic visibility, and report daily aggregate Free Trial registration counts from the existing operational records under the approved handling policy. Keep these totals separate from GA4's consented sample and from WhatsApp clicks. If fuller traffic counts are needed, review whether existing hosting access data can be reduced to daily route counts without retaining identifiers, IPs, full URLs, or query strings in the reporting output. Request totals include repeat requests and bots and do not measure unique visitors or attribution. Processing the source logs can still involve personal data, so obtain Indonesian legal and product approval for the basis, purpose, and retention before making any change.

GA4 with device identifiers, cookies, or linkable events processes data at the visitor level even when application payloads exclude names and contact data. Vendor consent pings or modeled data do not provide an anonymous first-party count and require separate review. Confirm the published GA4 stream and triggers in Tag Assistant and DebugView before using GA4 numbers.

## Events

| Event | Trigger | Specific fields |
|---|---|---|
| `page_view` | Initial eligible route after consent, or transition to a different eligible normalized pathname. Query, fragment and trailing-slash changes alone do not count. A return to a route counts as a new view. Nonpublic and unknown paths emit nothing. | Page fields and optional service context. |
| `service_view` | Eligible page view for membership, personal training, Pilates Performer or RED Seitai. | `service_id`. This is a separate event from page_view. |
| `cta_click` | Activation of an approved mapping on the desktop/mobile service navigation or the existing homepage primary membership CTA. | `cta_id`, `cta_location`; `service_id` is CTA intent where applicable. |
| `club_view` | Opening the public directory, or explicitly moving the homepage club carousel to another card. | `cta_location` is `club_directory` or `home_club_carousel`. Club UUID is present on a valid selected card. Directory has no specific club. |
| `whatsapp_click` | Homepage club contact or service-specific club directory action with a valid HTTPS wa.me destination. | Directory sends `club_key`, `service_id`, display labels, and `cta_location=club_directory`. The homepage sends the available club UUID and `cta_location=home_whatsapp` with no inferred service. Measures outbound intent only. |
| `form_start` | First tracked edit per inline or sticky trial form cycle. | `form_id`. No field/value data. |
| `form_submit_attempt` | Existing client validation passes and a trial function invocation is about to start. | `form_id` and optional validated `club_id`. |
| `free_trial_submit_success` | Existing function call resolves without a transport error and response contains boolean `success: true`. | Initiating page and campaign context. One event per acknowledged attempt. There is no `form_submit_success` alias or `generate_lead` mapping. |
| `form_submit_error` | Invocation fails or lacks the explicit success acknowledgment. | Fixed `error_code` values `request_failed` and `unexpected_response`. The UI keeps the entered fields, shows an unconfirmed message, and disables repeat submission for that mounted form. An error does not establish whether a record exists. |

## Parameter dictionary

- `page_path`, `page_name`, `page_location`: approved route, fixed route name and canonical origin plus that route. Never use full browser URL or a user-provided slug. `page_referrer` is deliberately empty.
- `service_id`: fixed service identifier from the route or approved CTA. `club_id`: validated UUID of a club selected or supplied by existing public club data. `club_key` is a fixed directory club code. The directory includes the configured club and service display labels. No customer identifiers or user-entered values are sent.
- `cta_id`, `cta_location`, `form_id`, `error_code`: fixed code values only. Non-applicable keys are cleared to empty strings to prevent stale GTM data-layer values.
- `campaign_tagged`: yes/no presence of supported campaign keys. `campaign_source` and `campaign_medium`: normalized values from the fixed allowlists in events.ts. Raw UTM content, click IDs, and referrers are excluded. After consent, the most recent eligible classification persists through internal navigation and reloads in the same tab. The stored classification is cleared on withdrawal. This is aggregate context, with no reliable campaign-level or paid-click matching.
- Form outcomes use the initiating route and consent window. Repeated completion calls and requests spanning withdrawal/regrant emit no duplicate or revived confirmation. Nothing is sent on denied consent. No names, emails, phone numbers, WhatsApp destination or message, error strings, or raw query strings enter the app event payload.

## Enablement and release gates

1. Marketing owns a company GA4 property, web data stream and GTM web container. Set reporting timezone and account roles. Store the real GA4 ID in the approved GTM tag configuration. Do not commit example IDs or publish tags from this PR.
2. Privacy and the product owner approve consent copy, purpose, and retention. The app defaults to denied, persists the visitor's choice in this browser, and offers **Preferensi analitik** in the footer to change it. The Vercel Preview exposes the preference controls for review while the origin check keeps the Google container inactive there. Only explicit grant enables app analytics.
3. Use one Google tag under GTM and one custom-event trigger for each approved app event. Disable automatic initial pageviews (`send_page_view: false`), browser-history pageviews, and enhanced-measurement form and outbound events that duplicate app signals. Disable additional automatic collection pending privacy review. Require analytics consent for all analytics tags and keep ad consent denied. The app stops emitting events immediately on withdrawal, but an already-loaded GTM script stays loaded. Verify actual tag and network behavior under withdrawal in the approved vendor setup.
4. Bind `page_location` and `page_referrer` to sanitized app values. Review the actual Google tag configuration and network payloads for automatic URL, query, referrer, title, advertising or enhanced-measurement collection. The app layer cannot constrain arbitrary container tags. Release blocks on any personal data or raw query leaking through tag configuration.
5. Enable `VITE_GTM_ENABLED=true` only for the intended Production build. The app uses the fixed `GTM-KZL3DGV9` container. Missing settings, development, localhost and noncanonical preview origins remain inert even with consent. Run mock QA locally. Under separately approved controlled live verification, use Tag Assistant and GA4 DebugView to confirm denied/granted/revoked behavior, one page view per intended route or fresh consent session, no automatic duplicates, no completion for an attempt spanning withdrawal, and no PII. In the network panel confirm no analytics requests before grant and after withdrawal, no unapproved tags, and sanitized URL/referrer fields. In DebugView require one expected event for each scenario, with correct fixed parameters and no events for suppressed cases. Do not import events into Ads or declare a conversion without approval.
6. Verify FIX-01 approved paths and URL forwarding in the selected release order. Retest trial outcomes if INF-03 or later form work changes the function/database interaction. For deactivation, pause analytics tags or roll back to the last safe GTM version through the release owner and build with the flag disabled. A new build does not unload a script in already-open tabs, so verify the vendor kill switch and withdrawal behavior.

[Google SPA measurement](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications) · [Google consent implementation](https://developers.google.com/tag-platform/security/guides/consent)

## Trial outcome limits

| Observed result | UI and analytics |
|---|---|
| No invocation error and boolean success true | Confirmation, form reset, and `free_trial_submit_success`. |
| Missing or false acknowledgment without an invocation error | Unconfirmed alert, values preserved, submit locked for this mounted form, and form_submit_error with unexpected_response. |
| Network exception or function invocation error, including possible persistence before email failure | Unconfirmed alert, values preserved, submit locked for this mounted form, and form_submit_error with request_failed. No assertion about persistence. |

The lock prevents repeat submission in that form instance. Browser reloads, other form instances and devices are outside its scope. Durable duplicate protection and a persisted-lead acknowledgment belong to a later backend workstream.

## Later attribution design

- **Engagement now** uses fixed aggregate campaign classifications. Current events cannot resolve campaign names, click attribution, persistence or quality.
- **Campaign and paid attribution later** needs an approved, consent-aware first-party campaign taxonomy, retention and access rules, and a clean boundary for mapping incoming campaign data to approved campaign keys. Review paid-click handling and vendor terms before designing any import. This PR forwards no raw UTM or click ID values.
- **Persisted leads later** require a server acknowledgment that is independent of email, a stable opaque reference, and deduplication. Browser success and WhatsApp opens remain separate from durable leads.
- **Qualified leads and sales later** require an approved club or CRM disposition workflow and restricted joining to first-party lead references. Review attribution and privacy before sending any eligible outcome to an ad platform.

## Local QA

Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/analytics.test.mjs` on Node 24. Build or serve with `VITE_SUPABASE_URL=https://fixture.invalid` and a dummy publishable key. Browser harness requires Playwright in the QA environment. Use `MKT_MOCK_TRANSPORT=1` against Vite dev to record events in memory, and leave it unset against production-build preview to verify the real loader remains off on loopback. Set `MKT_TEST_URL` and optionally `MKT_CHROMIUM_PATH`. The harness intercepts synthetic Supabase requests and blocks external destinations.
