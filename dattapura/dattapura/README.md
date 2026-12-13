# The Archive of Dattapura

An educational browser platformer about data management. You play the youngest scribe of Dattapura's royal archive. You are framed for a data breach and must restore the archive, level by level, to prove the truth.

Each scroll you find poses a question. Answering it adds a term to the Archivist's ledger.

| Level | Hall | Topic |
|---|---|---|
| 1 | The Flooded Vaults | Data cleaning |
| 2 | The Hall of Scales | Data quality |
| 3 | The Map Room | Metadata |
| 4 | The Council Chamber | Data governance |
| 5 | The Treasury Walls | Data security |
| 6 | The Court of Consent | India's Digital Personal Data Protection Act, 2023 |

Levels unlock in order. Progress is saved in the player's own browser, and the start screen has an option to start over.

## Play

Open `index.html` in any modern browser. The game is a single file with no build step and no server code. It loads two fonts (Almendra and Eczar) from Google Fonts and needs nothing else.

## Controls

| Key | Action |
|---|---|
| ← → | Run |
| Shift | Walk |
| ↑ | Jump and catch a ledge. Press ↑ again to climb. |
| ↓ | Hang from an edge |
| X | Strike |
| C | Block |
| H | Show the last note again |
| P or Esc | Pause |
| M | Sound on or off |
| Arrow keys and Enter | Choose answers and buttons in pop-ups |

Touch screens get an on-screen pad.

Browsers keep sound off until the first click, tap or key press, so the music starts on the first interaction.

## Publish with GitHub Pages

The `.nojekyll` file tells GitHub Pages to serve the files as they are.

**Option A, inside the site's own repository:** copy this `dattapura` folder into the root of the repository that serves drpnvasist.com and push. The game will be at `https://drpnvasist.com/dattapura/`.

**Option B, in a repository of its own:** create a repository named `dattapura` and put these files at its root. Then go to Settings → Pages and choose "Deploy from a branch", with branch `main` and folder `/ (root)`. If drpnvasist.com is the custom domain of the account's user site (the `<username>.github.io` repository), GitHub serves project repositories under it too, so the game will also be at `https://drpnvasist.com/dattapura/`. If the domain is set on a different repository, the game will be at `https://<username>.github.io/dattapura/` instead.

The link-preview tags in `index.html` point to `https://drpnvasist.com/dattapura/`. If you use another address, update the `og:url` and `og:image` lines.

## Content note

The DPDP Act material reflects the Act and the DPDP Rules, 2025, as checked in December 2026. Most obligations on Data Fiduciaries apply from 13 May 2027. The game is a learning aid, not legal advice.
