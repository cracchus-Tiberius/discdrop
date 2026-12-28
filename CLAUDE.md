@AGENTS.md

# DiscDrop — Claude Code Memory

## Project
Disc golf price comparison site for Norway. Live at discdrop.net.
Stack: Next.js 16, TypeScript, Tailwind, Cloudflare Pages.
Package manager: pnpm (always use pnpm, never npm).

## Key Rules
- Language: Norwegian Bokmål throughout UI
- Use "disk/disker" not "disc/discer" in Norwegian text
- Don't use "disc" in Norwegian copy — only in brand names and proper nouns
- Never show mock/fake prices — only real scraped data from scraped-prices.json
- Never expose ANTHROPIC_API_KEY in frontend code
- Always run pnpm build before finishing any task
- Commit message format: short description of what changed

## Hard-earned rules
- Frozen weeks are immutable: files in data/new-in-stores/<year>-W<week>.json
  for completed ISO weeks must never be regenerated, "cleaned up", or
  rewritten — they are the public archive behind /nytt/[year]-uke-[week]
  and are indexed by Google. Only the current live week is recomputed.
  `--force-refreeze` exists solely for deliberate bug fixes and requires
  an explicit decision from Tobba in the session — never run it as part
  of routine maintenance, refactors, or "tidying".
- `--force-refreeze` only reaches weeks still inside SIGNAL_WINDOW_MS (14
  days). The signal engine builds from today's scraped-prices.json alone, so
  an older week has nothing to be rebuilt from and the flag silently writes
  nothing — by design, since the alternative would be an empty week replacing
  an indexed archive page. Repairing an older frozen week means editing the
  file by hand. That has been done once, 2026-11-13, on Tobba's explicit go:
  W34, W36 and W40 carried rows driven by a cap, two t-shirts, a beanie and a
  phone case. The edit only removed — 56 lines, nothing added, `generated`
  left as it was, each row's price recomputed from the stores that remained
  (none moved; the removed stores were never the cheapest). Two rows an audit
  of all twelve frozen weeks flagged were deliberately left: W35
  latitude-gatekeeper (the old id from the 2026-09-05 rename, not
  contamination) and W36 mvp-particle <- discsport's /mold/trail (discsport
  puts the mold page's URL on every product found there, so the URL cannot
  say what the product was).
- Any workflow whose script reads git history must check out with
  `fetch-depth: 0`. Depth counts COMMITS, not days. The daily workflow used
  to say 20, which was fine until 2026-09-05, when twelve merged pull
  requests filled that window on their own — the next run reached three days
  of scrape history instead of seven and /prisfall shipped three rows where
  there were twenty-three. Nothing fails; the window just silently shortens,
  and it shortens most on the days we ship most. This repo is ~6 MB packed,
  so there is nothing to save by trimming it.

## Oppryddingskø (venter på GSC-stabilitet)
Disse er kjent, bevisst utsatt, og skal IKKE ryddes som del av annet arbeid.
De endrer disk-id-er eller sletter sider som allerede er indeksert, så de
venter til Google Search Console har satt seg etter omdøpingene 2026-09-05.
Ved opprydding: legg en 301 i public/_redirects for hver id som forsvinner,
slik det ble gjort for latitude-* -> westside-*/dga-*/mvp-* den runden.

- **FD2/Gladiator-duplikatene.** `lone-star-walker` er en ren duplikat av
  `discmania-fd2` — samme brand, name og flighttall (Discmania FD2, 7/4/0/2)
  — og har null priser. `latitude-gladiator` og `dynamic-gladiator` er
  duplikater av hverandre (begge "Latitude 64 Gladiator", 13/5/0/3.5); bare
  `dynamic-gladiator` har priser, og den har feil id-prefiks.
  Merk ved rydding: `lone-star-walker`s beskrivelse i disc-descriptions.json
  er en FD2-beskrivelse. Den ble bevisst stående urørt i omkjøringen
  2026-09-07 (bryter disk/disc-regelen) fordi den forsvinner med
  oppføringen — slett den sammen med disken, ikke regenerer den.
- **Prodigy- og Prodiscus-diskene med `discmania-`-id.** Seksten oppføringer:
  fem Prodiscus (jokeri, laseri, midari, origo, talisman) og elleve Prodigy
  (d/f/m/p-model med -s/-os-varianter). Merkefeltet er riktig; bare id-en er
  arvet feil. `discmania-talisman`s beskrivelse sier "Discmania Talisman" og
  siterer S-Line — den må regenereres når id-en rettes.
- **`latitude-gladiator`.** Duplikat av `dynamic-gladiator` (begge "Latitude
  64 Gladiator", 13/5/0/3.5). Ingen av dem har riktig id-prefiks; bare
  `dynamic-gladiator` har priser. Ryddes med FD2-posten over.
- **`discmania-steady`.** Blander tre merker i én oppføring: molden er DGAs,
  "Steady" er også Clash' plastnavn, og plastlisten forveksler molds med
  plaster. `dga-steady` finnes nå separat og er riktig.
- **`latitude-spark`.** Sjekk om Spark er utgått hos Latitude 64 — den fanger
  DGA-produkter med Spark-plast i matcheren.
- **`axiom-bokeh-lizotte`.** Id-en har spillernavnet, name-feltet ikke
  ("Bokeh"). Enten flytt utgaven inn i navnet eller gjør id-en ren.
- **data/unmatched-products.json.** Gammelt øyeblikksbilde, ikke regenerert
  siden katalogutvidelsen. Verdiløst som arbeidsliste inntil videre.
- **Ni foreldreløse i data/disc-images.json** (latitude-essence, -instinct,
  -method, -origin, -splice, mvp-fireball, -mayhem, -panic, -time-lapse).
  Eldre enn 2026-09-05-runden. Ingen effekt i drift, bare død vekt.

## Design System
Redesign underway (2026-11-28): "Varm kvalitet med pikselkrydder". Mockups
live in the Claude Design canvas "DiscDrop – ny visuell retning" (Runde 2).
Shipped page by page, but since 2026-11-29 no page keeps the old look: the
old palette (lime #B8E04A, ink #101C14, cream #FFFDF6, hard offset "pop"
shadows, black outlines) was swapped for the dd- tokens everywhere in one
pass, and the old token names (accent, ink, surface, muted-bg) now point at
the new colours. Pages not yet rebuilt keep their old LAYOUT in the new
colours and fonts. Never reintroduce lime or a hard offset shadow.
- The compass (Tobba, 2026-11-28): the visitor is someone looking for a
  disc. They want three answers, in this order: which disc, where is it
  cheapest (landed, with shipping), and when can I have it. Everything else
  (prisfall, nytt i butikk, the bag builder, the photos, the pixel play) is
  supporting information, feel and quality. Every layout decision is judged
  by how fast it gets a visitor to those three answers.
- Mobile first. Most visitors are on a phone — design at 390 px, then widen.
- Warm and photographic, with pixel play as seasoning — as GRAPHICS only:
  realistic photos (AI-generated scenes, never a real branded disc or logo),
  the logo's pixel trail and the hero's pikselvær. Not cartoony, not blocky,
  not high-contrast.
- Tokens in app/globals.css, all `dd-` prefixed so they can't collide with
  the old ones: dd-sand #F6EDE2 (page), dd-paper #FFFAF3 (cards), dd-ink
  #231C16 (warm black), dd-ink-2 #4A3A2E, dd-muted #6E625A, dd-line #D9C7B2,
  dd-dune #F1E2CF / dd-dune-deep #E2BE98, dd-flame #F26A1B (accent, buttons,
  logo), dd-rust #8A3A10 (accent as text on sand), dd-drop #0F7A5C /
  dd-drop-bright #4FD1A8 (price fell, on light / on dark), dd-ink-raised
  #3A3029.
- Fonts, self-hosted in app/fonts/ via next/font/local (OFL licence beside
  each): Familjen Grotesk = font-display (headings, 700, tight -0.045em) and
  Instrument Sans = font-body (everything else). Small uppercase labels use
  the `label-caps` utility; prices and tables use tabular-nums. No pixel
  typeface: Pixelify Sans (and Doto, Jersey 15, Handjet, Tiny5, DotGothic16,
  compared side by side) was dropped 2026-11-28 — Tobba: too hard to read.
  They are the site fonts on every page since 2026-11-29 (--font-sans and
  --font-heading point at them) and preload; Bricolage is preload: false and
  referenced by nothing. Never switch to next/font/google: on
  2026-11-13 its build-time fetch from Google failed and took the daily
  build down with it.
- Logo "Spor": a disc with a three-pixel trail, components/brand/SporLogo.tsx,
  wordmark "discdrop" in lowercase Familjen 700. Fewer, bigger pixels at
  small sizes (two below 18 px tall, one below 11). Favicon set (app/icon.svg,
  app/favicon.ico, app/apple-icon.png, public/icon-192/512.png) is the mark
  on a dd-ink tile.
- Seasons, lib/season.ts: vinter Dec-Feb, vår Mar-May, sommer Jun-Aug, høst
  Sep-Nov, plus jul 10 Dec - 6 Jan inside winter (Tobba, 2026-11-29), picked
  from the BUILD date (static export, rebuilt daily). Each season has one
  16:9 hero photo of the same hilltop basket
  (public/images/hero/kolle-<season>-<768|1280|1920|2688>.webp) and its own
  share image (public/og-<season>.jpg, which BRAND_OG_IMAGE points at).
  Text on the photo is dark except in winter and jul (SEASON_TEXT_TONE).
  The photos carry NO pixel trail (removed in Higgsfield 2026-11-29, from
  the original jobs): the trail is drawn in code so it can move. Any new or
  re-generated season photo must keep the disc where it is (its trailing rim
  at 59 % / 35.5 % of the photo) and have no trail baked in. The jul photo
  is a GPT Image 2.6 edit of the winter one (Santa's sleigh by the moon,
  Santa hat on the basket, string lights); the share image moves the logo
  down on jul so it does not cover the sleigh.
- Anything on a photo sits on frosted glass: the `glass` utility (paper at
  62 % + blur, near-opaque fallback without backdrop-filter), dark text.
  White text straight on the photo was unreadable on bright skies.
  Headlines on the photo use hero-text-on-light / hero-text-on-dark.
- Shipped so far: the header (components/SiteHeader.tsx: sticky sand bar,
  or `overPhoto` glass pills over the hero), the phone bottom nav
  (components/BottomNav.tsx, every page via SiteHeader; `bottomNav={false}`
  on the disc page, whose buy bar owns that edge; the body is padded under it
  with body:has(.dd-bottomnav)), the homepage hero (components/SeasonHero.tsx)
  and the price ticker under it (components/PrisTicker.tsx).
- Pikselvær (lib/pikselvaer.ts + "Seasonal hero" in globals.css): Ken Burns
  on the photo, the pixel trail pulsing off the disc's trailing rim (pixels
  light from the disc outwards, drift back and fade), the season's weather
  drifting (pollen rises in summer/spring, leaves and snow fall). CSS only,
  deterministic (same season = same sky, so SSR and hydration agree), and
  prefers-reduced-motion stops all of it. The trail sits in the PHOTO's
  coordinates on a .dd-cover layer sized with container-query units, which
  is what keeps it on the disc at every viewport. The season is passed down
  from app/page.tsx (server) — never computed in a client component, which
  would re-decide it from the visitor's clock.
- Plastic on the disc page (Tobba, 2026-11-29, option A): two steps, family
  then variant (K1 -> Glow/Soft/Grind …), split by VARIANT_WORDS in
  lib/plastic.ts (checked against all 266 live plastic strings). The page
  opens on "Billigst", and the best-price card and every row name the
  plastic. A chip's number is the cheapest LANDED price for that plastic,
  never a count — "K3 fra 150 kr · 3" was read as nonsense and the count
  went.
- Flight chart on the disc page ("Slik flyr den"): the physics is
  lib/flight-path.ts, the drawing FlightPathSVG. Arm speed is weighed against
  the disc's speed — slow/medium/fast arms power discs up to speed 6/9/13 and
  throw at most 55/90/150 m — so an underpowered disc flies shorter, turns
  less and fades harder, and only a fast arm overpowers a putter into turning.
  Before 2026-11-30 every disc got the same three factors: a slow arm threw a
  Destroyer 107 m and faded it less than a fast arm did. Right-hand frame:
  negative turn drifts right on backhand, fade hooks left; forehand mirrors.
- Names: "Hot Drops" and "Siste drops" are gone — users couldn't tell them
  apart. Special editions become a badge instead.

## Reference Docs
- docs/DiscDrop_Knowledge_Base.md — disc brands, plastic types, player sponsorships, naming conventions, regex patterns for scraper matching. Read when building or updating scraper logic.

## Data
- discs.js — source of truth for disc catalogue (726 discs, 33 brands on 2026-12-01)
- Katalog-speideren (scripts/catalog-scout.js, .github/workflows/catalog-scout.yml
  and catalog-approve.yml, since 2026-12-01) keeps the catalogue up with what
  the stores sell. The catalogue sat at 702 from 2026-09-07 while new releases
  (Hallux, Fossil, Autopilot, Raketen …) piled up unseen in
  unmatched-products.json. After each daily scrape it counts leftover words in
  the in-stock unmatched titles across stores (2+ stores), has Claude triage
  them (new mold / a disc we have under another spelling / not a disc), and
  researches the likely new molds with web search: brand, type and flight
  numbers WITH SOURCES, or nothing goes in. Each addition must then catch the
  titles it came from in 2+ stores through the real matcher. The result is a
  PR whose body is the report; Tobba taps Approve in the GitHub app and
  catalog-approve.yml merges it (owner's approval only, pinned to the approved
  commit) and dispatches daily-scrape.yml for prices. Closing the PR rejects.
  data/catalog-review.json remembers every verdict so a bottle is asked about
  once; "unsure" is retried after 14 days. Word-named molds it adds go into
  data/brand-checked-molds.json (read into REQUIRES_BRAND_CHECK). It never
  touches prices, and descriptions come from generate-descriptions.js. Needs
  the repo setting "Allow GitHub Actions to create and approve pull requests".
- scraped-prices.json — real store prices, updated by pnpm scrape
- Only show prices from scraped-prices.json, never mock store data
- getDiscImage() tries entries whose plastic parsed before those without.
  The photo is where a single bad listing speaks for the whole disc: the
  first image found wins and nothing downstream questions it, and 13 discs
  have no catalogue image and exactly one scraped photo. All seven mismatched
  products found on 2026-11-12 had a null plastic, against 93.7% of real
  entries having one. This reorders, it never excludes — the real fix is
  upstream in isNonDiscProduct and the matcher's brand check.
- Scraped entries older than MAX_PRICE_AGE_DAYS (7) are not shown at all —
  lib/price-freshness.ts, applied in getScrapedPrice() and
  getAllScrapedEntries(). Age is measured against the snapshot's own
  `lastUpdated`, not wall-clock now: that keeps a static build deterministic,
  and it means a dead cron ages every store together and filters nothing (the
  site keeps serving its last good prices) while a single store falling behind
  the others disappears on its own. Seven days, not the freshness check's 36h
  — that one raises an alarm early, this one decides what a visitor sees, and
  a store missing one or two runs must not have its catalogue vanish.
- discs.js skal ALDRI inneholde priser. De bor utelukkende i
  scraped-prices.json. Katalogen hadde til 2026-09-07 håndskrevne stores[]-
  og priceHistory-rester fra seedingen på 17 disker — ingenting leste dem, så
  de ble aldri vist, men de lå som feller i det som skal være fasit. En av
  dem, prodigy-pa3-lizotte, var en oppdiktet disk i tillegg.
- data/delivery-times.js — when a disc reaches you, per store, as the store
  itself publishes it (quoted, with source URL and date). Read 2026-11-28 by
  scripts/probes/probe-delivery.js from a GitHub runner (re-run the "Probe
  delivery times" workflow to re-check). 8 stores have a figure; a store
  that publishes none has NO entry and the site shows nothing for it — never
  an estimate of ours. NyDisk is left out on purpose: its front page says
  "før kl. 12 sendes samme dag", its shipping policy says it ships Monday,
  Wednesday and Thursday. lib/delivery.ts turns a row into the UI line.
- Run pnpm scrape to update prices from Norwegian stores
- norsk-topp.json — "Mest solgt", drives "Populære disker" on the homepage
  once it holds 10+ discs (lib/popular.ts; top-sellers.json is the fallback).
  Built daily by scripts/build-norsk-topp.js (after scrape:all) from the
  bestseller orders the stores publish themselves: Shopify sort_by=
  best-selling, WooCommerce Store API orderby=popularity, Mystore
  /sort-by/2/ (Starframe, Krokhol). 15 of the 17 stores with live prices;
  Frisbeebutikken has no sales order (sort-by 1, 2 and 7 are identical) and
  Rocketdiscs only sorts by age, weight and price — probed from a runner
  2026-11-28, scripts/probes/probe-bestsellers.js. Products are tied to discs
  through today's scraped URLs, never by title, so gift cards and towels drop
  out on their own. Equal weight per store, on at least 2 stores' lists;
  fewer than 8 stores answering keeps yesterday's file. Platform bestseller
  orders count lifetime sales, so `prevRank` is what shows movement. We get
  the ORDER, never sales numbers, so copy must not claim more: "de mest
  solgte hos N butikker", not "mest solgt akkurat nå". Why it
  exists: DiscDrop's own traffic is too thin to say what Norwegians buy.
- top-sellers.json — the older "Populære disker" source, now the fallback. Refreshed every
  ~14 days by scripts/scrape-top-sellers.js (.github/workflows/refresh-top-sellers.yml,
  cron on the 1st/15th) from Infinite Discs' rolling "top selling last month" page,
  matched to our catalog and filtered to discs with real store coverage. Kastaplast
  Berg is pinned at the top regardless of the feed — a US retailer's ranking won't
  surface a Scandinavian-market favorite. Run manually with: pnpm scrape:top-sellers

## Matcher-regler
- Mold-matching skal være case-insensitiv og mellomrom/bindestrek-insensitiv
  (Cloud Breaker = CloudBreaker = Cloudbreaker). Sammenlign på ordgrense-vindu,
  ikke fri substring: å strippe mellomrom globalt og så gjøre `includes()` gir
  falske treff ("wasp" i "glow aspect", "nova" i "innova", "fire" i "hellfire").
  Normaliser hvert n-gram-vindu av produkttittelen og krev likhet mot
  katalognavnet.
- Ved umatchede produkter: klassifiser alltid (a) ekte ny mold → ny
  discs.js-oppføring vs (b) skrivevariant → alias/normalisering i matcher.
  Aldri duplikat-oppføringer.
- Kjente alias-feller: Cloudbreaker, Q-Line/Q-Line Premier, Kaxe Z,
  nickname-first Discmania-titler.
- Klesplagg er ikke disker. isNonDiscProduct dekker nå hodeplagg og klær
  (cap/caps/hat/lue/beanie/trucker/genser/shirt/socks/sokker/jakke/polo/
  crewneck/sweater). En korpusaudit 2026-11-12 fant seks plagg matchet til
  tre disker: "Cap Astronaut" -> discmania-astronaut, "Kastaplast Beanie
  Berg" -> kastaplast-berg i tre butikker, og to t-skjorter -> latitude-core.
  Ingen av dem vant beste pris, så ingen pris var feil — de blåste opp
  butikktellere og ventet på et salg. Skaden var bildet: caps-en var den
  eneste oppføringen på Astronaut med et produktfoto, så kortet på /nytt
  viste en caps.
- "tee" har en vakt, ikke en plass i ordlista: /\btee(?!\s*(?:devil|bird))\b/.
  Teebird, Teebird3 og TeeDevil er ekte molds, og en butikk som skriver "Tee
  Bird" med mellomrom skal ikke miste disken.
- Stempelnavn som kolliderer med en ekte mold: 'astronaut' er lagt i
  REQUIRES_BRAND_CHECK. hyzershops "Coalesce Astronaut Stamp" er en Thought
  Space Athletics Coalesce med astronaut-stempel, og siden "Astronaut" og
  "Coalesce" begge er ni tegn ble "longest match wins" uavgjort og
  katalogrekkefølgen avgjorde. Merkesjekken krevde at 'active' ble lagt til
  discmaniaPlasticRe — Active og Active Premium ER Discmania-plastlinjer
  (verifisert mot discmania.net), og er det eneste merkebeviset en ekte
  "Active Premium Astronaut"-tittel bærer. Uten det ville sjekken kastet de
  fire ekte oppføringene sammen med Coalesce-en.
- Siffer-initiale frasER kan ikke være substring-tester, for mange ekte molds
  slutter på et tall. NON_DISC_PHRASES matches med includes(), så '3 disc'
  fyrte inne i "MD3 Discmania" — tegnene sitter på skjøten mellom to helt
  gode ord. De fire ('3-disc', '3 disc', '3-pack', '3 för') ligger nå i
  NON_DISC_NUMERIC_PHRASES med en ledende grense: sifferet kan ikke følge en
  bokstav eller et annet siffer. Bevisst ingen avsluttende grense — "3 discs
  set" er en vanlig måte å skrive en pakke på, og den ville mistet flertall.
  De to MD3-oppføringene i dataene overlevde bare fordi den ekte tittelen har
  en tankestrek der; PD3, FD3, TL3, Roc3, Mako3 og Teebird3 var én slurvete
  butikktittel unna samme skjebne.
- Merch er bredere enn klær: "Phone Case Inner Core" lå live på
  latitude-core hos wearediscgolf og kvamdgs og sto bak en frossen W34-rad,
  forbi plagg-auditen fordi det ikke er et plagg. 'phone case',
  'mobildeksel' og 'mobilskal' er lagt til. Når en audit leter etter én type
  feilmatch, se på de andre butikkene i de samme radene også — W34-raden ble
  funnet ved å lese den, ikke av auditen.
- Et for bredt substring-filter sletter disker i stillhet, og ingenting
  registrerer det: produkter som isNonDiscProduct forkaster når ALDRI fram
  til unmatched-products.json, så disken ser bare ut som en ingen fører.
  Bart 'shield' lå ved siden av 'face shield' og tok hver eneste listing av
  Westside Discs' Shield-putter — westside-shield sto i katalogen med null
  priser. Fjernet 2026-11-12; 'face shield' dekker fortsatt det regelen var
  til for, og 'shield' er lagt i REQUIRES_BRAND_CHECK så et tilfeldig
  produkt ikke kan ta plassen. Korpusauditen (katalognavn + slugs for
  oppføringer med parset plast, 6758 navn) går nå rent.

- Recycled ESP er en Discraft-plast (nye disker av resirkulert materiale), ikke
  brukt. PLASTIC_TYPES listet den mens USED_KEYWORDS' 'recycled' kastet den:
  2026-11-13 hadde ikke én oppføring i noen butikk "recycl" i URL-en. isUsedDisc
  fjerner nå frasen (begge ordrekkefølger) før nøkkelordtesten, så 'recycled'
  fortsatt fanger ekte brukte disker. Åpent, ikke fikset: 'gyropalooza' i
  NON_DISC_WORDS (lagt inn for sett) forkaster også enkeltdisker med
  Gyropalooza-utgave, f.eks. Krokhols "Eclipse Glow Parachute - 2024 Gyropalooza
  Edition" (streamline-parachute finnes i katalogen).
- Ved katalogutvidelse/butikk-onboarding undertrykkes new-disc-signaler den
  dagen (mass-reset) — sjekk manuelt om ekte drops druknet.
- firstSeen bæres av data/first-seen-ledger.json, nøklet på (discId|store|url),
  ikke bare av forrige snapshot nøklet på plast. Snapshotet alene nullstilte
  ~130 oppføringer hver dag, på to måter: (1) merge lagrer plastic=null når
  tittelen ikke sier plasten, enrich-variants.js fyller den inn fra URL-en
  etterpå, og neste dag fant oppslaget på "…|null" ingenting; (2) en
  oppføring som manglet i én kjøring mistet datoen sin — Frisbeebutikken når
  mellom ~305 og ~391 oppføringer fra dag til dag, og 83 av dens 89 "nye"
  2026-11-23 hadde vært der 11-15. Discexpress lakk ~29 falske nyheter om
  dagen inn på /nytt (rett under mass-reset-grensen på 30), mens HyzerShops 62
  utløste mass-reset daglig og tok eventuelle ekte HyzerShop-drops med seg.
  Loggen husker en URL i 60 dager etter at den sist ble sett, og bygges kun
  fra registrerte firstSeen-datoer (scripts/backfill-first-seen-ledger.js,
  kjørt én gang 2026-11-23 fra full historikk). Uke 47 frøs samme dag med 6
  signaler mot 48 live; de 42 som falt ut var i hovedsak slike nullstillinger,
  så arkivet er riktigere enn live-visningen var. Ikke regenerer den.

## Prisfall-regler
- Historiske snapshots leses mot dagens data som fasit, ikke som sannhet i
  seg selv. build-price-changes.js rekonstruerer vinduet fra commitede
  scraped-prices.json-snapshots, og de ble skrevet av den matcheren,
  katalogen og de fraktsatsene som gjaldt den dagen. Dagens data avgjør tre
  ting: hvilke disker finnes (omdøpte id-er droppes), hvilken disk et produkt
  ER (et produkt kan ikke ha vært en annen disk før), og hva frakt koster
  (data/shipping-rates.js er håndverifisert — en endring der er vår
  datakorreksjon, aldri butikkens prisendring). Våre datafikser er ikke
  verdens prisendringer. Se sanitizeSnapshot i scripts/lib/price-changes.js.
- Ny butikk i vinduet = ikke prisfall. Et drop der vinnerbutikken manglet i
  forrige snapshot undertrykkes — butikken ble koblet på, den kuttet ingen
  pris. Krokhol-onboardingen 2026-09-04 la 17 slike rader på /prisfall på én
  dag. Samme doktrine som mass-reset-undertrykkingen i lib/new-in-stores.js.
- Et drop hvis produkt-URL er borte fra dagens skrap publiseres ikke: lenken
  fører ingensteds uansett om produktet er utgått eller var en feilmatch vi
  siden har rettet. Snapshotene kan ikke skille de to, og ~200 produkter om
  dagen forsvinner ved helt vanlig varegjennomtrekk — derfor gjelder regelen
  raden, ikke historikken (isPublishableDrop), så grunnlaget for andre disker
  står urørt.
- Et drop må fortsatt være sant i dag (reconcileWithToday). Raden leses som
  "koster newPrice nå", så dagens landed-pris for radens eget produkt (samme
  disk + URL) avgjør: utsolgt i dag → ikke publisert; tilbake over newPrice
  med mer enn støy → ikke publisert; innenfor støy (SEK/EUR-kursen) → prises
  om til dagens pris og pct regnes på nytt, og må da klare MIN_DROP_PCT og
  trailing-minimumet igjen. Billigere enn newPrice med mer enn støy står
  urørt — det senere fallet er sin egen rad. 2026-11-28 lå 127 av 491 rader
  over dagens pris, 112 av dem Krokhols Black Friday 2026-11-27: 438 produkter
  kuttet i rene merkevise trinn (25/30/40/50 %), alle tilbake til nøyaktig
  gammel pris 11-28. Ekte endagssalg, ikke en parserfeil — et overstreket
  pris-lest-som-gjeldende ville gitt høyere pris, og et feil kort ville gitt
  tilfeldige forhold, ikke rene prosenter.

## Scraper
- scripts/scrape-all.js runs every store scraper in sequence (10-min timeout
  each). One failure doesn't block the rest.
- Stores scraped, in run order: WeAreDiscGolf/Arctic Disc/HyzerShop/Disc Golf
  Dynasty/Disc Sør (all in scripts/scraper.js — WooCommerce + Shopify JSON APIs;
  HyzerShop/Disc Golf Dynasty are Shopify, Disc Sør is WooCommerce, same as
  WeAreDiscGolf; Aceshop is WooCommerce too and joined them 2026-09-05),
  Kvam DGS (own step, see below), Frisbeebutikken, Starframe, Krokhol, GolfDiscer,
  Frisbee Sør, NyDisk, DiscShopen (Norwegian, NOK — no currency conversion), Discexpress,
  Rocketdiscs, Discsport, Ugglans Discgolf, Discace of Sweden (Swedish/EU — SEK or EUR,
  converted to NOK with a live exchange rate at scrape time, VOEC-registered so MVA is
  included at checkout). Discace runs a "Disc Replay" used-disc category — filtered via
  USED_KEYWORDS/SKIP_CATEGORY_SLUGS (begagnad*) plus a local slug check.
- 19 stores total. The count is never hardcoded in the UI — /butikker and the
  homepage chip both derive it from data/scraped-prices.json's `stores` block, so
  adding a store updates them on the next scrape. data/store-profiles.js is the
  exception: it carries hand-written tagline/blurb copy and only covers 13 of the
  stores; /butikker renders a barer card for the rest rather than inventing copy.
- Mystore stores (Frisbeebutikken, Starframe/Hamar, Krokhol) all run off
  scripts/lib/mystore.js — one shared implementation, each store a config object
  (key/name/baseUrl/categoryUrl(s)/shipping/pageUrl). The lib handles both Mystore
  card renderings: the addToCart() Alpine JS-object-literal form that Frisbeebutikken
  and Starframe serve, and the server-rendered card markup Krokhol's theme used to
  serve (where the brand came from data-manufacturer, not the visible title) — plus,
  since 2026-11-13, a third: the page's JSON-LD ItemList (schema.org Product/Offer
  with brand.name, a numeric NOK price and real availability). Krokhol's theme
  changed around 2026-10-30, the card markup vanished, and it scraped 0 products
  for thirteen days while its 1029 prices sat on the site as current — the
  freshness alarm fired daily and drowned in Discsport's. parseListing() tries the
  three in order, so Frisbeebutikken and Starframe are untouched. If a card shows
  a lower price than its JSON-LD, the card wins — verified against Krokhol's real
  sale cards (189,- over a struck 209,-), so a discount lands on what the customer
  pays whichever price the JSON-LD publishes for it. Krokhol has
  no "all discs" parent category, so it lists five type categories and de-duplicates
  by product URL.
- A Mystore listing can shift order while it is being paginated, and the
  scrape then loses products with no error. Frisbeebutikken swung between ~305
  and ~391 matched listings for weeks; the runner log for 2026-11-16 showed
  why. All five pages came back full (470 rows), but 111 of those rows were
  products already read on an earlier page, so 359 distinct came through
  against 472 on 11-15 and 11-23. Each page has a fixed number of slots, so
  within one pass duplicate rows = products skipped. mystore.js now counts
  them: a pass with more than SHIFT_TOLERANCE (2) duplicates paginates again
  and unions the passes, up to MAX_LISTING_PASSES (4). The log line "N already
  seen on an earlier page" is that signal. Starframe never showed the swing:
  its page URLs pin /sort-by/1/ and its pages are disjoint. Do NOT copy that to
  Frisbeebutikken. Probed from a runner 2026-11-23: every /sort-by/1..6/ order
  there overlaps its own pages, and sort-by/2, /3 and /5 overlap identically on
  every pass (33, 51, 69 products never shown, most likely tied sort keys under
  LIMIT/OFFSET), so a second pass cannot recover them. The default order shifted
  on the first pass (23 skipped) and read cleanly on the next two (474 distinct),
  which is the case the re-read handles.
  The sort pin WAS copied once, 2026-11-28 (/sort-by/1/ on every page), and
  it looked like a fix because the count stopped swinging: 359-369 matched a
  day instead of 305-399. It was stably wrong. Every run from 11-29 to 11-30
  logged 31-61 repeats on page 2 or 3 and kept 415-442 of ~475 products, the
  same ~35 hidden every day, so the matched count sat ~30 below the 387-399
  of good unsorted days. A steady count is not a complete one: read the
  repeat line, not the total. Reverted 2026-12-01 to the default order plus
  the re-read above.
- Aceshop's WAF 403s the shared USER_AGENT — the Windows Chrome/124.0.0.0
  string, a very common scraper fingerprint. Confirmed 2026-09-05: that exact
  string 403s on both HTML and the JSON API, while Chrome/140, the same version
  on macOS, and an honest identifying UA all return 200 from the same IP. Its
  store entry carries a `userAgent` override; scraper.js's uaFor() applies any
  store's override over the shared default. Prefer an identifying UA over a
  newer spoofed Chrome — the spoof only stays unblocked until it ages onto a
  blocklist too.
- The SEK->NOK rate lives in scripts/lib/fx.js, shared by all four Swedish
  scrapers. Its fallback (used only when the rate API is unreachable) is a
  DATED observation, not a round number — the four scrapers previously carried
  their own copies falling back to 1.03/1.03/1.03/1.00 while the real rate was
  0.9724, overstating every Swedish price ~6% in the stores' favour. Each run
  records fxRate/fxRateSource/fxRateAt into that store's meta, so a Swedish
  price moving 199 -> 205 can be told apart from the krone moving. That is the
  currency-drift question in the /nytt launch checklist below.
- Discsport blocks GitHub Actions. Its LiteSpeed server answers runner IPs
  with a reCAPTCHA "Bot Verification" page — HTTP 200, 1705 bytes, every path,
  every user agent — while a residential connection gets the real site.
  Probed from a runner 2026-09-13. That is the cause of the 2026-08-18 outage
  and of the one from 2026-09-05 onward (stale 5+ days, failure e-mailed daily).
  A 2026-09-08 fix blamed Angular hydration and moved the slug step from
  Playwright to plain fetch; that theory was only ever tested from a
  workstation, which the block doesn't apply to, and it changed nothing. The
  lesson: a scraper that works locally and fails in CI must be probed FROM
  CI before diagnosing — the runner and the laptop are not seeing the same
  site. The scraper now detects the captcha page and logs BLOCKED. Do not
  build around the captcha: it is the store declining datacenter bots.
- A blocked store needs TWO entries, or it does damage in one of two ways.
  `KNOWN_BLOCKED` in scripts/check-store-freshness.js stops the daily false
  alarm (it reports BLOCK and a ::warning::, and no longer fails the run);
  lib/price-freshness.ts stops the stale prices being shown. Discsport had
  neither for six weeks: the check failed the run every single day — so a red
  pipeline became the normal state, which is exactly the inattention that
  check was written to end — while 1387 entries, 42 days old, still fed
  "best price", /prisfall and the disc detail table. 140 discs were advertising
  a price that no longer existed anywhere (westside-longbowman at 242 kr when
  the real cheapest was 354). Listing a store in one place and not the other
  gives you either a silent lie or an alarm nobody reads. Add to both, or
  neither. If a blocked store starts answering again the check says so
  (::notice::, "remove it from KNOWN_BLOCKED") — it does not quietly re-include
  it.
- Discace's API fetch retries (3 attempts, 5s backoff) on a thrown network
  error, a 5xx, or a truncated body; a 4xx returns immediately, since the
  server will say the same thing three times. It was the one WooCommerce
  scraper that never got the retry scraper.js, Frisbeebutikken and Starframe
  all received on 2026-08-22, and it cost a full day of prices on 2026-10-10,
  10-11 and 10-20 — the 10-11 miss was the second in a row and reached 48h,
  past the 36h freshness threshold. Nobody saw that alarm, because the run was
  already red every day over Discsport.
- Discace's Playwright fallback is not a safety net, and should not be
  trusted as one. Probed 2026-10-22: discaceofsweden.com serves its cached
  front page and robots.txt fine while answering 503 to essentially every
  uncached page — /butik/, /shop/, sitemap_index.xml (which its own robots.txt
  points at), a product category, and a /produkt/ URL that is in our own
  scraped data, several of them failing in the same batch in which / and
  robots.txt succeeded. So /butik/ is not the wrong URL; the origin is simply
  unreliable for automated clients. That is also the single root cause behind
  2026-10-20, where the API timed out AND Playwright got 0 products: one
  struggling origin, not two bugs. A fallback that depends on the same origin
  as the thing it is backing up cannot rescue it — the API retry is the real
  protection here. The fallback now reads page.goto()'s status and says
  "HTTP 503 ... the store's origin refused the page" instead of reporting
  "0 products", because an error page and an empty catalogue parsed
  identically before, and that is exactly why 10-20 took two days to explain.
- Discace is genuinely small: ~130 products in its API, of which ~38 are new
  discs and ~26 match the catalogue. The rest are Disc Replay (used) and merch.
  A constant 25-26 entries is correct for this store, not a stuck scraper —
  verified against the live API 2026-10-21.
- Discace blocks GitHub Actions since 2026-11-26, and it is in KNOWN_BLOCKED.
  Probed from a runner 2026-11-28 (.github/workflows/probe-discace.yml): the
  API answers 403 "Access denied by Imunify360 bot-protection. IPs used for
  automation should be whitelisted", and /butik/ and / answer 200 with a JS
  challenge page titled "Ett ögonblick bara…" — which is why the Playwright
  fallback parsed 0 products. Identical for the scraper's Chrome/124, for
  Chrome/140 and for the identifying DiscDrop UA, so unlike Aceshop a user
  agent override cannot help: the block is on the IP. Same doctrine as
  Discsport — do not build around it. Its prices drop off the site by the
  7-day rule in lib/price-freshness.ts, which needs no per-store entry. Only
  the store can lift it (whitelisting), and GitHub runner IPs are not fixed.
  Re-run the probe workflow to see whether it still holds.
  LIFTED 2026-12-01: the 04:30 run got the API (2 pages, 25 entries, normal
  for this store) and the freshness check raised its "answering again"
  notice, so discace came out of KNOWN_BLOCKED on Tobba's go. Its prices were
  still inside the 7-day window and never left the site. If it starts 403ing
  again, put it back in KNOWN_BLOCKED and the 7-day rule handles the rest.
- Mystore blocks GitHub Actions since 2026-11-30: Frisbeebutikken, Starframe
  and Krokhol (all three on Mystore) time out on every request from a runner
  — fetch with retry and the Playwright warm-up alike — while the other stores
  answer in a second. A probe from a runner 2026-12-01 got no answer in 20 s
  from any of the three (wearediscgolf: 200 in 1 s), and Tobba's browser loads
  all three normally 2026-12-02. A silent drop, not a 403 or captcha: a
  firewall discarding datacenter (Azure) traffic. In KNOWN_BLOCKED since
  2026-12-02; their prices leave the site by the 7-day rule around 12-07.
  Same doctrine as Discsport/Discace: do not build around it. Tobba asked the
  stores to have Mystore let DiscDrop in. When they do, switch the Mystore
  scrapers from BROWSER_HEADERS' spoofed Chrome to the identifying
  'DiscDrop/1.0 (+https://discdrop.net)' that the request names, and take the
  three out of KNOWN_BLOCKED when the check says they answer again.
  LIFTED 2026-12-04: all three scraped normally on 12-04 and 12-05 (368 /
  724 / 1065 entries) with the scrapers unchanged — still the spoofed Chrome
  — so the block went away on its own, before any store answered; out of
  KNOWN_BLOCKED on Tobba's go. Their prices never left the site. If they
  time out again, put them back and the 7-day rule handles the rest.
- Kvam DGS left Shopify for its own Next.js shop around 2026-12-10: its
  /products.json answers 404, so it scraped 0 products from 12-10 while its
  316 prices sat frozen on 12-09 (Tobba spotted the move). It has no product
  API now. scripts/scrape-kvamdgs.js reads sitemap/products.xml (discs only;
  merch has its own sitemap), fetches every product page two at a time with
  the identifying DiscDrop UA, and takes name, brand, image, NOK price and
  stock from the page's schema.org Product JSON-LD (scripts/lib/
  jsonld-product.js). The listing pages carry names but no prices and do not
  paginate, so the product pages are the only source. Its robots.txt allows
  this (User-agent: * Allow: /, Content-Signal search=yes; only cart,
  checkout and filtered query strings are disallowed) — but it disallows
  /*?*sort=, so Kvam is out of build-norsk-topp.js. Its own step in
  scrape-all.js, not scraper.js's: ~3 min for 472 pages, and scraper.js's
  shared step already used 6 of its 10 minutes. Probed and dry-run from a
  runner 2026-12-13: 472 pages, 0 failures, 400 priced discs, 323 entries on
  173 discs. Every URL changed (/products/<handle> -> /<slug>), so the first
  day reads as a mass-reset at kvamdgs, by design. Not yet re-verified:
  data/shipping-rates.js (69 kr, checkout 2026-09-05) against the new shop's
  JSON-LD (42-59 kr by postcode), and delivery-times.js's source URL, which
  was the old Shopify policy page.
- Each standalone scrape-*.js tries the store's JSON API first (Shopify products.json
  or WooCommerce wp-json/wc/store/v1/products), falls back to Playwright HTML scraping
  if that's blocked or unavailable.
- Scraping is automated via GitHub Actions (.github/workflows/daily-scrape.yml).
  Two crons, not one: a primary run at 04:30 UTC, and a 09:00 UTC catch-up
  that only actually scrapes if the primary didn't land (data still >=20h
  old) — added 2026-09-02 after GitHub's own scheduler ran hours late/
  missed a day outright, leaving the live site stale with nothing self-
  correcting it. .github/workflows/scrape-freshness-alert.yml is a separate
  10:00 UTC check that fails loudly (GitHub's normal failure-email) if data
  is still >26h old after both crons have had their chance — that's the
  "something is actually broken" signal, distinct from "just running late".
  Manual runs only needed for testing.
- The scrape-and-deploy job runs on `ubuntu-24.04`, pinned, not `ubuntu-latest`.
  GitHub moved ubuntu-latest to Ubuntu 26.04 (image 20261116) and Playwright
  1.58.2 cannot install Chromium there, so from 2026-11-17 the install step
  failed in a second, everything after it was skipped, and nothing was scraped,
  committed or deployed for a week. The freshness check (if: always()) reported
  18 of 19 stores stale every run; that was the signal. Unpin only after
  upgrading Playwright to a release that supports the newer image, as its own
  change — DiscShopen scrapes through Playwright.
- "Install Playwright browsers" has a 15-min step timeout, not 5. The 5 was
  set against a silent hang (2026-08-19), but on 2026-11-24 and 11-26 the
  04:30 run hit it mid-download: --with-deps pulls from Ubuntu's apt mirror,
  which ran at ~90 kB/s at that hour. A healthy install takes ~70 s. Each miss
  left yesterday's prices up until the 09:00 catch-up rescued the day.
- Run manually with: pnpm scrape:all (or pnpm scrape:nydisk / pnpm scrape:discshopen
  etc. for a single store)
- Output: data/scraped-prices.json + data/unmatched-products.json

## API Route
- The site builds with `output: "export"` (pure static, deployed as `out/`) — Next.js
  Route Handlers under app/api/ never ship. All server-side endpoints are Cloudflare
  Pages Functions under functions/api/, using env.* bindings, not process.env.
- functions/api/bag/generate.js — AI bag builder, calls Anthropic API directly via fetch
  (not the SDK, for Workers-runtime compatibility). Model: claude-haiku-5-5
  (since 2026-11-30, ~20x cheaper than Sonnet 5; the model only picks discs
  and writes a line each — catalogue match, flight numbers, landed price and
  link all come from our own data). Its getScrapedPrice() is a copy of the
  site's and must apply the same rules: price bounds, landed shipping, and
  the 7-day freshness rule from lib/price-freshness.ts (missing until
  2026-11-30, when it priced 72 discs from September Discsport entries).
  Key: env.ANTHROPIC_API_KEY (set as a Cloudflare Pages environment variable/secret).
- functions/api/alerts/ — price/back-in-stock alerts, reads/writes the `DB` D1 binding.
- scripts/check-alerts.js reports three numbers (matched / delivered / failed)
  and exits non-zero when a matched alert could not be delivered. It used to
  report only deliveries, as "triggered", so a run where every send 401'd
  printed "Triggered 0 alert(s)" and exited 0 — indistinguishable from a quiet
  day. Confirmed 2026-10-20: an expired RESEND_API_KEY silently dropped two
  genuine alerts. A failed alert is never deactivated, so the next run retries
  it. The exit code matters because notifyOwner() goes through Resend with the
  same key — when the key is what broke, the in-band warning cannot get out
  either, and GitHub's own failure email is the only channel left. The two
  checks after it in daily-scrape.yml carry `if: always()` so a dead mail
  credential cannot hide a dead store.
- Local testing of functions/ requires `wrangler pages dev` (plain `next dev` won't
  serve them) — see wrangler.toml for the D1 binding.

## Launch: /nytt public release ("uke 35-lanseringen")
"Uke 35-lanseringen" = making the /nytt ("Nytt i butikk") feed page public — it's
been live but unlinked (launch-gated) since week 34, waiting for 1-2 weeks of
stable signal counts before linking it from nav/sitemap. Update this checklist's
status as items get resolved; keep it here until the launch actually ships, then
delete this section.

**Launch gate** (must report clean before flipping the gate):
1. /nytt signal counts for ISO weeks 34 and 35 per type (new-disc / new-release /
   new-at-store) + any mass-reset suppression events. Target: ~5-25 signals/week,
   no leaks. Source: data/new-in-stores/ (one frozen file per ISO week,
   rebuilt every scrape — see scripts/lib/new-in-stores.js's "Week freezing").
2. Any price below the 50 NOK floor (MIN_VALID_PRICE_NOK) — confirm which
   store/currency, confirm data/rejected-prices.json + lib/disc-utils.ts actually
   rejected it from display, fix any reporting path that doesn't apply the floor.
3. Spot-check a sample of a single store's week-over-week price drops against the
   live store to rule out currency-conversion drift vs a real sale.

**Launch tasks** (ship work, independent of the gate):
4. Add "Nytt i butikk" to main nav (components/SiteHeader.tsx's NAV_LINKS) + to
   app/sitemap.ts's static entries — currently unlinked from both.
5. /nytt redesign per the Claude Design mockup ("Nytt i butikk").
6. Homepage hero store count → derived from data, not hardcoded.
7. Favicon set (app/favicon.ico, app/icon.svg, app/apple-icon.png,
   public/icon-192.png, public/icon-512.png, public/site.webmanifest) matches
   current DiscDrop branding. DONE 2026-11-28 (design-system PR: Spor mark).
8. og:image (public/og.png, referenced from app/layout.tsx's openGraph/twitter
   metadata) matches the current 1b Pop redesign — not a pre-redesign screenshot.
   DONE 2026-11-28: BRAND_OG_IMAGE now points at the seasonal
   public/og-<season>.jpg in the new identity; og.png is the summer one.

## Deploy
npx wrangler pages deploy out --project-name=discdrop --commit-dirty=true
Automated two ways, both GitHub Actions: .github/workflows/deploy.yml builds
and deploys main on every merge (~3 min, no scraping; since 2026-11-30, before
that a front-end change waited ~25 min behind a full scrape), and
daily-scrape.yml deploys after committing fresh prices. They share the
`deploy-discdrop` concurrency group so wrangler never runs twice at once, and
deploy.yml checks out main at job start, so a queued run ships the newest
main. A merge to main therefore goes live on its own: merging IS deploying.
deploy.yml can also be run by hand (workflow_dispatch) for a hotfix.
