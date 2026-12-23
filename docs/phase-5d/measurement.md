# Phase 5D search and AI measurement

Use [reporting fields](reporting-fields.csv) as a data dictionary for separate Google Sheets tabs. Start with GSC, GA4, Sales, and manual observation tabs. Add Bing when available. Keep source exports and methodology notes, aggregate by the report period, and share aggregate results only. No dashboard or paid API is required.

## Reporting cadence and ownership

- Marketing exports weekly and compares complete rolling 28-day windows against the previous complete 28 days. Review calendar months with Commercial and use year-over-year context once comparable data exists. Store the source-native date boundaries, export time, property, time zone and applied filters. Use the last complete day for each source and note differences in GSC and GA4 boundaries or data delay. Do not silently shift dates to force alignment.
- Use a canonical landing page dimension without query strings or fragments. Maintain a small URL alias mapping with effective dates, including `/highligth` → `/highlight`. Keep raw path in restricted source tabs when needed for migration checks. Tag each canonical route as Membership, PT, Pilates, club detail, Article Hub, guide, or other.
- Marketing owns search, traffic and AI observations. Sales or Commercial owns qualified dispositions and publishes only aggregate counts. Club Operations verifies service and branch mappings. Report views, clicks, acknowledged submissions, qualified leads, and citations in separate columns.
- Use blank values or `unavailable` for missing data. Zero means a complete source query returned zero. Note sampling, thresholds, API limits, dimension registration dates and property changes alongside results.

## Search discovery

Export **Web Search** in GSC with query and landing page, with the same dates, device and country filters each time. In the GSC interface, filter by an exact page before exporting its Queries tab when a joint query-and-page export is unavailable. Export page totals separately. Optionally export the equivalent search report from Bing. Keep engines separate. Use the provider's clicks and impressions, with CTR calculated as total clicks divided by total impressions. Treat average position as contextual, with its native aggregation, never as a conversion metric.

Maintain a versioned brand exclusion list. Normalize Unicode, lowercase, and collapse whitespace and punctuation before matching verified brand forms such as “red fitness”, “redfitness”, “red fitness indonesia” and the site domain. Exclude queries containing those forms from the non-branded segment. Review ambiguous spellings and intentional branch-name rules with Marketing before adding them. A locality or branch area alone does not imply a branded query. **Non-branded clicks and impressions are the sums of visible, classifiable non-branded query rows only.** Privacy-hidden and omitted queries cannot be classified. Keep page totals and unknown coverage separate. Do not subtract known branded rows from overall totals and call the remainder non-branded. Avoid summing multiple exports over the same grain.

## Engagement and intent

Use GA4's **session** channel group Organic Search and session landing page for landing sessions, engaged sessions, engagement rate (engaged sessions divided by sessions), and average engagement time per session where exported. Keep session source/medium available for grouping. Use the same session channel scope when reporting app events, and retain the event page path separately from session landing page.

| Measure | Operational definition | Interpretation |
| --- | --- | --- |
| Organic WhatsApp inquiry intent | Count `whatsapp_click` events scoped to Organic Search sessions. For branch/service views use registered `club_key` and `service_id` from the directory and branch inquiry actions. Use `cta_location` (`club_directory` or `club_detail`) and event `page_path` to distinguish those surfaces after the tags forward both values. | An outbound click can repeat and does not prove a message was sent or answered. Homepage events can carry a verified `club_key` with no service selection. Leave missing service as unknown. |
| Confirmed Free Trial submissions | Count GA4 `generate_lead` events from Organic Search sessions where `form_id` is `inline_free_trial` or `sticky_free_trial`. The published GTM tag maps the app's `free_trial_submit_success` to that GA4 event. Use the form breakdown from the date the parameter begins arriving. | This is client-observed acknowledgment. Reloads, duplicate attempts, missing analytics events and backend mismatches remain possible. A failed or unconfirmed result does not establish whether storage occurred. |
| Qualified leads | Sales' deduplicated count of records that received a qualified disposition during the period under the agreed rubric. For example, require a valid contact, expressed interest and acceptable branch/service fit. Agree the exact rubric and definition version before reporting. | Report branch, service and recorded channel only when verified. Keep unknown attribution explicit. Never infer qualification from click, acknowledgment or AI visibility. |

If event dimensions are absent, mark the breakdown unavailable. For older unlabelled `generate_lead` data, report a trial total only if the historical tag audit establishes that the trial success tag was its exclusive source at that reporting grain. Create or confirm event-scoped GA4 dimensions with the analytics owner before the baseline window. See the [app analytics contract](../mkt-01-analytics.md) for the exact event names. The existing fixed campaign classifications are not a session acquisition report. The app deliberately omits raw UTM values, click IDs, contact identifiers and referrers. Source-side GSC data and GA4 data cannot be joined at user or query level. Consent, ad blockers, cross-device behavior, “direct” traffic and WhatsApp or offline handoffs create gaps. Do not present clicks-to-qualified-leads as a tracked funnel without approved first-party reconciliation.

### Branch and service lookup

Use the emitted code as the grouping key and the label for display. Confirm the existing tracking and inquiry configuration with Club Operations before the first report.

| `club_key` | Display label |
| --- | --- |
| `bogor` | Bogor |
| `cileungsi` | Cileungsi |
| `citra_8_jkt` | Citra 8 JKT |
| `graha_raya_bintaro` | Graha Raya Bintaro |
| `green_pramuka_square` | Green Pramuka Square |
| `kramat_jati` | Kramat Jati |
| `taman_palem` | Taman Palem |
| `tambun` | Tambun |

The three tracked inquiry service IDs are `membership`, `personal_training` and `pilates_performer`. The branch and service breakdown comes from the event, including when the user started at a different landing page.

## Manual AI observations

Keep a fixed Indonesian-language prompt set around membership comparison, first PT and Pilates sessions, and club choice in the actual service areas. Keep prompt IDs and wording stable and log engine/model/interface, locale, country context and run date. Run branded prompts in a separate segment. Use the same access conditions where practical. Record one observation per prompt-engine run. Keep each cited URL in a separate citation row joined by run ID so multiple citations do not inflate the run denominator.

- **Brand mention** means RED FITNESS appears in the answer text. Record yes/no.
- **Linked citation** means a source link to a RED FITNESS URL is presented with the answer. Record the cited URL and its canonical if verified. A mention can occur without a citation, and the two indicators are tracked independently.
- Record a short excerpt or evidence reference with no private account or personal information. Record runs with no mention or citation as no, and unavailable or incomplete runs separately. Review misattributions and incorrect business facts. Count completed runs and use that denominator for mention and linked-citation observations in the fixed panel. These are repeatable observations under recorded conditions, not reach, rankings, stable citations or leads.
- Treat any identifiable AI referral traffic in GA4 as its own observation, subject to referrer loss and channel classification. Do not infer referrals from manual prompt tests.

## Account-side verification before the first report

Marketing should verify GSC and Bing property coverage, export actual query and page totals, and agree the brand rules. The supplied Production audit confirmed the container and destination, page-view receipt, the WhatsApp mapping and the trial-to-`generate_lead` mapping. Follow the analytics contract to forward the omitted canonical parameters and trial form ID, then verify collection and reporting for navigation, WhatsApp intent and an acknowledged trial. Confirm event dimensions, expected event counts and the distinction between acknowledged submissions and Sales-qualified records. Ask Commercial to approve the lead rubric and branch/service normalization. Capture the first manual AI observations only when the protocol is agreed. Local fixtures do not establish Production tracking, search visibility, citation behavior or lead volumes.
