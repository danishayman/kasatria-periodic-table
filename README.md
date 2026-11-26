# Interactive Profile Explorer

A 3D visualisation of 200 people, built on the three.js
[CSS3D periodic table](https://threejs.org/examples/#css3d_periodictable) demo.
Data is read live from a Google Sheet, and the page sits behind Google Sign-In.

**Live:** https://danishayman.github.io/kasatria-periodic-table/

## Features

- **Google Sign-In** (Google Identity Services, basic profile only)
- **Live data** from Google Sheets via the Sheets API v4
- **Tiles** show country, age, photo, name and interest
- **Net worth colours:** red `< $100K`, orange `$100K – $200K`, green `≥ $200K`
- **Four layouts** with animated transitions:
  - **Table:** 20 × 10
  - **Sphere**
  - **Double helix:** two intertwined strands
  - **Grid:** 5 × 4 × 10

## Project structure

```
index.html       login screen + 3D view, importmap for three.js
css/style.css    login card, tiles, controls, legend
js/config.js     Google client ID, API key, sheet ID
js/auth.js       Google Identity Services sign-in / sign-out
js/data.js       Sheets API fetch, CSV parser, row mapping, net-worth tiers
js/layouts.js    target positions for table / sphere / double helix / grid
js/main.js       CSS3D scene, tiles, tweens, controls, app flow
data/people.csv  local copy of the data for offline development
privacy.html     privacy policy for the OAuth consent screen
```

No build step. three.js is loaded from jsDelivr through an import map.

## Running locally

```bash
python -m http.server 8000
```

Open http://localhost:8000. To work offline, open http://localhost:8000/?local
instead: it skips sign-in and reads `data/people.csv`. This only works on localhost.

## Configuration

`js/config.js` holds three public, front-end values:

| Key | Where it comes from |
| --- | --- |
| `CLIENT_ID` | Google Cloud → Google Auth Platform → Clients (Web application). Authorised JavaScript origins: the site's origin and `http://localhost:8000`. |
| `API_KEY` | Google Cloud → APIs & Services → Credentials. Restricted to the Google Sheets API and to the site's HTTP referrers. |
| `SHEET_ID` | The ID in the Google Sheet URL. The Sheet is shared as "Anyone with the link – Viewer". |

These values are not secrets. The OAuth client only works from the listed origins, and the API key only works for the Sheets API from the listed referrers.

## Notes

- Sign-in gates the UI on the client side. It is not a server-side access control: the Sheet itself is link-viewable.
- Sheet values are inserted with `textContent`, never `innerHTML`.
