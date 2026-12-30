# RED FITNESS analytics event contract and GTM handoff

## Production baseline

The supplied Production check observed GTM `GTM-KZL3DGV9`, GA4 measurement ID `G-9F3YF39QDN`, and HTTP 204 responses to `page_view` requests. Published tags map `whatsapp_click` to `whatsapp_click` and `free_trial_submit_success` to `generate_lead`. The examined WhatsApp tag forwards `club`, `service`, and `page_path`, with canonical attribution parameters omitted. Trial success omitted `form_id`. HTTP 204 establishes receipt by the endpoint. Verify report availability and field values separately in the account.

## App events and field ownership

Every event carries a sanitized event page and fixed campaign classification. Empty strings clear optional fields between events. GTM should treat empty values as unavailable. The landing page is a GA4 session dimension. `page_path` is the page where the action occurred, with trial outcomes tied to the page at submission start.

| App event | Trigger | Applicable attribution |
| --- | --- | --- |
| `page_view` | Initial entry to a recognized public path, or a change to a different eligible normalized path. Query and hash changes alone do not emit a new view. | `service_id` on a service page, `club_key` on a branch page. |
| `service_view` | Eligible page view on Membership, PT, Pilates Performer or RED Seitai. | `service_id` is the page's service. |
| `cta_click` | Approved desktop/mobile navigation destination or the homepage membership CTA. | `cta_id`, `cta_location`, `service_id` for a known service destination, and initiating branch context when applicable. |
| `club_view` | Open the directory or move the homepage carousel to another club. | `cta_location` is `club_directory` or `home_club_carousel`. The carousel carries a verified `club_key` when the card ID matches the public directory. The directory view has no selected branch. |
| `whatsapp_click` | Activate a valid homepage WhatsApp URL or an eligible service-specific inquiry on the directory or a branch page. | `cta_location` is `home_whatsapp`, `club_directory` or `club_detail`. The homepage can carry a verified `club_key` and leaves service empty. Service inquiry carries `club_key`, `service_id`, and existing business labels `club` and `service`. An outbound click measures inquiry intent. |
| `form_start` | First tracked edit in an inline or sticky trial form cycle. | `form_id` and `cta_location` are `inline_free_trial` or `sticky_free_trial`. The service comes from the current page, when applicable. The branch is determined at submission. |
| `form_submit_attempt` | Client validation passes and the trial function is called. | Form ID, CTA location, recognized selected `club_key`, initiating page service and campaign. |
| `free_trial_submit_success` | The invocation has no error and returns boolean `success: true`. | Same attribution captured at the attempt, even if the visitor navigates before completion. One app success per acknowledged attempt. |
| `form_submit_error` | The invocation fails or returns without the required acknowledgment. | Same attempt attribution and `error_code` of `request_failed` or `unexpected_response`. |

- `page_location` uses the canonical origin and path. `page_path` and `page_name` describe recognized public routes only. The first public `page_view` uses only a validated external HTTP(S) referrer origin, or an empty value for direct, same-site or invalid referrals. SPA page views use the previous tracked canonical page as their referrer. The first page view alone can append an allowlisted pair of `utm_source` and `utm_medium` to the canonical location so GA4 can parse manual campaign attribution. Both values must be approved. Later views and other events use canonical locations. Raw click IDs, campaign names, arbitrary query parameters, and referrer paths are excluded.
- `club_key` comes from a verified public branch record or the eligible inquiry reference data. An unset or unmapped trial selection leaves it empty, including on a branch page. `club_id` remains available in the app data layer as a validated club UUID for existing consumers. This GA4 mapping uses the branch key.
- The service on a trial event describes the initiating service page. A generic trial on the homepage or a branch page has no inferred service selection. The WhatsApp inquiry uses the actual selected service.
- `campaign_tagged` records whether a supported campaign key was present. `campaign_source` and `campaign_medium` allow only known classifications. The most recent eligible classification survives same-tab navigation and reloads. Use GA4 session acquisition dimensions for organic reporting.

## GTM workspace instructions

Make these changes in the existing container in a reviewed workspace. Retain its approved consent setup and existing Google tag destination. Use Preview and the live-property checks below before publishing.

1. In **Variables → User-Defined Variables**, create or reuse a **Data Layer Variable**, **Data Layer Version 2**, for each name below. Set the **Data Layer Variable Name** exactly as shown. Use the suggested variable naming convention `DLV - <key>`. Leave default values unset.
2. Edit the single **Google tag** for `G-9F3YF39QDN`. Set configuration parameter `send_page_view` to `false`. Use the existing single initialization path in the public flow. Use `{{DLV - page_location}}` and `{{DLV - page_referrer}}` for page URL fields where the tag is configured to read them. Preserve the approved consent and advertising storage settings.
3. In **Triggers**, use a **Custom Event** with the exact app event name in the first column below and regex matching off. Create missing triggers only if the corresponding event tag will be enabled. In **Tags**, update the existing GA4 Event tag for each event. Use the Google tag above or Measurement ID `G-9F3YF39QDN`, the exact GA4 Event Name below, and one matching custom-event trigger. Use the tag firing option **Once per event**. Reuse one Google tag and one GA event tag for each enabled trigger.
4. In **Event Parameters**, use the key as the parameter name and its matching DLV as the value. The common set for the table is `page_path`, `page_name`, `page_location`, `page_referrer`, `campaign_tagged`, `campaign_source`, and `campaign_medium`. Add the listed event-specific fields. Example mapping for WhatsApp would set parameter name `club_key` to `{{DLV - club_key}}`.
5. Preserve the existing legacy WhatsApp parameters `club` and `service`. These are configured business labels. Forward the canonical identifiers as the reporting dimensions. Review any legacy shared Event Settings Variable so it cannot reintroduce raw URLs, form input, contact data or unapproved params.

| Custom Event trigger and app event | GA4 Event Name | Additional Event Parameters beyond common |
| --- | --- | --- |
| `page_view` | `page_view` | `club_key`, `service_id` |
| `service_view` | `service_view` | `service_id` |
| `cta_click` | `cta_click` | `club_key`, `service_id`, `cta_location`, `cta_id` |
| `club_view` | `club_view` | `club_key`, `cta_location` |
| `whatsapp_click` | `whatsapp_click` | `club_key`, `service_id`, `cta_location`, legacy `club` and `service` |
| `form_start` | `form_start` | `form_id`, `service_id`, `cta_location` |
| `form_submit_attempt` | `form_submit_attempt` | `form_id`, `club_key`, `service_id`, `cta_location` |
| `free_trial_submit_success` | `generate_lead` | `form_id`, `club_key`, `service_id`, `cta_location` |
| `form_submit_error` | `form_submit_error` | `form_id`, `club_key`, `service_id`, `cta_location`, `error_code` |

**Acquisition mapping.** The published workspace needs no change if the existing explicit GA4 page-view tag forwards `page_location` and `page_referrer` from their matching Data Layer Variables. If either mapping is missing or replaced by a built-in raw URL or referrer variable, correct only that mapping. The allowlisted UTM pair travels in `page_location`, so no campaign tag or custom dimension is required for acquisition. Confirm in GTM Preview and GA4 DebugView with a new organic session, a direct session, and a tagged session.

**Duplicate prevention.** Keep one GTM tag mapping `free_trial_submit_success` to GA4 `generate_lead`. Review GA4 **Admin → Data display → Events** for created or modified events that would produce a second `generate_lead` from the same submission. Use the explicit acknowledgment trigger only for this trial mapping. Exclude form attempts, generic form submissions, WhatsApp actions, and third-party click triggers. In the existing Web data stream, review Enhanced Measurement **Page views → Page changes based on browser history events**, **Form interactions**, and **Outbound clicks** for duplicates or unapproved parallel collection. Disable redundant collection for this app flow with the account owner. Audit any All Pages or History Change GA4 page-view tags as well. The Google tag's automatic page view remains disabled so the app's `page_view` is the single source.

**Data minimization.** Avoid built-in Page URL, Referrer, Click URL, raw UTM or click ID variables, user-provided data variables, form values, customer names, phone numbers, email addresses, WhatsApp URLs or message text, and exception strings. No registration payload belongs in a GTM data-layer event or GA4 tag. Use the canonical app URL and normalized allowlist fields above. Review the actual network payload because account-side tag settings can add fields independently of app code. Keep other hosts inert.

## GA4 custom definitions

In property **Admin → Data display → Custom definitions → Create custom dimension**, set **Scope** to **Event**, pick the display name below and enter the exact case-sensitive **Event parameter**. Reuse an equivalent existing event-scoped definition. Use GA4's built-in Landing page (sessions) and Page path (derived from `page_location`) dimensions for page reports. Register the explicit app `page_path` only if the team needs it as a separate event-level dimension and the property allows it.

| Dimension name | Event parameter | Use |
| --- | --- | --- |
| RED FITNESS branch | `club_key` | Branch-resolved page and action reporting |
| RED FITNESS service | `service_id` | Page service or selected CTA service according to event type |
| RED FITNESS CTA location | `cta_location` | Navigation, carousel, directory, branch detail, or form placement |
| RED FITNESS trial form | `form_id` | Inline versus sticky trial |
| RED FITNESS app page path (optional) | `page_path` | Explicit canonical event-page parameter |
| RED FITNESS CTA ID (optional) | `cta_id` | Fixed CTA identifier |
| RED FITNESS form error (optional) | `error_code` | Fixed acknowledgment or transport category |

Definitions apply to future collection and can take time to appear in reports. Validate with DebugView first and record the activation date in the reporting export log. Where the business uses a trial key event, mark the existing `generate_lead` event as the key event and choose **Once per event** for acknowledged attempts. Segment trial success by `form_id` where the property receives other `generate_lead` events. Keep `whatsapp_click` as inquiry intent and keep Sales qualification separate.

## Account-side release acceptance

- In Tag Assistant and GA4 DebugView, confirm the published tag ID, one app and GA4 page view per eligible document/path transition, and zero extra views for query/fragment changes. Check an approved service navigation CTA and a canonical published article.
- Verify a branch-detail and a directory WhatsApp action with the approved test protocol. Inspect one `whatsapp_click` per action and compare branch key, service ID, CTA location, canonical page path and legacy labels. There should be zero `generate_lead` tags for those clicks.
- Verify acknowledged inline and sticky submissions using an approved isolated test destination. Expect one `generate_lead` for each app success with the matching form ID, CTA location, selected branch when known, and initiating page and campaign. An unconfirmed or failed request must yield zero `generate_lead` events. Keep tests mocked until Commercial explicitly approves an account-side test method.
- Inspect outgoing GA4 requests for the destination ID and approved parameters. Confirm no customer data, raw URL query, contact details, WhatsApp message or advertising storage slips into collection. Distinguish transport receipt, dimension availability, and independently recorded lead outcomes.

An acknowledgment confirms the response seen by the browser. Unconfirmed outcomes can occur after persistence, and an acknowledged retry from another document or device is outside per-attempt browser deduplication. See the [Phase 5D measurement guide](phase-5d/measurement.md) for reporting rules.
