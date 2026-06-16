## pixture

`pixture` is a Quarto shortcode extension for HTML image galleries inspired by the R package `pixture::pixgallery()`.

Define galleries under the document-level `pixture` metadata key and insert them with:

```markdown
{{< pixture gallery-name >}}
```

```yaml
pixture:
	gallery-name:
		layout: "grid"
		caption-valign: "below"
		caption-halign: "center"
		h: "180px"
		w: "220px"
		gap: "8px"
		border-radius: "10px"
		link: true
		caption-lightbox: true
		shuffle: false
		lightbox:
			loop: true
		paths:
			- path: "image-1.jpg"
				caption: "Image one"
			- path: "image-2.jpg"
				caption: "Image two"
```

Supported layouts are `grid`, `fixed`, `mosaic`, `masonry`, `justified`, `elastic`, `scroll`, `rhombus`, `hexagon`, and `carousel`.

The shortcode accepts both R-style underscore keys and YAML-style hyphenated keys for caption and border options, for example `caption_valign` or `caption-valign`, `caption_lightbox` or `caption-lightbox`, and `border_radius` or `border-radius`.

Images can be supplied as `paths:` records with `path` and optional `caption`, or as an R-style `path:` list plus an optional gallery-level `caption:` list. `link` may be `true`, `false`, or a list of URLs matching the number of images. `caption-lightbox` may be `true`, `false`, or a list of lightbox captions. `lightbox:` is forwarded to GLightbox, with `selector: ".glightbox"` added by default. For `layout: carousel`, you can also pass `fit`, `position`, and `carousel:` options (forwarded to Glider.js).
