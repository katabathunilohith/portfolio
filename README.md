# Lohith Katabathuni — Portfolio

A single-page portfolio with smooth scrolling and scroll-driven animation.

## Run locally

It's a static site, so any static server works:

```bash
python3 -m http.server 5178
```

Then open http://localhost:5178. You can also double-click `index.html`, but a server is closer to how it runs in production.

## Deploy

Upload the folder as-is to any static host. On **Vercel** or **Netlify**, drag the folder in or import the repo; there's no build step. On **GitHub Pages**, push to a repo and enable Pages on the root.

## Where to edit things

| What | Where |
| --- | --- |
| Experience timeline (IEEE P3382, Field Service Copilot, Knit) | `index.html`, `<section class="xp">`. Each entry is one `.xp__panel`: title, summary, three facts and its links. |
| Project cards (Boli Saathi, VaultWise, PayVerify) | `index.html`, `<section class="work">`. Each card links to its repo, and the `.project__proof` line links to the tests or evaluation behind it. |
| Skill deck cards | `index.html`, `<section class="deck">`. The text under the deck comes from each card's `data-detail`. |
| Milestone carousel | `index.html`, `<section class="beyond">`. Each card's caption comes from its `data-meta`, `data-title` and `data-desc`. Add `data-link` to show a link under the caption. It reads "VIEW REPO" unless you set `data-link-label`. |
| Contact links (email, GitHub, LinkedIn, résumé) | `index.html`, `<section class="contact">` |
| Hero captions | `index.html`, the four `.cap` blocks in the hero |
| Colours, fonts, spacing | `css/style.css`, `:root` |
| Résumé PDF | `assets/Lohith_Katabathuni_Resume.pdf`. Replace it with an export from Word if you prefer your original layout, and bump the `?v=` tag on the contact link so browsers fetch the new file. |

## How it's built

- `js/main.js` handles smooth scroll (Lenis) and the GSAP ScrollTrigger scenes: the loader, the pinned hero, the horizontal experience timeline, the reveals, the card fan and the coverflow. The timeline stacks vertically on phones, short windows and with reduced motion.
- `js/glitch.js` draws the giant "PORTFOLIO" in WebGL and tears it into slices along the cursor trail.
- `js/venom.js` draws the liquid black effect on the attention buttons (header, About, Contact). Add `class="venom"` to a link, with a `.venom__label` inside, to give it the same effect.
- `js/visuals.js` draws the procedural artwork, such as the MRI slice and the problem-solving streak grid.
- `assets/img/` holds your photo, cut out on-device with macOS Vision, as a silhouette, a black-and-white version and a red studio portrait.

Libraries load from jsDelivr: GSAP 3.13, ScrollTrigger and Lenis 1.3. Fonts come from Google Fonts: Anton, Inter Tight and JetBrains Mono.
