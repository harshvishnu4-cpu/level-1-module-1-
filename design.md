# Design: user interface and animation

Communicate · Communication Skills · Segment 1 ("Meeting Someone New").
This document covers only what the learner sees and how it moves. It describes the pages as built in
`index.html`, `reading.html`, `quick-check.html` and `result.html`, styled by `css/base.css` and `css/kw.css`.

## 1. Look and feel

A black frame around one light panel. Black is the action colour; colour is used sparingly, as soft pastels
that carry meaning. Shapes are rounded, shadows are faint, and most screens fit the window without scrolling.

### Colour

| Role | Value | Used for |
|---|---|---|
| Frame | `#000` | Top bar, page background behind the panel |
| Panel | `#f3f4f6` | The light panel every screen sits on |
| Card | `#ffffff` | Cards, the feedback sheet, dialogs |
| Text | `#16181d` | Body text and headings |
| Muted text | `#6a7080` | Labels, crumbs, secondary lines |
| Line | `#e7e9ee` | Dividers, thin outlines |
| Butter | `#fde8b0` | Arriving / greetings |
| Sky | `#d3eefa` | Leaving / farewells |
| Lilac | `#f3d3f6` | Question cards, tips |
| Mint | `#c6f1d5` | Done, progress |
| Good | `#136c3e` on `#dcf6e6` | Correct answers |
| Progress green | `#2fae62` | Progress bars, rings, the active segment |
| Fix (amber) | `#a3610c` on `#fdf2df` | "Not quite" in Key Words and Quick Check |
| Wrong (red) | `#d93636` on `#fdecec` | Wrong tries in the Reading Card only |
| Focus | `#3557c5` | Keyboard focus ring (3px) |

### Type

| Face | Used for |
|---|---|
| Switzer (display) | Page titles, card titles, questions, big numbers in results |
| Outfit | All other text and buttons |
| Roboto Mono, bold, slashed zero | Segment and stage numbers (01, 04, 05…) |
| Chakra Petch, bold | Timer digits |

Page titles are about 40px; card titles 20–24px; body 16px; small labels 13px.
The reading passage is 20px on large screens and scales down with the window's height so it fits (see 3.7).

### Shape, depth and spacing

- Radius: cards 28px, inner panels 22px, small boxes 14px, buttons and pills fully rounded.
- Shadows are minimal: cards use a faint, close shadow (`0 1px 2px` plus `0 4px 10px -6px`, both very light).
- Buttons stand on a solid lip of their own darker colour (3–6px) and sink onto it when pressed.
- Gaps: 14–16px between cards, 18–28px inside cards. Content is at most 1280px wide.

## 2. Shared parts

### Top bar (black, fixed)

- Left: a round Back button (outline pill with an arrow; arrow only on phones).
- Centre: a soft pill with an icon and the name of the place (Segments, Learning path, Key Words,
  Reading Card, Quick Check). It is a link one level up.
- Right: a status pill ("1 of 3 heard", "Question 1 of 3") and the primary button (white, black text).
  A locked primary button is a faint outline with dimmed text.
- Only one way forward shows at a time: when a card or sheet has its own button, the top-bar one is hidden.

### Page head and step bar

Small grey crumb, then the page title. In Key Words a five-step bar follows: finished steps are mint circles
joined by solid green lines, the current step sits in a white pill, and later steps are grey with dashed lines.

### Cards

White, 28px radius, faint shadow. Question cards have a small round lilac icon, a label and a counter
in their head row. Answer options are full-width rows with a radio circle, or pills for short words.

### Feedback

- Key Words and Quick Check: a sheet rises from the bottom. Green with a tick for right, amber with a bulb
  for "Not quite". It carries one line of explanation and the button to move on.
- Reading Card: feedback sits inside the question card (see 3.7).
- Timers: a hanging sign with large digits at the top right of timed screens.

## 3. Screens

### 3.1 Segments (first screen)

A solar system seen at an angle, drawn with three.js. Five thin concentric orbits; ten planets, one per segment,
of different sizes on different orbits, each with its number on it.

- Segment 1 is a black planet with a thin green ring, a small green moon and a soft green glow.
- Segments 2–10 are pale butter, sky, lilac and mint planets with grey numbers: not open yet.
- The centre holds "Segment 1 · Meeting Someone New", the stage count and a black Start button.
- Choosing a locked planet makes it larger and fuller in colour; the centre reads "Coming soon".
- Auto start: when the page first opens, the Start button fills with green over 5 seconds and a line below
  counts down; then Segment 1 opens. A tap anywhere else cancels it.

### 3.2 Learning path (stages)

A dial. A large thin arc sits at the left with the stage numbers 04–08 and a trophy along it, tilted to follow
the curve. The stage in focus is a big number at the arc's right edge with its label, name, description,
contents and Start / Continue / Practise again beside it (under it on phones).
Finished stages are green with a tick on their dot; the next stage has a black dot with a soft pulse;
locked and coming-soon stages are hollow rings. Progress ("1 of 3 done") sits at the top left.

### 3.3 Key Words start

A wide white card. Left: crumb, a very large "Key Words", one line of description with a speaker button, and a
large black Start button with a white play disc. Right: two tall picture cards on a dotted board. Below: the five
parts as numbered circles on a dashed line.

### 3.4 Greetings and Farewells

An instruction bar, then three tall cards across the full width. Each card: the picture fills the top
(morning, afternoon, evening scenes; simple drawings on blue for farewells), a round speaker button in the
top-right corner, and a white panel below with the phrase, a time pill, one line of use and two small chips.
A green tick appears in the top-left corner once heard; the last tapped card has a coloured ring.
On Greetings the cards start blank, filled with coloured liquid and a "Tap to reveal" pill.

### 3.5 Arrive or leave, Word Match, Scenario Sprint

- Arrive or leave: a large evening scene on the left, a question card on the right. After both questions,
  two smaller scenes side by side with the two phrases and a tip.
- Word Match: a 4 × 3 board of dark face-down cards; faces are white with a coloured outline, showing a
  picture or a phrase. A Words / Sounds switch sits in the instruction bar.
- Scenario Sprint: a scene on the left; on the right a situation card with four answers in a 2 × 2 grid and a
  "Say it" microphone button. Five dots in the instruction bar show the first-try score.

### 3.6 Key Words result

Score ring with a level name, three tiles (Situations, First try, To practise), "What went well" or
"What to practise", then the Arriving and Leaving phrases as tappable rows.

### 3.7 Reading Card

- Reading: one instruction line, then a white card with the title, a Listen button and the passage in two
  columns. Glossary words are bold. The text size follows the window's height so nothing scrolls on laptops.
- Questions: the passage (two columns) on the wider left side, the question card on the right.
  Three dots in the card's head are the three tries.
- Glossary: tapping a bold word opens a small white box under it with the word, its type, a speaker button,
  a close button and the meaning.
- Done: a centred card with "Reading done", the first-try score and the three answers with where they are.

### 3.8 Quick Check

One centred question card at a time, with progress dots and a "Not graded" chip above it: three picture tiles,
three word tiles, two blanks with draggable chips, or a scene with three choices. The closing card shows
Ananya waving, "Great start!" and Continue.

### 3.9 Segment result

Left: a score card (ring, level, "You got X out of Y right first time!", two tiles) and a Skills card with five
bars (green from 80%, amber from 60%, red below). Right: "What to practise", a table of every item missed on
the first try with its source tag, the wrong answer in red and the right answer in green with a tip.
Retake sits in the top bar and asks before clearing progress.

## 4. Animation

Motion uses GSAP; the orbit uses three.js. Easing is `power3.out` for arrivals, `power2.in` for departures and
`back.out` for small pops. Everything below is replaced by an instant change when the device asks for
reduced motion.

### Moving between screens

| Moment | What happens | Time |
|---|---|---|
| Any screen change | The old screen fades out; the new content rises 22px and fades in, one block after another; the top-bar buttons drop in | 0.15s out, 0.55s in |
| Between the five Key Words parts | The old screen slides sideways, turns away in 3D (18°), shrinks to 84% and fades; the new one comes from the other side and turns to face the learner. Back mirrors it | about 1.1s |
| Start / Continue / opening a stage or segment | Black grows as a circle from the button until it fills the screen, shows the part or stage name with progress dots, then lifts up into the top bar | about 1.8s |

### Segments

- Arriving: the planets swing round into place (1.8s) while the scene scales up from 90%.
- Idle: the planets drift slowly, inner orbits faster than outer; the moon circles Segment 1; faint stars turn
  far below; the view leans slightly towards the pointer; Segment 1's glow breathes (2.6s loop).
- Hover or choose: planets grow smoothly. A locked planet gives the orbits a small push.
- Opening Segment 1: the centre text fades, a large "01" pops in, the planets sweep round (0.9s), then the
  black transition plays.

### Learning path

- Arriving: the arc draws in (1.2s) and the dial turns to the next stage.
- Choosing a stage: the dial turns to it; its number grows while the others shrink and fade; the details
  change halfway through the turn (0.75–0.9s).
- After finishing a stage: it shows in focus in green with confetti and a "complete" note, then the dial
  turns on to the next stage (1.15s, after a 1.5s pause).

### Cards and answers

- Greetings reveal: the liquid lifts, then drains to the bottom of the card (1s) uncovering the picture, which
  settles from a slight zoom; the white panel slides up line by line; the speaker and tick pop in.
- Tapping a revealed card: it lifts and drops back, the picture gives a small pop, the speaker pulses.
- Hover: picture cards lift 4px and their picture eases 4% closer; answer rows nudge 3px sideways; chips and
  tiles lift 2px; face-down Word Match cards tip up.
- Buttons: sink onto their lip when pressed.
- Wrong answer: the option shakes; a short buzz on phones. Right answer: a soft chime and confetti from the option.
- Feedback sheet: slides up from the bottom with a slight overshoot; its badge spins in.
- Reading hints: the answer paragraph, then the exact line, light up in soft yellow and the passage scrolls
  to them where it can scroll.
- Tapping a word in the passage: a brief yellow highlight that fades over 1s while the word is spoken.

### Progress and results

- Step bar: the number of the current step pops; finished connectors turn green.
- Status pill: its number pops when it changes.
- Score rings fill and count up over 1.1s; skill bars grow from zero one after another; confetti at 80% or more.
- Timers swing gently on their rod and turn red when time is low.
