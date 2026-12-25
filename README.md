# quarto-pixture [![deploy](https://github.com/royfrancis/quarto-pixture/actions/workflows/main.yml/badge.svg)](https://github.com/royfrancis/quarto-pixture/actions/workflows/main.yml)

A Quarto extension to add image galleries to HTML, RevealJS, Typst and Word documents

![](preview.webp)

## Features

- Ten layouts: grid, fixed, mosaic, masonry, justified, elastic, scroll, rhombus, hexagon and carousel
- Captions over or below the images
- Full-size images in a lightbox, with their own captions
- Links to other pages
- Galleries from YAML metadata or inline shortcode arguments
- Local and online images
- Seven of the layouts in Typst documents, and plain images with captions in Word documents

## Install

- Requires Quarto >= 1.9.36
- In the root of the Quarto project, run in the terminal:

```bash
quarto add royfrancis/quarto-pixture
```

## Usage

Define a gallery in the document YAML, then place it anywhere with the shortcode:

```markdown
---
pixture:
  gallery-1:
    layout: justified
    h: 180px
    caption-valign: bottom
    paths:
      - path: image-1.jpg
        caption: Night sky
      - path: image-2.jpg
        caption: Forest
      - path: https://example.com/image-3.jpg
        caption: Shark
---

{{< pixture gallery-1 >}}
```

Or set everything in the shortcode. Write lists and groups of options as JSON:

```markdown
{{< pixture layout="masonry" w="180px" path='["image-1.jpg", "image-2.jpg"]' caption='["Night sky", "Forest"]' >}}
```

For more examples, see the [documentation](https://royfrancis.github.io/quarto-pixture/) and the [playground](https://royfrancis.github.io/quarto-pixture/playground.html).

### Typst

The same galleries work in Typst documents. Sizes can also be in units for paper, such as `cm`:

```markdown
---
format: typst
pixture:
  gallery-1:
    layout: masonry
    w: 4cm
    gap: 2mm
    caption-valign: below
    paths:
      - path: image-1.jpg
        caption: Night sky
      - path: image-2.jpg
        caption: Forest
---

{{< pixture gallery-1 >}}
```

| | In Typst documents |
|---|---|
| Layouts | `grid`, `fixed`, `mosaic`, `masonry`, `justified`, `rhombus` and `hexagon`. The others are shown as one image after the other, each with its caption |
| Options that work | `caption`, `caption-valign`, `caption-halign`, `h`, `w`, `gap`, `border-radius`, `shuffle`, `width`, and `link` with URLs |
| Options that are ignored | `height`, `element-id`, `lightbox`, `caption-lightbox`, `carousel`, `fit` and `position` |

Captions are only shown if `caption-valign` is set. Long galleries continue on the next page. For the options of each layout, see [compatibility](https://royfrancis.github.io/quarto-pixture/usage.html#typst).

## Options

| Option | Type | Default | Description |
|---|---|---|---|
| (first argument) | string | none | Name of a gallery under `pixture` in the YAML |
| `paths` | list | none | Paths or URLs of the images, or a list of [images with their own options](#image-options). `path` works too |
| `caption` | list | none | Captions, one per image |
| `caption-valign` | string | `none` | `none`, `top`, `center`, `bottom` or `below` |
| `caption-halign` | string | `left` | `left`, `center` or `right` |
| `layout` | string | `grid` | `grid`, `fixed`, `mosaic`, `masonry`, `justified`, `elastic`, `scroll`, `rhombus`, `hexagon` or `carousel` |
| `h`, `w` | CSS size | from the layout | Height and width of the images. A number without a unit is in pixels. A percentage is relative to the width of the gallery. Some [layouts](https://royfrancis.github.io/quarto-pixture/usage.html#compatibility) only use one of them |
| `gap` | CSS size | `5px` | Space between the images. Two values, such as `10px 20px`, set the space between rows and between columns |
| `border-radius` | CSS size | `0px` | Rounded corners |
| `link` | boolean or list | `true` | `true` opens the images in a lightbox, `false` removes the links. A list has one URL per image |
| `caption-lightbox` | boolean or list | `true` | `true` shows the captions in the lightbox, `false` hides them. A list has one text per image |
| `shuffle` | boolean | `false` | Show the images in random order |
| `fit`, `position` | string | `cover`, `center` | CSS `object-fit` and `object-position` of the images. No effect in the `masonry` layout |
| `carousel` | map | `draggable: true`, `scrollLock: true` | [Glider.js options](https://nickpiscitelli.github.io/Glider.js/) for the `carousel` layout |
| `lightbox` | map | none | [GLightbox options](https://github.com/biati-digital/glightbox?tab=readme-ov-file#lightbox-options) |
| `width`, `height` | CSS size | `100%`, from the content | Width of the whole gallery, and the space for it on the page. Images keep their size when `height` changes |
| `element-id` | string | generated | ID of the HTML element |

Names can also be written with underscores, such as `caption_valign`.

### Image options

| Option | Type | Description |
|---|---|---|
| `path` or `src` | string | Path or URL of the image |
| `caption` | string | Caption, also used as alternative text |
| `link` | boolean or string | `true`, `false` or a URL. In a website, also a page of the project |
| `caption-lightbox` | boolean or string | `true`, `false` or a text |

Images without `caption`, `link` or `caption-lightbox` use the setting of the gallery. Options without a value use the default.

## Limitations

- [Typst](#typst) documents have seven of the layouts and no lightbox.
- Word documents get one image after the other, each with its caption. All other options are ignored.
- Quarto 1.10 can't build a page with online images as HTML, Typst and Word at the same time. Use local images, or build one format at a time.
- Quarto reads captions in YAML as Markdown, so quotes become curly quotes and formatting is removed. Inline captions are shown as written.

## Related

[pixture](https://github.com/royfrancis/pixture) is an R package with the same layouts, for R Markdown and Quarto documents and Shiny apps.

## Acknowledgements

- [Glider.js](https://nickpiscitelli.github.io/Glider.js/) by Nick Piscitelli for the carousel
- [GLightbox](https://github.com/biati-digital/glightbox) by Biati Digital for the lightbox
- [Temani Afif](https://css-tricks.com/hexagons-and-beyond-flexible-responsive-grid-patterns-sans-media-queries/) for the rhombus and hexagon layouts
- [Pexels](https://www.pexels.com/) for the images
- [Quarto](https://quarto.org/) for the publishing framework

---

2027 • Roy Francis
