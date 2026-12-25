# pixture (developer guide)

How the extension works inside. For how to use it, see the README of the repository.

## Files

| File | Purpose |
|---|---|
| `pixture.lua` | The shortcode. Reads and checks the options, and writes the output |
| `assets/pixgallery.js` | Draws the layouts and starts the lightbox in the browser |
| `assets/pixgallery.css` | Styles of the layouts, captions and error messages |
| `assets/pixgallery-revealjs.css` | Changes for slides |
| `assets/pixgallery.typ` | Draws the layouts in Typst documents |
| `assets/glider.js`, `assets/glider.css` | Glider.js, for the carousel |
| `assets/glightbox.min.js`, `assets/glightbox.min.css` | GLightbox |

## From shortcode to gallery

1. `pixture.lua` reads the gallery from the YAML or from the shortcode arguments. `normalize_gallery` checks the options and sets the defaults. Options without a value are removed first (`without_empty`). If there is an error, a message is written instead, and shown in the terminal too.
2. `caption`, `link` and `caption-lightbox` are worked out for each image: the value of the image, else that of the gallery, else the default.
3. For Typst, `render_typst_gallery` writes a call to `pixture-gallery` in `pixgallery.typ`. See [Typst](#typst). For Word, and for interactive layouts in Typst, `render_native_gallery` writes one figure per image.
4. For HTML and RevealJS, the images are written as hidden `<img>` elements, so that Quarto finds them and can copy or embed them. Images with an address in `link` are inside an `<a>` element, so that Quarto corrects links to other pages. A script next to them calls `pixgallery_init` with the other options.
5. `pixgallery_init` reads the images and draws the layout. In a closed tab or on another slide the gallery has no width, so it waits until it is shown. It is the only global function, so that the script doesn't clash with others on the page, such as those of the R package `pixture`.

## Layouts

Each layout has a function in `pixgallery.js`. It chooses an HTML template, and `fillItems` fills it once per image. Texts are escaped there. `{link}` in a template becomes the link of the image, or its lightbox. The part from `{#caption}` to `{/caption}` is left out for images without a caption.

To add a layout, add its name to the list and its defaults in `pixture.lua`, a function to `pixgallery.js`, and a case in `pixgallery_base`. If it can be drawn on paper, add it to `typst_layouts` in `pixture.lua`, with a function and a case in `pixgallery.typ`.

`rhombus` and `hexagon` are drawn in pixels. Other CSS units are converted with `toPixels`, where percentages are relative to the width of the gallery. A shape is never wider than the gallery, and if there is only space for one column, the shapes are placed below each other without overlap (`shapeSizes`).

`gap` can have one value for the rows and one for the columns, which `pixgallery_base` splits into `row_gap` and `column_gap`. In `rhombus`, `hexagon` and `carousel`, each image has half of the space on its sides.

Quarto reads YAML text as Markdown. `plain_text` in `pixture.lua` gets back the text as it is written, for paths, links, sizes and ids. Shortcode arguments are not changed by Quarto, and `parse_kwarg_value` only reads JSON.

`normalize_css_value` in `pixture.lua` adds `px` to numbers without a unit. `check_size` finds sizes that browsers would ignore, such as negative ones.

`glider.js` and `glider.css` are the original files. Styles that change Glider belong in `pixgallery.css`.

CSS cannot use the width of the gallery for a height or the space between rows in percent, or for the width of the columns in `masonry`. In the other layouts, `pixgallery_base` replaces such sizes with CSS variables, such as `--quarto-pixture-height`, which are set in pixels. `masonry` has no height.

`mosaic` counts its columns, since images that are two columns wide would add a second column if there is only space for one. `rhombus`, `hexagon`, `carousel`, `mosaic` and these sizes in percent are adjusted by `onWidthChange` when the width of the gallery changes.

## Typst

- `pixgallery.typ` is added once to the header of the document. All names in it start with `pixture`, so that they don't clash with other code.
- The images are written as Pandoc images inside the call, so that Quarto corrects the paths and downloads online images. Their size is set with a `set image` rule.
- `typst_size` in `pixture.lua` changes CSS sizes to Typst sizes. `pixture-size` in `pixgallery.typ` works out the ones that depend on the page.
- Each layout makes a list of rows, and pages only break between them. `mosaic` and `masonry` are split into parts that fit on a page.
- Typst can only clip to rectangles, so `rhombus` and `hexagon` are made of turned boxes inside each other. Typst has a limit for how deep elements can be, so a rounded hexagon can't be inside many other blocks.

## Lightbox

Each gallery has its own lightbox, with the images whose link is `true`. On slides, the keyboard control of RevealJS is off while a lightbox is open.

## Release a new version

Set the version in `_extension.yml`, in the dependencies in `pixture.lua` and in `changelog.md`. The version is part of the file paths, so that browsers don't use old scripts and styles.
