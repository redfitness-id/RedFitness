# Priority implementation backlog

Priorities retain the original P0/P1/P2 classification. Within them, the order below reflects the 2027 draft’s emphasis on Home, Clubs, Membership, PT and high-risk Seitai information. A P1 claim can require earlier review than a P0 wording change. Rows refer to the [rewrite inventory](rewrite-inventory.csv). Gate IDs resolve in the [claims register](claims-register.md).

## First ten owner reviews

| Order | Rewrite section and rows | Owner to start with | Decision required to proceed |
| ---: | --- | --- | --- |
| 1 | **Free Trial offer and form** · 005, 037, 039, 041, 072, 073, 091 | Commercial + Club Operations | Agree one offer, eligibility and next step. Verify status and optional club routing before Engineering updates forms and links. |
| 2 | **Membership join steps** · 012 | Commercial | Replace online checkout assumptions with the verified club inquiry and registration path. |
| 3 | **RED Seitai definition and treatment cards** · 047–050 | Qualified practitioner + Operations | Approve factual description and cautions. Remove unsupported clinical outcomes and hold any special claims for GM after verification. |
| 4 | **Homepage hero and proof** · 001 | Marketing Lead + GM Commercial | Review “Gym dan Personal Training di RED FITNESS.” Decide whether to omit unqualified price/rating and approve any later substantiated proof. |
| 5 | **Membership comparison and access** · 010–011, 013 | Commercial + Club Operations | Confirm cost components, club access, classes, and booking rules. Remove unscoped totals and “unlimited” language pending evidence. |
| 6 | **Club inquiry and service labels** · 022–031, 089 | Club Operations | Validate branch roster, Maps, service list, Taman Palem contact and flagship designations. |
| 7 | **PT assessment and FAQ** · 015–017, 020–021, 074 | PT Lead | Confirm session sequence, coaching scope and credentials. Consolidate answers and check service-filtered link. |
| 8 | **PT package comparison** · 019 | Commercial + PT Lead | Decide whether to hold tiers, publish an approved matrix or use the inquiry checklist. |
| 9 | **Corporate promo and route** · 038, 040, 042 | Commercial | Approve active offer and staffed intake, or hold all three placements. |
| 10 | **Pilates program menu and health wording** · 043–046 | Pilates Product + qualified reviewer | Confirm session format by club and remove unsupported rehabilitation or injury-prevention language. |

## Who implements after approval

| Priority | Marketing through existing CMS and records | Code and engineering |
| --- | --- | --- |
| **P0** Home, Membership, PT inquiry and offers | Membership hero/steps/access and PT copy where fields are rendered from the existing CMS. Set approved pricing and proof rules. Approve trial and corporate promo text without assuming CMS text edits wire actions. | Homepage hero and proof, club and WhatsApp handoffs, two trial forms and status copy, legal labels, inactive CTA handling, hardcoded inquiry and nav labels. Validate CTA, campaign parameter retention, form behavior and accessible labels. |
| **P1** Clubs, classes, timetable and product pages | Validate club rows and class/schedule records. Update class hero/signature/timetable handoff, PT FAQ, Pilates and RED Seitai fields from approved service facts. | Implement directory labels, selectors and routing, class card behavior, timetable localization, program visibility and final product handoff labels where code controls the copy. Verify anchor and selected-club states. |
| **P2** Supporting and editorial | Keep informative articles and current Article IDs. Flag where a guide needs a better link, language consistency or freshness review. Confirm Career role status and Highlights event facts. Reconcile footer award proof and Privacy/Legal wording if still displayed. | Consider localized breadcrumb, newsletter and utility labels and improve useful recovery paths only in a separately approved implementation. Leave Direct Publishing V3 outside this work. |

## Carry-forward of the original top 20

| V1 ranks | V2 work item | Notes |
| --- | --- | --- |
| 1, 5, 6 | Trial offer, form states and dead promo destinations | One approved offer and consistent shared pattern. |
| 2 | Membership steps | Replace payment claims with inquiry steps. |
| 3 | RED Seitai claim review | Mandatory qualified review of scope. Special claims require GM decision. |
| 4, 7 | Rate, rating and conflicting totals | PRICE and PROOF gates. Publish scoped evidence only. |
| 8, 10, 15 | Membership access and homepage narrative | Put membership and PT first; confirm hours and support claims. |
| 9 | Corporate inquiry | Commercial activation and intake gate. |
| 11, 14 | PT packages and assessment | Package matrix or interim checklist, answer-first FAQ and real handoff. |
| 12, 13 | Pilates health wording and menu | Verify program roster and terminology. |
| 16, 17 | Class fit, schedule and microcopy | Use distinct catalog and schedule roles. |
| 18 | Awards, proof and privacy | Testimonial and consent are in P0/P1. Footer award handling stays P2. |
| 19, 20 | Career, Article Hub and labels | Light P2 review with current publishing and URL constraints respected. |

Within the existing workflow, record each accepted claim and proof with its owner, effective date and applicable club/service. When content later enters implementation, compare the published wording to the signed-off draft and test destinations by service, device and form state. Review qualified inquiries and downstream follow-up where existing data permits. Use the draft scores for editorial triage, then use observed outcomes to assess the actual site.
