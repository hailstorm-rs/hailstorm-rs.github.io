# Hailstorm website

The landing page and the documentation of [Hailstorm](https://github.com/dghilardi/hailstorm), published at [hailstorm-rs.github.io](https://hailstorm-rs.github.io). Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

```sh
yarn install
yarn dev     # preview on http://localhost:4321
yarn test    # check the formulas against the Rust library
yarn build   # write the site to dist/
```

## Where things are

| Path | What it is |
| --- | --- |
| `src/pages/index.astro` | Landing page |
| `src/scripts/storm.js` | The storm on the landing page |
| `src/content/docs/docs/` | Documentation. The order of the pages is in `astro.config.mjs` |
| `src/scripts/shape.js` | Load formulas in JavaScript, with the same results as Hailstorm |
| `src/examples/shopper.rn` | The sample test, copied from the crate |
| `src/styles/rune.tmLanguage.json` | Colors of the Rune scripts. Mark their code blocks as `rune` |
| `public/brand/` | Logo, banner and `.hsp` icon |

The sample test must stay the same as [`examples/shopper.rn`](https://github.com/dghilardi/hailstorm/blob/main/examples/shopper.rn) in the crate. A weekly check, also run on every push, fails if they differ. It does not stop the site from being published.

## Publishing

Every push to `main` is published by the [workflow](.github/workflows/deploy.yml). **Settings > Pages > Source** has to be **GitHub Actions**.
