# RED FITNESS backend recovery

Phase R1 was prepared and tested locally. Phase R2 is the owner-operated rollout to Supabase project **ftmpnvxaukqzpburspnl**. The former project reference is **tfsofdkjiqlmikgswffh**. Keep the destination isolated from the production website until the cutover gates below pass. Use approved access to both the destination and any recovery exports.

## Migration order

| Order | Migration | Purpose |
| --- | --- | --- |
| 1 | 20261214080000_recovery_base.sql | Clubs, classes, schedules, registrations, banners, page content, Auth-linked admin profiles, keys, indexes and RLS |
| 2 | 20261214081000_recovery_storage.sql | Public image delivery bucket and scoped admin upload policy |
| 3 | 20261214082000_registration_intake.sql | Atomic service-role registration intake with retry detection |
| 4 | 20261214085208_editorial_cms.sql | Existing draft and review workflow |
| 5 | 20261216090000_editorial_direct_publishing.sql | Existing delegated editorial roles and release queue |
| 6 | 20261216110000_editorial_cancel_queued.sql | Existing queued release cancellation |
| 7 | 20261217110000_editorial_public_catalog.sql | Existing database-first public catalog |
| 8 | 20261217120000_registration_rate_limit.sql | Shared Free Trial rate limit in the existing intake RPC |

For a fresh reconstruction, verify the destination has no application objects and reconcile any unexpected dry-run output with the owner. For the already provisioned destination, follow the patch instructions below. The old standalone registrations and page content SQL scripts have been retired.

### Access model

| Principal | Access |
| --- | --- |
| Anonymous visitor | Read public clubs, class list, schedules, banner URLs and page content. Submit a Free Trial over the Edge Function. No direct registration access. |
| Authenticated account without a staff role | Same public reads. A profile lookup is limited to its own user ID. No content, registration or Storage writes. |
| Schedule manager | Create, update and delete schedules. Cannot access registration history or edit other public content. |
| Administrator | Manage clubs, classes, schedules, banners, page content and the existing editorial workflow. Read and delete registrations. Upload new images under the three supported Storage prefixes. |
| Editorial editor or publisher | Existing editorial permissions. Editorial membership gives no registration access or general CMS/Storage write access. |
| Server-side registration function | Uses the service role to call one restricted write RPC. Browser roles and the service-role table grant have no direct registration INSERT. |
| Database operator | Provisions staff profiles and performs approved restore and seed operations. |

Public Storage bucket: **fitness-assets**. Supported paths are **clubs/**, **classes/** and **banners/**. The limit is 10 MiB per object and MIME types are JPEG, PNG, WebP, GIF, AVIF and APNG. Existing admin uploads use unique filenames. Public URLs deliver individual assets. The migration grants no application policy for client-side object listing, replacement or deletion. Use the Storage API for binary transfers.

The registration Edge Function remains a public POST endpoint so the existing forms can submit without sign-in. It bounds and validates requests, normalizes email and phone, and HTML-escapes notification fields. The RPC serializes identical normalized submissions and acknowledges retries within 15 minutes against the persisted row. A retry does not send notifications again. A successful database response is required before the function returns **success: true**. Email failures produce fixed diagnostic messages and preserve the acknowledgment. Confirmation and staff emails are independent, best-effort delivery attempts. Operations should use the admin registration list as the source of truth and reconcile delivery failures there. When **RESEND_API_KEY** is unset or blank, notification work is skipped silently. Both forms acknowledge receipt and direct users to the club for next steps. Operations should check **/rf-admin/registrations** for follow-up while email is disabled.

Over a rolling 15 minutes the RPC allows up to three new registrations per normalized email and 60 new registrations across the project. A saved duplicate still succeeds after either limit is reached. A new request over either limit receives HTTP 429 with a conservative 15-minute **Retry-After**. The shared cap also limits submissions with rotating addresses. It can temporarily reject other new requests during a burst. The limits use saved registration rows and existing indexes. They need no additional table, client IP collection, or cleanup job.

## Seeds and required recovery inputs

The seed generator prints SQL for review. It opens no network or database connection. All inserts tolerate replay and preserve existing rows. Review row counts and stable identifiers because conflicting rows are skipped.

| Seed | Inventory and use |
| --- | --- |
| **clubs** | Eight original UUIDs, canonical slugs, names, club keys, cities and addresses from the verified snapshot. Seven normalized business WhatsApp contacts from the routing source. Taman Palem's database phone stays empty pending owner confirmation of the example-labeled source entry. Club images are unset unless an HTTPS asset origin is supplied after recovery. |
| **cms** | Checked-in defaults for nine editable pages, plus nine empty banner override slots. Restore known historical overrides first, when available, if the owner wants to retain them. |
| **editorial-drafts** | Eight repository starter articles with original IDs as draft workspace records, plus the existing RED FITNESS author. No releases or historical publications created. |
| **editorial-catalog** | Optional publication bootstrap for an empty catalog after explicit owner approval. Inserts the repository starter snapshot as version 1, including its article identities and dates. A preexisting catalog row is preserved. Prefer the recovered database-first catalog, including publication/withdrawal history, if available. |

Owner inputs still required:

- Verified classes, class images, featured selections, schedules and trainer assignments. The seed creates none.
- The current staff roster, reviewed role assignments and account recovery decisions. Recreate sessions through sign-in. Restore or re-invite users through supported Auth procedures.
- Historical banners, CMS overrides, additional assets and any historical leads the owner authorizes recovering under their retention policy. Use restricted exports and maintain confidentiality. The seed contains no customer records.
- The authoritative editorial catalog, drafts, authors, revisions and publication history. The repository snapshot cannot establish which articles were historically published. If imported articles exceed the starter ID range, reconcile and advance the editorial article number sequence to at least the highest restored number before staff create drafts.
- Taman Palem's current WhatsApp number and any conflicts between restored business contact records and the checked-in routing list.

### Known missing assets

These eight objects are referenced in the checked-in club snapshot and initial SEO HTML. Availability has not been verified against the former project. The prefix is **fitness-assets/clubs/**.

| Branch | Object filename |
| --- | --- |
| Bogor | 1790162149047-kelyoouq959.jpg |
| Cileungsi | 1790162332489-xgx6duans1h.jpg |
| Citra 8 | 1790161765684-dcolsvyrgqr.jpg |
| Graha Raya Bintaro | 1790227343390-6m7dyf4aywu.jpg |
| Green Pramuka | 1790235701133-jjgiqubcwu.jpg |
| Kramat Jati | 1790162159860-bgsphphc4xt.jpg |
| Taman Palem | 1790162722316-ik30810ec7r.jpg |
| Tambun | 1790161755115-6owcp7vbk3y.jpg |

Recover original approved files, upload using the same object paths, and verify each new public URL serves the expected image. Review historical DB rows and editorial documents for other URLs under the former project. Update restored DB links and the URLs in **src/content/club-pages.mjs** in the reviewed R2 release after the destination paths are verified. The checked-in snapshot also feeds crawlable HTML and metadata, so switching Vercel’s database URL alone will not restore those images.

## Final Free Trial patch on the provisioned destination

From the reviewed PR #31 head, run the following as the project owner. The dry run must list only **20261217120000_registration_rate_limit.sql**. If it lists anything else, stop and reconcile migration history before applying changes.

   ~~~sh
   supabase link --project-ref ftmpnvxaukqzpburspnl
   supabase migration list --linked
   supabase db push --linked --dry-run
   supabase db push --linked
   supabase functions deploy send-registration-email --project-ref ftmpnvxaukqzpburspnl --no-verify-jwt
   ~~~

Keep **RESEND_API_KEY** unset until the sender domain and Resend access are ready. Check that an approved test submission appears once in **/rf-admin/registrations** and an immediate identical retry acknowledges the existing row. Rehearse quota exhaustion in an isolated environment so the shared cap is available to visitors. After the domain is verified, set **RESEND_API_KEY** in Supabase Edge Function Secrets and test both emails using controlled recipients. Vercel configuration is independent of this patch.

## Phase R2 rollout for a fresh destination

1. **Record the recovery point.** From a separate owner-operated checkout of the reviewed commit, record the destination project, previous frontend release and configured environment variable names. Verify the destination is empty. Preserve any available approved source database/Storage backups. Set all editorial activation flags off during staging. Confirm Auth settings and Storage file retention before introducing any real data.
2. **Confirm and apply the eight migrations.** With the Supabase CLI authenticated as the owner, link and review the dry run before executing the push. Run from the repository root.

   ~~~sh
   supabase link --project-ref ftmpnvxaukqzpburspnl
   supabase db push --linked --dry-run
   supabase db push --linked
   supabase migration list --linked
   ~~~

3. **Reconcile and import data.** Use a private operator session with the destination’s approved database connection in **RF_R2_DB_URL**. Restore reviewed historical rows first where available and reconcile foreign keys, article sequence and publication history. If all eight club objects are present, supply the destination origin shown below. Omit that argument when staging with no approved images. Review generated files before applying them. Keep the optional catalog seed gated separately.

   ~~~sh
   umask 077
   node supabase/seeds/recovery.mjs clubs https://ftmpnvxaukqzpburspnl.supabase.co > clubs.sql
   node supabase/seeds/recovery.mjs cms > cms.sql
   node supabase/seeds/recovery.mjs editorial-drafts > editorial-drafts.sql
   for seed in clubs cms editorial-drafts; do
     psql -X -v ON_ERROR_STOP=1 "$RF_R2_DB_URL" -f "$seed.sql" || exit 1
   done
   ~~~

   Only if the owner approves using the repository publication snapshot and no authoritative catalog can be restored, run:

   ~~~sh
   node supabase/seeds/recovery.mjs editorial-catalog > editorial-catalog.sql
   psql -X -v ON_ERROR_STOP=1 "$RF_R2_DB_URL" -f editorial-catalog.sql
   ~~~

4. **Provision Auth and roles.** Configure approved site URL, redirect allowlist, invite/reset email delivery and access settings in Supabase Auth. Use owner-issued invites for staff, disable public sign-ups if the project only uses Auth for staff, and verify email/password login to **/rf-admin**. Obtain each real Auth user UUID from the destination. From the owner SQL console, replace the UUID and role placeholders with reviewed values and run the insert. Assign editors and publishers via Authors Management as an administrator.

   ~~~sql
   insert into public.admin_profiles (id, role)
values ('DESTINATION_AUTH_USER_UUID'::uuid, 'APPROVED_ROLE');
   ~~~

5. **Deploy registration.** Keep **RESEND_API_KEY** unset until Resend access and DNS verification are available. When ready, set it through Supabase Edge Function Secrets. Optional overrides are **RESEND_FROM_EMAIL** and **REGISTRATION_NOTIFICATION_EMAIL**, which default to the existing RED FITNESS sender and **halo@redfitness.co.id** inbox. Verify the sending domain and recipient under owner control. Supabase supplies **SUPABASE_URL** and **SUPABASE_SERVICE_ROLE_KEY** to the function. Use test credentials and an owner-controlled inbox in a disposable rehearsal. Deploy only to the recovery destination once that rehearsal passes.

   ~~~sh
   supabase functions deploy send-registration-email --project-ref ftmpnvxaukqzpburspnl --no-verify-jwt
   ~~~

   In the rehearsal, smoke test the Auth login and roles, public reads, scoped upload and public delivery, Free Trial insert/acknowledgment, retry and isolated notification failure. The public endpoint handles callers with legacy anon or newer publishable API keys. Verify the actual gateway path for the selected browser key. Confirm client database inserts are denied. Check fixed operational error messages when email is configured. Use synthetic data throughout.

6. **Stage Vercel and editorial.** Set browser variables **VITE_SUPABASE_URL** and **VITE_SUPABASE_PUBLISHABLE_KEY** to the recovery destination in the approved test scope. Keep **EDITORIAL_RUNTIME_SERVICE_KEY** server-only and bind it to the same project. Before enabling the runtime catalog, verify the restored catalog and article routes, publication dates, aliases, author pages and withdrawn history against owner records. To activate database-first publishing, set **EDITORIAL_RUNTIME_ENABLED=true** on Vercel and build with **VITE_EDITORIAL_RUNTIME_PUBLISHING=true**. Leave **VITE_EDITORIAL_DIRECT_PUBLISHING** and **EDITORIAL_PUBLISH_ENABLED** off for that path. Keep **INDEXNOW_KEY** server-side and verify the existing IndexNow endpoint after the approved release. Normal Vercel Preview builds deliberately suppress actual Free Trial submission. Use direct destination function rehearsal or an isolated production-mode environment for that check.

   The optional legacy repository-based publication path requires a separately approved **editorial-publish** deployment with gateway JWT verification disabled by its existing config. It uses built-in **SUPABASE_ANON_KEY**, **SUPABASE_URL**, **SUPABASE_SERVICE_ROLE_KEY**, the **EDITORIAL_DISPATCH_TOKEN** and **EDITORIAL_WORKER_SECRET** Edge secrets, and the GitHub configuration listed in [Editorial direct publishing](editorial-direct-publishing.md). Keep one publication path active. The runtime path uses the Vercel API and requires no **editorial-publish** deployment. See [Editorial runtime publication](editorial-runtime-publication.md).

7. **Cut over after owner approval.** Verify eight branch pages and images, classes/timetable data, the live catalog and routes, legitimate admin operations, Free Trial, both notification paths, and branch-specific WhatsApp. Confirm gateway abuse controls and monitoring. Release the reviewed Vercel configuration and code through the normal approval flow. Recheck public content and connectivity and retain a documented rollback point. A frontend rollback only restores previous routing and configuration if the prior backend remains healthy.

### Backup and restore rehearsal

- At each recovery checkpoint, use owner-accessible Supabase backups or PITR when available. Also inventory Storage objects and keep independent byte copies and checksums. Database backup alone does not contain Storage binary payloads. Record Edge source references, deployment settings, Auth settings, Vercel configuration names and secret rotation ownership separately.
- For a logical application backup, store the public schema data dump under an encrypted, access-controlled backup directory. It can contain customer records. Keep it outside the repository and shared logs. Keep SQL migrations with the release. Restore the required Auth accounts via the platform's supported process before importing rows that reference them. Reapply or reconcile reviewed role assignments. An app-data dump alone is not a complete project restore.
- Rehearse a restore into a disposable project with the same migrations and a matching recovery snapshot. Restore Storage through its API at the original paths. Verify counts, FK integrity, role enforcement, sequence state, public catalog and registration flow. Use transaction failure as a stop signal and reconcile data in a clean rehearsal before cutover.

   ~~~sh
   pg_dump --format=custom --data-only --schema=public --no-owner --no-privileges \
     --file="$RF_R2_BACKUP_DIR/app-data.dump" "$RF_R2_DB_URL"
   pg_restore --data-only --no-owner --no-privileges --single-transaction --exit-on-error \
     --dbname="$RF_R2_REHEARSAL_DB_URL" "$RF_R2_BACKUP_DIR/app-data.dump"
   ~~~

## Phase R1 validation

| Check | Result |
| --- | --- |
| Ordered migrations, repeated club/CMS/draft seeds, public/private grants, role permissions and Storage SQL policy | PASS on disposable PostgreSQL 17 with simulated Supabase-managed schemas and JWT claims |
| Registration persistence, invalid club, concurrent duplicate prevention and submission after retry window | PASS on PostgreSQL 17 |
| Existing editorial release and public catalog SQL regressions, starter catalog replay without replacement | PASS on PostgreSQL 17 |
| Focused registration, analytics, WhatsApp and editorial Node regressions | PASS, 27 tests |
| Registration Edge Function Deno type check | PASS |
| Production-mode Vite build with fixture configuration | PASS, with existing chunk-size warnings |
| Managed Supabase Auth, Storage API, Edge gateway and live Resend delivery | BLOCKED in R1, requires the owner-operated rehearsal above |

For a repeatable SQL rehearsal on a newly created isolated PostgreSQL 17 instance, apply **tests/recovery-postgres-bootstrap.sql** followed by the eight migrations in filename order with **ON_ERROR_STOP=1**. Apply **clubs**, **cms** and **editorial-drafts** seeds twice. Apply **tests/recovery-fixtures.sql**, then **tests/recovery-policies.sql**, **tests/editorial-direct-publishing.sql** and **tests/editorial-public-catalog.sql**. Rehearse **editorial-catalog** afterward because the compatibility tests start with an empty public catalog. On an empty disposable registration table, apply **tests/registration-rate-limit.sql** to exercise both quota limits and saved retries. Never apply the PostgreSQL bootstrap or test fixtures to a managed project.
