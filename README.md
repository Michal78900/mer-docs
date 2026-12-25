# MER docs

Documentation for [MapEditorReborn](https://github.com/Michal78900/MapEditorReborn) and [SL-CustomObjects](https://github.com/Michal78900/SL-CustomObjects), built with [Astro Starlight](https://starlight.astro.build).

Live at **https://mer.krolikmi.com**.

## Running locally

Requires Node.js 22 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # production build in dist/, also checks every internal link
npm run check    # type-checks pages and config
```

## Editing

- Pages are `.mdx` files in `src/content/docs/`. The folder decides the sidebar section, `sidebar.order` in the frontmatter decides the order.
- Versions and links that appear on many pages (Unity, Harmony, release URLs) live in `src/data/versions.ts`. Import them instead of typing them out.
- Small fixes: use the **Edit page** link at the bottom of any page and open a pull request.

## Deployment

Every push to `main` is built and published to GitHub Pages by `.github/workflows/deploy.yml`.

## License

The documentation and the code of the site are available under the [MIT License](LICENSE).
