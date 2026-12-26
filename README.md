# Funora

Create. Share. Play. Connect.

Greetings, quizzes, party games, creative tools and group pages that people customise, publish and send as a link. Next.js App Router, TypeScript and Tailwind on Vercel, with Supabase for sign-in, database and photo storage. There is no separate server and no paid or AI service.

## 1. Run it locally

Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Public pages and the playable demos work before Supabase is connected. Accounts, saving and publishing need step 2.

## 2. Supabase

1. Create a project at supabase.com. Choose the region closest to your visitors (Mumbai is `ap-south-1`).
2. Open **SQL Editor** and run these four files in order, each as its own query:
   1. `supabase/migrations/20261226000001_schema.sql`
   2. `supabase/migrations/20261226000002_security.sql`
   3. `supabase/migrations/20261226000003_storage.sql`
   4. `supabase/seed.sql`

   With the Supabase CLI: `supabase link`, `supabase db push --include-seed`.
3. Copy the project URL and both keys from **Project Settings > API keys** into `.env.local`.

**Storage** needs no manual setup. The third file creates a private `creation-assets` bucket and a public `avatars` bucket with size, type and ownership rules. Check that both appear under **Storage**.

## 3. Sign-in settings

In **Authentication > URL Configuration**:

- Site URL: `https://your-domain.com`
- Redirect URLs: `https://your-domain.com/**` and `http://localhost:3000/**`

In **Authentication > Emails**, change the link in two templates so that emails work even when opened on another device:

| Template | Link |
| --- | --- |
| Confirm signup | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard` |
| Reset password | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` |

**Before launch, add your own SMTP sender** under **Authentication > Emails > SMTP Settings**. Supabase's built-in sender only writes to your own team's addresses, and only about two emails an hour, so real visitors would never receive their confirmation email.

Under **Authentication > Providers > Email**, set the minimum password length to 8 to match the form.

## 4. Google sign-in (optional)

1. In Google Cloud Console, create an OAuth client of type **Web application**.
2. Add the redirect address shown in Supabase under **Authentication > Providers > Google**. It looks like `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
3. Paste the client ID and secret into that Supabase page and switch the provider on.
4. Set `NEXT_PUBLIC_GOOGLE_AUTH=true`.

## 5. Make yourself an administrator

Create your account on the site, then run this once in the SQL Editor:

```sql
insert into public.admin_roles (user_id) select id from auth.users where email = 'you@example.com';
```

`/admin` opens after a refresh. Administrators can promote others from **Users**. Nobody can grant the role to themselves: the table accepts no writes through the API.

## 6. Deploy to Vercel

1. Push this folder to a GitHub repository and import it in Vercel. No build settings need changing.
2. Add the variables from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to the live address.
3. Under **Settings > Functions**, choose the region nearest your Supabase project (Mumbai is `bom1`).
4. Deploy. Any change to a `NEXT_PUBLIC_` variable needs a new deployment.

**Domain:** add it in Vercel under **Settings > Domains** and create the DNS records shown. Then update `NEXT_PUBLIC_SITE_URL`, the Supabase Site URL and Redirect URLs, and redeploy. Submit `https://your-domain.com/sitemap.xml` in Google Search Console.

### What the free plans allow

Checked in December 2026. Confirm on each provider's pricing page.

| | Included | Worth knowing |
| --- | --- | --- |
| Vercel Hobby | 100 GB transfer, 1 million function calls a month | **Personal, non-commercial use only.** Ads, payments or client work need Pro. |
| Supabase Free | 500 MB database, 1 GB files, 5 GB egress plus 5 GB cached, 50,000 monthly users | The project pauses after about a week without activity. |

Photos are usually the first limit reached: 1 GB holds roughly 3,000 to 5,000. Built-in limits are 200 creations and 300 photos per account, 2 MB per photo, 5,000 responses per page, and rate limits on every public form.

## 7. Everyday work

**Add an activity.** Add an entry in `content/activities/`, using an existing engine and mode. It gets a landing page, editor, search entry and sitemap entry. Then run `npm run seed:generate` and run `supabase/seed.sql` again. Running it again never overwrites changes made in Admin.

**Add a theme or template.** In Admin > Templates, or in `content/themes.ts`.

**Festival dates.** Admin > Festivals. Dates that follow the moon or a regional calendar are stored in the database and marked approximate until you confirm them. Admin lists any festival that has no upcoming date. The starting dates cover 2027. Christmas, Easter, Advent, Mother's Day and similar days are calculated.

**Page text and SEO.** Admin > Activities > Page text: address, titles, descriptions, extra content, FAQs, sharing image and whether search engines may list it. Changing an address redirects the old one.

**A new engine mode.** Add its fields in `engines/fields.ts`, its view in `components/creation/`, and its instructions in `content/how.ts`. The tests report anything missing.

## How it fits together

| Path | What is there |
| --- | --- |
| `content/` | Everything written: activities, festivals, occasions, themes, card packs |
| `engines/fields.ts` | The form for each engine mode. Editor, validation and publishing all read it |
| `components/creation/` | Five engines (greeting, quiz, game, studio, board) that show every creation |
| `components/editor/` | The customisation editor |
| `lib/actions/` | Server actions: drafts, publishing, responses, accounts, admin |
| `supabase/migrations/` | Tables, access rules and database functions |

**Drafts and published pages are separate.** Publishing copies a cleaned snapshot, so later edits stay private until you publish again. Quiz answers and sealed letters go in a table that browsers cannot read, and scoring happens on the server.

**Visitors never write to the database directly.** Answers pass through one server action that checks, scores, moderates and rate limits them. Row Level Security blocks everything else.

## Tests

```bash
npm run typecheck && npm run lint
npm test            # content checks, and the real migrations in an in-process Postgres
npm run test:e2e    # full journey in a browser
```

The browser tests create and delete accounts, so point them at a spare Supabase project with **Confirm email** switched off. Start the site with `npm run build && npm start`, install a browser once with `npx playwright install chromium`, and export the variables first: `set -a; . ./.env.local; set +a`.

## Troubleshooting

| You see | Do this |
| --- | --- |
| "Accounts are not set up on this site yet" | The two `NEXT_PUBLIC_SUPABASE_` variables are missing. On Vercel, add them and redeploy. |
| `SUPABASE_SERVICE_ROLE_KEY is not set` in the logs | Add the secret key. Sign-in, publishing and shared pages need it. |
| Sign-in always says "Too many attempts" | The security migration has not been run, or the secret key belongs to another project. |
| "This link has expired" straight after signing up | Use the email templates in step 3, and check the Site URL. |
| No confirmation email arrives | Add your own SMTP sender (step 3). |
| Saving a new activity fails | Run `npm run seed:generate`, then run `supabase/seed.sql` again. |
| WhatsApp shows an old preview | It keeps previews for a while. Add `?v=2` to the link to test a change. |
| Admin edits are not visible | Refresh once. Pages rebuild on the next visit. |

## Before you launch

- Read the Hindi and Marathi interface text in `lib/i18n.ts` and the festival content with native speakers and people from each tradition. It was written with care but has not been externally reviewed.
- Have the privacy policy and terms checked for your situation, and add your business name and address. They are plain-language drafts, not legal advice.
- Fonts are from Google Fonts under the SIL Open Font License. The illustrations and tunes were made for this project.
