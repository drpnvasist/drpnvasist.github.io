# Follow the money

A one-screen-per-step classroom quiz: guess where six Indian consumer apps (PhonePe, Zomato, JioHotstar, Naukri, Zerodha, MakeMyTrip) make their money, then think through what changes when an AI agent does the buying.

## Files

- `index.html` — the whole app (markup, styles, quiz data and script).
- `tokens.css` — design tokens and components (SweetTape design language). Must sit next to `index.html`.

No build step and no dependencies beyond Google Fonts (Barlow Condensed, Inter Tight, Nothing You Could Do).

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

## Publish with GitHub Pages

1. Put both files at the root of the repository (or in `/docs`).
2. Settings → Pages → Deploy from a branch → pick the branch and folder.

## Notes

- Progress is saved in the visitor's browser (`localStorage`, key `ftm`); nothing is sent anywhere.
- The steps after the six companies unlock in order: surprise → AI twist → card.
- Revenue bars are indicative; sources are company filings and press reports, 2025 to 2026.
