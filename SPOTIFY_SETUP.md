# Spotify setup and maintenance

The website remains a static React app. After the first visitor click, the configured master playlist loads and attempts background playback with the dock minimized. Choosing another playlist also starts it. Browsers may require pressing Play; the site does not attempt sound before any visitor interaction. There is no production backend, API key, OAuth token or refresh job.

## One-time owner authorization
1. Run `npm run spotify:setup` locally. Open **http://127.0.0.1:4381**.
2. Sign in at https://developer.spotify.com/dashboard and create a Personal app named Phantom Frequencies. The owner confirmed an existing Premium subscription; no new paid subscription is required for the website.
3. Set Redirect URI to **http://127.0.0.1:4381/callback**, select Web API, and save. Use the literal IP, not localhost.
4. Enter the app's public **Client ID** into the local setup page. Do not enter or share the Client Secret. Authorization happens on accounts.spotify.com through PKCE.
5. Keep the local server running during catalog verification and initial creation. Tokens exist only in its process memory. If the short-lived session expires before setup completes, authorize again. This is maintenance-only, never a requirement for normal site operation.

The local proxy requires a random session capability from the ignored `.tool-cache` directory. It sends no CORS headers, checks the loopback Host, and only supports catalog/playlist operations. No credential is written to `dist`.

## Recording review and playlist creation
- Follow `provenance/MUSIC_AUDIT.md`. `provenance/music-candidates.json` is a research index, **not** a verified Spotify catalog.
- `node scripts/spotify-request.mjs search "track title original artist"` queries through the authorized local server. Inspect results rather than accepting fuzzy matches.
- Complete the recording audit before running `node scripts/create-spotify-playlists.mjs --create`.
- Creation checkpoints public IDs in `provenance/spotify-created-playlists.json`. Only playlists created by this setup are modified; existing personal playlists are not overwritten by name.
- The public player configuration is `src/lib/spotify-catalog.json`. Only confirmed public playlist links and non-secret recording metadata belong there. It is currently empty pending authorization and review.
- Shut down the setup server when finished. Its authorization is not part of the deployed website.

## Playback limits
The official Embed supplies track information and its supported track controls. The iFrame API supports play/pause and changing the loaded playlist, but does not document custom next-track or volume methods. The site uses the Embed's own track controls and device/Spotify-app volume instead of fake controls. Minimizing keeps the same iframe mounted. Internal hash navigation does not reload it.

Unlogged or restricted browsers may receive previews; region, account and encrypted-media support affect playback. The **Open in Spotify** link remains available. Script failures expose Retry. No claim of guaranteed full-track playback is made.

Sources checked 2026-12-11:
- https://developer.spotify.com/documentation/embeds/references/iframe-api
- https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting
- https://developer.spotify.com/documentation/web-api/concepts/redirect_uri
- https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow
- https://developer.spotify.com/personal/documentation/web-api/references/changes/december-2026

## Local checks
`npm run lint` validates JavaScript/JSX syntax, routes, artwork existence and catalog URI integrity using existing dependencies. It is a project-specific check, not ESLint. `npm run build` creates the static output and checks the original animation assets.

Optional browser tests use an externally installed Playwright and Chromium, with no production dependency. Set `PLAYWRIGHT_MODULE` to the Playwright package path and `CHROMIUM_PATH` to a Chromium executable if they are not otherwise installed. Run `npm run test:browser` and `npm run test:spotify`. Artifacts go to ignored `.tool-cache/qa`.

The Spotify test injects two confirmed official album IDs into an isolated in-memory test bundle. It does **not** write these albums into the production playlist configuration or pretend they are the requested playlists. It checks controlled lifecycle behavior and separately loads the real Embed. Full authenticated music playback remains a separate manual verification step.

**Do not deploy or push these changes until Ethan approves the final implementation.**
