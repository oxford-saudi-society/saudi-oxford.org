# saudi-oxford.org — the Oxford Saudi Society website

This folder **is** the website. Every page, name, event and setting lives here, in plain files, with a full history of changes. Nothing about the site depends on any one person or any one computer.

- Live site: https://www.saudi-oxford.org (English; the Arabic version is stored but switched off, see *Arabic* below) (also https://saudi-oxford.netlify.app; the society's other domains forward here). Society email is on @saudi-oxford.org. Automatic emails are still sent from hello@oxsss.org, the address verified with Resend, until saudi-oxford.org is verified there; replies go to hello@saudi-oxford.org.
- Committee desk (membership & events, sign-in by email link): https://www.saudi-oxford.org/admin/events/ · Website editor (page content, sign-in with GitHub): https://www.saudi-oxford.org/admin/
- Hosting, functions and database: Netlify · Content storage: GitHub · Email sending: Resend · Mailboxes: Google Workspace · Ideas board: Canny

## How it works, in one paragraph

The site is a *static* site: a small program (`build/build.js`) reads the content files in `src/content/` and the page template in `src/template.html`, and writes finished web pages into `dist/` — one page per section, in English. Netlify runs that program automatically every time something in this repository changes, and serves the result worldwide with HTTPS. The committee never touches the program; they edit content through the desk at `/admin/`, which saves into `src/content/` behind the scenes, which triggers a rebuild, which updates the live site about a minute later.

## What lives where

```
src/content/settings.json      fees, payment links, bank details, email, social accounts; `paymentsOpen: false` freezes every payment (nothing is shown or emailed)
src/content/events/*.json      one file per event (titles, copy, artwork, proposed date and venue)
src/content/venues.json        the venues events can use
src/content/faq.json           the FAQ: sections → questions (EN + AR) with official reference links; edited in the desk under FAQ
src/assets/photos/             real photographs used across the site (1920 px + 960 px; past/ holds our own event photos, made by tools/polish_photos.py).
                               Photographers and licences: src/content/photo-credits.json → /photo-credits/. Add a line there for every photo added.
src/assets/flags/              sa-gb.svg is the joined flag icon on the home page; the Saudi inscription and sword stay whole and upright. sa.svg and gb.svg are its sources
src/assets/people/             committee portraits not sent through the members' form: square, named by role and year, with the person's consent
src/content/portrait-frames.json  how each picture from the members' form sits in its circle; tools/portrait_frames.swift writes it
src/assets/events/             the earlier event posters supplied by the committee (kept, no longer shown)
netlify/functions/api.mjs      the events API (/api/*): interest, bookings, tickets, check-in, committee desk
netlify/functions/jobs.mjs     every 10 minutes: send queued email, expire waitlist offers, reminders, data-retention deletions
netlify/lib/                   the API's code (database, auth, mail templates, events logic, desk operations)
shared/time.cjs                Oxford-time helpers used by both the build and the API
src/apps/                      the account page (/account/), tickets (/t/…) and the committee desk (/admin/events/)
tests/                         integration tests for the events system (node --test)
qa/                            browser checks and the local dev server
docs/EVENTS_OPERATIONS.md      how the events system works and how the committee runs it
src/content/people/*.json      one file per community-directory profile (photos in src/assets/people/)
src/content/committees/*.json  one file per committee year (2025-26.json, 2024-25.json …); "current": true marks the sitting committee
src/content/roles.json         the list of committee roles (rarely changes)
src/content/gallery.json       event photos (photos in src/assets/gallery/); the Photos page appears once there is one
src/content/news/*.json        one file per news story (photos in src/assets/news/); the newest three also show on the home page
src/content/past-events.json   the Past events page: main event, cards and the list of talks (photos in src/assets/photos/past/)
tools/polish_photos.py         gives event photos the shared look; tools/photos.json lists the crops. The rules are in CLAUDE.md, Photo standards
src/content/partners.json      partner names, logos and links (logos in src/assets/partners/)
src/content/welcome.json       the President's welcome; shown only when "approved" is true
src/template.html              the page design and all fixed wording (English + Arabic side by side)
src/css/site.css               the look, set by the Brand Identity Guidelines v3.0: Oxford blue #002147, Saudi green #14532D, heritage gold #C99A2E, warm ivory #F6F4ED; Noto Serif titles. All colours and fonts are named once at the top of the file; events.css, faq.css and apps.css build on it. Noto Sans stands in for Diodrum Arabic until its web licence is confirmed
src/js/site.js                 the join form, the directory filter, the menu, the home page motion
src/assets/                    seal, share image, favicons, directory photos
admin/                         the committee desk (Decap CMS) and its configuration
build/build.js                 turns src/ into dist/
build/sections.js              the photo, partner, welcome, guide and "What's on" blocks
build/news.js                  the News page, the story pages and the news on the home page
build/check.js                 checks the built site (links, translations, forms) — run before launch changes
netlify.toml                   tells Netlify how to build
```

## Editing content (committee)

Go to **https://www.saudi-oxford.org/admin/** and sign in with GitHub. The main sections are:

| Section | What it changes | Typical job |
|---|---|---|
| **Settings** | fees, Stripe links, bank details, society email, social links, founded year, privacy notice date | "Fees are confirmed" → tick *Fees confirmed* and the [brackets] disappear |
| **Events** | the Events page and the "Next event" box on the home page | each term: add the programme, set *Order*, untick *Published* when it's over |
| **News** | the News page and a page per story | one or two short stories a month, all in the same style (CLAUDE.md, *News standards*); ask the student first, and have a second person read it |
| **Community directory** | public profiles | add a person **only with their consent** (tick the consent box); upload a square photo |
| **Committees** | the About page grid and the Committees history page | each new year: *New committee year* → term `2027–28` → tick *This is the current committee* → add names |
| **Photos, partners & welcome** | the Photos page, partner logos, the President's welcome | after an event: add photos, **only with consent** |

### Blocks that wait for content

Photos, partner logos and the President's welcome stay off the public site until they are filled in, so visitors never see an empty box. `npm run preview` and the review link on a pull request show them as labelled placeholders; `npm run preview:launch` shows exactly what visitors will see.

Click **Publish** in the desk; the live site updates within about a minute. The site is English only for now, so the Arabic fields are optional and are not shown.

**Arabic.** Every translation is still in the project. *Settings → Show the Arabic version* (`"arabic": true` in `src/content/settings.json`) brings back the /ar/ pages, the language buttons and the Arabic lines. While it is off, old /ar/ addresses open the English page. The bilingual tests need `ARABIC=1 npm run build` first; `qa/english-only.js` tests the English-only build.

To give a new committee member access: add them as a collaborator on the GitHub repository (Settings → Collaborators) with *Write* access. Remove them when they leave the committee.

## One-time setup (done once, kept for the record)

The step-by-step runbook with screenshots-level detail lives with the committee ("ousss.org — go-live runbook"). In short:

1. **GitHub** — organisation `oxford-saudi-society`, **public** repository `saudi-oxford.org` (public keeps Netlify from counting every editor as a paid seat; nothing secret is in here). Committee members get *Write* access — that is what lets them use the desk. `admin/config.yml` line 5 must read `repo: oxford-saudi-society/saudi-oxford.org`.
2. **Netlify** — *Add new project → Import an existing project → GitHub → this repository*; build settings come from `netlify.toml`. Use the **Personal plan ($9/month)**: the Free plan is capped at 300 credits a month and every publish from the desk costs 15, after which the whole site goes offline until the next month. Then:
   - *Project configuration → Forms → Enable form detection*, trigger one deploy, then *Notifications → Form submission notifications → Email* → the society address.
   - *Domain management → Add a domain → ousss.org* (www is added automatically); make the bare domain primary; HTTPS is issued automatically once DNS resolves.
   - *Access & security → OAuth → Authentication providers → Install provider → GitHub*, using a GitHub OAuth App created **under the organisation** (Settings → Developer settings → OAuth Apps; homepage `https://saudi-oxford.netlify.app`, callback `https://api.netlify.com/auth/done`). This is what lets the desk sign people in.
3. **Cloudflare** (DNS, email, analytics; free) — add the domain, point GoDaddy's nameservers at Cloudflare, then records, all *DNS only* (grey cloud): `CNAME @ → apex-loadbalancer.netlify.com` (or `A @ → 75.2.60.5`), `CNAME www → saudi-oxford.netlify.app`. *Email → Email Routing*: `hello@`, `president@`, `treasurer@`, `secretary@`, `ideas@` → the committee Gmail; in Gmail, *Settings → Accounts → Send mail as* with `smtp.gmail.com`, port 587, the Gmail address and an App Password lets replies go out from those addresses. Set the SPF TXT to `v=spf1 include:_spf.mx.cloudflare.net include:_spf.google.com ~all` and add `_dmarc` `v=DMARC1; p=none; rua=mailto:hello@ousss.org`. *Web Analytics → Add a site* gives a token; paste it in the desk under *Settings → Visitor analytics* and the cookie-free counter is added to every page.
4. **Stripe** — account in the society's name; two Payment Links (student, associate) with a required custom field "Application reference"; paste them into *Settings* in the desk.
5. **GoDaddy** — the domain registration. Keep auto-renew on and the card current; move the domain to the society account so it survives committee changes.

## The ideas board (Canny)

`/ideas/` embeds a Canny board: members post ideas, vote and comment; the committee sets a status on each (under review, planned, in progress, done) and replies. Until the board is connected the page shows a "opens soon" card.

1. Create the Canny account at canny.io in the society's name (committee Gmail), subdomain e.g. `oxford-saudi`. Create one board called **Ideas**, public.
2. Canny → *Settings → Widget* (or *Install*) shows the **board token**. Paste it in the desk under *Settings → Ideas board*, together with the hosted link (`https://oxford-saudi.canny.io/ideas`). Publishing the settings rebuilds the site and the board appears.
3. Add the committee as Canny admins (*Settings → Team*) so they can set statuses and reply.

Costs, plainly: Canny's **Free plan stops at 25 tracked users** — anyone who posts, votes or comments counts, so a society of 100+ members will outgrow it in a term; the next plan is around £60–80 a month (check canny.io/pricing). Two ways to handle that: (a) start on Free and watch the count, or (b) use a board from a provider whose free plan has no user cap and paste its embeddable link into *Other provider embed link* — the page works the same way. The Canny token wins if both are set.

## Events: interest, bookings, tickets, check-in

Event pages are built from the content files and then kept live by the events API. The committee runs bookings from `/admin/events/` (sign-in by email link; roles `super_admin`, `events_admin`, `checkin_staff`). Everything about it — the rules it enforces, the step-by-step for a normal event, the environment variables it needs (database, `AUTH_SECRET`, Resend for email, first admin) and how to test it — is in **docs/EVENTS_OPERATIONS.md**. Until the database and secrets are set in Netlify, event pages still show the programme but say registration is temporarily unavailable.

## The join form

The form on `/join/` sends to the Society's own membership system (`/api/membership/apply`), not to Netlify Forms. It has three steps and six categories: four memberships (Saudi Oxford Community — free; Oxford Student — £10; Other University Student — £10; Associate — £15) plus the Mailing List and Volunteer Registration, which are separate from membership. Each membership application gets a number like `OSS-2026-0001`, which the applicant quotes when paying; the committee reviews applications in the desk at `/admin/events/`. The details are in `docs/EVENTS_OPERATIONS.md`.

## Running the build on a computer (developers)

```
npm install
npm run preview   # the site on http://localhost:3000, refreshed on every save
npm run build     # writes dist/
npm run check     # verifies links, translations, forms
```
Open `dist/index.html` through a local web server (for example `python3 -m http.server -d dist 8080`).

## Handover checklist (every committee change)

- [ ] GitHub: new committee added as collaborators, old removed
- [ ] Netlify, Cloudflare, Stripe, GoDaddy: logins in the society password manager, 2-step verification on, recovery email = society address
- [ ] Domain auto-renew on, card valid
- [ ] *Committees* in the desk: new year added and marked current
- [ ] Privacy notice still true (what we collect, retention, who sees it)

## Things to finish before launch

For the events system: create the database (Netlify DB → Neon, or any PostgreSQL), set `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_BOOTSTRAP_EMAILS`, `RESEND_API_KEY`, `MAIL_FROM` and `SITE_URL` in Netlify, verify the sending domain in Resend, then sign in at `/admin/events/` and add the committee under *Staff*. Full list in `.env.example`.

Placeholders show on the site with a dotted gold underline until filled in the desk: fees (tick *confirmed*), society email, Stripe links, bank details, committee names and this term's events. Event pictures are the committee's own artwork in `src/assets/events/` (a 1080px file in `web/` and a 440px copy in `thumbs/`, same file name); replace both to change a picture. The supporters section and the Instagram link were removed until verified supporters and an official account exist. Review the privacy notice and terms once with someone who reads such things for a living.
