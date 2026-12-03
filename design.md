# Design system: interface and animation

Communicate · Communication Skills · Segment 1 ("Meeting Someone New").

This document is the full reference for the look and the motion of the lesson, written so the same design can be
rebuilt in another file or project. Sizes were measured in the running pages at 1440 × 900; animation values are
copied from the code.

- Section 1: the fastest way to reuse the design (which files to copy).
- Sections 2–4: tokens, type, layout shell.
- Section 5: every component, with its states.
- Section 6: every screen.
- Section 7: every animation, with copy-ready code.
- Section 8: Listen and repeat (Bolo).
- Section 9: reduced motion, focus, small screens.
- Section 10: a checklist for a new page.

## 1. Reusing it

For an exact match, copy these files and load them in this order:

```html
<link rel="stylesheet" href="css/base.css">
<link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&display=swap" rel="stylesheet">
<script src="lib/gsap.min.js"></script>          <!-- GSAP 3.13 -->
<script src="lib/three.min.js"></script>         <!-- three.js r128, only for the Segments orbit -->
<script src="js/motion.js" defer></script>       <!-- shared arrivals, score rings, confetti -->
<link rel="stylesheet" href="css/kw.css">        <!-- must come after base.css: later rules win -->
```

| File | What it gives you |
|---|---|
| `css/base.css` | Tokens, the black frame, top bar, panel, base cards and buttons |
| `css/kw.css` | Everything else. It is written in layers: a later block overrides an earlier one, so keep the order |
| `js/motion.js` | `Motion.enter`, `Motion.pop`, `Motion.countUp`, `Motion.confetti`, `Motion.ring` |
| `js/kw-core.js` | Shared helpers for stage pages: screen changes, feedback sheet, timer, modal, launch cover |
| `fonts/` | Outfit (variable) and Switzer as local `woff2`. Switzer is under the Fontshare licence and is not in git |
| `css/repeat.css`, `js/repeat.js`, `js/repeat-rules.js` | The Listen and repeat screen |

If you rebuild instead of copying, sections 2–7 hold every value you need.

## 2. Tokens

```css
:root{
  /* surfaces */
  --frame:#000;            /* page background and top bar */
  --bg:#f3f4f6;            /* the light panel */
  --card:#fff;
  --line:#e7e9ee;          /* dividers, thin outlines */
  --soft:#eef0f4;          /* quiet fills: chips, round icon buttons */
  --soft-2:#f7f8fa;        /* dotted board, review rows */
  /* text */
  --text:#16181d;
  --muted:#6a7080;
  --body-2:#3d4250;        /* secondary body text */
  --ink:#1e3a8a;           /* level names in result cards */
  --accent:#3557c5;        /* focus ring, links, "playing" state */
  /* pastels: each one carries a meaning */
  --butter:#fde8b0;        /* arriving, greetings */
  --sky:#d3eefa;           /* leaving, farewells */
  --lilac:#f3d3f6;         /* questions, tips */
  --mint:#c6f1d5;          /* done */
  --tip:#8a4fb0;           /* icon colour on lilac */
  /* feedback */
  --good:#136c3e;  --good-soft:#dcf6e6;
  --fix:#a3610c;   --fix-soft:#fdf2df;      /* "Not quite": amber, never red */
  --bad:#d93636;   --bad-soft:#fdecec; --bad-ink:#b42323;   /* Reading Card tries and the result page only */
  --path:#2fae62;                            /* progress bars, rings, the active segment */
  /* shape */
  --r-xl:28px; --r-lg:22px; --r-md:14px;     /* cards, inner panels, small boxes */
  --shadow:0 1px 2px rgba(16,24,40,.05),0 4px 10px -6px rgba(16,24,40,.08);
  /* type */
  --font:"Outfit","Urbanist","Poppins",Roboto,system-ui,-apple-system,"Segoe UI","Noto Sans",sans-serif;
  --kw-display:"Switzer",var(--font);
  --mono:"Roboto Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  /* layout */
  --gutter:14px;                             /* 28px from 600px wide */
}
```

Other fixed colours: button black `#1d1f25` (hover `#2a2d35`), option outline `#e1e4ea`, greeting accent
`#e2a53a`, farewell accent `#3a8fc4`, lilac accent `#a974dc`, timer digits `#154879`.

Rules for colour:

- Black is the only action colour. Pastels label meaning; they never mark an action.
- Green means done or right. Amber means "not quite". Red appears only in the Reading Card tries and the result table.
- Shadows stay faint. Depth comes from the solid "lip" under buttons (5.2), not from blur.

## 3. Type

| Face | Weight | Used for |
|---|---|---|
| Switzer | 700–800 | Page titles, card titles, questions, level names |
| Outfit | 400–700 | All other text and every button |
| Roboto Mono | 700, slashed zero (`font-feature-settings:"zero" 1`) | Segment and stage numbers |
| Chakra Petch | 700 | Timer digits only |

| Style | Size / line height | Weight | Tracking | Colour |
|---|---|---|---|---|
| Hero title (Key Words start) | 94px / 1 | 800 | −0.045em | text |
| Launch cover title | clamp(40px, 24px + 4.5vw, 80px) / 1.02 | 800 | −0.045em | white |
| Done title, large | 52px / 1.1 | 750 | −0.03em | text |
| Page title, done title | 40px / 1.1 | 750 | −0.025em | text |
| Segments title | 34px / 1.1 | 750 | −0.025em | text |
| Reading title | 28px / 1.15 | 750 | −0.025em | text |
| Card title, level name, sheet title | 22px / 1.15 | 750 | −0.02em | text |
| Question | 19px / 1.5 | 400 (Switzer) | 0 | text |
| Lead paragraph | 22px / 1.5 | 400 | 0 | `#3d4250` |
| Body | 16px / 1.55 | 400 | 0 | text |
| Reading passage | 18.7px / 1.55 at 900px tall; follows window height | 400, glossary words 700 | 0 | text |
| Button | 15–17px | 700 | 0.005em | — |
| Option | 16px (tiles 18px) | 600 | 0 | text |
| Label, crumb | 13–14px | 500–600 | 0 | muted |
| Chip | 12px | 600–700 | 0 | — |
| Stage number in focus | clamp(68px, 42px + 4.4vw, 120px) / 1 | 700 mono | −0.04em | `#1d1f25` |
| Timer | 50px | 700 Chakra Petch | 0 | `#154879` |

No all-caps labels except inside the Listen and repeat screen.

## 4. Layout shell

```
┌──────────────────────────── black frame (#000) ────────────────────────────┐
│ top bar 72px:  [Back]        ( icon  Place name )        [status] [Primary] │
│ ┌──────────── light panel (#f3f4f6), radius 28px, 10px side margin ───────┐ │
│ │  page head: crumb · title · step bar (Key Words only)                   │ │
│ │  work area: max 1240px, padding 6px 8px 12px, gap 14px                  │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

- The body never scrolls. Each `.screen > .work` fills the panel and fits the window on laptops.
- One screen is visible at a time (`<section class="screen" data-screen="…" hidden>`).
- Each screen's Back and primary buttons sit in an `.actionbar` that is drawn over the top bar.
- Only one way forward shows at a time: when a card or sheet has its own button, the top-bar one is hidden.
- Cards are 14–16px apart. Card padding is 16–22px.

## 5. Components

### 5.1 Top bar

| Part | Look |
|---|---|
| Bar | 72px high, `#000`, padding 0 28px |
| Place pill (centre) | 40px high, radius 99px, `rgba(255,255,255,.08)` (hover `.14`), white 15px 700, 20px icon. Links one level up |
| Back | 44px high, transparent, 1.5px inside ring `rgba(255,255,255,.24)`, white 15px 700; hover adds `rgba(255,255,255,.08)`. Arrow only on phones |
| Status pill | 14px 600 `#c9ccd3` on `rgba(255,255,255,.08)`, padding 6px 14px; the number is white 800 |
| Primary | 44px high, white, text `#16181d`, lip `0 3px 0 #a9aeb8`; hover `#eef0f4` |
| Primary, locked | `rgba(255,255,255,.06)`, text `rgba(255,255,255,.42)`, inside ring `rgba(255,255,255,.12)` |

### 5.2 Buttons

All buttons are pills that stand on a solid lip and sink onto it when pressed.

```css
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:11px 20px;border:0;border-radius:99px;
  font-weight:700;letter-spacing:.005em;cursor:pointer;--kw-lift:4px;box-shadow:0 var(--kw-lift) 0 var(--kw-edge,#000);
  transition:transform .08s ease,box-shadow .08s ease,background-color .15s ease,border-color .15s ease,color .15s ease}
.btn:active:not(:disabled){transform:translateY(var(--kw-lift));box-shadow:0 0 0 var(--kw-edge,#000)}
.btn.primary{background:#1d1f25;color:#fff;--kw-edge:#000}
.btn.primary:hover:not(:disabled){background:#2a2d35}
.btn.secondary{background:#e9ebef;color:#16181d;--kw-edge:#c9cdd5}
.btn.go{background:#136c3e;color:#fff;--kw-edge:#0b4126}          /* on an amber sheet: #a3610c, lip #6e4108 */
.btn:disabled{background:#e3e6eb;color:#9aa0ab;--kw-edge:#cfd3da}
.btn.wide{width:100%;min-height:54px;font-size:17px}
```

| Button | Look |
|---|---|
| Start (hero) | 87px high pill, `#1d1f25`, lip `0 6px 0 #000`, padding 12px 42px 12px 12px; a 63px white disc with a black play icon on the left; a white ring pulses out of the disc |
| Round icon button (speaker) | 50px circle, `#eef0f4`, lip `0 3px 0 #d5d9e0` |
| Play (Quick Check) | 72px circle, `#1d1f25`, lip `0 5px 0 #000`; while playing `#3557c5`, lip `#2c48a8` |
| Mic pill | 44px high, `#1d1f25`, lip `0 4px 0 #000` |
| Text link | 17px 600 `#3557c5`, no background |

### 5.3 Cards

| Card | Look |
|---|---|
| Card | white, radius 28px, padding 18px 22px, `--shadow` |
| Question card | white, radius 28px, padding 16px 18px, gap 12px. Head row: a 32px round lilac icon (`#8a4fb0` on `#f3d3f6`), a 14px 650 label, a 13px 600 muted counter on the right |
| Instruction bar | white, radius 22px, padding 12px 16px, one line of text with a round speaker button |
| Stat tile | radius 20px, padding 12px 6px; sky, mint, or a 2px dashed `#d3d7df` outline |
| Review row | `#f7f8fa`, radius 16px, padding 9px 12px, a 32px round mark on the left |

### 5.4 Picture cards (words)

A tall card: picture on top, text panel below, a sound button in the top-right corner.

| Part | Look |
|---|---|
| Card | radius 28px, shadow `0 1px 2px rgba(16,24,40,.06), 0 8px 16px -12px rgba(16,24,40,.18)`. About 397 × 500 in a row of three |
| Tone (background behind the picture) | peach `linear-gradient(#fbd3b2,#fdeadb)`, sky `linear-gradient(#a9dcf8,#6fb0e4)`, lilac `linear-gradient(#dec6f5,#f0e5fb)` |
| Picture | fills the top 76% of the card, `object-fit:cover` |
| Sound button | 46px circle, `rgba(255,255,255,.88)`, icon `#1d2433`, top right |
| Heard tick | 36px mint circle, `#136c3e` tick, 3px white ring, top left |
| Text panel | white, black text, padding 18px, gap 10px: phrase 20.7px 700; a time pill (12px 700, padding 4px 11px); one line of use (14px); two chips (12px 600, padding 4px 10px) |
| Last tapped | ring `0 0 0 4px #fff, 0 0 0 7px <tone accent>` (lilac `#a974dc`, butter `#e2a53a`, sky `#3a8fc4`) |
| Blank (Greetings) | a white cover over the whole card, filled from 26% down with liquid (`linear-gradient(#ffc79a,#f28f4e 80%)` for peach; use the tone's own colours for others), two wave lines on top, and a white "Tap to reveal" pill at 60% height |

On the Key Words start screen the same card is used with white text over the picture (a blurred band behind the
text), radius 30px, pinned on a dotted board (`#f7f8fa` with `radial-gradient(circle,#d7dbe3 1.3px,transparent 1.7px)`).

### 5.5 Answer options

```css
.opt,.choice{background:#fff;border:2px solid #e1e4ea;border-radius:16px;padding:9px 14px;font-weight:600;
  box-shadow:0 4px 0 #e1e4ea;transition:transform .08s ease,box-shadow .08s ease,background-color .08s ease,border-color .08s ease}
.choice.chip{border-radius:99px}                 /* short words */
.choice.tile{padding:14px 8px;font-size:18px}    /* picture or word tiles */
```

| State | Text | Fill | Border | Lip |
|---|---|---|---|---|
| Rest | `#16181d` | `#fff` | 2px solid `#e1e4ea` | `#e1e4ea` |
| Hover | — | — | `#c4c9d4` | `#c4c9d4` |
| Wrong (Key Words, Quick Check) | `#a3610c` | `#fdf2df` | solid `#a3610c` | `#a3610c` |
| Wrong (Reading Card) | `#b42323` | `#fdecec` | solid `#d93636` | `#d93636` |
| The right answer, shown after a miss | `#136c3e` | `#f2fbf5` | dashed `#136c3e` | `#bfe5cc` |
| Right | `#136c3e` | `#dcf6e6` | solid `#136c3e` | `#136c3e` |

### 5.6 Feedback

| Kind | Look |
|---|---|
| Bottom sheet (Key Words, Quick Check) | full width, radius 28px 28px 0 0, padding 18px 28px, fill `#fdf2df` (amber) or `#dcf6e6` (green), shadow `0 -1px 0 #f1cf9a, 0 -18px 40px -20px rgba(16,24,40,.4)`. Inside, max 1100px: a 58px white badge (lip `0 4px 0 #f1cf9a`), a Switzer 22px 750 title in the tone colour, one line of text, a 52px button in the tone colour |
| Inline box (Scenario Sprint) | radius 16px, padding 10px 12px, `#fdf2df` with a 2px inside ring `#f1cf9a`, a 34px round icon |
| Reading Card feedback | inside the question card: radius 16px, padding 14px 16px, `#fdecec` with a 34px red icon, or green for right |
| Try dots (Reading Card) | three small dots in the card head; a used try becomes a 20px red circle with a white cross |
| Hint highlight (Reading Card) | paragraph: `#fff4d8` with a 6px ring of the same colour, radius 10px. Exact line: `<mark>` in the same yellow, radius 4px |

### 5.7 Progress

| Part | Look |
|---|---|
| Step bar (Key Words) | 28px circles with 13px 600 numbers and 14px 600 labels. Current: black circle, white number. Done: mint circle joined by solid green lines. Later: grey, dashed lines |
| Question dots | 10px dots `#d3d7df`; done black; current a 30px black pill (`transition:width .25s ease`) |
| First-try pips | 22px circles `#e3e6eb`; filled green with a tick when earned |
| Thin bar | 6px high, `#e1e4ea`, fill `#2fae62`, `transition:width .9s ease` |
| Score ring | SVG ring, 96–118px, green stroke on a grey track, the number in the middle |
| Skill bar | 10px high, `#eef0f4`, fill green from 80%, amber from 60%, red below |
| Timer | a sign hanging on a rod at the top right: Chakra Petch 50px 700 `#154879`; red when time is low |

### 5.8 Small parts

| Part | Look |
|---|---|
| Soft chip | 13px 600 muted on `#eef0f4`, radius 99px, padding 4px 12px |
| Source tag | 12px 700, radius 99px, padding 2px 9px, a pastel with its ink (lilac `#8a4fb0`, mint `#136c3e`) |
| Glossary popup | max 320px, white, radius 18px, padding 14px 14px 16px 16px, shadow `0 6px 16px -10px rgba(16,24,40,.25), 0 0 0 1px #e7e9ee`, a small arrow to the word. Word in Switzer 20px 750, a type chip, a 36px black speaker button, a 36px grey close button, meaning 16px `#3d4250` |
| Dialog | dimmed backdrop, white card radius 28px, shadow `0 12px 30px -18px rgba(16,24,40,.35)` |
| Word Match card | 176px square, radius 22px. Back: `#16181d` with faint diagonal stripes. Front: white with a 3px inside ring (`#e2a53a` greeting, `#3a8fc4` farewell), a picture or a Switzer 18px 700 phrase |
| Focus ring | `outline:3px solid #3557c5; outline-offset:2px` on everything |

## 6. Screens

### 6.1 Segments (first screen)

Small title block ("Communication Skills", then "Choose your segment" in Switzer 34px), a three.js scene, one hint line.

- Scene: five thin grey orbits seen at an angle, ten planets (one per segment), each with a Roboto Mono 15px 700 number button placed over it every frame.
- Segment 1: black planet, thin green ring, small green moon, soft green glow. Its orbit line is slightly darker.
- Segments 2–10: pale butter, sky, lilac and mint planets with grey numbers. Chosen: larger, fuller colour, centre says "Coming soon".
- Centre: a round area 27% of the scene wide: small label, "Meeting Someone New" (Switzer 26px 750), stage count, a black Start pill.
- Auto start: on first load the Start pill fills with green over 5s and the hint counts down; then Segment 1 opens. A tap elsewhere, Escape, or choosing a planet cancels it.

Scene settings (three.js):

| Setting | Value |
|---|---|
| Camera | perspective, fov 37, position (0, 20.6, 12.3), up (0, 0, −1), looks at (0, 0, 0.5) |
| Light | ambient white 0.93 + directional white 0.12 at (−5, 10, −5) |
| Orbit radii | 3.9, 4.85, 5.8, 6.75, 7.7; line `#cfd3da` (Segment 1's: `#9aa0ab`) |
| Planets `[orbit, size]` | [2,.92] [0,.64] [3,.8] [1,.58] [4,.82] [0,.56] [3,.64] [1,.72] [4,.6] [2,.66] |
| Planet angle | `i*2.4 + .6 + rot*(1.25 − orbit*.14)` (inner orbits move faster) |
| Colours | open `#1d1f25`; pale `#fcf1d2 #e2f2fb #f7e4f9 #dcf5e5`; chosen `#fde8b0 #d3eefa #f3d3f6 #c6f1d5` |
| Segment 1 extras | torus radius 1.42, tube .05, `#2fae62`; moon radius .15 circling at 1.1 rad/s |
| Trails | 22 points behind each planet over .62 rad, fading from `#2fae62` (open) or `#9aa0ab` to the page colour |
| Stars | 240 points, `#b3b8c2`, size .1, opacity .75, 3–10 units below the orbits |

### 6.2 Learning path (dial)

- Top left: crumb, "Your learning path" (Switzer, clamp 24–32px), a 140 × 6px progress bar with "1 of 3 done".
- A large thin arc (`#cfd3da`, 1.5px) with its centre off the left edge. Radius = 62% of the height (300–560px); its right edge sits at 30% of the width.
- Stops along the arc, 21° apart (25° on phones): stage numbers 04–08 and a finish stop.
- The stop in focus is a big mono number just right of the arc. Others shrink to 34% and fade.
- Beside the number: label ("Up next · Stage 4"), name (20–24px 700), description (17–19px `#8a909c`), contents line, Start / Continue / Practise again.
- Dots on the arc: next = 16px black with a soft halo and a pulsing green ring; done = 20px green with a tick; locked and coming soon = white with a 2px grey ring; finish = gold ring `#e2a53a`.
- Bottom right: the Listen and repeat entry card (section 8).

### 6.3 Key Words start

A wide white card. Left: crumb, "Key Words" at 94px, a 22px lead line with a speaker button, the hero Start
button. Right: two picture cards pinned on a dotted board. Bottom: the five parts as 43px numbered circles above a
1px line.

### 6.4 Greetings and Farewells

Page head with the step bar, an instruction bar, then three picture cards across the full width (5.4).
Greetings cards start blank and are revealed by tapping. The top bar shows "1 of 3 heard" and Continue (locked
until all three are heard).

### 6.5 Arrive or leave, Word Match, Scenario Sprint

- Arrive or leave: a scene on the left (radius 22px, 6px butter border that changes to sky when the person leaves), a question card on the right with stacked options. Speech bubbles pop over the people. After both questions: two smaller scenes with the two phrases and a tip.
- Word Match: a 4 × 3 board of 176px cards, 14px apart; the timer at the top right; a Words / Sounds switch in the instruction bar.
- Scenario Sprint: a scene on the left, a question card on the right with four options in a 2 × 2 grid and a mic pill under them; five pips show the first-try score.

### 6.6 Key Words result

A score card (96px ring, level name in Switzer 22px `#1e3a8a`, one line), three stat tiles, a "What went well" or
"What to practise" card, then two cards of tappable phrase rows (butter rows with lip `#e2a53a`, sky rows).

### 6.7 Reading Card

- Reading: one instruction bar, then a white card (padding 22px 37px) with the title, a Listen button, the passage in two columns (43px apart) and a small source line. No scrolling on laptops: the text size follows the window height.
- Any word can be tapped to hear it. Bold words also open the glossary popup.
- Questions: passage on the left (62% of the width), question card on the right. Three tries, shown as dots.
- Done: a centred card (max 900px): "Reading done", the first-try score, the three answers with where they are in the text, a wide Continue.

### 6.8 Quick Check

One centred question card (max 900px) at a time. Above it: question dots and a "Not graded" chip. Formats: a
72px play button with three picture tiles, three word tiles, two blanks with draggable chips, or a scene with
three choices. The closing screen shows a character waving, "Great start!" at 52px and Continue.

### 6.9 Segment result

Two columns. Left (400px): score card (118px ring, a level chip, "You got X out of Y right first time!", two
tiles) and a Skills card with five bars. Right: "What to practise", a table of every item missed on the first try:
number, question with a source tag, the wrong answer in red 700, the right answer with a tip. Retake is in the top
bar and asks before clearing progress.

## 7. Animation

### 7.1 Rules

- GSAP for everything that responds to the learner; CSS keyframes only for small endless loops.
- Arrivals ease out (`power3.out`), departures ease in (`power1.in` / `power2.in`), small pops overshoot (`back.out`), settling uses `elastic.out(1,.4)`.
- Arrivals are staggered 0.06–0.1s. Nothing takes longer than about 2s.
- Always `clearProps` after an entrance so layout is not left with inline transforms.
- Motion answers an action or marks a change of place. Nothing decorative loops except the orbit, the liquid waves and two pulses.

| Ease | Used for |
|---|---|
| `power3.out` | content arriving, screens arriving, score rings |
| `power3.inOut` | the dial turning, the 3D screen leaving, the launch cover lifting |
| `power1.in`, `power2.in` | things leaving |
| `back.out(1.1–1.8)` | sheets, dialogs, cards dealt in |
| `back.out(2–3)` | badges, ticks, small buttons popping |
| `elastic.out(1,.4)` | a button that has just been unlocked |
| `sine.inOut` | repeating swings and pulses |

### 7.2 Building blocks

```js
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (RM) gsap.globalTimeline.timeScale(5);                // anything left runs five times faster

// content arrives: rise 22px and fade in, one block after another
const enter = (els, o = {}) => gsap.from(els, { y: 22, opacity: 0, duration: .55, ease: 'power3.out', stagger: .06, clearProps: 'transform,opacity', ...o });
// a number or tick pops
const pop = (el, scale = 1.18) => gsap.fromTo(el, { scale: 1 }, { scale, duration: .16, ease: 'power2.out', yoyo: true, repeat: 1, clearProps: 'transform' });
// a wrong answer shakes
const shake = (els, amp = 7) => gsap.to(els, { keyframes: { x: [0, -amp, amp, -amp * .7, amp * .7, -amp * .3, 0] }, duration: .45, ease: 'none' });
// a number counts up
const countUp = (el, to, d = .9) => { const o = { v: 0 }; gsap.to(o, { v: to, duration: d, ease: 'power2.out', onUpdate: () => el.textContent = Math.round(o.v) }); };
```

Confetti: 46 pieces from the centre of an element. Colours `#c6f1d5 #f3d3f6 #fde8b0 #d3eefa #fbd0e3 #2fae62 #16181d`;
pieces 6–12px, 35% round. Each flies 70–220px in a random direction (0.65s, `power3.out`, spinning up to 270°),
then falls 160–280px and fades (0.9s, `power1.in`).

### 7.3 Screen changes

**Ordinary change** (total about 0.7s):

```js
gsap.to(from, { autoAlpha: 0, duration: .15, ease: 'power1.in', onComplete() {
  from.hidden = true; to.hidden = false;
  gsap.fromTo('#page-title', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'power3.out' });
  gsap.fromTo(to.querySelectorAll(':scope > .work > *'), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: 'power3.out', stagger: .06 });
  gsap.fromTo(to.querySelector(':scope > .actionbar'), { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: .4, ease: 'power3.out' });
}});
```

**3D change** between sibling parts (Greetings, Farewells, Arrive or leave, Word Match, Scenario Sprint). The old
screen is pinned in place (`position:absolute`), the new one comes in underneath. `dir` is 1 forwards, −1 back.
Total about 1.1s.

```js
gsap.set(newWork, { xPercent: dir * 22, rotationY: -dir * 18, scale: .86, autoAlpha: 0, transformPerspective: 1400, transformOrigin: dir > 0 ? '100% 50%' : '0% 50%' });
gsap.timeline()
  .to(oldBar,  { autoAlpha: 0, duration: .18, ease: 'power1.out' }, 0)
  .to(oldWork, { xPercent: -dir * 20, rotationY: dir * 18, scale: .84, autoAlpha: 0, transformPerspective: 1400, transformOrigin: dir > 0 ? '0% 50%' : '100% 50%', duration: .62, ease: 'power3.inOut' }, 0)
  .to(newWork, { xPercent: 0, rotationY: 0, scale: 1, autoAlpha: 1, duration: .85, ease: 'power3.out' }, .26)
  .fromTo('#page-title', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out' }, .3)
  .to(newBar,  { y: 0, autoAlpha: 1, duration: .45, ease: 'power3.out' }, .6);      // it starts at y:-14, hidden
```

**Launch cover** (Start, Continue, opening a stage or a segment). A fixed black layer (`z-index:70`) holding a
kicker (15px 600 `#a3a7b1`), a title, and progress dots (8px `#3a3d45`; done mint; current white, 28px wide).
Total about 1.8s.

| Time | What happens |
|---|---|
| 0 | the button dips to 96% and back (0.1s each way) |
| 0.08 | the black grows as a circle from the button's centre to past the far corner: `clip-path: circle()`, 0.55s, `power3.in` |
| 0.45 | kicker, title and dots rise 26px and fade in, 0.45s, stagger 0.07, `power3.out` |
| 0.64 | the screen changes underneath |
| 0.75 | the current dot widens from 28px to 40px, 0.35s, `power2.out` |
| 1.12 | the text rises 28px and fades out, 0.3s, stagger 0.04, `power2.in` |
| 1.18 | the black lifts into the top bar: `clip-path: inset(0 0 <window height − top bar>px 0)`, 0.6s, `power3.inOut` |

When the target is another page, the cover stays up, the kicker, title and dots are passed in `sessionStorage`, and
the new page plays only the last two steps (at 0.35s and 0.42s).

### 7.4 Segments

| Moment | Motion |
|---|---|
| Arrive | title block rises 12px (0.5s, stagger 0.06); the scene scales from 90% and fades in (0.6s, `power3.out`); planets swing round from `rot −2.4` (1.8s, `power3.out`) |
| Idle | `rot += dt × 0.05`; moon circles; stars turn at 0.012 rad/s; the camera leans up to 1.5 units towards the pointer (eased by `dt × 3`); Segment 1's glow breathes (CSS, 2.6s, `ease-in-out`, endless) |
| Hover | planet grows to 110%, eased by `dt × 10` |
| Locked planet chosen | grows to 122%, fuller colour, the orbits get a push: `rot + .35`, 0.6s, `back.out(2.5)`; centre text rises 8px and fades in (0.3s, stagger 0.04) |
| Auto start | the Start pill's green fill runs 0 → 100% over 5s, `ease:'none'` |
| Open Segment 1 | centre text fades up 8px (0.18s) → the centre scales to 106% (0.45s, `back.out(2.4)`) while a Roboto Mono 90px "01" pops from 40% (0.45s, `back.out(2.2)`) and the planets sweep `rot + 4.2` (0.9s, `power2.inOut`) → 0.4s later the launch cover plays from the centre |

```css
@keyframes kwGlowSoft{0%,100%{box-shadow:0 0 14px 3px rgba(47,174,98,.22)}50%{box-shadow:0 0 22px 6px rgba(47,174,98,.34)}}
```

Keep `isolation:isolate; z-index:0` on the scene's box so the planet numbers stay under the launch cover.

### 7.5 Learning path

The dial is driven by one number `p` (which stop is in focus; fractional while turning):

```js
nodes.style.transform = `rotate(${-p * step}deg)`;                    // step: 21, or 25 on phones
stops.forEach((li, i) => {
  const d = Math.abs(i - p), k = Math.min(1, d);
  li.style.transform = `rotate(${i * step}deg)`;
  num.style.transform = `translateY(-50%) scale(${1 - (1 - small) * k})`;   // small: .34, or .42 on phones
  num.style.opacity = d <= 1 ? 1 - .7 * d : Math.max(.07, .3 - (d - 1) * .08);
});
```

| Moment | Motion |
|---|---|
| Arrive | the arc draws in (`stroke-dashoffset` 1 → 0 with `pathLength="1"`, 1.2s, `power2.out`); the title block rises 12px (0.5s, stagger 0.06) |
| Turn to a stop | tween `p`, duration `0.9 × clamp(distance × 0.6, 1, 2)` s, `power3.inOut`. The details fade out left (x −14, 0.22s, `power1.in`), are replaced at the halfway point, and fade in from the right (x 18 → 0, 0.5s, `power3.out`) |
| Next stage | a green ring pulses out of its dot (CSS `kwRing`, 2.2s, `ease-out`, endless) |
| A stage was just finished | it is shown in focus in green; its dot springs from 20% (0.8s, `elastic.out(1,.45)`, delay 0.15); confetti; a "complete" note; after 1.5s the dial turns to the next stage over 1.15s |
| Progress bar | `transition: width .9s ease` |

```css
@keyframes kwRing{0%{transform:scale(.9);opacity:1}70%,100%{transform:scale(1.14);opacity:0}}
```

### 7.6 Key Words start

- The left column rises 18px, one line after another (0.55s, stagger 0.07, `power3.out`).
- The white play disc pops from 40% (0.6s, `back.out(2.4)`, at 0.45s). The five parts rise 10px (0.4s, stagger 0.06, at 0.5s).
- A ring pulses out of the play disc: scale 1 → 1.7, opacity 0.55 → 0, 1.1s, `power2.out`, repeating every 3.5s, first after 1.6s.

### 7.7 Picture cards

| Moment | Motion |
|---|---|
| Dealt in | each card rises 36px from a ±5° tilt and fades in: 0.55s, `back.out(1.5)`, stagger 0.1, delay 0.08 |
| Blank card, waiting | two wave lines slide sideways for ever (`kwWave`, front 3.2s, back 5s reversed, linear); the "Tap to reveal" pill bobs 5px (`kwNudge`, 2.4s) |
| Reveal (tap a blank card) | see the timeline below; total about 1.6s |
| Tap a revealed card | the card lifts 7px and returns (0.16s each way, `power2.out`); the picture settles from 108% (0.6s, `power2.out`); the speaker pulses to 115% six times (0.16s each, `sine.inOut`) while the phrase plays |
| Heard for the first time | the tick pops from 0 (0.45s, `back.out(3)`); the count in the top bar pops from 150% (0.35s) |
| All heard | Continue unlocks with a spring: 92% → 100%, 0.6s, `elastic.out(1,.4)` |
| Hover | the card lifts 4px (0.25s, `cubic-bezier(.2,.8,.2,1)`); the picture grows to 104% (0.6s); the speaker to 108% |

```js
// Liquid reveal. cover = the white layer, body = the liquid, img = the picture, info = the text panel
gsap.set(info, { autoAlpha: 0, y: 36 }); gsap.set(sound, { scale: 0 });
gsap.timeline({ onComplete: () => cover.remove() })
  .to(hint,  { autoAlpha: 0, scale: .8, duration: .18 }, 0)
  .to(body,  { y: -14, duration: .2, ease: 'power1.out' }, 0)                          // the liquid lifts a little
  .to(cover, { backgroundColor: 'rgba(255,255,255,0)', duration: .35, ease: 'power1.out' }, .12)
  .to(body,  { y: () => cover.clientHeight + 40, duration: 1, ease: 'power2.in' }, .2)  // then drains away
  .fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.3, ease: 'power2.out' }, .2)
  .to(info,  { autoAlpha: 1, y: 0, duration: .55, ease: 'back.out(1.6)' }, 1.0)
  .fromTo(info.children, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .4, stagger: .07, ease: 'power2.out' }, 1.1)
  .to(sound, { scale: 1, duration: .45, ease: 'back.out(2.6)' }, 1.2);
```

```css
.wc-liquid{position:absolute;inset:0;z-index:5;overflow:hidden;border-radius:inherit;background:#fff}
.wl-body{position:absolute;left:0;right:0;top:26%;height:calc(74% + 60px)}
.wl-wave{position:absolute;left:0;width:200%;height:26px;animation:kwWave 3.2s linear infinite}
.wl-wave.back{top:-30px;animation-duration:5s;animation-direction:reverse}   /* a lighter tint */
.wl-wave.front{top:-22px}
.wl-fill{position:absolute;left:0;right:0;top:2px;bottom:0;background:linear-gradient(180deg,#ffc79a,#f28f4e 80%)}
@keyframes kwWave{to{transform:translateX(-50%)}}
@keyframes kwNudge{0%,100%{transform:translate(-50%,-50%)}50%{transform:translate(-50%,calc(-50% - 5px))}}
/* wave shape, viewBox 0 0 200 20, preserveAspectRatio none:
   M0 10Q12.5 0 25 10T50 10T75 10T100 10T125 10T150 10T175 10T200 10V20H0Z */
```

### 7.8 Questions and feedback

| Moment | Motion |
|---|---|
| Options appear | rise 12px and fade in, 0.35s, stagger 0.07, `back.out(2)` |
| Next question (Sprint) | the pair slides out left 30px (0.2s, `power2.in`), the new one slides in from the right 30px (0.32s, `power3.out`) |
| Next question (stage pages) | the card slides in from the right 36px, 0.35s, `power3.out` |
| Pick an option | a quick pulse: 106% and back, 0.15s each way |
| Wrong | the option shakes (7px, 0.45s); a short buzz on phones; an error tone |
| Right | a chime; confetti from the option; the pip scales from 60% (0.35s, `power3.out`) |
| Bottom sheet | slides up from 100% (0.45s, `back.out(1.1)`); the badge spins in from 0 and −40° (0.55s, `back.out(2.6)`, delay 0.18); the button settles from 92% (0.5s, `back.out(2)`) |
| Inline feedback box | drops 6px and fades in (0.32s, `back.out(2)`); its icon spins in from −30° (right) or −90° (not quite), 0.5s, `back.out(2.5)` |
| Reading Card feedback | rises 8px and fades in, 0.3s, `power2.out`; the used try dot pops from 30% (0.4s, `back.out(3)`) |
| Reading hints | the paragraph, then the exact line, flash `rgba(253,232,176,1)` with an 8px ring and fade over 2.4s (`power1.in`, delay 0.35); a soft highlight stays |
| Tapped word | background `rgba(253,232,176,1)` → transparent over 1s, `power1.in`, while the word is spoken |
| Glossary popup | drops 6px and fades in, 0.2s, `power2.out` |
| Dialog | backdrop fades in 0.2s; the card scales from 85% and rises 24px, 0.45s, `back.out(1.8)`; closes with a 0.18s fade |
| Hover | option rows nudge 3px sideways; chips and tiles lift 2px; round buttons lift 1px |

### 7.9 Word Match and the timer

| Moment | Motion |
|---|---|
| Board dealt | cards scale from 70% and fade in, 0.4s, `back.out(1.8)`, 0.035s apart in random order |
| Flip | `rotationY` 0 ↔ 180 on the inner layer: 0.5s up, 0.42s down, `power2.inOut`; the card hops 5px (0.22s each way) |
| Match | both cards pulse to 108% (0.18s each way); their ticks pop in (0.45s, `back.out(3)`, delay 0.15); the tally springs from 114% (0.55s, `elastic.out(1,.4)`) |
| Board complete | every card hops 10px in a wave (0.2s each way, stagger 0.05, delay 0.5); Continue springs in (0.6s, `elastic.out(1,.4)`, delay 0.9) |
| Hover, face down | lifts 3px and tips −1° |
| Timer arrives | the sign drops 40px and fades in (0.45s, `back.out(1.6)`), then swings: rotation 0 → 10° → −7° → 4° → −1.5° → 0 over 1.4s from its top (`sine.inOut` per step) |
| Last 10 seconds | each second the digits pulse from 112% (0.35s, `power2.out`) and turn red (`transition: color .3s`) |

### 7.10 Scenes (Arrive or leave, Sprint)

- A person walks in over 1.6–2.2s (`power1.inOut`) with swinging legs (±20°) and arms (±16°) and a 3px bob, all `sine.inOut`.
- Speech bubbles pop from the speaker's mouth: scale 40% → 100%, 0.45s, `back.out(2.4)`, origin at the bubble's tail.
- Direction arrows drift 5–6px back and forth, 0.6s, `sine.inOut`, endless.
- Turning round: `scaleX` 1 → 0 (0.16s, `power2.in`), then 0 → 1 (0.18s, `power2.out`).
- The scene's border colour changes from butter to sky over 0.45s when the person leaves.

### 7.11 Results

| Moment | Motion |
|---|---|
| Score ring | the stroke fills from empty and the number counts up: 1.1s, `power3.out`, delay 0.15; the ring itself arrives from 60%, −20°, 0.6s, `back.out(1.8)`; confetti 0.65s later when the score is 80% or more |
| Result cards | rise 22px, 0.55s, stagger 0.09, `power3.out` |
| Skill bars | grow from 0 to their width: 1s, `power3.out`, starting at 0.45s, 0.08s apart |
| Level chip | pops from 60%, 0.5s, `back.out(2.4)`, delay 0.6 |
| "Done" titles | pop from 60–70%, 0.55–0.6s, `back.out(2.2)`, delay 0.25 |
| Closing character | the arm waves: 0 → −14° → 8° → −10° → 4° → 0 over 1.6s, delay 0.6 |

## 8. Listen and repeat

A speaking drill that opens over the page from an entry card.

- Entry card: white, radius 20px, 1.5px `#e7e9ee` border, `--shadow`; a 52px peach tile (`#ffe6db`) with the character's face; a small coral tag "Quick practice" (`#c2491d`, 11.5px 700), a Switzer 18px 700 title, a 13.5px muted line; an arrow that moves 3px on hover. On the learning path it sits at the bottom right, 360px wide.
- Screen: full-window, `#f3f4f6`. Top: a close button, eight 12px progress pills (done green `#16a34a`, skipped `#f5b4ae`, current with a 3px green inside ring), a mono count.
- Stage: "Listen, then say it back" (Switzer 26px 700), the character Bolo (coral `#ff7a4d`, 150–230px), a white speech bubble (radius 28px) with a small label, the text (26–56px), and two chips: "Hear it again", "Slower".
- Dock: an 88px black round mic (lip `0 6px 0 #000`; red `#e2262d` while listening, with a ring that pulses out 26px every 1.3s), a label and a Space key hint, a skip link.
- Word colours: spoken now `#b93e16` on `#ffe6db`; heard or right `#16a34a`; wrong `#d92d20` with an underline; missed struck through; small slips amber `#b54708`.
- Result bar: slides up from the bottom (0.32s, `cubic-bezier(.2,.8,.2,1)`); green `#dcfce7` or red `#fef3f2`; a 56px white icon, a Switzer 22px title, one line, a tip, two buttons.
- Free talk (the screen opens in this mode): the title is "Talk to Bolo" and the top bar shows "N said" in place of the progress pills. The learner says any sentence; the words pop into the bubble as they are heard (23–32px). Bolo says it back, then the mistakes are underlined in red `#d92d20` and a green box (`#dcfce7`, radius 14px, padding 12px 16px, a 13px "Say it like this" label) shows the corrected sentence with the changed words bold and underlined. Bolo says the corrected sentence. Buttons: "Say it the right way" (a say-it-back round on the corrected sentence) and "Say something new". A link under the mic switches between free talk and the practice rounds.
- Two kinds of round. "Say it back": Bolo says a phrase and the learner repeats it. "Make a sentence": the title becomes "Make the sentence, then say it"; the bubble shows a situation line (17px 500, `#4a5060`), one blank per word (a 3px `#c9cdd5` underline, as wide as the word), and loose word chips (42px high, radius 14px, 1.5px `#e7e9ee` border, lip `0 3px 0 #c9cdd5`, 18px 600). A chip may be a wrong word. Tapping a chip says the word.
- While the learner speaks, each right word fills its blank and its chip fades to 38% and sits down 3px. After a wrong try, the right words stay green and the others stay blank with a red underline. The full sentence shows only when it is right or after three tries; then Bolo says it.
- Say-back step: after every try Bolo says the learner's words back before the result bar comes up. On a computer it plays their own recording at 1.4× speed with the pitch raised; on a phone, or with no recording, the browser voice says their words at pitch 1.9, rate 1.12. Mic label: "Bolo is saying it back…".

| Motion | Value |
|---|---|
| Screen opens | fades in from 98.5% scale, 0.35s; Bolo hops in from the left with a tilt, 0.7s, `cubic-bezier(.3,1.3,.5,1)` |
| New item | the bubble pops from the left: 0.45s, `cubic-bezier(.3,1.4,.5,1)`, delay 0.12 |
| Bolo idle | bobs 5px (3s loop), blinks every 4.6s |
| Bolo talking | mouth opens and closes every 0.32s; faster bob (1.1s) |
| Bolo listening | leans 3–6°, hand to ear, two sound waves fade in and out (1s) |
| Bolo happy | jumps 26px twice (0.7s each), arms up |
| Bolo "not yet" | a head tilt to −8° settling at −4°, 0.5s |
| Bolo hears a right word | a nod: dips 8px with a squash to 104% × 95%, 0.42s, and a smile |
| Bolo hears a word that does not fit | tilts from 4° to −5° and back, 0.48s; pupils look up and left |
| Bolo says it back | mouth every 0.15s, happy eyes, arms out 75°, wiggles −5° to 5° with a 6px lift (0.42s, alternating) |
| A blank fills | the word rises 10px from 80% scale, 0.34s, `cubic-bezier(.3,1.5,.5,1)` |
| Mic ready | nudges up 5px twice (1.8s each) |

## 9. Reduced motion, focus, small screens

- With `prefers-reduced-motion: reduce`: screen changes, the launch cover, the 3D change, card reveals and the dial switch instantly; the orbit stops drifting; CSS loops are off; any GSAP that is left runs at five times the speed.
- Every control has a visible focus ring (5.8). The dial also turns with the arrow keys.
- Sounds: a soft two-note chime for right, a low tone for "not quite", a short vibration on phones for wrong.
- Phones (under 600px): Back shows only its arrow; cards stack in one column; the dial's details move under the big number; the question card goes under the passage; the result columns stack; screens may scroll.
- Short laptops (under about 736px tall): secondary lines are dropped before anything is allowed to scroll.

## 10. Checklist for a new page

1. Black body, 72px top bar, one light panel with 28px corners.
2. Load the tokens from section 2; use only those colours.
3. Switzer for titles, Outfit for everything else, Roboto Mono for stage numbers.
4. White cards, radius 28px, `--shadow`, 14–16px apart.
5. Every button is a pill on a solid lip and sinks when pressed (5.2).
6. Options use the states in 5.5: amber for "not quite", dashed green for the shown answer.
7. Content arrives with the `enter` helper; screens change as in 7.3.
8. Starting something plays the launch cover.
9. Feedback comes as a bottom sheet with a spinning badge (7.8).
10. Scores use the ring, count-up and confetti at 80% (7.11).
11. Respect reduced motion and keep the focus ring.
