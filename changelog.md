---
title: Versions
format: html
toc: true
---

## v1.0.0

- 23-Dec-2026
- Initial release
- Image galleries in ten layouts for HTML and RevealJS documents
- Seven of the layouts in Typst documents: grid, fixed, mosaic, masonry, justified, rhombus and hexagon
- Images with captions in Word documents
- Bundles GLightbox 3.3.1 and Glider.js 1.7.8
- Carousel: the current image stays in place when the window changes size, and a quick mouse drag does not open the lightbox
- Fixed and carousel: a long caption over an image does not move the other images or captions
- Grid, mosaic, rhombus and hexagon: images fit into narrow pages, such as on phones, and none are hidden
- Percentages of `h`, `w` and `gap` are relative to the width of the gallery in all layouts
- Two values in `gap` set the space between rows and between columns in all layouts except rhombus and hexagon, which use the first value
- Sizes without a unit are in pixels, such as `h: 200` and `gap: 10 20`
- `gap` is the space between two images in all layouts. Rhombus, hexagon and carousel also have half of it at their outer edges in web pages
- Captions on images are cut off at rounded corners, such as with `border-radius: 50%`
- Justified: captions stay on their images if `h` is `auto`, and images are not wider than the gallery
- Mosaic: images with captions are shown in their natural height if `h` is `auto`
- Elastic, rhombus and hexagon: the default size is used if `h` is `auto`
- Carousel: the arrow buttons do not submit a form around the carousel, and the buttons and dots have an outline when they are selected using the keyboard
- Carousel: `slidesToScroll: auto` follows the number of images shown when `responsive` is used too
- Rhombus and hexagon: short captions at the top and bottom are not cut off, there is no extra space below the gallery, and if `border-radius` has several values, the first one is used
- Grid, fixed, mosaic and masonry: the default size is used if `w` is `auto`
- Scroll: captions stay on their images if `h` is `auto`
- Scroll, rhombus, hexagon and carousel: images have a visible outline when they are selected using the keyboard
- Styles of the carousel do not change other Glider.js carousels on the page
- Galleries with the same `element-id` are all shown, since a number is added to the later ones
- Options without a value, such as `link:`, use the default, and lists in shortcodes can contain `null`
- Paths, links, sizes and `element-id` in YAML are used as written, also with underscores and double hyphens
- Inline captions are shown as written, also numbers, quotes and brackets
- Links to other pages of a website are corrected by Quarto
- The caption of an image is used instead of the one in the `caption` list of the gallery
- Sizes that are not valid use the default
- Works together with the `lightbox` option of Quarto
- Rhombus and hexagon: captions have the same text size as in the other layouts, such as on slides
- Scroll: with `caption-valign: top`, only the caption is shaded and not the whole image
- Carousel: `skipTrack` and `easing` are ignored, since they stop the carousel from working
- Typst: images without a caption have no empty box below them, and `border-radius` can have several values
- Typst: images of the interactive layouts have no figure number
- Word: captions are also used as alternative text
- Negative sizes, several values in `h` or `w`, a space before the unit, and wrong values in `carousel` show an error message
