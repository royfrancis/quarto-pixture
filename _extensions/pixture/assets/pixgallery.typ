// Layouts of the image galleries in Typst documents.
// This is added to the header of the document, so all names start with "pixture" and nothing is drawn here.

// Sizes are lengths, shares of the available width, or shares of the page height
#let pixture-size(value, width, height) = {
  if type(value) == dictionary {
    if height.pt() == calc.inf { width } else { height * value.vh / 100 }
  } else if type(value) == ratio {
    width * value
  } else {
    value.to-absolute()
  }
}

// How many tiles fit next to each other. The small number is for rounding errors
#let pixture-count(space, tile, gap) = calc.max(1, calc.floor((space + gap) / (tile + gap) + 0.001))

#let pixture-image(item, width, height) = box(width: width, height: height, {
  set image(width: width, height: height, fit: "cover")
  place(top + left, item.image)
})

#let pixture-link(item, body) = if item.link == none { body } else { link(item.link, body) }

/* ── captions ───────────────────────────────────────────────────────────── */

#let pixture-caption(item, width, options, inset: 1em) = block(width: width, inset: inset, {
  set align(options.halign)
  set par(justify: false)
  set text(fill: white) if options.valign != "below"
  item.caption
})

#let pixture-has-caption(item) = item.caption != ""

// Height of the highest caption, so that tiles next to each other are aligned
#let pixture-caption-height(items, width, options) = {
  if options.valign == "none" { return 0pt }
  calc.max(0pt, ..items.filter(pixture-has-caption).map(item => measure(pixture-caption(item, width, options)).height))
}

#let pixture-shade(valign) = {
  let shade(opacity) = black.transparentize(100% - opacity)
  let stops = if valign == "top" {
    (shade(60%), shade(0%))
  } else if valign == "center" {
    (shade(0%), shade(30%), shade(0%))
  } else {
    (shade(0%), shade(60%))
  }
  gradient.linear(..stops, angle: 90deg)
}

/* ── tiles ──────────────────────────────────────────────────────────────── */

// Radius of each corner. A share is relative to the shorter side
#let pixture-corners(options, width, height) = {
  let (top-left, top-right, bottom-right, bottom-left) = options.radius.map(
    radius => pixture-size(radius, calc.min(width, height), height),
  )
  (top-left: top-left, top-right: top-right, bottom-right: bottom-right, bottom-left: bottom-left)
}

// An image with its caption over it, or below it in a box of the given height
#let pixture-tile(item, width, height, options, below: 0pt) = {
  let radius = pixture-corners(options, width, height)
  let is-below = options.valign == "below" and pixture-has-caption(item)
  let has-overlay = options.valign not in ("none", "below") and pixture-has-caption(item)
  let corners = if is-below { (top-left: radius.top-left, top-right: radius.top-right) } else { radius }
  block(width: width, height: height + below, breakable: false, {
    place(top + left, pixture-link(item, box(width: width, height: height, radius: corners, clip: true, {
      place(top + left, pixture-image(item, width, height))
      if has-overlay {
        let caption = pixture-caption(item, width, options)
        let fill = pixture-shade(options.valign)
        if options.valign == "center" {
          place(top + left, block(width: width, height: height, fill: fill, align(horizon, caption)))
        } else {
          let side = if options.valign == "top" { top } else { bottom }
          place(side + left, block(fill: fill, caption))
        }
      }
    })))
    if is-below {
      place(bottom + left, block(
        width: width, height: below, fill: rgb(128, 128, 128, 16%),
        radius: (bottom-left: radius.bottom-left, bottom-right: radius.bottom-right),
        align(top, pixture-caption(item, width, options)),
      ))
    }
  })
}

// Blocks under each other. Pages only break between them
#let pixture-rows(rows, gap) = {
  for row in rows { block(spacing: gap, breakable: false, row) }
}

#let pixture-row(tiles, gap) = stack(dir: ltr, spacing: gap, ..tiles)

/* ── grid / fixed ───────────────────────────────────────────────────────── */

#let pixture-grid(items, options, fixed: false) = {
  let (width, gap) = options
  let columns = pixture-count(width, options.w, gap)
  let tile-width = options.w
  if not fixed {
    columns = calc.min(columns, items.len())
    tile-width = (width - gap * (columns - 1)) / columns
  }
  let rows = items.chunks(columns).map(row => {
    let caption = pixture-caption-height(row, tile-width, options)
    let below = if options.valign == "below" { caption } else { 0pt }
    let height = if options.valign == "below" { options.h } else { calc.max(options.h, caption) }
    pixture-row(row.map(item => pixture-tile(item, tile-width, height, options, below: below)), gap)
  })
  pixture-rows(rows, gap)
}

/* ── mosaic ─────────────────────────────────────────────────────────────── */

// Columns and rows of an image, by its number. The first match counts
#let pixture-mosaic-span(number) = {
  if calc.rem(number, 11) == 5 { (1, 1) }
  else if calc.rem(number, 7) == 4 { (2, 2) }
  else if calc.rem(number, 5) == 3 { (1, 2) }
  else if calc.rem(number, 5) == 2 { (2, 1) }
  else { (1, 1) }
}

// First place where an image of the given size fits, or none
#let pixture-mosaic-spot(taken, across, down, columns, max-rows) = {
  for y in range(max-rows - down + 1) {
    for x in range(columns - across + 1) {
      let cells = range(down).map(dy => range(across).map(dx => str(x + dx) + "," + str(y + dy))).flatten()
      if cells.all(cell => cell not in taken) { return (x: x, y: y, cells: cells) }
    }
  }
}

// Put each image in the first free place. A part is not higher than a page, and a new one is added when all are full
#let pixture-mosaic-parts(items, columns, max-rows) = {
  let parts = ()
  let taken = ()
  for (i, item) in items.enumerate() {
    let (across, down) = pixture-mosaic-span(i + 1)
    across = calc.min(across, columns)
    let part = 0
    let spot = none
    while spot == none {
      if part == parts.len() {
        parts.push(())
        taken.push((:))
      }
      spot = pixture-mosaic-spot(taken.at(part), across, down, columns, max-rows)
      if spot == none { part += 1 }
    }
    for cell in spot.cells { taken.at(part).insert(cell, true) }
    parts.at(part).push((item: item, x: spot.x, y: spot.y, across: across, down: down))
  }
  parts
}

#let pixture-mosaic(items, options) = {
  let (width, gap) = options
  let columns = pixture-count(width, options.w, gap)
  let caption = pixture-caption-height(items, (width - gap * (columns - 1)) / columns, options)
  let below = if options.valign == "below" { caption } else { 0pt }
  let row-height = if options.valign == "below" { options.h + below } else { calc.max(options.h, caption) }
  let max-rows = 2 * items.len()
  if options.height.pt() != calc.inf {
    row-height = calc.min(row-height, (options.height - gap) / 2)
    max-rows = calc.min(max-rows, pixture-count(options.height, row-height, gap))
  }
  let parts = pixture-mosaic-parts(items, columns, calc.max(2, max-rows))

  // Columns without images are removed
  columns = calc.max(..parts.flatten().map(cell => cell.x + cell.across))
  let tile-width = (width - gap * (columns - 1)) / columns
  let length(size, count) = size * count + gap * (count - 1)

  let rows = ()
  for cells in parts {
    let last = calc.max(..cells.map(cell => cell.y + cell.down))
    let start = 0
    for end in range(1, last + 1) {
      if cells.any(cell => cell.y < end and cell.y + cell.down > end) { continue }
      rows.push(block(width: width, height: length(row-height, end - start), {
        for cell in cells.filter(cell => cell.y >= start and cell.y < end) {
          // An image without a caption fills its tile
          let below = if pixture-has-caption(cell.item) { below } else { 0pt }
          place(
            top + left,
            dx: (tile-width + gap) * cell.x,
            dy: (row-height + gap) * (cell.y - start),
            pixture-tile(
              cell.item, length(tile-width, cell.across), length(row-height, cell.down) - below,
              options, below: below,
            ),
          )
        }
      }))
      start = end
    }
  }
  pixture-rows(rows, gap)
}

/* ── masonry ────────────────────────────────────────────────────────────── */

// Fill the columns one after the other, none higher than the limit
#let pixture-fill-columns(heights, gap, limit) = {
  let columns = ((),)
  let used = 0pt
  for (i, height) in heights.enumerate() {
    if columns.last().len() > 0 and used + height > limit {
      columns.push(())
      used = 0pt
    }
    columns.last().push(i)
    used += height + gap
  }
  columns
}

// Lowest limit at which the images fit in the given number of columns
#let pixture-balance(heights, gap, count) = {
  let low = calc.max(..heights)
  let high = heights.sum() + gap * heights.len()
  for _ in range(30) {
    let middle = (low + high) / 2
    if pixture-fill-columns(heights, gap, middle).len() <= count { high = middle } else { low = middle }
  }
  high
}

#let pixture-masonry(items, options) = {
  let (width, gap) = options
  let count = pixture-count(width, options.w, gap)
  let tile-width = (width - gap * (count - 1)) / count
  let sizes = items.map(item => {
    let natural = measure(item.image)
    let caption = pixture-caption-height((item,), tile-width, options)
    let height = tile-width * (natural.height / natural.width)
    if options.valign == "below" {
      (calc.min(height, options.height - caption), caption)
    } else {
      (calc.min(calc.max(height, caption), options.height), 0pt)
    }
  })
  let heights = sizes.map(size => size.sum())

  // Fill one page after the other. The columns on the last page have about the same height
  let parts = pixture-fill-columns(heights, gap, options.height).chunks(count)
  let first = parts.last().first().first()
  let rest = heights.slice(first)
  parts.last() = pixture-fill-columns(rest, gap, pixture-balance(rest, gap, count))
    .map(column => column.map(i => i + first))

  pixture-rows(parts.map(part => pixture-row(part.map(column => stack(spacing: gap, ..column.map(i => {
    let (height, below) = sizes.at(i)
    pixture-tile(items.at(i), tile-width, height, options, below: below)
  }))), gap)), gap)
}

/* ── justified ──────────────────────────────────────────────────────────── */

#let pixture-justified(items, options) = {
  let (width, gap) = options
  let rows = ()
  let row = ()
  let used = 0pt
  for item in items {
    let natural = measure(item.image)
    let tile-width = calc.min(options.h * (natural.width / natural.height), width)
    if row.len() > 0 and used + tile-width > width {
      rows.push(row)
      row = ()
      used = 0pt
    }
    row.push((item: item, width: tile-width))
    used += tile-width + gap
  }
  rows.push(row)

  pixture-rows(rows.map(row => {
    // The space that is left is shared by the images
    let extra = (width - gap * (row.len() - 1) - row.map(tile => tile.width).sum()) / row.len()
    let captions = row.map(tile => pixture-caption-height((tile.item,), tile.width + extra, options))
    let below = if options.valign == "below" { calc.max(..captions) } else { 0pt }
    pixture-row(row.map(tile => pixture-tile(tile.item, tile.width + extra, options.h, options, below: below)), gap)
  }), gap)
}

/* ── rhombus / hexagon ──────────────────────────────────────────────────── */

#let pixture-rhombus-clip(body, size, radius) = {
  let side = size / calc.sqrt(2)
  rotate(45deg, box(
    width: side, height: side, radius: calc.min(radius, side / 2), clip: true,
    place(center + horizon, rotate(-45deg, body)),
  ))
}

// A hexagon is where three strips overlap, each turned by 60 degrees. More strips between them round the corners.
// A box is a strip in two directions. The boxes are inside each other and Typst has a limit for this, so there are few
#let pixture-hexagon-clip(body, size, radius) = {
  let half = size / 2
  let round = calc.min(radius * calc.sqrt(3), half)
  let reach(turn) = {
    let to-corner = calc.abs(30 - calc.rem(turn, 60)) * 1deg
    (half - round) * calc.cos(to-corner) / calc.cos(30deg) + round
  }
  let last = 0deg
  for turn in if round > 0pt { range(0, 90, step: 15) } else { (0, 60, 120) } {
    let angle = turn * 1deg
    body = box(
      width: 2 * reach(turn), height: 2 * reach(turn + 90), clip: true,
      place(center + horizon, rotate(last - angle, body)),
    )
    last = angle
  }
  rotate(last, body)
}

#let pixture-shapes(items, options, hexagon: false) = {
  let (width, gap) = options
  let size = calc.min(options.h, width)
  let height = size
  let clip = pixture-rhombus-clip
  // Part of the shape in which captions and links fit
  let inner = (width: 50%, height: 50%)
  let overlap = 0.5
  if hexagon {
    size = calc.min(size, options.height / 1.1547)
    height = 1.1547 * size
    clip = pixture-hexagon-clip
    inner = (width: 80%, height: 60%)
    overlap = 0.2887
  }
  // The corners of a shape have the same radius
  let radius = pixture-size(options.radius.first(), size, height)

  let shape(item) = box(width: size, height: height, {
    let caption = none
    if options.valign != "none" and pixture-has-caption(item) {
      let side = if options.valign == "top" { top } else if options.valign == "center" { horizon } else { bottom }
      caption = {
        place(top + left, block(width: size, height: height, fill: pixture-shade(options.valign)))
        place(center + horizon, box(..inner, align(side, pixture-caption(
          item, 100%, options + (valign: "over"), inset: 0pt,
        ))))
      }
    }
    let body = box(width: size, height: height, {
      place(top + left, pixture-image(item, size, height))
      caption
    })
    place(center + horizon, clip(body, size, radius))
    if item.link != none { place(center + horizon, link(item.link, box(..inner))) }
  })

  // Every second row is moved by half a shape and has room for fewer
  let step = size + gap
  let full = pixture-count(width, size, gap)
  let short = calc.floor((width + gap - step / 2) / step + 0.001)
  let is-staggered = short > 0
  let rows = ()
  let i = 0
  while i < items.len() {
    let is-short = is-staggered and calc.odd(rows.len())
    let row = items.slice(i, calc.min(i + if is-short { short } else { full }, items.len()))
    rows.push(pad(
      left: if is-short { step / 2 } else { 0pt },
      pixture-row(row.map(shape), gap),
    ))
    i += row.len()
  }
  pixture-rows(rows, gap - if is-staggered { overlap * size } else { 0pt })
}

/* ── entry point ────────────────────────────────────────────────────────── */

#let pixture-gallery(items, options) = block(width: 100%, layout(space => {
  set align(top + left)
  set par(first-line-indent: 0pt)
  let options = options
  let width = calc.min(pixture-size(options.width, space.width, space.height), space.width)
  options.width = calc.max(width, 1pt)
  options.height = space.height
  options.gap = pixture-size(options.gap, width, space.height)
  options.w = calc.clamp(pixture-size(options.w, width, space.height).pt(), 1, options.width.pt()) * 1pt
  options.h = calc.max(pixture-size(options.h, width, space.height), 1pt)

  // Tiles are not higher than a page
  if options.valign == "below" {
    let caption = pixture-caption-height(items, options.w, options)
    options.h = calc.min(options.h, calc.max(options.height - caption, 1pt))
  } else {
    options.h = calc.min(options.h, options.height)
  }

  if options.layout == "fixed" { pixture-grid(items, options, fixed: true) }
  else if options.layout == "mosaic" { pixture-mosaic(items, options) }
  else if options.layout == "masonry" { pixture-masonry(items, options) }
  else if options.layout == "justified" { pixture-justified(items, options) }
  else if options.layout == "rhombus" { pixture-shapes(items, options) }
  else if options.layout == "hexagon" { pixture-shapes(items, options, hexagon: true) }
  else { pixture-grid(items, options) }
}))
