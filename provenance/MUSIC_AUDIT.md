# Phantom Frequencies — recording audit

Status: **INCOMPLETE, awaiting Spotify authorization**. No playlists have been created. Do not treat a search result, album URL, or theme index as recording-level verification.

`music-candidates.json` contains 149 research candidates, including aliases/versions that need deduplication. These are NOT published tracks. Naruto's official English listings provide 24 original-series and 59 Shippuden entries; ED40 requires the supplemental reference. JoJo includes released Steel Ball Run themes and Rohan OVA themes. Hunter's two opening TV edits should use the same full-length original if they are edits of one recording. Check anime special/film coverage before marking the audit complete.

## Game release inventory to verify

| Group | Required scope | Status |
|---|---|---|
| League | All official soundtrack albums, season collections, champion singles, Worlds/event songs, official collaborations; verify Riot credits, exclude unrelated artist-name matches | Unverified |
| Deadlock | Valve's current official soundtrack release, if any; distinguish Valve's game from unrelated albums/artists named Deadlock | Unverified; no confirmed official Spotify release found in initial public search |
| Elden Ring | Base-game OST + Shadow of the Erdtree OST | Expansion album identity confirmed publicly; tracks still unverified |
| RDR2 | The Music of Red Dead Redemption 2: Original Soundtrack + Original Score; official supplementary releases | Unverified |
| Destiny 2 | Base OST; Curse of Osiris/Warmind; Forsaken/Annual Pass; Shadowkeep; Beyond Light; The Witch Queen; Lightfall; The Final Shape; The Edge of Fate; Renegades; any additional official releases through audit date | Unverified; this is a discovery checklist, not a claim that each is on Spotify |
| Persona | Persona 5 original soundtrack + Persona 5 Royal original soundtrack, no duplicate reissues | P5 album identity confirmed publicly; tracks still unverified |

## Confirmed album identities (not complete track verification)
- https://open.spotify.com/album/4pJT0WKggr4xk149X8A6KC — PERSONA5 ORIGINAL SOUNDTRACK, ATLUS Sound Team. Used only as a local player test fixture; not presented as the requested master playlist.
- https://open.spotify.com/album/6ucsCXHRL0OXnAM51V8Cb9 — ELDEN RING SHADOW OF THE ERDTREE ORIGINAL SOUND TRACK, FROMSOFTWARE SOUND TEAM. Same fixture limitation.

## Verification procedure
1. Connect through the loopback PKCE setup page. No password, secret, refresh token, or access token is stored in this repository or in site code.
2. Search candidate titles and original artists; inspect album label/copyright, artist identity, duration, recording version and availability. Search aliases/Japanese titles when needed. A cover matching the title is not acceptable.
3. Enumerate official game artists' releases and all album pages; do not stop after the first search page. Include champion/event singles. Exclude covers/unrelated remixes.
4. Record approved exact Spotify track URIs, source evidence, group IDs, and confirmation flags in `spotify-verified-tracks.json`. Record absent/restricted tracks separately with query, market, date, source, and reason. “Unverified” and “unavailable” are different states.
5. Deduplicate by Spotify URI and ISRC; review reissues and title aliases that have different ISRCs. Retain distinct official versions only when they satisfy the requested scope.
6. Once coverage is reconciled, set `auditComplete:true` and run `node scripts/create-spotify-playlists.mjs --create`. This only adds to playlists created and checkpointed by this setup; it does not replace an existing personal playlist by matching its name.
7. Verify each resulting playlist's contents/count and actual Embed playback before approving deployment.

## Unavailable recordings
None conclusively classified yet. Do not claim unavailable merely because initial search found no result.

## Sources
- Theme-level sources are stored per candidate in `music-candidates.json`.
- Current JoJo release scope: https://jojo-portal-anime.com/sbr/
- Spotify current API changes: https://developer.spotify.com/personal/documentation/web-api/references/changes/december-2026
- Spotify Embed reference: https://developer.spotify.com/documentation/embeds/references/iframe-api
- Spotify playback restrictions: https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting
