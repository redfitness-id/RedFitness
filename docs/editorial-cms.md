# Editorial CMS pilot

The existing /rf-admin gains Articles and Authors. Supabase stores drafts, author profiles and frozen release requests. The public site builds only from the checked-in published snapshot. Until the first reviewed snapshot is committed, the original catalog continues to serve all eight pages. No hosted database is needed to build the public site.

## Install and seed in staging

1. Confirm the destination database and that authenticated users can only read their own admin_profiles row. Role mutations must remain restricted to trusted operators.
2. Apply the editorial CMS SQL migration to the staging database. It adds editorial tables, column grants, admin-only RLS, an article ID sequence, revision counters and a release freeze trigger.
3. Generate the seed with `node scripts/editorial-cms.mjs seed > /tmp/editorial-seed.sql`. Review it and apply it to that same database using its normal migration tooling. Existing drafts are left intact on repeat runs. Compare the seeded eight IDs, author and canonical segments against the public catalog. The release process excludes dates stored in drafts and preserves recorded dates from the current published snapshot.
4. Point a protected Vercel Preview or development environment at staging using its publishable URL and key. Grant the existing admin role to approved Marketing users. Schedule managers have no editorial rights.

## Marketing workflow

Save a draft, preview it in the admin, then save it for review. Use an approved public HTTPS or repository asset URL for the cover and profile image. The pilot provides image replacement and preview by URL. Author edits publish when a linked article is released. Select a reviewer only after an actual review. A Markdown link such as `[Panduan latihan](/articles/a0001)` resolves to the target article's canonical URL in the public build. Curated related IDs are optional.

Choose **Prepare publish** or **Prepare unpublish**. The database freezes the selected revision and the associated author records. Download the pending request from the admin. The browser needs only the normal signed-in user session. No GitHub, Vercel or privileged database credential is used.

## Owner release and rollback

From an up-to-date checkout of the intended release baseline, run `node scripts/editorial-cms.mjs prepare /path/to/request.json YYYY-MM-DD` using the confirmed Jakarta release date. The command checks that the request was based on the current public snapshot. It validates the candidate graph before writing only the public catalog file. Review the snapshot diff, run the build and suite, and use the existing Git/Vercel integration for an authorized release. Compare the live sitemap, canonical URLs and release ID before announcing publication.

The admin derives deployed status from the snapshot carried by the site build. An operator records a failed deployment or withdraws the request in the admin. Withdrawn or failed downloaded requests must be discarded. Re-download the pending request immediately before export. Builds that fail leave the previous public deployment untouched. Use the prior Vercel deployment for rollback, and revert the matching snapshot commit in Git before preparing further requests from that baseline.

Unpublishing removes the page and sitemap entry after deployment. Removing an article still linked by the catalog or used as a legacy redirect target is blocked until an owner-reviewed release updates those dependencies. A previously released ID, canonical URL and first-publication date are retained across unpublish and republish. The pilot locks published URL segments. Approved URL migrations remain explicit changes to the canonical catalog and permanent Vercel redirect map.

## Production approval

The owner must approve the production schema migration and seed, live role provisioning or changes to Vercel environment scopes, and the Git merge or promotion that exposes the CMS or a new article snapshot. Use a database backup and first-release Preview to confirm all existing article URLs and dates before introducing CMS-managed output.
