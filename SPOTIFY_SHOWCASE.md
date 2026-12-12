# Ethan’s public Spotify showcase

Visitors never sign in. The public Soundtrack page renders a static, owner-approved snapshot from `src/lib/spotify-showcase.json`. The snapshot is currently empty pending Ethan’s authorization/export; do not invent stats or substitute test fixtures.

## One-time owner setup

1. In Spotify Dashboard, open the app for the public Client ID in `src/lib/spotify-config.js`. Add exactly `https://www.ethanpacheco.dev/` as a Redirect URI.
2. Open `https://www.ethanpacheco.dev/?spotify-setup=1#soundtrack` and click **Connect my Spotify**. Sign in and consent only on Spotify’s own domain.
3. Preview the top tracks/artists, then choose **Download recap for publishing**. Send `ethan-spotify-recap.json` back for import/review.
4. Run `node scripts/import-spotify-recap.mjs <export-path>`, review names/links, build, and publish the static result. Never publish fixture data.

The setup screen is unlinked from the public navigation; it is not an administrator authentication boundary. Spotify authorization controls account access, and the setup screen cannot write to the repository or publish anything. It only downloads an export. Public visitors get no login button.

PKCE uses a random state and verifier, a ten-minute pending-login deadline, exact redirect matching and the `user-top-read` scope. Access tokens exist only in page memory; refresh tokens are discarded. The pending verifier is in sessionStorage only until the callback. Reload/disconnect clears tokens. No client secret, shared API key, paid backend or recurring authentication is required to view the published snapshot. Updating the snapshot requires another owner sign-in/export.

The user-supplied access-key-like value was not saved or used. Only the explicitly supplied public Client ID is configured.

## Verified limitations / sources

- [PKCE browser authorization](https://developer.spotify.com/personal/documentation/web-api/concepts/authorization-code-pkce-flow)
- [Top items](https://developer.spotify.com/personal/documentation/web-api/reference/get-users-top-artists-and-tracks): affinity rankings for approximately four weeks, six months or one year; not play counts, minutes listened or Spotify’s official annual Wrapped.
- [Personal access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers): owner requires Premium; other users require allowlisting within Spotify’s limits. No visitor authorization is needed for this static showcase.

Tests: `npm run test:spotify-account` uses synthetic responses to verify login state, PKCE, export, disconnect and no public login. Real account authorization/data cannot be claimed until Ethan completes it.

## Current local update
The owner export has now been imported. The recap download button and embedded YouTube player have been removed locally, per request. The export steps above describe the completed one-time import; the current setup screen no longer offers a download. Publication is on hold. A continuously updating Spotify tracker is only a proposed alternative and would need server-side refresh credentials, not visitor login.

## Local automatic tracker
Run node scripts/tracker-setup.mjs and npm start in separate terminals. Add http://127.0.0.1:4382/callback to the Spotify application, then open http://127.0.0.1:4382/ and connect. Open http://127.0.0.1:4173/#soundtrack to see the cards. Local setup stores the refresh credential in ignored .tool-cache/spotify-tracker-token. Keep this private. The previous browser-only owner setup does not configure the tracker. The public UI uses the imported rankings whenever tracking is unavailable.
The Vercel function uses a server-only SPOTIFY_REFRESH_TOKEN. Rotated tokens persist on the local server only, and stay in memory on hosted instances. Configure shared durable private storage for token rotation before unattended hosting. Spotify may require reauthorization after 180 days or revocation. No hosting changes made.
