# AGENTS.md
`pixture` is a Quarto shortcode extension (`{{< pixture gallery-name >}}`) that renders responsive HTML/RevealJS image galleries, with static layouts for Typst and plain images for Word. This repo is both the extension source (`_extensions/pixture/`) and a Quarto website (docs, usage guide, playground, test pages) that documents and demonstrates it, published to `docs/` via GitHub Pages.

## Commands

Render the whole documentation site (output goes to `docs/`, per `_quarto.yml`):

```bash
quarto render
```

Render a single test page to a specific format:

```bash
quarto render test-inline.qmd --to html
quarto render test-yaml.qmd --to typst
quarto render test-inline.qmd --to docx
quarto preview          # live-reload local dev server
```

There is no test suite, linter, or build step beyond Quarto's own rendering. Correctness is verified by rendering the `test-*.qmd` files across formats (html, typst, docx, revealjs) and checking the output/error blocks.

When developing the extension itself against this repo (rather than a separate consumer project), edit `_extensions/pixture/` in place; `quarto add` is only needed when installing this extension into a *different* project.

## Architecture

See `_extensions/pixture/README.md` for how the shortcode, the scripts and the layouts work.

### Adding/changing gallery options

A new option typically touches three places: `normalize_gallery` in `pixture.lua` (add it to the list of known options, parse, default, validate, including accepting both hyphen and underscore spellings if it's a multi-word key), the JSON encoding of the config, and the corresponding JS layout function(s) that read it from `config`. If the option also makes sense on paper, add it to `render_typst_gallery` in `pixture.lua` and to `pixgallery.typ`. Update the options table in `README.md` and `usage.qmd` to document it.

## Repo layout notes

- `docs/` is generated output (Quarto render target). Don't edit it by hand.
- `test-inline.qmd`, `test-yaml.qmd`, `test-revealjs.qmd` are the manual test/coverage pages for the two input styles and RevealJS, across output formats.
- `playground.qmd` is an interactive gallery-config sandbox for the docs site.
- `revealjs.qmd` is a presentation with a few example galleries.
- `styles.css` sets the gradient of the documentation website and of the presentations. It overrides the colors and the leaves of the kelp theme.
- `_extensions/kelp/` is the theme of the documentation website. It is not in git, because the GitHub action adds it.

## Rules

- Follow the separation of input styles: do not mix YAML-key mode and inline kwargs in the same shortcode call.
- When adding a new layout, ensure it has corresponding entries in both `normalize_gallery` (Lua) and `pixgallery_<layout>` (JS), and in `typst_layouts` (Lua) and `pixgallery.typ` if it can be drawn on paper.
- Update documentation (`README.md`, `usage.qmd`, and `_extensions/pixture/README.md` for how things work inside) whenever new options or layouts are added.
- Maintain consistent naming conventions for multi-word keys (accept both hyphen and underscore spellings).
- Test new layouts and options using the provided test pages (`test-inline.qmd`, `test-yaml.qmd`, `test-revealjs.qmd`) and the interactive sandbox (`playground.qmd`).
- Ensure backward compatibility with existing galleries when introducing new options or layouts.
- Review and update test cases to cover new features and edge cases.
- Do not use em dash. Ideally, structure the sentence to use nothing, else if really needed, use comma, colon or semi-colon
- Use US English spelling throughout
- Keep your responses brief and to the point unless asked otherwise

