# RED FITNESS 2027 consolidated GM review

This feature implements the commercial website copy as one review batch. The approved homepage hero is used verbatim. The branch starts from the 2027 V2 audit over the observed `main` baseline `8e7b2b0`. V2 evidence and editorial decisions remain in [the original 67-section inventory](../v2/rewrite-inventory.csv).

## GM release decision

Approve the commercial copy as one batch, with membership and Personal Training as the primary inquiry paths. The three decisions that affect this release are:

1. **Trial and contact.** Approve request-only Free Trial wording and the contact acknowledgment with Commercial and Privacy/Legal. Keep duration, eligibility and inclusions out of the offer until approved.
2. **Claims and club routing.** Approve the current inquiry-led wording and keep unsupported prices, package promises, corporate offers, proof claims and medical benefit language on hold. Club Operations should confirm the existing Taman Palem WhatsApp destination before release.
3. **Live copy.** Approve the targeted comparison of existing CMS overrides with the package below. Resolve any conflicting active override before releasing the affected copy.

The copywriting branch includes production CMS V3 and automatic article slug generation from `main` at `ddf73f5`.

| Page or surface | V2 entries | Before → after |
| --- | --- | --- |
| Home | 001–009 | Motivational headline, unscoped price/rating, access guarantees and unverifiable testimonial → approved gym, classes and Personal Training hero, membership and club CTAs, service-led benefits, visit planning and direct club WhatsApp. Testimonials and unverified Instagram promo are held. |
| Membership | 010–014 | Online join/payment, counts and unlimited classes → club inquiry, clear comparison questions, class timetable, and PT handoff. |
| Personal Training | 015–021, 074 | Certification promises, hard-coded plan comparison and app claims → assessment preparation, coaching topics, package questions and practical FAQ, then a service-prefilled club inquiry. |
| Club directory | 022–031, 089 | Mixed-language location copy → localized finder, verified display of existing address and eligible inquiry categories, accessible Maps and WhatsApp choices. Physical availability is left to the club. |
| Classes and Timetable | 032–036, 080–087, 090 | Monthly count claims, incomplete headings, inert details and mixed clocks → searchable format catalog, working catalog anchors, localized slot labels and direct class-to-timetable link. Existing day/club records provide the timetable. |
| Trial and corporate placements | 037–042 | Competing trial promises and inert corporate offer buttons → hold those promo panels. Existing inline and sticky trial inquiry remain available as request paths in production builds, with no stated duration or entitlements. |
| Pilates Performer | 043–046 | Unverified formats, durations and clinical benefit claims → what a Reformer session involves and where to ask about formats, levels and availability. |
| RED Seitai | 047–050 | Corrective and recovery claims and unconfirmed treatment cards → non-medical description, questions to ask, and a clear directory limitation. |
| Navigation, trial states and utility | 069, 072–073, 088, 091–092 | Localized navigation, aligned trial labels and actionable success or uncertain-response states. Unused signup controls, misleading footer award and unlinked legal pseudo-links are held. Inline contact acknowledgment is explicit. |

The eight existing article bodies, Article IDs, editorial release snapshots, production canonical URLs, SEO title/description values and structured-data types stay as in the baseline. The essential commercial heading, body and service links also ship in static HTML. Review the previews by page and use the existing article links as reference paths.

## CMS-controlled release package

[cms-content-update.csv](cms-content-update.csv) maps exact `page_content.page_key`, `section_key` and JSON keys to the pre-feature repository fallback and the intended new value. Empty after-values suppress retired copy. Public read-only requests returned no override for the listed sections. That result does not establish that every privileged or future state is empty. The application reads production overrides through its normal provider. Preview uses the rewritten code defaults as a fixture and skips public copy overrides.

After consolidated approval, read the current privileged row and compare only the listed fields against the recorded baseline and approved wording. Where no override exists, the code defaults already supply the copy. Leave the row absent. If an existing override conflicts, save the prior JSON and update only the affected keys through the existing admin workflow. Review any unexpected value with Marketing rather than overwriting it. Retain unrelated keys and rows. Treat held placements as suppressed by code, with their unused public claims cleared from the proposed defaults. This package contains no write script or production credentials.

## Decisions still open

| Owner | Decision | Current implementation |
| --- | --- | --- |
| Commercial + Club Operations | Define approved Free Trial eligibility, length, inclusions and follow-up; decide whether to restore distributed trial promos. | Request wording only. Preview blocks submission and displays a notice. Production function and analytics paths remain in code. |
| Privacy and Legal | Approve the trial contact language and supply actual public terms/privacy URLs if required for release. | Inline requires explicit permission to be contacted. Removed the absolute privacy promise and unlinked legal labels. |
| Commercial | Confirm corporate offering, named owner, eligibility and a staffed intake. | Corporate cards held. |
| Commercial and Product | Verify prices, membership and PT terms, comparable package details and Pilates roster/formats. | Club inquiry and verified service framing. No new tariffs or plan promises. |
| Club Operations | Confirm Taman Palem inquiry routing, each club's current hours and approved APEX roster/facility distinctions. | Existing route kept. No new hours or flagship claims. |
| Qualified Seitai practitioner, Pilates lead and GM as applicable | Approve session details, cautions, any substantiated benefit language, or flagship/service promises. | Non-medical copy and directory limitation. No new tagline. |
| Marketing | Confirm proof sources, testimonial consent, recognized awards or public social destination if restoring those placements. | Unverified proofs and inactive promotional elements held. |

## Single GM release checklist

- [ ] Approve the homepage and full membership/PT-first journey together, including branch and class discovery.
- [ ] Confirm that held claims and inactive placements should remain held until required approvals exist.
- [ ] Approve the disposition of Free Trial and inline contact acknowledgment with Commercial and Legal.
- [ ] Review Pilates and RED Seitai safe service language with their product owners.
- [ ] Review the CMS package and confirm the release operator will recheck affected override values.
- [ ] Accept Preview and QA results, confirm compatibility with the current CMS V3 branch, and make one release decision. Preview approval itself does not require a Production release.

See [QA verification](qa.md) for the scope, results and remaining limits of verification.
