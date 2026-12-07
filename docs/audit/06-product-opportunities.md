# 6. Product opportunities: 100 ideas, screened

Written 2026-12-07, cycle 2. These are **opportunities**, not defects (defects are in `02-improvement-backlog.md`). Each one is screened against the owner's decisions: non-commercial for now, no analytics, no spending without a reason (`docs/decisions.md`).

**Columns**
- **Feas.**: technical feasibility, 1 (hard) to 5 (easy) for a static site.
- **Dev**: S < 1 day, M 1–5 days, L > 1 week.
- **Run**: extra running cost: $0, $ (under $10 a month) or $$ (more).
- **Adopt.**: likely use, L/M/H. This is a judgement; there is no usage data.
- **Revenue**: — (none), NC (blocked while the Smithsonian non-commercial terms apply), Grant (fits grants or sponsorship), Possible (allowed now).
- **Society**: research, educational or public value, L/M/H.
- **Priority**: **Done** (built and tested), **Now** (next cycle), **Next** (within 90 days), **Later**, **No** (rejected, with the reason).

Horizon 1 = make the current product exceptional; H2 = new capabilities; H3 = ecosystem.

## A. New product features (30)

| ID | Opportunity → problem it solves | Who benefits | How it differs | Feas. | Dev | Run | Adopt. | Revenue | Society | Priority |
|---|---|---|---|---|---|---|---|---|---|---|
| P01 | Shareable links for view, place, time, cross-section and layers → a lesson view couldn't be shared | Teachers, students | Most plate maps share only a position | 5 | S | $0 | H | — | H | **Done** (H1) |
| P02 | Cross-section export as CSV with provenance, and as SVG → figures and numbers couldn't leave the page | Students, researchers | Provenance travels with the file | 5 | S | $0 | M | — | H | **Done** (H1) |
| P03 | Earthquake layer export (CSV) | Students, journalists | Same as USGS, but already filtered to the view's period | 5 | S | $0 | M | — | M | **Done** (H1) |
| P04 | Official-agency links and "not a warning service" on every card → people could mistake the globe for an alert service | Public in hazard zones | Directs people to the authority for their own country | 5 | S | $0 | H | — | H | **Done** (H1) |
| P05 | Plate-speed confidence label from the fit itself → precise-looking numbers had no uncertainty | Everyone | Rare in consumer maps | 5 | S | $0 | M | — | H | **Done** (H1) |
| P06 | Public methodology page → nobody could check how a number was made | Teachers, researchers | Every number traced to code and source | 5 | S | $0 | M | — | H | **Done** (H1) |
| P07 | Free teacher pack: 5 lesson sheets, each built on shareable links (F58) | Teachers | Uses P01 links, so no setup in class | 4 | M | $0 | H | Grant | H | **Now** (H2) |
| P08 | Guided tours (Ring of Fire, India meets Asia, Atlantic opening) driven by link sequences | Learners, museums | Narrative on live data | 4 | M | $0 | H | Grant | H | **Next** (H2) |
| P09 | First-visit tips, 3 steps, dismissible (F10) | New visitors | | 5 | S | $0 | H | — | M | **Next** (H1) |
| P10 | Follow two cities through time side by side | Learners | Compares drift rates directly | 4 | M | $0 | M | — | M | Later (H2) |
| P11 | Measure tool: distance between two taps, and how many years until the plates move 1 km | Learners | Makes speeds tangible | 5 | S | $0 | M | — | M | **Next** (H1) |
| P12 | Earthquake statistics for the current view: magnitude-frequency (Gutenberg–Richter) and depth histogram (F43) | University students | Real statistics from live data | 4 | M | $0 | M | — | H | **Next** (H2) |
| P13 | Earthquake time and magnitude filters (day, week, month; M4.5–M8) | Everyone | | 5 | S | $0 | H | — | M | **Now** (H1) |
| P14 | Historical tsunami events layer (NOAA NCEI, public domain) | Public, teachers | Links quakes to tsunamis | 3 | M | $0 | M | — | H | Later (H2) |
| P15 | Great earthquakes since 1900 (M8+) with one-line context | Learners | Long view beyond 2016 | 4 | S | $0 | M | — | M | **Next** (H2) |
| P16 | Tap a plate edge to learn its type, speed and famous examples | Learners | | 4 | M | $0 | M | — | M | **Next** (H1) |
| P17 | "Why here?" rule-based explanations for quakes and volcanoes (F24) | Learners | Explains, not just shows | 4 | M | $0 | H | — | H | **Now** (H1) |
| P18 | Seafloor age drawn along the cross-section | Students | Links ridges, age and depth in one figure | 4 | S | $0 | M | — | M | **Next** (H1) |
| P19 | Animated flow lines for plate motion | Everyone | | 3 | M | $0 | M | — | L | Later (H1) |
| P20 | Future projection (+50 million years), clearly labelled as speculative | Curious public | | 2 | M | $0 | M | — | L | **No**: extrapolating one model misleads; revisit only with a published future model |
| P21 | PNG export of the globe with a credits stamp (F12) | Teachers | | 5 | S | $0 | M | — | M | **Now** (H1) |
| P22 | Print-friendly handout of a place card | Teachers | | 5 | S | $0 | M | — | M | Later (H1) |
| P23 | Offline classroom mode (service worker) (F59) | Schools with poor internet | Works with no network after one visit | 4 | M | $0 | M | Grant | H | **Next** (H2) |
| P24 | Interface in Spanish, Indonesian, Japanese and Turkish first (F57) | People in high-hazard regions | Hazard literacy in their own language | 3 | L | $0 | H | Grant | H | **Next** (H2) |
| P25 | Keyboard shortcut help (press ?) | Keyboard users | | 5 | S | $0 | L | — | M | **Next** (H1) |
| P26 | Pattern-only boundary style for monochrome printing and colour-blind users | Accessibility | | 4 | S | $0 | L | — | M | Later (H1) |
| P27 | Lighter boot on phones: split cities.json (F21) | Mobile users | | 4 | M | $0 | H | — | M | **Next** (H1) |
| P28 | Volcano card links to its Smithsonian page and shows eruption history | Learners | | 4 | S | $0 | M | — | M | **Next** (H1); needs GVP volcano numbers in the data |
| P29 | Kiosk mode for museums: auto tour, idle reset, no outbound links | Museums | | 4 | S | $0 | L | NC | M | Later (H3) |
| P30 | Compare two times side by side (split globe) | Learners | | 3 | M | $0 | M | — | M | Later (H2) |

## B. AI and intelligent capabilities (20)

Rule (F23 and decision D2): no paid AI calls at runtime. A chatbot would cost money per visitor, can invent facts next to hazard information, and would need data processing terms. "Intelligent" here means deterministic rules, statistics, on-device models, or AI used **at build time** with a human reviewing the output.

| ID | Opportunity → problem it solves | Who benefits | How it differs | Feas. | Dev | Run | Adopt. | Revenue | Society | Priority |
|---|---|---|---|---|---|---|---|---|---|---|
| P31 | Template explanations for every card, written from the data (no AI) | Learners | Always correct by construction | 5 | M | $0 | H | — | H | **Now** (H1) |
| P32 | AI-drafted translations at build time, reviewed by a native speaker | Non-English speakers | Cheap first draft, human sign-off | 4 | M | One-off, cents | H | Grant | H | **Next** (H2) |
| P33 | AI-drafted lesson plans, reviewed by a teacher | Teachers | | 4 | M | One-off | M | Grant | H | **Next** (H2) |
| P34 | Plain-language search: "biggest quake near Lima", "volcanoes erupting in Indonesia" (deterministic parser) | Everyone | No AI needed for a small grammar | 4 | M | $0 | M | — | M | Later (H2) |
| P35 | On-device semantic search with a small embedding model | Everyone | | 2 | L | $0 | L | — | L | **No** for now: a large download for little gain over P34 |
| P36 | Statistical anomaly checks on every data refresh (count z-scores, magnitude distribution shift) | Maintainer | Catches feed errors before publishing | 5 | S | $0 | — | — | M | **Now** (H1) |
| P37 | Automatic data-refresh summaries in the pull request (new M6.5+ quakes, new eruptions) | Maintainer | Faster, safer review | 5 | S | $0 | — | — | M | **Now** (H1) |
| P38 | Group aftershock sequences visually (space-time clustering), described, never predicted | Students | | 3 | M | $0 | M | — | M | Later (H2) |
| P39 | Estimate slab dip in a cross-section by robust line fitting, with uncertainty | University students | Quantitative, not just a picture | 4 | S | $0 | M | — | H | **Next** (H2) |
| P40 | Better boundary classification in cross-section text, tested on labelled cuts | Learners | Fixes the class of bug found in F61 | 4 | M | $0 | M | — | M | **Next** (H1) |
| P41 | Generated alt text for exported figures, from the data | Blind and low-vision users | | 5 | S | $0 | L | — | M | **Next** (H1) |
| P42 | Quiz generator from the data ("Which plate is Lima on?") | Teachers, students | Endless questions, always correct | 4 | M | $0 | H | Grant | H | **Next** (H2) |
| P43 | LLM tutor chatbot | Learners | | 2 | L | $$ | M | — | M | **No** (F23): cost per visitor, invented facts near hazard information, privacy |
| P44 | Spoken tours using the browser's own speech synthesis (on-device, free) | Young and low-literacy learners | | 4 | S | $0 | M | — | M | Later (H2) |
| P45 | Suggest relevant layers after a search (e.g. plate edges for a subduction city) | Everyone | | 3 | S | $0 | M | — | L | Later (H1); risk of surprising users |
| P46 | Scheduled coding agent that proposes maintenance pull requests (dependencies, links), human-approved | Maintainer | | 3 | M | $ | — | — | L | Later (H3) |
| P47 | "What happened" card for a new M7+ quake: setting from the nearest boundary, depth class and official links (deterministic) | Public, journalists | Context within minutes, no AI guesswork | 4 | M | $0 | H | — | H | **Next** (H2) |
| P48 | "My places" saved in the browser (no account) | Returning visitors | | 5 | S | $0 | M | — | L | Later (H1) |
| P49 | Card text at three reading levels, drafted at build time and reviewed | Schools | | 3 | M | One-off | M | Grant | M | Later (H2) |
| P50 | One-click methods paragraph and citation for an exported figure | Students, researchers | Correct citations by default | 5 | S | $0 | M | — | H | **Next** (H1) |

## C. Research and societal value (15)

| ID | Opportunity → problem it solves | Who benefits | How it differs | Feas. | Dev | Run | Adopt. | Revenue | Society | Priority |
|---|---|---|---|---|---|---|---|---|---|---|
| P51 | Open-data catalogue with formats, licences and hashes (a static "API") | Researchers, developers | Machine-readable provenance | 5 | S | $0 | M | — | H | **Done** (H3) |
| P52 | DOI for each release (Zenodo) | Researchers | Citable | 5 | S | $0 | M | — | H | **Blocked**: repository is private (D4) |
| P53 | Immutable, versioned data snapshots per release | Researchers | Reproducible figures | 4 | S | $0 | M | — | H | **Next** (H3) |
| P54 | USGS Slab2 subduction geometry in cross-sections (public domain) | University students | Research-grade slab outlines | 3 | M | $0 | M | — | H | **Next** (H2) |
| P55 | Compare model plate speeds with GNSS (GPS) velocities | Researchers, teachers | Shows model against measurement | 3 | M | $0 | L | — | H | Later (H2); check the data licence |
| P56 | Reproduction record published for every release | Researchers | | 5 | S | $0 | L | — | M | **Done** for cycle 1 (`docs/data-pipeline.md`) |
| P57 | Catalogue completeness notes by region (smallest magnitude reliably recorded) | Researchers | Honest about gaps | 3 | M | $0 | L | — | M | Later (H2) |
| P58 | Link to USGS "Did You Feel It?" rather than collecting reports ourselves | Public | Keeps citizen data with the authority | 5 | S | $0 | M | — | M | **Next** (H1) |
| P59 | Verify and extend the official-agency list yearly; add more countries | Public in hazard zones | | 4 | S | $0 | H | — | H | **Next** (H1) |
| P60 | Curated classroom datasets (10 CSV bundles for classic exercises) | Teachers | | 4 | M | $0 | M | Grant | H | **Next** (H2) |
| P61 | Test with screen-reader users and blind learners (with a university or charity) | Accessibility | Real users, not only automated checks | 3 | M | $0 | L | Grant | H | **Next** (H2) |
| P62 | Low-bandwidth mode (no seafloor age or provinces; smaller files) | Low-connectivity schools | | 4 | M | $0 | M | Grant | H | Later (H2) |
| P63 | Public log of data corrections | Everyone | Transparency | 5 | S | $0 | L | — | M | **Next** (H1) |
| P64 | Yearly "state of the planet" page: counts of M6+ quakes and eruptions, generated from the data | Public, media | | 4 | S | $0 | M | — | M | Later (H2) |
| P65 | Open call for geoscientists to review the plate-rotation fits | Everyone | Fixes the biggest scientific gap | 4 | S | $0 | — | — | H | **Now** (H1) |

## D. Commercial opportunities (15)

All of these wait for decision D1 (non-commercial for now). Anything that uses the Smithsonian volcano data is blocked until the Smithsonian agrees.

| ID | Opportunity | Who pays | Feas. | Dev | Run | Revenue | Society | Priority |
|---|---|---|---|---|---|---|---|---|
| P66 | Education and outreach grants (science agencies, geoscience societies) | Funders | 3 | M | $0 | Grant | H | **Next**: the best fit with non-commercial status |
| P67 | Donations (GitHub Sponsors or Open Collective) | Users | 5 | S | 2–5% fees | Grant | M | Later: check the Smithsonian terms first |
| P68 | Paid printable classroom kit | Teachers | 4 | M | Payment fees | NC | M | Later; only possible without the volcano data |
| P69 | School site licence | Schools | 3 | M | $ | NC | M | Later |
| P70 | Museum kiosk installation service | Museums | 3 | M | $0 | NC | M | Later |
| P71 | White-label version for publishers | Publishers | 3 | L | $ | NC | L | Later |
| P72 | Licensed animations for textbooks and video | Publishers | 4 | M | $0 | NC | M | Later; plate and time-machine animations need no volcano data |
| P73 | Paid data API | Developers | 4 | M | $$ | — | L | **No**: the sources already give the data away |
| P74 | "Pro" tier with higher-resolution data | Enthusiasts | 3 | L | $$ | NC | L | **No**: no demonstrated demand; splits the audience |
| P75 | Paid teacher workshops | School districts | 4 | M | $0 | Possible | M | Later |
| P76 | Custom views for newsrooms during major events | Media | 3 | M | $0 | NC | M | Later; ethics review needed |
| P77 | Pangaea timeline posters | Public | 4 | S | Print on demand | Possible (Müller data is CC BY) | L | Later |
| P78 | Affiliate links to books | Retailers | 5 | S | $0 | Possible | L | **No**: breaks the no-tracking promise |
| P79 | Advertising | Advertisers | 5 | S | $0 | NC | L | **No**: breaks the privacy promise and the licence |
| P80 | A university or society hosts and maintains the site | Institution | 3 | M | $0 | Grant | H | **Next**: the most durable funding model |

The full premium analysis (entitlements, demand tests, payment providers, financial safeguards) is in `07-premium-experiments.md`.

## E. Integrations and ecosystem (10)

| ID | Opportunity → problem it solves | Who benefits | Feas. | Dev | Run | Adopt. | Society | Priority |
|---|---|---|---|---|---|---|---|---|
| P81 | Embeddable view (iframe) for teachers' sites and learning platforms, using the link parameters | Teachers | 4 | S | $0 | H | H | **Now** (H3); needs a frame policy |
| P82 | "Share to Google Classroom" and plain share links | Teachers | 5 | S | $0 | M | M | **Next** (H3) |
| P83 | Publish exported figures to Wikimedia Commons | Wikipedia readers | 3 | S | $0 | M | H | Later (H3); licences must allow it |
| P84 | Reconstruct any tapped point (not only cities) with the GPlates Web Service, cached | Learners | 3 | M | $0 | M | M | Later (H2); adds a runtime dependency |
| P85 | EMSC feed as a second, cross-checking earthquake source | Everyone | 2 | M | $0 | L | M | Later; whether browsers may read it is unverified |
| P86 | Link to the Smithsonian/USGS Weekly Volcanic Activity Report | Learners | 5 | S | $0 | M | M | **Next** (H1) |
| P87 | Frictionless `datapackage.json` generated from the catalogue | Researchers | 5 | S | $0 | L | M | **Next** (H3) |
| P88 | Add-your-own layer from a URL | Developers | 2 | M | $0 | L | M | **No** for now: fetching arbitrary URLs weakens the security policy |
| P89 | Wikidata links for cities and volcanoes | Learners | 4 | S | $0 | L | M | Later (H3) |
| P90 | Links to EarthScope/IRIS teaching resources from relevant cards | Teachers | 5 | S | $0 | M | M | **Next** (H3) |

## F. Experimental and disruptive ideas (10)

| ID | Idea | Why it might matter | Feas. | Dev | Run | Priority |
|---|---|---|---|---|---|---|
| P91 | 3D mantle view of sinking slabs (WebGPU) | The strongest "inside the Earth" experience | 2 | L | $0 | Later; follows F05 |
| P92 | Phone augmented reality (WebXR): globe on the desk | Memorable in class | 2 | L | $0 | Later |
| P93 | Planetarium dome output (fisheye) | Reaches large audiences | 3 | M | $0 | Later |
| P94 | 3D-printable relief tiles (STL) generated from the elevation grid, for blind learners | Touchable geography | 4 | M | $0 | **Next**: low cost, high value for accessibility |
| P95 | Sonification: earthquakes as sound | Accessibility, engagement | 4 | M | $0 | Later |
| P96 | Ambient screen-saver mode with live quakes | Visibility in schools and museums | 5 | S | $0 | Later |
| P97 | Classroom mode where the teacher drives every student's view | Lesson flow | 2 | L | $$ (real-time server) | **No** for now: needs a server and accounts |
| P98 | Ancient climate overlay on the time machine | Connects tectonics and climate | 2 | L | $0 | Later; data licences to check |
| P99 | Other planets (Mars, Venus) | Novelty | 2 | L | $0 | **No**: scope creep with no audience evidence |
| P100 | Community tours submitted as reviewed pull requests | Community, teachers | 4 | M | $0 | **Next** (H3) |

## Summary

- **Done in cycle 2 (7):** P01–P06, P51.
- **Now (9)**, the proposed cycle 3: P07 teacher pack, P13 quake filters, P17 and P31 explanations, P21 PNG export, P36 and P37 refresh checks and summaries, P65 call for review, P81 embeds.
- **Rejected (10)**, with reasons: P20, P35, P43, P73, P74, P78, P79, P88, P97, P99, and paid features in general until D1 changes.
- The most valuable **societal** directions are hazard literacy in local languages (P24, P59), classroom readiness (P07, P23, P42, P60), and research credibility (P52–P55, P65).
