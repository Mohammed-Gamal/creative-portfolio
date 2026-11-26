# Elfadel Mohamed — portfolio

A personal site built around one idea: a portfolio for someone who works on
optimisation should look like an optimisation run.

The hero is a real gradient-descent demo on a surface with one global minimum
and three local ones — drop the optimiser somewhere unlucky and it visibly
converges to the wrong answer. The scroll indicator in the header is a loss
value that falls as you read and reads `converged ✓` at the footer. The colours
are the `plasma` colormap, which every person who has plotted a heatmap
recognises and everyone else just reads as warm.

There is also a terminal you can actually type in. It knows the site: `projects`
scrolls to the projects and prints them, `cv professional` downloads a CV,
`open 2` opens a repository. `help` lists the ordinary commands; eighteen more
are not on that list.

---

## Running it

```bash
npm install
npm run dev       # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Refreshes the GitHub snapshot, type-checks, builds to `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run data` | Refreshes `src/data/github-snapshot.json` on its own |
| `npm run typecheck` | TypeScript only, no build |

Node 20 or newer.

## The one file you will actually edit

**`src/content/profile.ts`** is the single source of truth for everything
personal: name, bio, the "currently" list, social links, CVs, featured
projects, publications, awards, the timeline, and the skill map. Change it and
the hero, the about grid, the terminal, the CV buttons and the structured data
all follow.

To feature a different project, edit the `featured` array — each entry names a
repository and supplies its own title, summary and tags, while stars, language
and last-pushed come live from GitHub. Remove an entry and the repo simply
drops back into the searchable explorer below the featured grid.

`learningRepos` is the set of early tutorial repositories hidden from the
default explorer view. They are not deleted or disowned — the count is shown
and one click brings them back.

## How the GitHub integration works

Two layers, so the section is never empty and never stale:

1. **Build time** — `scripts/fetch-github.mjs` bakes a snapshot of all public
   repositories into the bundle. The projects section therefore renders
   instantly, is present in the HTML for crawlers, and survives a GitHub
   outage. If the fetch fails the previous snapshot is kept and the build still
   succeeds.
2. **Run time** — the browser refetches in the background and swaps in fresher
   numbers, caching for six hours in `localStorage`. If the unauthenticated
   rate limit (60/hour/IP) is exhausted, nothing breaks; the snapshot stays.

The included GitHub Action rebuilds nightly, so the snapshot never drifts far
behind even in a quiet month.

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Push to `main`. `.github/workflows/deploy.yml` does the rest.

The build uses a relative base path, so it works unchanged at
`username.github.io/<repo>/`, at a domain root, and on Vercel or Netlify.

**Change the URL in two places** when you know the final one: the `<link rel="canonical">`
and Open Graph tags in `index.html`, and `SITE_URL` in `src/content/profile.ts`.
`public/robots.txt` and `public/sitemap.xml` carry it too.

## The terminal

`src/components/terminal/commands.tsx` is a plain array of command objects.
Adding one:

```tsx
{
  name: 'coffee',
  hidden: true,              // keeps it out of `help`
  describe: 'Request caffeine',
  run: async (ctx) => {
    ctx.print('brewing…', 'dim');
    await ctx.sleep(600);     // resolves early if the visitor hits Ctrl-C
    ctx.print('HTTP 418 — I am a teapot.', 'err');
  },
}
```

`ctx` gives you `print`, `clear`, `navigate(sectionId)`, `open(url)`,
`toggleTheme`, the live `repos` array, `history`, `sleep` and `aborted()`.
Commands can be synchronous or async; async ones stream and are interruptible.

Supported out of the box: Tab completion (including repo and filename
completion), ↑/↓ history, Ctrl-L to clear, Ctrl-C to interrupt, and a
Levenshtein "did you mean…?" on a typo. It is entirely client-side — there is
no server and nothing is executed.

## Accessibility and performance notes

- Every animation is gated on `prefers-reduced-motion`, including the canvas,
  which solves the descent instantly and draws the finished path instead.
- The skills scatter is decorative and `aria-hidden`; the same data is a real
  grouped list, visible on small screens and screen-reader-only on large ones.
- The custom cursor only mounts for fine pointers with motion enabled, and the
  native cursor is only hidden once it has.
- Scroll reveals use one shared `IntersectionObserver` and a CSS class, not an
  animation library, with a timeout fallback so content can never be stranded
  invisible.
- Colour tokens were checked against WCAG AA at the sizes they are used.
- No analytics, no cookies, no fonts beyond two Google families. The only thing
  stored is your theme preference and the GitHub cache.

## Project layout

```
public/            portrait, favicon, og image, CVs, robots, sitemap
scripts/
  fetch-github.mjs build-time GitHub snapshot
  make-assets.py   regenerates the portrait crop, favicon and OG card
  shoot.mjs        screenshots the built site at several breakpoints
  e2e.mjs          drives the terminal and the interactive bits
src/
  content/profile.ts   ← everything personal
  components/
    terminal/          the shell: Terminal.tsx + commands.tsx
    LossLandscape.tsx  the hero canvas
    ...                one file per section
  lib/
    github.ts          data layer, cache, formatting
    hooks.ts           theme, scroll, reveal, konami
```

`scripts/shoot.mjs` and `scripts/e2e.mjs` need a local Chrome; they point at
`/usr/bin/google-chrome` by default — change `executablePath` to match your
machine, or delete both files if you do not want them.

## Easter eggs

Some of them. Not all of them.

- `train` — watch a model converge, badly
- `neofetch` — system information, loosely defined
- `sudo hire me`
- `vim`
- ↑ ↑ ↓ ↓ ← → ← → B A, anywhere on the page
- the browser console

---

Built with Vite, React, TypeScript and Tailwind. No animation library.
