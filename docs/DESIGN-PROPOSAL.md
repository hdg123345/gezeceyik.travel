# Gezeceyik — proposed style change, and the evidence behind it

Written 2026-12-09, from six parallel research streams (colour psychology, travel
UX/conversion benchmarks, trust & credibility, typography/imagery/layout, a
14-brand live teardown, and the Turkish market) plus direct measurement of this
site's own code.

---

## The headline

**Your palette and your inspiration-first map are supported by the evidence.
Keep them.** What is working against you is not the vintage *colour* — it is the
vintage *damage*, the page weight, and the near-total absence of the trust
scaffolding that a surprise-travel product sold into Turkey specifically needs.

This is a subtractive proposal. Almost nothing new is added.

---

## 1. What the evidence says you should KEEP

### The warm, desaturated ground — strongly supported

Zhou, Xiao, Yoon & Zhu, *Journal of Consumer Research* 52(6) 2026, seven
studies: **low** saturation *raises* perceived luxury status, mediated by
"perceived continuity heritage" — desaturation reads as the passage of time. A
boutique field experiment (N=242) measured willingness to pay at **¥3,159.92
low-saturation vs ¥2,537.95 high-saturation, t(240)=2.86, p=.005, d=0.37**.

The live teardown found the same thing shipping: a warm off-white ground in
**4 of 4** non-mass-market travel brands — `#F5F2EB` (Abercrombie & Kent),
`#F0EDE7` (Original Travel), `#FAF2E7` (Scott Dunn), `#F6F4F0` (Intrepid).
Pure white reads as utility software.

Your `--bg-cream #f5eee1` sits exactly in that family. **No change.**

### Warm over cool, for this product — supported

Volkova & Cho, *Journal of Research in Interactive Marketing* 19(4) 2025
(N=192 + 157): warm palettes fit **hedonic** products, cool fit utilitarian,
mediated by perceived appropriateness. A holiday is the textbook hedonic
purchase. Your cream-and-terracotta is the right temperature; a switch to the
sector-default blue would be a downgrade for this product.

Worth knowing, because it is usually overstated: the blue-equals-trust evidence
is real but weak. Alberts & van der Geest (2011) call their own effect
"statistically significant, but very small," and Broeder & Snijder (2019), in an
actual *booking* context, found **no direct effect of colour on booking
intention** at all — only an indirect path through initial trust.

### The handwritten face — supported, and you already have it

Schroll, Schnurr & Grewal, *JCR* 2018: handwritten typefaces raise perceived
**human presence** → emotional attachment → better evaluations, and the effect
is **strongest for hedonic products**. You already load Caveat. Use it more
deliberately, not less.

This matters doubly for your product: Pack Up + Go's most prominent trust line
is literally *"Planned by real humans, never AI."*

### The map-led, inspiration-first homepage — defensible

Baymard's travel usability testing found the inspiration-vs-search question
**reverses by segment**: **99%** of participants on OTA and hotel-chain sites
immediately hunted for a booking search box, but **73%** on *boutique* sites
began by browsing content instead. The documented harm in that study is
specifically the **CTA falling below the fold** — 78% could not find IHG's
search — not the imagery.

So the map stays. The obligation it creates is that a clear action must be
visible without scrolling.

### Motion accessibility — already good

14 `prefers-reduced-motion` blocks plus 3 JS `matchMedia` checks, including one
that specifically stops the film-grain, haze, leak, scanline and tone
animations and removes dust/roll/noise. This is better than most production
sites. **No change.**

---

## 2. What to change

### 2.1 Cut the *damage* layer, keep the *age* layer — highest-impact visual change

This is the one real disagreement with the current design, and it rests on a
distinction the research makes sharply.

**Heritage comes from desaturation** (Zhou et al., above). That is a colour
property, and you keep it.

**Degradation comes from simulated faults** — scanlines, dust, noise, roll,
flicker, halation. Those do not signal "old and trusted." They signal a damaged
signal, and they are expensive in exactly the dimension that first impressions
are measured on.

The site currently ships **13 full-screen film layers** (`vf-crt`, `vf-scan`,
`vf-noise`, `vf-dust`, `vf-roll`, `vf-flicker`, `vf-halo`, `vf-haze`, `vf-leak`,
`vf-lens`, `vf-grade`, `vf-phos`, `vf-tone`, `vf-frame`), plus 36
`backdrop-filter`, 61 `filter`, 26 `blur()` and 10 `mix-blend-mode`
declarations.

Set against that: Tuch et al. and Reinecke et al. (CHI 2013, 450 sites, 548
participants) find **high visual complexity hurts first impressions** and high
prototypicality helps, with roughly half the variance in appeal explained at
**500 ms** exposure — and high complexity **overrides** familiarity. Fogg's
Stanford study (N=2,684) found "design look" drove **46.1% of credibility
comments**, more than information design or focus.

**Honest caveat, stated because it affects how hard to push:** the complexity
literature is not fully settled — Tuch reports an inverted-U relationship while
others report a negative linear one, and the underlying PDFs resisted
extraction, so the exact statistics are unverified. And **no controlled study of
sepia/vintage palettes and trust exists** that the research could find. So treat
this as well-reasoned, not proven.

**Proposed:** keep `vf-grade` and `vf-tone` (colour grading — the heritage
signal), keep a much-reduced `vf-vignette`. Retire `vf-scan`, `vf-noise`,
`vf-dust`, `vf-roll`, `vf-flicker`, `vf-phos`. Reduce `vf-crt` curvature from
40px substantially or drop it. Measure before and after.

There is a second reason, below.

### 2.2 Fix the booking CTA's contrast — unambiguous, one token

Measured directly from your stylesheet:

| | contrast | WCAG AA |
|---|---|---|
| `.btn-reserve.book-button` — `--bg-white` on `--accent` | **3.13:1** | **FAIL** (needs 4.5:1 at 15px/600) |
| `--accent-light #e9a06d` on cream | **1.87:1** | FAIL |
| `--accent #d96a4e` on cream | 2.97:1 | FAIL |

The compliant colour is **already in your palette**: `--terracotta-ink #a8452a`
gives **5.40:1** on `--bg-white`, same hue family.

This is your single most conversion-critical element. WebAIM's 2026 Million
report found low contrast on **83.9%** of home pages — the most common failure
on the web — so this is ordinary, but it is still worth fixing first because it
is a one-line change with no aesthetic cost.

The guiding rule from the colour research: **compress chroma, preserve lightness
contrast.** Muted and low-contrast are independent axes, and the CRT stack
currently conflates them.

On button colour generally — do *not* let anyone talk you into a hue change on
conversion grounds. There is **no peer-reviewed controlled A/B literature on CTA
colour at all**. The famous "red beat green by 21%" test is unverifiable against
any primary source, and "orange CTAs +32%" traces to an unsourced listicle. What
does hold is **contrast and visual isolation**, not hue.

### 2.3 Stop preloading 4.5 MB of country imagery — highest-impact change overall

Measured production first load:

| | first load |
|---|---|
| Mobile | ~1.3 MB (map correctly skipped — `gz-simple gz-phone`) |
| **Desktop** | **~7.2 MB** |
| of which country close-ups fetched **before a country is chosen** | **4.5 MB (63%)** |

Your homepage downloads Thailand, Netherlands *and* China at full resolution
before the visitor has shown interest in any of them.

Speed is the **best-evidenced lever in the entire research set**:

- Google/Deloitte/55, *Milliseconds Make Millions* (30M+ sessions, 37 brands):
  a **0.1s** mobile improvement → travel conversion **+10.1%**, booking rate
  **+10%**. For **lead generation** — your enquiry funnel — **+21.6%** on form
  step 1→submission, and luxury saw **+20.6%** on "Contact Us" progression.
  Caveat usually omitted: those gains required improving all four speed metrics
  on every page.
- Portent (2022, 100M+ page views): B2C conversion **3.05% at 1s → 1.68% at 2s
  → 1.12% at 3s**; B2B lead-gen **~40% at 1s → 29% at 3s**.

Do **not** cite the ubiquitous Akamai "100ms = 7% conversion drop" figure — the
research could not trace it to any Akamai primary document, and secondary
sources misattribute it.

**Proposed:** fetch a country's close-up on hover/focus intent or on selection,
not on load. Keep `world-terrain-map.jpg`. This is pure win: no pixel changes.

### 2.4 Turkish legal display — do this before anything cosmetic

*Seyahat Acentaları Yönetmeliği* **m.17(3)**, confirmed from TÜRSAB's own member
announcement, requires the Ministry **işletme belge numarası** and the
**registered unvan** to appear *"ilk açılış sayfasında ve diğer sayfalarda ise
sayfa sonlarında"* — on the landing page **and** in the footer of every other
page. Enforced via m.55(2) inspection, sanctioned by a Uyarma Cezası under Law
1618 m.27/a/4, then a fine after 30 days.

**m.7**: only **A Grubu** agencies may sell outbound tours. Your
Thailand/Netherlands/China product requires an A Grubu belge.

The live pattern to copy, verified in Gezinomi's markup: a footer line reading
`… Seyahat Turizm Acentası Belge Numarası: A Grubu 9901` plus a TÜRSAB DDS badge
linking to `tursab.org.tr/tr/ddsv`.

This is also good design, not just compliance. Fogg's **Prominence-Interpretation
Theory** says a credibility cue that is not *noticed* has zero effect — so a
licence number buried in small grey footer type is, functionally, not there.

**Note:** do not publish kuruluş teminatı amounts — the publicly readable
version of the regulation is stale (still in YTL) and the current figures could
not be verified.

### 2.5 Trust scaffolding for the surprise product — the biggest strategic gap

This is where the research is most pointed, and it is specific to your business
model.

**Turkey's Hofstede uncertainty-avoidance score is 85** (China is 30), and a
Turkish study finds uncertainty avoidance *negatively* affects online shopping
expenditure. Separately, research on travel "blind boxes" finds they measurably
**increase quality concerns** and raise perceived risk, lowering intention.

You are selling deliberate uncertainty into one of the world's most
uncertainty-averse markets, as a small operator, where Baymard observes that
users "raise security concerns more easily on **newer or lesser-known sites**."

The resolving mechanism is clean: consumers appreciate uncertainty **when their
sense of personal control is high**. So the design job is not to shout
"surprise!" louder — it is to make **control** visible.

From the live teardown of operators who do this well:

- **All three surviving surprise operators ask where you *don't* want to go.**
  Black Tomato's *Get Lost* asks "how lost do you want to be." Sell the
  exclusion control as prominently as the surprise.
- **Publish the reveal schedule** and pre-empt packing and weather anxiety on a
  stated timeline.
- **Make the physical artefact the brand** — Pack Up + Go's sealed envelope,
  the Reveal Postcard. Your vintage-cartographic identity is *perfect* for this
  and you are not using it.
- **Srprs.me's transferable trick**: it cannot show a destination, so it drives
  ~30 interchangeable pastels through a single `--colorBackground` custom
  property — **colour carries the variety that photography normally would.** You
  have a per-country token system already; the same move is available to you.
- **A sector-wide opening:** both live operators link Trustpilot but show **no
  rating and no review count**, and both have testimonial *sections* with no
  testimonial *text*. Showing a real rating with a real count would put you
  ahead of the whole segment.

Two of the five surprise operators the research set out to study — **Waypoint
and Jubel — are dead sites as of 2026-12-09** (a domain-for-sale page and a
GoDaddy stub). Treat the segment's conventions as unsettled, and the opportunity
as real.

### 2.6 Turkish market conventions

- **Taksit is not a detail.** Garanti BBVA 2025 card data: **34.4%** of
  credit-card e-commerce spend is instalment-based, against 19.5% of all card
  shopping. Prontotour's 2025 report (48,312 bookings): **peşin 62.47% / taksit
  37.53%**. Gezinomi mentions taksit **26 times** on one page. If instalments
  are available, they belong on the price, not in a modal.
- **WhatsApp — with a caution.** Meta claims 53% of online Turkish adults have
  purchased via WhatsApp, and Setur ships a `wa.me` link with prefilled text.
  But Turkish anti-fraud guidance lists **WhatsApp-only contact with no landline
  as a scam red flag.** So add WhatsApp *beside* a visible 0850/444 number —
  never instead of one.
- **Category colour convention** is deep navy/near-black plus one hot
  red/coral: Jollytur `#28374f` + `#d8232a`, Tatilsepeti `#003466` + `#e74c3c`,
  Setur `#292a2c` + `#fa5851`. Your terracotta sits in that coral family, so you
  read as category-appropriate while differentiated. Good position — keep it.

  **Flagged as weak evidence:** there is no peer-reviewed or market-research
  source on Turkish colour *meaning* in commerce. Ground palette decisions in
  observed category convention, as above, and treat any claim that a specific
  colour drives Turkish conversion as speculation.

### 2.7 Typography

- **Five families, 15 weight variants** (Caveat, Inter, Libre Baskerville,
  Outfit, Playfair Display) is more than the design uses distinctly. Outfit and
  Inter overlap heavily. Consolidating to three is a free speed win.
- **`--city-size: 9.6px` uppercase with 0.1em tracking** is the hardest
  combination to read at speed. Raise it.
- **Do not change serif-vs-sans for trust reasons.** The research found **no
  robust evidence** that serif or sans conveys trustworthiness or elegance on
  screen, and the widely-quoted "NN/g recommends 16px / 1.5 line-height / 50–75
  characters" specs **do not appear in NN/g's article at all**. The 50–75
  character measure survives as Bringhurst's typographic convention; the 1.5
  line-height floor survives via WCAG 1.4.12.
- **Optional, cost attached:** the cleanest premium/mass-market dividing line in
  the teardown was **licensed foundry type vs Google-library type**. Every luxury
  operator used commercial faces (Mallory, Founders Grotesk, Bradford LL, Argent
  CF); every mass-market and adventure brand used Google faces. A single licensed
  display face would do more for perceived tier than any palette change. This is
  a budget decision, not a code one.

### 2.8 One real bug, found while measuring

`index.html` has **9 bare `.toLowerCase()`** calls, including on route titles and
the nationality search. Demonstrated:

```
"İstanbul".toLowerCase()              -> "i̇stanbul"   (i + U+0307)
"istanbul"                             -> "istanbul"
match? NO
"İstanbul".toLocaleLowerCase("tr")    -> "istanbul"
match? YES
```

Your data contains `İstanbul`, `İpek Yolu`, `İstanbul (SAW)` and route strings
beginning with İ. Lines ~21478–21497 and ~22395–22401 are affected. The fix is
`.toLocaleLowerCase("tr")`.

The CSS side is already safe: `<html lang="tr">` is set, which makes the 35
`text-transform: uppercase` rules locale-aware. (This is exactly the bug the
research found shipping on Gezinomi, whose footer renders its own legal name as
"Beni̇m Hayali̇m".)

---

## 3. What NOT to do

- **Do not switch to a blue palette.** Weak evidence, and wrong temperature for
  a hedonic product.
- **Do not go dark.** "Dark = premium" has no support found; light polarity
  reads reliably faster, the gap widens as text shrinks, and users **cannot
  self-report the difference** — so preference testing will not detect the cost.
  The one solid luxury study (Iseki et al. 2025, N=1,193) favours generous
  **white** space instead.
- **Do not add scarcity countdowns.** Princeton/Chicago (~11K sites) found
  countdown timers on 3.2% of sites and classified many as deceptive; an EU
  sweep found 42 shops with fake timers. **Honest caveat:** the research found
  **no measured trust backlash** — the case against is regulatory and ethical,
  not a measured conversion loss. Note that the CMA opened an investigation into
  **Secret Escapes** in Nov 2026 over resort fees, local taxes and the ATOL fee.
- **Do not add hidden fees**, even though the evidence is genuinely mixed:
  StubHub's randomised field experiment (*Marketing Science* 2021) found
  hidden-fee buyers spent **~21% more**. The UK DMCCA 2024 now mandates total
  price upfront, and the UK government estimates dripped fees cost consumers up
  to **£3.5bn/yr**. Short-term gain, regulatory and trust risk.
- **Do not justify a redesign with scroll-animation engagement claims.** The
  research found **zero controlled studies** isolating parallax or scrollytelling
  on conversion in any commercial context. A controlled N=86 comparison found no
  significant UX difference (parallax rated more "fun" and "professional"), and
  vendor engagement numbers have no published methodology.
- **Do not replace photography with stock on the theory that it tests the same.**
  The famous 35% "real beats stock" figure is one case study retold
  inconsistently, and NN/g's most rigorous recent test (n=77) found **no trust
  penalty** for generic imagery — but Airbnb's *Management Science* study found
  professional photos → **8.98% higher occupancy**, with the effect becoming
  statistically insignificant once 12 measurable image attributes were
  controlled. The mechanism is **image quality**, not provenance.

---

## 4. Suggested order

Ordered by evidence strength × effort, not by visual impact.

| # | Change | Evidence | Effort |
|---|---|---|---|
| 1 | TÜRSAB belge no. + unvan on landing page and all footers | Legal requirement, m.17(3) | Low |
| 2 | CTA contrast 3.13:1 → 5.40:1 via `--terracotta-ink` | WCAG AA, measured | Trivial |
| 3 | `.toLocaleLowerCase("tr")` on the 9 bare calls | Demonstrated bug | Trivial |
| 4 | Defer country close-ups — 4.5 MB off first load | Google/Deloitte +21.6% lead-gen | Low |
| 5 | Phone number beside WhatsApp; taksit on the price | Turkish convention, fraud guidance | Low |
| 6 | Reduce the film stack to grade + tone + light vignette | Tuch/Reinecke, Fogg — reasoned, not proven | Medium |
| 7 | Exclusion control ("nereye gitmek istemezsiniz?") + published reveal schedule | UA=85, control mechanism | Medium |
| 8 | Real Trustpilot rating + count | Sector-wide gap | Medium |
| 9 | Five font families → three; raise `--city-size` | Speed, legibility | Medium |

Items 1–5 are safe, cheap and independently justified. **Do 1–5 first and
measure**, before touching the film stack — if the speed and contrast fixes move
the enquiry rate on their own, you will have a clean baseline to judge item 6
against, instead of changing everything at once and learning nothing.
