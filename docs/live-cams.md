# Live cams

The list lives in `src/data/cams.ts`. Cameras are **links only**: nothing is embedded, copied or cached, so each operator keeps control of its own pictures and the app stays light.

## What a camera needs to be listed
1. Run by a legitimate operator (government, club or a known surf service).
2. Opens in a phone-size browser **without a login**.
3. Shows a **current** picture (checked against the time of day, and the on-image time stamp where there is one).
4. Link opens on the operator's own page (no third-party copies).

## Checked 9 Dec 2026 (all passed)
- **Maritime Safety Victoria – Boating Vic** ramp cameras: https://www.boating.vic.gov.au/ramps/<facility id>. The page is a single-page app, so each link was opened in a headless Chrome at 412 px wide and the camera picture checked. Stills refresh about every 5 minutes (Safe Transport Victoria's own description). 21 cameras: Newport Warmies, Altona, Black Rock, Mordialloc, Patterson River, Frankston Kananook Creek, Frankston Olivers Hill, Mornington Schnapper Point, Safety Beach, Rye, Sorrento, Queenscliff, Point Wilson (Kirk Point), Portarlington (Point Richards), Indented Head, St Leonards, Clifton Springs, Geelong Limeburners Point, Hastings, Stony Point, Cowes. Other Boating Vic cameras exist further out (Barwon Heads, Ocean Grove, Avalon, St Helens, Torquay) but are outside the bays the app covers.
- **Mornington Yacht Club harbour cam**: https://www.morningtonyc.net.au/weathercam (the club's own page; shows the harbour and pier, and has night vision per the club).
- **Sorrento back beach surf cam** (Surfline with Trigger Bros): https://triggerbrothers.com.au/sorrento-surfcam/ – ocean side, useful for Portsea/Point Nepean swell.

## Looked at and left out
| Camera | Why |
|---|---|
| Royal Melbourne Yacht Squadron, St Kilda (view of St Kilda Pier) | Page loads for people, but its server shows a "robot check" to our automated browser, so we could not confirm it is live. Worth adding if someone opens it on a phone and it works. |
| Swellnet surf cams (Portsea etc.) | Same: bot check, not verified. |
| Royal Yacht Club of Victoria, Williamstown | Pictures on its weather-cam page were last updated in March 2022. |
| Rye Surfcam (Trigger Bros) | Picture was about seven hours old. |
| Rye Beachcam (Trigger Bros) | Live, but the lens is smeared and shows nothing useful. |
| Geelong/Corio VRCA cameras (Cunningham Pier etc.) | VRCA's site now redirects to Ports Victoria, which has no camera page; an aggregator listed the Cunningham Pier camera as having an issue. |
| Point Lonsdale Lighthouse / Rip View cams | Run by private individuals or aggregators, not a clear operator. |
| Aggregators (opencctv, EARF, Bay.TV, Travel Victoria list) | Used only to find cameras; every listed camera was checked at its operator's page. |

## Re-checking
Camera pages move. Each time the weekly update is done, open a couple of links from the Live cams screen; if one is down, remove it from `CAMS` and run `npm run test:cams`. `CAMS_CHECKED` in `cams.ts` is shown to the user.
