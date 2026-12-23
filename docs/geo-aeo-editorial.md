# Phase 5C — Search discovery and editorial handoff

## Production verification after PR #23

Vercel Production was READY at `a57f2c99bf5125a1e3985b5f73a334d5c4fdfb5c`. Direct HTML requests using Googlebot, Bingbot and OAI-SearchBot user-agent strings found HTTP 200, self-referencing Production canonicals, an H1, and no noindex directive across the public sitemap. These requests test technical access from this environment.

| GSC-reported URL | Initial HTML and discovery |
| --- | --- |
| /articles | Guide listing with nine published article links. Individual articles have Article and BreadcrumbList markup. |
| /career | Career introduction and culture section. Initial HTML has no outgoing anchors. |
| /clubs | Club Finder with anchors to all eight club pages. Each detail page has HealthClub markup. |
| /highligth | Highlights introduction and activity titles. Initial HTML has no outgoing anchors. |
| /pilates-performer | Reformer Pilates introduction, links to four eligible clubs, and a guide link. |

All five were in the XML sitemap. The prerendered homepage omitted direct links to the Article Hub, Career and Highlights, although the interactive footer included them. This change adds those three anchors to the homepage's initial HTML. Career and Highlights retain their existing URLs. The search status was supplied by the owner. Google’s selected canonical, reason for deferring crawling and indexing timeline require Search Console evidence.

The live author profile had ProfilePage markup. All eight legacy article redirects returned 308 to the expected canonical. Sample unknown and unpublished editorial URLs returned 404 with noindex. Admin login and the editorial API carried noindex, and the anonymous status API request was denied. Robots.txt allowed the public routes and declared the Production sitemap.

## Editorial findings and Marketing handoff

- All nine live guides have a direct answer, commercial pillar and RED FITNESS organization byline. The template displays a real reviewer only when a reviewer is attributed. The nine checked records have no reviewer. Keep the team byline when the editorial team owns the work.
- Eight guides use Markdown H2s. The newest gym beginner guide had none in its body. Add descriptive H2s when they help readers navigate and use H3s for genuine subsections. Review its overlap with the first-week beginner guide and give each a distinct reader question before expanding either.
- The Reformer Pilates and first-week gym guides link to NHS and CDC sources respectively. Add citations close to health or training claims when the claim needs evidence. For branch details, check with the club and record the source and date in editorial notes. The presence of a link alone does not verify a claim.
- Give each guide a short stand-alone answer near the top, then support it with a verified branch detail, practical checklist, or attributable first-hand observation where available. Retain a commercial link relevant to the next decision. Attribute named authors or reviewers only for actual work and with their permission.
- Start with an editorial review prompt for the direct answer, evidence, date checked and reader next step. Use existing Markdown links and the existing reviewer field. If source traceability becomes difficult, consider optional source URLs and internal fact-check notes. No CMS fields or publishing gates were added in this PR.

## Search Console follow-up

1. Open the verified property in URL Inspection. Inspect each of the five exact canonical URLs. Record last crawl, Google-selected canonical and crawl/indexing status from the indexed report.
2. Use **Test live URL** and inspect returned HTML, rendered screenshot and resources. Confirm the expected content and canonical. Inspect Highlights at `/highlight` once the redirect from `/highligth` is live.
3. Confirm the correct sitemap is listed under discovery. After deploying a material improvement, request indexing once for the changed canonical URL where appropriate.
4. Compare the Page Indexing report and Search Performance over time. Investigate crawl or canonical discrepancies using URL Inspection before changing URLs or markup. Use Bing Webmaster Tools for Bing-specific diagnostics.

Crawler access, sitemap inclusion and IndexNow notifications support discovery. Google, Bing and answer engines decide whether to index, surface or cite each page.
