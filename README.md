# pixture ![deploy](https://github.com/royfrancis/quarto-pixture/workflows/deploy/badge.svg) ![status: experimental](https://github.com/GIScience/badges/raw/master/status/experimental.svg)

`pixture` is a Quarto shortcode extension for creating responsive HTML image galleries. It supports various gallery layouts with optional captions and lightbox integration.

## Install

Add this extension to your project:

```bash
quarto add royfrancis/quarto-pixture
```

This creates an `_extensions/pixture/` folder in your project with the shortcode, CSS, and JavaScript assets.

## Quick Start

Define a gallery under the document-level `pixture` metadata key:

```yaml
---
format: html
pixture:
  gallery-1:
    layout: grid
    h: "180px"
    w: "220px"
    gap: "8px"
    border-radius: "8px"
    caption-valign: below
    caption-halign: center
    paths:
      - path: "https://images.pexels.com/photos/572897/pexels-photo-572897.jpeg?auto=compress&cs=tinysrgb&w=900"
        caption: "Night sky"
      - path: "https://images.pexels.com/photos/7604425/pexels-photo-7604425.jpeg?auto=compress&cs=tinysrgb&w=900"
        caption: "Forest path"
      - path: "https://images.pexels.com/photos/4666748/pexels-photo-4666748.jpeg?auto=compress&cs=tinysrgb&w=900"
        caption: "Blue water"
---
```

Then add the shortcode where the gallery should appear:

```markdown
{{< pixture gallery-1 >}}
```

### Fully inline shortcode

All gallery settings can also be passed inline as shortcode kwargs:

```markdown
{{< pixture
  layout="masonry"
  h="180px"
  gap="8px"
  caption-valign="below"
  caption-halign="center"
  path='["image-1.jpg","image-2.jpg","image-3.jpg"]'
  caption='["Night","Forest","Water"]'
  link="true"
  shuffle="false"
  lightbox='{"loop":true,"selector":".glightbox"}'
>}}
```

Use JSON strings for array/object values (for example `path`, `caption`, `link`, `caption-lightbox`, `carousel`, `lightbox`).

Do not mix YAML-key mode and inline kwargs in the same shortcode call.

For more examples, see the [extension docs website](https://royfrancis.github.io/quarto-pixture/) and the interactive [playground](https://royfrancis.github.io/quarto-pixture/playground.html).

## Pixture Settings

These options are configured under `pixture.<gallery-key>` in YAML metadata.
The same options are also supported as inline shortcode kwargs.

| Parameter | Type | Default | Description |
|---|---|---|---|
| gallery key (positional) | string | none | Selects the metadata block at `pixture.<key>`. |
| `paths` | array | none | Image records. Each item can be a path string or an object with `path`/`src`, `caption`, `link`, and `caption-lightbox`. |
| `path` | array | none | R-style alternative to `paths`; can be paired with a gallery-level `caption` array. |
| `caption` | string array | none | Gallery-level captions. Must match the number of images. |
| `caption-valign` | `none`, `top`, `center`, `bottom`, `below` | `none` | Caption vertical placement. Underscore form `caption_valign` is also accepted. |
| `caption-halign` | `left`, `center`, `right` | `left` | Caption horizontal alignment. Underscore form `caption_halign` is also accepted. |
| `layout` | string | `grid` | Gallery layout. See supported layouts below. |
| `h` | CSS length | layout default | Thumbnail or row height, depending on layout. |
| `w` | CSS length | layout default | Thumbnail or column width, depending on layout. |
| `fit` | string | `cover` | CSS `object-fit` value used by the `carousel` layout. |
| `position` | string | `center` | CSS `object-position` value used by the `carousel` layout. |
| `gap` | CSS length | `5px` | Gap between images. |
| `border-radius` | CSS length | `0px` | Image corner radius. Underscore form `border_radius` is also accepted. |
| `link` | boolean or string array | `true` | `true` opens images in GLightbox, `false` disables links, or provide a URL list matching the number of images. |
| `caption-lightbox` | boolean or string array | `true` | Controls lightbox captions. Use `false` to hide them or provide a custom caption list. Underscore form `caption_lightbox` is also accepted. |
| `shuffle` | boolean | `false` | Randomizes image order when rendered. |
| `carousel` | object | `{draggable: true, scrollLock: true}` | Options forwarded to Glider.js when using `layout: carousel`. |
| `lightbox` | object | `{selector: ".glightbox"}` | Options forwarded to GLightbox. |
| `width` | CSS length | `100%` | Outer gallery container width. |
| `height` | CSS length | auto | Optional outer gallery container height. Useful when a fixed-height gallery area is needed. |
| `element-id` | string | generated | Custom HTML element id. Forms `elementId` and `element_id` are also accepted. |

## Supported Layouts

- `grid`
- `fixed`
- `mosaic`
- `masonry`
- `justified`
- `elastic`
- `scroll`
- `rhombus`
- `hexagon`
- `carousel`

## Image Input Patterns

### Record-style images

Use `paths:` when each image should carry its own caption or link metadata.

```yaml
pixture:
  record-gallery:
    layout: grid
    caption-valign: below
    paths:
      - path: image-1.jpg
        caption: Image one
      - src: image-2.jpg
        caption: Image two
        link: https://example.com/image-two
      - path: image-3.jpg
        caption: Image three
        caption-lightbox: Custom lightbox caption
```

### Vector-style images

Use `path:` plus `caption:` when you prefer parallel lists.

```yaml
pixture:
  vector-gallery:
    layout: fixed
    path:
      - image-1.jpg
      - image-2.jpg
      - image-3.jpg
    caption:
      - Image one
      - Image two
      - Image three
```

## Typical Usage

### Captions below thumbnails

```yaml
---
format: html
pixture:
  captions-below:
    layout: grid
    h: "170px"
    w: "210px"
    gap: "8px"
    border-radius: "8px"
    caption-valign: below
    caption-halign: center
    paths:
      - path: image-1.jpg
        caption: Night sky
      - path: image-2.jpg
        caption: Forest path
---

{{< pixture captions-below >}}
```

### Disabled lightbox links

```yaml
---
format: html
pixture:
  static-gallery:
    layout: grid
    link: false
    paths:
      - path: image-1.jpg
        caption: Static thumbnail
      - path: image-2.jpg
        caption: No click action
---

{{< pixture static-gallery >}}
```

### Custom outbound links

```yaml
---
format: html
pixture:
  linked-gallery:
    layout: masonry
    link:
      - https://example.com/one
      - https://example.com/two
    path:
      - image-1.jpg
      - image-2.jpg
---

{{< pixture linked-gallery >}}
```

### GLightbox options

```yaml
---
format: html
pixture:
  lightbox-gallery:
    layout: justified
    h: "170px"
    lightbox:
      loop: true
      touchNavigation: true
      keyboardNavigation: true
    paths:
      - path: image-1.jpg
        caption: First image
      - path: image-2.jpg
        caption: Second image
---

{{< pixture lightbox-gallery >}}
```

### Carousel options

```yaml
---
format: html
pixture:
  carousel-gallery:
    layout: carousel
    h: "260px"
    gap: "6px"
    fit: cover
    position: center
    carousel:
      slidesToShow: 2
      slidesToScroll: 1
      draggable: true
      scrollLock: true
    paths:
      - path: image-1.jpg
        caption: First slide
      - path: image-2.jpg
        caption: Second slide
      - path: image-3.jpg
        caption: Third slide
---

{{< pixture carousel-gallery >}}
```

## Validation and Errors

The shortcode renders a visible `pixture error` message instead of crashing when configuration is invalid. Common validation checks include:

- A gallery must define `paths` or `path`.
- Each image must have a non-empty `path` or `src`.
- Gallery-level `caption` must match the number of images.
- `link` and `caption-lightbox` lists must have length `1` or match the number of images.
- `caption-valign`, `caption-halign`, and `layout` must use supported values.

## Output and Format Notes

- Renders for standard HTML output.
- CSS and JavaScript dependencies are bundled with the extension.
- GLightbox is included for image lightbox behavior.
- For non-HTML formats, the shortcode emits no output.

## Acknowledgements

- [glider.js](https://nickpiscitelli.github.io/Glider.js/) by Nick Piscitelli for carousel functionality
- [glightbox](https://github.com/biati-digital/glightbox) by [Biati Digital](https://www.biati.com.mx/) for lightbox functionality
- Rhombus and Hexagon gallery layout by [Temani Afif](https://css-tricks.com/hexagons-and-beyond-flexible-responsive-grid-patterns-sans-media-queries/)
- Images from [Pexels](https://www.pexels.com/)
- [Quarto](https://quarto.org/) for the publishing framework.

---

2026 • Roy Francis
