# SallusTech

The website at www.sallustech.store: free browser tools, apps to order, and two games, VANDI and Number Parkour.
Plain HTML, CSS and JavaScript. There is nothing to build. Push to `main` and GitHub Pages publishes it.

## Where things are

| Path | What it is |
| --- | --- |
| `index.html`, `tools.html`, `games.html`, `number-parkour.html`, `apps.html`, `services.html`, `portfolio.html`, `about.html`, `contact.html`, `privacy.html`, `404.html` | The pages |
| `assets/js/catalog.js` | **One list of every tool, game and app.** The keyboard, the search, the home page tiles and the counts all read it |
| `assets/js/site.js` | Header, search, light and dark, scrolling, page animations |
| `assets/js/keyboard.js`, `home.js` | The 3D keyboard on the home page and how it behaves |
| `assets/js/demos.js`, `assets/css/demos.css` | The small moving picture on each tool |
| `assets/css/site.css` | The design. Colours are at the top |
| `tools/<name>/index.html` | One folder for each tool |
| `games/vandi/` | VANDI, the driving game |
| `games/number-parkour/` | Number Parkour, the maths game for children: one file with everything inside. When you replace it, keep the canonical and `og:` tags in its head. Keep advertising code off it and off `number-parkour.html` |
| `assets/js/number-parkour.js` | The small jump-to-the-answer course on its page |
| `assets/js/back.js` | The small key that leads from an older tool back to the list of tools |
| `assets/vendor/` | Library copies, with their licences in `LICENSES.txt` |

## Add a tool

1. Put it in `tools/<name>/index.html`.
2. Add one entry to `TOOLS` in `assets/js/catalog.js`. Give it a free letter as `key` and it gets its own key on the home page.
3. Add a picture for it in `assets/js/demos.js` (optional, it uses the icon if there is none).
4. Add its row to `tools.html` and its address to `sitemap.xml`.

## Change contact details

Edit `CONTACT` in `assets/js/catalog.js`, then search the pages for the old number or address and replace it there too.
