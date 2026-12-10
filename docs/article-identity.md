# Article identity and publishing

The repository catalog in `src/content/articles/index.mjs` is the editorial source. Allocate a new `articleId` once and keep it for the lifetime of the article. `rubric` is the current editorial classification. The explicit `rubricSlug` and `keywordSlug` fields are the published URL segments. Keep both segments fixed when editing the title, keyword targeting, or rubric.

For an approved URL migration, record the retired path and its article ID in `src/content/articles/redirects.mjs` and synchronize the permanent rule in `vercel.json`. The build checks that each retired path points directly to the current canonical. Related articles, commercial guides, and inline article references use article IDs. For example, write a Markdown link to `/articles/a0001` in the manuscript. The renderer expands it to the canonical path before publishing.

Record a confirmed first publication in `datePublished` in UTC calendar date format (`YYYY-MM-DD`). Set `dateModified` when a substantive editorial change occurs on a later date. A first publication shows its publication date. A confirmed later revision also appears as the update date and the sitemap's `lastmod`.

## Future GA4 reporting

Import `articleAnalytics(article)` from `src/content/articles/identity.mjs` to obtain the article fields.

| Field | Meaning |
|---|---|
| `article_id` | Stable catalog identifier such as `a0001` |
| `article_rubric` | Current editorial rubric as a descriptive slug |
| `article_slug` | Published keyword segment |
| `content_type` | `article` |
| `article_author` | Stable author catalog ID |

In an approved analytics sprint, carry the consent-eligible originating `article_id` from the article interaction to the downstream inquiry event, and register `article_id` as an event-scoped GA4 custom dimension. Use that dimension to group article views and inquiry events across URL changes. A future attribution design will need to define which article gets credit when a visitor reads several. This interface builds metadata only. It does not emit events or retain attribution data.
