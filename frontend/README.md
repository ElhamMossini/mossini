# Mohammad Elham Mossini · Portfolio

Bilingual (TR default / EN) personal portfolio built with React, TypeScript, Vite, Tailwind CSS v4, Motion, GSAP ScrollTrigger, Lenis and Lucide.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview
```

## Content

When `VITE_API_URL` is set (see `.env.example`), all content comes from the FastAPI admin panel in `../backend` and is loaded at runtime by `src/content`. The files below are the built-in fallback used when the API is unset or unreachable.

## Where to edit (built-in fallback)

| What | File |
| --- | --- |
| Email, GitHub, LinkedIn, project links and tech | `src/config/site.ts` |
| Turkish copy | `src/i18n/tr.ts` |
| English copy | `src/i18n/en.ts` |
| Copy shape (both languages must match it) | `src/i18n/types.ts` |
| Design tokens (colours, fonts, easing) | `src/index.css` (`@theme`) |
| Project preview illustrations | `src/components/ProjectPreviews.tsx` (swap for `<img>` screenshots) |

## Structure

- `src/i18n` – context provider, `localStorage` persistence (`portfolio.lang`), dynamic `<html lang>` / title / description.
- `src/lib/smooth.tsx` – Lenis smooth scroll synced with GSAP's ticker and ScrollTrigger.
- `src/sections` – Hero, About, Experience, Work (pinned horizontal showcase on ≥1024px, vertical on mobile), Stack, Contact.
- `src/components` – Navbar, language switcher, custom cursor, magnetic buttons, reveal / masked word animations, particle field.

All motion respects `prefers-reduced-motion`; the custom cursor only appears on fine pointers.

## Deploy

Works as a static site on Vercel, Netlify or GitHub Pages (`vite.config.ts` uses `base: './'`).
