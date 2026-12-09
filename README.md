# arvrita.com

The Arvrita website. Plain HTML, CSS and JavaScript. `docs/` is the finished site (GitHub Pages only accepts that folder name); open `docs/index.html` to see it.

## Change something

    npm install                                                # once
    node build.mjs                                             # words and layout -> docs/index.html
    npx @tailwindcss/cli -i src/input.css -o docs/styles.css   # colours and styles -> docs/styles.css

- `build.mjs`: all the text, the examples, the scores and the links (`SITE_URL`, `GITHUB`, `MODEL`, `EMAIL`)
- `src/input.css`: colours, fonts and shared styles
- `docs/*.js`: the wave at the top, the side menu, the menu on phones and the theme switch

Don't edit `docs/index.html` by hand; the build overwrites it. If you add or move a section, update `sideLinks` in `build.mjs` too.

Every translation on the page is real output from PragmaMT v0.1, word for word. Keep it that way: run the model before you add one.
