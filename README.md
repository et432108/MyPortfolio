# Ethan Pacheco — Portfolio

A Persona 5-inspired personal portfolio built with React, CSS, and a Canvas animation player. It includes Profile, Projects, Experience, Skills, Résumé, and Contact sections, keyboard navigation, project filters, Quick View, and optional sound and motion.

## Run locally

The prebuilt site is included. With Node.js installed:

```sh
node serve.mjs dist
```

Open http://localhost:4173/. The server binds to `127.0.0.1`. Windows users can also run `Start-Local.ps1`.

## Develop

Use Node.js 22 or newer and npm:

```sh
npm ci
npm run build
npm start
```

For rebuilds while editing, run `npm run dev` in one terminal and `npm start` in another. Refresh the browser after changes. The build preserves the existing animation assets in `dist/assets/`.

## Deploy to Vercel

Import this repository with the repository root as the Root Directory. `vercel.json` selects the **Other** framework preset, installs the locked dependencies with `npm ci --include=dev --include=optional`, runs `npm run build`, and publishes `dist/`. The explicit install includes esbuild and its platform binary even when the deployment environment omits development or optional dependencies by default.

This is a static React site: Vercel serves the compiled JavaScript, CSS, images, and audio. It does not run `serve.mjs`, Python, or C++. The pre-rendered animation frames are already included, so no game installation, rendering tools, backend, database, or environment variables are required for deployment. Hash routes such as `/#profile` work without server rewrites.

## Project structure

- `src/App.jsx`: navigation, modal state, keyboard controls, and settings.
- `src/components/Navigation.jsx`: menu and original bitmap lettering.
- `src/components/Sections.jsx`: portfolio content, filters, and project details.
- `src/components/JokerTransition.jsx`: React wrapper around the Canvas player.
- `src/components/StarBackground.jsx`: code-drawn stars rasterized into a clipped canvas, anchored to each illustration. Background drift continues during character flights and stops when motion is disabled.
- `src/lib/data.js`: education, projects, experience, skills, and links.
- `src/lib/motion.js` and `native-flights.js`: animation sequencing and frame playback.
- `scripts/build.mjs`: esbuild bundle and static-file build.
- `dist/`: prebuilt site and required runtime assets, ready to serve.
- `provenance/`: saved browser checks and Profile frame checks.

Edit the source under `src/`, then rebuild. React controls the interface; the Canvas player manages animation frames without updating React state on every frame. React is bundled locally, with no runtime CDN dependency.

## Controls

Up/Down selects a section; Enter opens it; Escape goes back; Home/End selects the first/last command; Q opens Quick View. Motion preferences are saved locally. Sound starts off.

## Animation and verification

The seven transitions use 277 pre-rendered frames prepared from the installed Steam model, animation clips, and artwork. Python and C++ were used for offline asset preparation; running or rebuilding this interface does not require them. Profile uses clip 45 with the original head and neck transforms, followed by the original Stats illustration. Framing, interpolation, retiming, and the transition into the illustration are custom web adaptations.

Desktop and mobile browser checks passed for all six section animations, keyboard navigation, filtering, project details, Quick View, settings persistence, deep links, and cancellation during delayed frame loading. The same Canvas and player remain mounted across interface updates. See `provenance/REACT-MIGRATION.json`.

The SVG background was compared against the previous filtered PNG in headless Chromium. At 1280×720, Profile playback settled around 16.7 ms between draws; at 2560×1392, the median improved from roughly 93 ms to 53 ms. The larger view still falls short of smooth 60 Hz playback in that environment. These are controlled browser measurements, not guarantees for every device. All six background layouts and the motion toggle were checked on desktop and mobile. Results: `provenance/SVG-STARS.json`.

The résumé download is a text portfolio summary; the Contact section provides an email link to request the latest résumé. Game asset attribution and conversion details are in [ASSETS.md](ASSETS.md).

The player prepares up to 60 samples per second, retains decoded clips within a 384 MiB bitmap budget (96 MiB on devices reporting 2 GiB RAM or less), and closes evicted bitmaps. It cancels obsolete hover preloads and resizes the landing bitmap once during preparation. Skills was re-rendered without its independent hand-camera and screen-joint overrides; the original Steam landing illustration is unchanged. Versioned frame folders receive immutable cache headers on Vercel. See provenance/ANIMATION-LOADING.json for measured startup improvements and remaining frame-rate limits.

The December 1 background update replaces CSS clipping with a bounded canvas and a cached repeating tile. Slow star drift updates at most 20 times per second, pauses during character flights, and resumes without jumping forward. In a sequential 1920×1032 headless Chromium comparison, median draw intervals improved from 26–40 ms to 19–26 ms. This environment still does not sustain 60 fps throughout. Navigation, motion-off, cache reuse, eviction, and interrupted transitions passed. See `provenance/CANVAS-STARS.json`.

Fullscreen follow-up: star drawing now follows display frames (up to 60 Hz) instead of a 20 Hz timer, with a 640-pixel backing-surface limit. Character playback uses a maximum 960-pixel-wide canvas while landing artwork stays at its original resolution. This trades some animation sharpness for less raster work. Canvas contexts request lower-latency presentation when supported. At 2560×1440, headless transition medians measured 23–31 ms versus 23–49 ms before; star drawing measured about 42 ms/frame in this software-rendered test, so sustained 60 fps is not verified. See `provenance/FULLSCREEN-PERFORMANCE.json`.

Startup follow-up: navigation remains visible while intro frames prepare. Selecting a section invalidates the pending intro so it cannot later overwrite that section. The opening illustration is preloaded with high priority. A browser regression with delayed intro requests verified that Contact remains open after the intro finishes loading.

Hardware-accelerated verification: earlier headless tests used SwiftShader with GPU compositing disabled; those results do not represent this PC's RTX 4070. With Direct3D enabled, hosted 1440p playback measured median intervals of 16.5–16.8 ms. Clip packs now combine the selected 60 Hz WebP samples into one versioned download per clip, reducing first-play request latency without changing frame pixels or timing. Cancellation, bitmap eviction, and delayed startup navigation were tested.

First-selection preparation: HTML preloads the intro pack and manifest. After the intro, the idle menu prepares section clips sequentially; pointer/focus selection starts preparation immediately. Devices reporting at least 8 GiB RAM may retain up to 448 MiB of decoded frames; smaller devices retain the existing limits and warm compressed packs instead. Save-Data disables the idle sweep. Navigation, hidden tabs, and motion-off suspend the sweep; unmount cancels its timer. First visits still require network transfer before a clip can play.

Immediate cold navigation: when the chosen clip is not ready, its content panel and scene wipe begin without awaiting the download. The original character animation follows when ready. Prepared clips retain their original entrance sequencing. A test held the Contact pack request indefinitely and confirmed the panel still opened, then confirmed closing it prevented stale navigation.

Recorded click verification: the original hosted Profile click took about 772 ms to reach the first character draw. Progressive preparation starts playback once the first three frames are decoded, while remaining frames and landing art finish concurrently. Desktop preparation starts during startup, HTML hints fetch packs early, and layout uses manifest geometry so initial movement no longer waits for PNG dimensions. The menu no longer disables clicks for 340 ms or bounces a focused button beneath the pointer. Local recorded first-click character latency was 46 ms. Network delivery is still required on an empty cache.

Startup loading screen: a centered star and progress bar appear directly from HTML before React starts. The menu remains hidden and inert until all seven complete clips and their landing images are decoded. Desktop frames retain full resolution; smaller bitmap budgets use proportionally resized frames so every clip remains resident. Failed preparation exposes Retry and Continue without motion. Reduced-motion visitors skip animation decoding. First clicks no longer initiate clip downloads.

Loader recovery: startup has a 15-second deadline. Stalled preparation is cancelled and exposes Retry; Continue without motion is available throughout loading. Retry discards pending tasks instead of reusing a stuck promise. The script URL is versioned for this loader update, and a pre-React fallback offers a reload if JavaScript never starts. Hidden star drawing pauses during preparation. A deliberately stalled pack request was tested through timeout, successful retry, and immediate no-motion navigation.
