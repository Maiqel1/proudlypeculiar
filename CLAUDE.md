@AGENTS.md

# Proudly Peculiar Place (proudlypeculiar.org)

Community site plus small interactive tools for gratitude, memories and self-care.
Mobile-first: most visitors arrive from Instagram/WhatsApp on mid-range Android phones.

## Stack
- Next.js 16 (App Router, TypeScript, Cache Components on), Tailwind CSS v4, Supabase (auth, Postgres, storage)
- Motion (`motion/react`) for UI motion. No GSAP. Loops that never stop are plain CSS keyframes; interactions use Motion.
- Matter.js for jar physics. No Rive in v1; the objects are SVG + Motion.
- `@use-gesture/react` for drag and pinch on board photos
- Radix primitives only where accessibility is hard (Dialog). No shadcn, no Aceternity components.
- `idb-keyval` holds work done before sign-in
- Resend for all email (also Supabase's custom SMTP), sending from `hello@proudlypeculiar.org` (EU region). `supabase config push` only picks up the SMTP key when `RESEND_API_KEY` is exported in the shell (it's kept in `supabase/.env`). Cloudflare Turnstile on public forms. All site email shares one daily cap (`EMAIL_DAILY_LIMIT`, default 60, counted in `email_days`) so sign-in codes keep room on the Resend plan; raise it after upgrading Resend. Anything over the cap waits for the next morning's cron.
- Google sign-in keeps our own button but opens Google's popup (`src/features/auth/GoogleButton.tsx`, Google's code client). `/api/auth/google` swaps the code for an ID token with `GOOGLE_CLIENT_SECRET`, then `signInWithIdToken`, so Google shows our domain, not Supabase's. Blocked popups (in-app browsers) and a missing client ID or secret fall back to the redirect flow. New origins must be added under Authorised JavaScript origins in Google Cloud.
- Phase 2: `page-flip` (flipbook), `@react-pdf/renderer` (Cover Story PDF, built in the browser with the fonts in `public/fonts/`). Cover Story is sold on WhatsApp (no Paystack until there's a registered business): `src/lib/payments.ts` holds the three options (DIY, DFY Digital, DFY Print) shown as information, one "Get your Cover Story" button that opens Kemi's own wa.link (`ORDER_LINK`, she edits its message herself), and the prefilled unlock message. DIY is a template sold on Nestuge (`DIY_LINK`): people can see the sample but can't create issues on the site any more, and `/cover-story/new` redirects to `DIY_LINK`. Issues made before that still open. The admin unlock page was removed (there were no issues).
- Admin, for `ADMIN_EMAILS` only (they get an Admin link in the nav, from `/api/admin/me`): tabs Stats `/admin` (numbers only, never note text, photos, labels or private ideas), Emails (newsletter to every account that hasn't unsubscribed, test send, notify-me lists), Help (inbox for the public `/help` form, replies by email) and People (look up by email, the two email switches, delete an account). People and Help show emails to admins, never content. Stats come from one Postgres function, `admin_stats(days)`, that only the service role can run. Visits are counted without cookies: `VisitCounter` sends to `/api/hit`, which adds to daily totals in `page_views`. Paths are normalised so no invite tokens or slugs are stored, it only counts on Vercel production, and bots are skipped. Tag shared links with `?src=ig` or `?src=wa`.
- Hosting: Vercel (free plan until Cover Story charges money). The project is linked to the GitHub repo: every push to `main` deploys to production, so don't also run `vercel deploy`. `vercel.json` sends the old proudlypeculiarplace.vercel.app to proudlypeculiar.org. Changing an env var needs a `vercel redeploy` to take effect.
- Font: Montserrat only, via next/font/google

- Old iPhones: built for iOS 15+ (`browserslist` in package.json). `loaders/` flattens CSS layers and adds vh fallbacks for Safari before 15.4, and swaps a regex lookbehind in `@react-pdf/textkit` (Safari before 16.4 can't parse it). Check new dependencies for lookbehind and class static blocks.

## Rendering
Pages are static shells. Personal data loads in the browser through the Supabase client, protected by RLS.
Server code is for route handlers (waitlist, cron, Cover Story letters and public reads) and anything that needs a secret.
Cover Story pages are data (`src/features/cover-story/pages.ts`): the flipbook and the PDF draw the same pages.
With Cache Components, any server read of cookies/headers or the current time must sit behind `<Suspense>` or `use cache`.

## Accounts
First step free, then sign in. Signed-out visitors get the landing page at `/`; signed-in people get their own place there.
In each tool a visitor can take the first step (pick a board layout, write a note, look at the date jar, read about
Cover Story), then signs in to go further: fill the board, drop the note in, pull a date or add their own date idea. Archives are
sign-in only. Sign-in is Google or a 6-digit email code (not a magic link). What they started waits in IndexedDB and
carries on right after sign-in. Cover Story contributors still need no account.

## Design source
`design/` holds the approved mockups as `.dc.html` files. Read them for layout, copy, spacing and motion.
They are mockups, not production code: rebuild them as React components, don't copy the markup.
- `Main.dc.html`: identity and design rules (read first)
- `Jar.dc.html`: the Gratitude Jar object, its states and motion
- `Obj*.dc.html`: the four illustrated objects, ported to `src/components/objects/`
- `HomeMobile.dc.html` and `Home.dc.html`: Home on mobile and desktop
- `PPGB.dc.html`: Gratitude Board (pick layout → fill → export → archive)
- `GratitudeJar.dc.html`: write → drop → read → archive
- `SoloDate.dc.html`, `CoverStory.dc.html`: phase 2 (built now, switched on by date in `src/lib/launch.ts`)

## Design rules (non-negotiable)
- Quiet page, loud objects. One ground, one accent, big tight type. Colour lives only in the objects: notes, photos, jars.
- Tokens live in `src/app/globals.css` (`@theme`):
  - ink `#0B1026` · page `#F6F7FB` · card `#FFFFFF` · line `#E4E7F0` · muted text `#4A5068`
  - accent (the only UI colour) `#3B5BFF`; on dark panels use `#8FA4FF`
  - paper colours, for objects only and never on buttons or backgrounds: pink `#FF7AC6`, yellow `#FFD84D`, blue `#7FA0FF`, green `#4FD9A0`, peach `#FFB38A`, cream `#FFF8EA`
  - red `#FF4D3D` only for the "+1" pop
- Type: display Montserrat 900 with letter-spacing −0.05em and line-height ~0.92; labels 700 caps with +0.2em tracking; body 500.
- Surfaces: light page with one soft blue glow; dark "night panel" (`#0B1026` + one blue glow) for the hero and the jar.
- Glows are radial gradients, never `filter: blur` (blur stutters on cheap Androids).
- Buttons are pills: ink or white primary, blue for the key action. Cards are 22–28px radius with a 1px border.
- Logo: "Proudly Peculiar", where the "c" hops out of line in blue (translateY −0.12em, rotate 14deg) and animates.
- Motion is physical: pop, tumble, unfurl, settle, glow (presets in `src/lib/motion.ts`). No fade-ins as the main motion.
- Respect `prefers-reduced-motion`: objects end up in their final positions and nothing loops.
- Never use: emoji or stock icon sets as icons (use inline stroke SVG from `src/components/ui/icons.tsx`), purple-blue gradients, glassmorphism, or a second accent colour.
- Also never: pill badges with a dot, status dots ("● OPEN"), dot-separated taglines or metadata ("A · B · C"), little counters in a heading's corner, or caps labels stacked above a headline just for decoration.
- Accessibility: real buttons and links, 44px touch targets, text contrast of 4.5:1.

## Content from the client
- Gratitude Jar categories: green = God showing up, pink = God using people, yellow = my own plans coming through.
  Users can add up to 6 of their own (name + a paper colour).
- The jar holds only this year's notes, by the visitor's own clock (`useYear`), so it starts empty on 1 January; earlier years live in Look back, a shelf with one jar per year. Year tags on the jar and board objects follow the clock too.
- Solo Date categories: pink = indoor, green = low-budget outdoor, yellow = high-budget outdoor.
  Signed-in people can add their own ideas (`date_ideas.user_id`); only they can pull them. Shared ideas have no user_id.

## Board export
Templates are data (`src/features/board/templates.ts`, 1080×1920). The editor renders them as DOM; export redraws the same
data on a canvas. Never screenshot the DOM. The archive stores board data and a small thumbnail, not the full image.
One board per person per year, for any year from 2000 (`FIRST_YEAR`), picked from the boards page or the layout picker.

## Build order
1. Tokens + Montserrat + layout shell, ui kit, objects, motion presets
2. Home (mobile first), coming-soon tiles with a countdown and "Notify me"
3. Supabase schema, sign-in, draft hand-off after sign-in
4. Gratitude Board: template picker, editor, export with a stamp watermark, archive, memory bank
5. Gratitude Jar: write → fold and drop (Matter.js, ~60 live bodies, older notes baked into a still pile) → shake and read → archive with colour filter
6. Reminder emails, then Solo Date Jar (Jan 14), then Cover Story (late Jan, no payments yet)

## Open items (from the client)
- Cover Story prices for the three options, the Nestuge link for the DIY template, final "who we are" copy, the Solo Date ideas themselves
