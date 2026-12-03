# Messy Data Challenge

A classroom exercise on data quality. Pick an industry, find the ten planted issues in a 20-row spreadsheet, name each one, and judge what it could cost the business. The page then scores the attempt and explains every issue, its business risk and its fix. Results can be copied or downloaded as a PNG.

All sample data is invented for the exercise.

## Files

- `index.html`: the whole app (HTML, CSS and JavaScript in one file). It needs no build step and no server code.
- `.nojekyll`: tells GitHub Pages to serve the files as they are.

Fonts load from Google Fonts (Anton, Fraunces, Inter Tight). Nothing else is fetched.

## Publish

**On GitHub Pages**
1. Create a repository, for example `messy-data-challenge`, and upload these files to its root.
2. In the repository, open Settings, then Pages, and choose "Deploy from a branch" with `main` and `/ (root)`.
3. The page appears at `https://<your-username>.github.io/messy-data-challenge/`.
4. To serve it from your own domain, add a subdomain such as `challenge.drpnvasist.com` under Pages > Custom domain, and add a CNAME record pointing to `<your-username>.github.io` at your DNS provider.

**On an existing website**
Upload the `messy-data-challenge` folder to your site, so the page opens at `https://drpnvasist.com/messy-data-challenge/`. If your site is built with a website builder, embed it instead:

```html
<iframe src="https://<your-username>.github.io/messy-data-challenge/" style="width:100%;height:900px;border:0" title="Messy Data Challenge"></iframe>
```
