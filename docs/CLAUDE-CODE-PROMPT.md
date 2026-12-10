# Prompt A — the safe, evidence-backed stage (paste this first)

```
GEZECEYIK — EVIDENCE-LED FIXES: CONTRAST, SPEED, TURKISH LOCALE, LEGAL DISPLAY

Work in /Users/admin/Desktop/websites/gezeceyik.travel.website/gezeceyik on
index.html. Read docs/DESIGN-PROPOSAL.md first — it has the research and the
measurements behind every item below, so do not re-derive them.

Standing rules for this project:
- One file, no frameworks. No React, no Three.js, no GSAP, no build step.
- Do NOT commit. Do not touch git branches or tags.
- Do NOT change the camera timeline, scroll behaviour, the header, or branding.
- Do NOT redesign anything. Do not change the colour palette's hues, the
  typography, or the layout. This task is corrective only.
- Keep the project's commenting style: explain WHY a change is shaped as it is.

Make these five changes, in this order, verifying each before moving on.

1. BOOKING CTA CONTRAST (WCAG AA failure, measured)
   .btn-reserve.book-button renders --bg-white (#faf4e9) on --accent (#d96a4e)
   = 3.13:1. At 15px/600 weight WCAG counts this as normal text needing 4.5:1,
   so it fails AA. --accent-light (#e9a06d) on cream is 1.87:1.
   Fix: introduce a dedicated action token rather than changing --accent, which
   is also used decoratively. --terracotta-ink (#a8452a) already exists in the
   palette and gives 5.40:1 on --bg-white, same hue family.
   Apply it to the primary CTA and to any other text or icon that currently
   sits on --accent or uses --accent/--accent-light as a foreground colour.
   Then audit every foreground/background pair in :root and report a table of
   contrast ratios, flagging anything below 4.5:1 (or 3:1 for text that is
   genuinely >=24px, or >=18.5px bold).
   Do not change --accent itself where it is a decorative fill.

2. TURKISH LOCALE CASING BUG (demonstrated, user-facing)
   index.html has 9 bare .toLowerCase() calls. Turkish "İ".toLowerCase() yields
   "i" + U+0307 COMBINING DOT ABOVE, which fails to match a user typing a plain
   "i". The data contains "İstanbul", "İpek Yolu", "İstanbul (SAW)" and route
   strings starting with İ.
   Affected sites are around lines 21478, 21479, 21488, 21496, 21497 (route and
   leg title matching) and 22395, 22400, 22401 (the nationality search).
   Fix: use .toLocaleLowerCase("tr") for anything comparing or searching
   human-readable Turkish text.
   Leave line ~15720 alone if it only lowercases the data-lang attribute value
   ("tr"/"en") — that is an ASCII key and locale-invariant is correct there.
   Check each site and say which you changed and which you deliberately did not.
   The CSS side is already safe because <html lang="tr"> makes the 35
   text-transform:uppercase rules locale-aware — do not change those.
   Verify with a short node one-liner that the search now matches
   "istanbul" against "İstanbul".

3. DEFER THE COUNTRY CLOSE-UPS (biggest speed win, no visual change)
   Measured production first load: desktop ~7.2 MB, of which 4.5 MB is
   maps/thailand.jpg + maps/netherlands.jpg + maps/china.jpg, all fetched on the
   homepage BEFORE the visitor picks a country. Mobile is already fine (~1.3 MB;
   the map is correctly skipped under gz-simple/gz-phone).
   Fix: load a country's close-up on intent (hover/focus on its destination
   card) or on selection, not on page load. Keep world-terrain-map.jpg eager —
   it is the homepage.
   Constraint: the transition into a country must NOT get slower or show a
   blank or flashing tile. Prefetch on hover so the common path is already warm,
   and make sure a click without a prior hover still works correctly.
   Measure first load before and after with the same method and report both
   numbers. If the transition regresses visibly, say so and stop rather than
   shipping a worse experience for a smaller payload.

4. TURKISH LEGAL DISPLAY (regulatory)
   Seyahat Acentaları Yönetmeliği m.17(3) requires the Ministry işletme belge
   numarası and the registered unvan on the landing page AND in the footer of
   every other page.
   Check what the site currently shows. If the belge number and unvan are
   missing or appear only once, report exactly what is there and what is
   missing — then ASK ME for the real belge number and unvan before writing
   anything. Do not invent, guess, or use a placeholder number.
   Do not publish kuruluş teminatı amounts: the public version of the
   regulation is stale.

5. CONTACT AND PAYMENT CONVENTIONS (Turkish market)
   a) If a WhatsApp contact exists, make sure a visible landline/0850 number
      sits beside it. Turkish anti-fraud guidance treats WhatsApp-only contact
      with no landline as a scam signal. If there is no phone number anywhere,
      report that and ask me for one — do not invent one.
   b) If instalments (taksit) are offered, surface that on the price itself
      rather than only in a modal. 34.4% of Turkish credit-card e-commerce
      spend is instalment-based. If you cannot tell whether taksit is offered,
      ask me — do not assert it.

VERIFY (do not claim success from a successful parse):
- Run the site and check it in a real browser at 1440x900 and at 390x844.
- Confirm 1 canvas, 0 WebGL contexts, 0 console errors, as before.
- Confirm the homepage, the Netherlands and Thailand transitions, return-to-home,
  scrolling, reload and resize all still behave identically.
- Report the before/after contrast table and the before/after first-load bytes.

Then summarise: what changed, what you deliberately did not change, what you
had to ask about, and anything you could not verify.
```

---

# Prompt B — the visual change (only after A is measured)

Hold this back until Prompt A's fixes have been live long enough to see whether
they move the enquiry rate on their own. Changing everything at once teaches you
nothing about which change worked.

**This one touches territory you previously ruled off-limits (blur / the film
stack), so it asks before acting.**

```
GEZECEYIK — REDUCE THE FILM STACK: KEEP THE AGE, DROP THE DAMAGE

Read docs/DESIGN-PROPOSAL.md section 2.1 first.

The argument: perceived heritage comes from DESATURATION (Zhou et al., JCR
2026, seven studies) — a colour property we keep. Perceived degradation comes
from simulated faults — scanlines, dust, noise, roll, flicker — which signal a
damaged signal rather than an aged one, and which add visual complexity that
first-impression research (Tuch; Reinecke et al., CHI 2013) associates with
lower appeal.

Be aware this is reasoned, NOT proven: the complexity literature is unsettled
(inverted-U vs negative-linear), and no controlled study of vintage palettes and
trust exists. So this is a judgement call, and it is reversible.

The site currently ships 13 full-screen film layers plus 36 backdrop-filter,
61 filter, 26 blur() and 10 mix-blend-mode declarations.

BEFORE CHANGING ANYTHING:
- Capture before screenshots of the homepage, Netherlands at rest and Thailand
  at rest, at 1440x900.
- Measure current paint/frame cost with tools/perf-check.mjs on an idle machine.
- Show me the before screenshots and ask me to confirm the direction.

PROPOSED (confirm with me first):
- KEEP: vf-grade and vf-tone (the colour grading — this is the heritage signal).
- KEEP but reduce: the vignette.
- RETIRE: vf-scan, vf-noise, vf-dust, vf-roll, vf-flicker, vf-phos.
- vf-crt: reduce --vf-curve from 40 substantially, or drop the tube entirely.
  Show me both options as screenshots before picking one.

RULES:
- Do NOT change the palette hues, typography, layout, camera or scroll.
- Do NOT delete the layer code outright on the first pass — gate it behind the
  existing custom properties so it is one value to restore.
- Keep every prefers-reduced-motion rule working.
- Do NOT commit.

AFTER:
- Same screenshots, same perf measurement, same machine, and an SSIM or visual
  diff of before vs after so the change is quantified rather than asserted.
- Report honestly if the perf difference is within noise. Do not invent an
  improvement.
```

---

## Why this order

Items 1–5 are independently justified, cheap, and carry no aesthetic risk — two
are outright bugs and one is a legal requirement. The film-stack change is the
only genuinely contestable item, it is the one that touches your declared
off-limits territory, and it is the one whose supporting evidence the research
explicitly flagged as unsettled. Doing it last, against a measured baseline, is
the only way to learn whether it mattered.
