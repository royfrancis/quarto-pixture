/* pixgallery.js — standalone gallery for Quarto pixture extension */
/* Adapted from the R pixture package (htmlwidgets) */

/* ── utilities ──────────────────────────────────────────────────────────── */

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  var div = document.createElement("div");
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

function shuffle(path, caption, link, caption_lightbox) {
  var index = path.length;
  var rnd, tmp1, tmp2, tmp3, tmp4;
  var shuffleCaption = caption !== null && caption.length === path.length;
  var shuffleLink = link !== null && link.length === path.length;
  var shuffleCaptionLightbox = caption_lightbox !== null && caption_lightbox.length === path.length;

  while (index) {
    rnd = Math.floor(Math.random() * index);
    index -= 1;
    tmp1 = path[index]; path[index] = path[rnd]; path[rnd] = tmp1;
    if (shuffleCaption) { tmp2 = caption[index]; caption[index] = caption[rnd]; caption[rnd] = tmp2; }
    if (shuffleLink) { tmp3 = link[index]; link[index] = link[rnd]; link[rnd] = tmp3; }
    if (shuffleCaptionLightbox) { tmp4 = caption_lightbox[index]; caption_lightbox[index] = caption_lightbox[rnd]; caption_lightbox[rnd] = tmp4; }
  }
}

function normalizeCSSValue(value, defaultValue) {
  if (value == null) return defaultValue;
  if (typeof value === 'number' && !isNaN(value)) return value + 'px';
  if (typeof value === 'string') {
    var trimmed = value.trim();
    if (/^-?\d+\.?\d*(px|em|rem|vh|vw|%|pt|cm|mm|in|pc|ex|ch|vmin|vmax)$/.test(trimmed)) return trimmed;
    var num = parseFloat(trimmed);
    if (!isNaN(num)) return num + 'px';
  }
  return defaultValue;
}

/* ── entry point ────────────────────────────────────────────────────────── */

function pixgallery_base(el, x) {
  if (x.shuffle) shuffle(x.path, x.caption, x.link, x.caption_lightbox);

  switch (x.layout || "grid") {
    case "grid":      pixgallery_grid(el, x, false); break;
    case "fixed":     pixgallery_grid(el, x, true);  break;
    case "masonry":   pixgallery_masonry(el, x);      break;
    case "justified": pixgallery_justified(el, x);    break;
    case "elastic":   pixgallery_elastic(el, x);      break;
    case "mosaic":    pixgallery_mosaic(el, x);       break;
    case "rhombus":   pixgallery_rhombus(el, x);      break;
    case "scroll":    pixgallery_scroll(el, x);       break;
    case "hexagon":   pixgallery_hexagon(el, x);      break;
    case "carousel":  pixgallery_carousel(el, x);     break;
  }
}

/* ── grid / fixed ───────────────────────────────────────────────────────── */

function pixgallery_grid(el, x, fixed) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var w = x.w;
  var gap = x.gap;
  var borderRadius = x.border_radius;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";
  if (w == null) w = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-grid-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-grid-image" style="border-radius:{borderRadius};height:{h};" src="{src}"></a></div>';
  } else if (captionValign == "below") {
    if (fixed) {
      temp = '<div class="pixgallery-child pixgallery-grid-child pixgallery-child-below" id="pixgallery-{id}" style="grid-template-rows:{h} 1fr;"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-grid-image pixgallery-grid-image-below" style="border-radius:{borderRadius} {borderRadius} 0 0;height:{h};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-below" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
    } else {
      temp = '<div class="pixgallery-child pixgallery-grid-child pixgallery-grid-child-below" id="pixgallery-{id}" style="grid-template-rows:{h} 1fr;"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-grid-image pixgallery-grid-image-below" style="border-radius:{borderRadius} {borderRadius} 0 0;height:{h};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-below" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
    }
  } else if (captionValign == "top") {
    var imgH = fixed ? h : "100%";
    temp = '<div class="pixgallery-child pixgallery-grid-child pixgallery-child-over" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-grid-image pixgallery-grid-image-over" style="border-radius:{borderRadius};height:' + imgH + ';" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-top" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "center") {
    var imgH = fixed ? h : "100%";
    temp = '<div class="pixgallery-child pixgallery-grid-child pixgallery-child-over" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-grid-image pixgallery-grid-image-over" style="border-radius:{borderRadius};height:' + imgH + ';" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-center" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else {
    var imgH = fixed ? h : "100%";
    temp = '<div class="pixgallery-child pixgallery-grid-child pixgallery-child-over" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-grid-image pixgallery-grid-image-over" style="border-radius:{borderRadius};height:' + imgH + ';" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-bottom" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace(/\{id\}/g, el.id).replace(/\{h\}/g, h).replace(/\{w\}/g, w).replace(/\{borderRadius\}/g, borderRadius).replace(/\{src\}/g, src[i]);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c)).replace(/\{captionHalign\}/g, captionHalign);
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  if (fixed) {
    el.innerHTML = '<div class="pixgallery-gallery pixgallery-grid" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, ' + w + ');">' + newValues + '</div>';
  } else {
    if (captionValign == "none") {
      el.innerHTML = '<div class="pixgallery-gallery pixgallery-grid" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, minmax(' + w + ',1fr));grid-auto-rows:' + h + ';">' + newValues + '</div>';
    } else if (captionValign == "below") {
      el.innerHTML = '<div class="pixgallery-gallery pixgallery-grid" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, minmax(' + w + ',1fr));">' + newValues + '</div>';
    } else {
      el.innerHTML = '<div class="pixgallery-gallery pixgallery-grid" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, minmax(' + w + ',1fr));grid-auto-rows: minmax(' + h + ',1fr);">' + newValues + '</div>';
    }
  }

  if (link[0] === true) {
    var lightbox_options = Object.assign(x.lightbox || {});
    GLightbox(lightbox_options);
  }
}

/* ── mosaic ──────────────────────────────────────────────────────────────── */

function pixgallery_mosaic(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var w = x.w;
  var gap = x.gap;
  var borderRadius = x.border_radius;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";
  if (w == null) w = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-mosaic-child" id="pixgallery-{id}"><a class="glightbox" data-gallery="{id}" data-description="{caption2}" href="{url}"><img class="pixgallery-mosaic-image" style="border-radius:{borderRadius};" src="{src}"></a></div>';
  } else if (captionValign == "below") {
    temp = '<div class="pixgallery-child pixgallery-mosaic-child pixgallery-mosaic-child-below" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-mosaic-image" style="border-radius:{borderRadius} {borderRadius} 0 0;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-below" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "top") {
    temp = '<div class="pixgallery-child pixgallery-mosaic-child pixgallery-child-over" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-mosaic-image" style="border-radius:{borderRadius};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-top" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "center") {
    temp = '<div class="pixgallery-child pixgallery-mosaic-child pixgallery-child-over" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-mosaic-image" style="border-radius:{borderRadius};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-center" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else {
    temp = '<div class="pixgallery-child pixgallery-mosaic-child pixgallery-child-over" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-mosaic-image" style="border-radius:{borderRadius};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-bottom" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{h\}/g, h).replace(/\{w\}/g, w).replace(/\{borderRadius\}/g, borderRadius).replace(/\{src\}/g, src[i]);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c)).replace(/\{captionHalign\}/g, captionHalign);
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  if (captionValign == "none") {
    el.innerHTML = '<div class="pixgallery-gallery pixgallery-mosaic" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, minmax(' + w + ',1fr));grid-auto-rows:' + h + ';">' + newValues + '</div>';
  } else {
    el.innerHTML = '<div class="pixgallery-gallery pixgallery-mosaic" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, minmax(' + w + ',1fr));">' + newValues + '</div>';
  }

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }
}

/* ── masonry ─────────────────────────────────────────────────────────────── */

function pixgallery_masonry(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var w = x.w;
  var gap = x.gap;
  var borderRadius = x.border_radius;

  if (typeof link[0] !== 'boolean') urls = link;
  if (w == null) w = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-masonry-child" id="pixgallery-{id}" style="margin-bottom:{gap};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-masonry-image" style="border-radius:{borderRadius};" src="{src}"></a></div>';
  } else if (captionValign == "below") {
    temp = '<div class="pixgallery-child pixgallery-masonry-child pixgallery-child-below" id="pixgallery-{id}" style="margin-bottom:{gap};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-masonry-image" style="border-radius:{borderRadius} {borderRadius} 0 0;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-below" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "top") {
    temp = '<div class="pixgallery-child pixgallery-masonry-child pixgallery-child-over" id="pixgallery-{id}" style="margin-bottom:{gap};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-masonry-image" style="border-radius:{borderRadius}; height:100%;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-top" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "center") {
    temp = '<div class="pixgallery-child pixgallery-masonry-child pixgallery-child-over" id="pixgallery-{id}" style="margin-bottom:{gap};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-masonry-image" style="border-radius:{borderRadius}; height:100%;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-center" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else {
    temp = '<div class="pixgallery-child pixgallery-masonry-child pixgallery-child-over" id="pixgallery-{id}" style="margin-bottom:{gap};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-masonry-image" style="border-radius:{borderRadius}; height:100%;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-bottom" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{w\}/g, w).replace(/\{borderRadius\}/g, borderRadius).replace(/\{src\}/g, src[i]).replace(/\{gap\}/g, gap);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c)).replace(/\{captionHalign\}/g, captionHalign);
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  el.innerHTML = '<div class="pixgallery-gallery pixgallery-masonry" style="column-gap:' + gap + ';column-width:' + w + ';">' + newValues + '</div>';

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }
}

/* ── justified ───────────────────────────────────────────────────────────── */

function pixgallery_justified(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var gap = x.gap;
  var borderRadius = x.border_radius;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-justified-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-justified-image" style="height:{h};border-radius:{borderRadius};" src="{src}"></a></div>';
  } else if (captionValign == "below") {
    temp = '<div class="pixgallery-child pixgallery-justified-child pixgallery-child-below" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-justified-image" style="height:{h};border-radius:{borderRadius} {borderRadius} 0 0;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-below" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "top") {
    temp = '<div class="pixgallery-child pixgallery-justified-over-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}" style="height:{h};"><img class="pixgallery-justified-over-image" style="border-radius:{borderRadius};" src="{src}"></a><div class="pixgallery-caption pixgallery-justified-caption-top" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "center") {
    temp = '<div class="pixgallery-child pixgallery-justified-over-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}" style="height:{h};"><img class="pixgallery-justified-over-image" style="border-radius:{borderRadius};" src="{src}"></a><div class="pixgallery-caption pixgallery-justified-caption-center" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else {
    temp = '<div class="pixgallery-child pixgallery-justified-over-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}" style="height:{h};"><img class="pixgallery-justified-over-image" style="border-radius:{borderRadius};" src="{src}"></a><div class="pixgallery-caption pixgallery-justified-caption-bottom" style="border-radius:{borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{h\}/g, h).replace(/\{borderRadius\}/g, borderRadius).replace(/\{src\}/g, src[i]).replace(/\{gap\}/g, gap);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c)).replace(/\{captionHalign\}/g, captionHalign);
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  el.innerHTML = '<div class="pixgallery-gallery pixgallery-justified" style="gap:' + gap + ';">' + newValues + '</div>';

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }
}

/* ── elastic ─────────────────────────────────────────────────────────────── */

function pixgallery_elastic(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var gap = x.gap;
  var borderRadius = x.border_radius;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp = '<div class="pixgallery-child pixgallery-elastic-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-elastic-image" style="border-radius:{borderRadius};" src="{src}"></a></div>';

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{h\}/g, h).replace(/\{borderRadius\}/g, borderRadius).replace(/\{src\}/g, src[i]).replace(/\{gap\}/g, gap);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c));
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  el.innerHTML = '<div class="pixgallery-gallery pixgallery-elastic" style="height:' + h + ';gap:' + gap + ';">' + newValues + '</div>';

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }
}

/* ── rhombus helpers ─────────────────────────────────────────────────────── */

function createRoundedRhombus(size, radius) {
  var sizeValue = typeof size === 'number' ? size : parseFloat(size);
  var radiusValue;
  if (typeof radius === 'number') {
    radiusValue = radius;
  } else if (typeof radius === 'string') {
    var match = radius.match(/^([\d.]+)(.*)$/);
    if (match) {
      var value = parseFloat(match[1]);
      var unit = match[2] || 'px';
      switch (unit) {
        case 'px': radiusValue = value; break;
        case '%': radiusValue = (value / 100) * sizeValue; break;
        case 'em': case 'rem': radiusValue = value * 16; break;
        default: radiusValue = value;
      }
    }
  }
  var width = sizeValue, height = sizeValue;
  var cx = width / 2, cy = height / 2;
  var points = [
    { x: cx, y: 0 }, { x: width, y: cy },
    { x: cx, y: height }, { x: 0, y: cy }
  ];
  var path = '';
  for (var i = 0; i < points.length; i++) {
    var current = points[i];
    var next = points[(i + 1) % points.length];
    var prev = points[(i - 1 + points.length) % points.length];
    var dx1 = next.x - current.x, dy1 = next.y - current.y;
    var len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
    var dx2 = prev.x - current.x, dy2 = prev.y - current.y;
    var len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
    var nx1 = dx1 / len1, ny1 = dy1 / len1;
    var nx2 = dx2 / len2, ny2 = dy2 / len2;
    var p1 = { x: current.x + nx2 * radiusValue, y: current.y + ny2 * radiusValue };
    var p2 = { x: current.x + nx1 * radiusValue, y: current.y + ny1 * radiusValue };
    if (i === 0) path += 'M ' + p1.x + ' ' + p1.y + ' ';
    path += 'Q ' + current.x + ' ' + current.y + ' ' + p2.x + ' ' + p2.y + ' ';
    var nextP1 = { x: next.x - nx1 * radiusValue, y: next.y - ny1 * radiusValue };
    path += 'L ' + nextP1.x + ' ' + nextP1.y + ' ';
  }
  path += 'Z';
  return "path('" + path + "')";
}

function initRhombusGallery(id, s, m, borderRadius) {
  var gallerySelector = id + ' .pixgallery-rhombus';
  var containerSelector = id + ' .pixgallery-rhombus-container';
  var childSelector = id + ' .pixgallery-rhombus-child';
  var gallery = document.querySelector(gallerySelector);
  var container = document.querySelector(containerSelector);
  var children = document.querySelectorAll(childSelector);
  var outerEl = document.querySelector(id);
  if (!gallery || !container || children.length === 0) return;

  var finalS = normalizeCSSValue(s, '150px');
  var finalM = normalizeCSSValue(m, '4px');
  var finalBorderRadius = normalizeCSSValue(borderRadius, '0px');
  var sNumeric = parseFloat(finalS);
  var mNumeric = parseFloat(finalM);
  var r = sNumeric + 4 * mNumeric - 2;

  children.forEach(function(child) {
    child.style.width = finalS;
    child.style.height = finalS;
    child.style.margin = finalM;
    child.style.marginBottom = 'calc(' + finalM + ' - ' + finalS + ' * 0.5)';
    child.style.clipPath = createRoundedRhombus(finalS, finalBorderRadius);
    var captionDiv = child.querySelector('.pixgallery-rhombus-caption');
    if (captionDiv) captionDiv.style.clipPath = createRoundedRhombus(finalS, finalBorderRadius);
    var anchor = child.querySelector('a');
    if (anchor) {
      anchor.style.position = 'absolute';
      anchor.style.height = finalS;
      anchor.style.width = finalS;
      anchor.style.display = 'block';
      anchor.style.borderRadius = finalBorderRadius;
    }
  });

  var clearfix = document.createElement('div');
  clearfix.style.clear = 'both';
  clearfix.style.height = '0';
  container.appendChild(clearfix);

  var styleId = 'rhombus-gallery-dynamic-styles-' + id.replace(/[^a-zA-Z0-9]/g, '_');
  var styleEl = document.getElementById(styleId);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent =
    containerSelector + ' { overflow: hidden; } ' +
    containerSelector + '::before { content: ""; width: calc(' + finalS + ' / 2 + ' + finalM + '); float: left; height: 140%; shape-outside: repeating-linear-gradient(#0000 0 ' + (r - 3) + 'px, #000 0 ' + r + 'px); } ' +
    containerSelector + '::after { content: ""; display: table; clear: both; } ' +
    id + ' { height: auto !important; overflow: visible !important; } ' +
    gallerySelector + ' { overflow: visible; }';

  function updateHeight() {
    var lastChild = children[children.length - 1];
    if (lastChild) {
      var lastRect = lastChild.getBoundingClientRect();
      var containerRect = container.getBoundingClientRect();
      var actualBottom = lastRect.bottom - containerRect.top + (sNumeric * 0.5 - mNumeric);
      container.style.minHeight = actualBottom + 'px';
      if (outerEl) {
        outerEl.style.setProperty('height', (actualBottom + 20) + 'px', 'important');
        outerEl.style.setProperty('overflow', 'visible', 'important');
      }
    }
  }
  setTimeout(updateHeight, 100);
  var resizeTimeout;
  window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(updateHeight, 150);
  });
}

/* ── rhombus ─────────────────────────────────────────────────────────────── */

function pixgallery_rhombus(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var gap = x.gap;
  var borderRadius = x.border_radius;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-rhombus-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-rhombus-image" src="{src}"></a></div>';
  } else if (captionValign == "top") {
    temp = '<div class="pixgallery-child pixgallery-rhombus-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-rhombus-image" src="{src}"><div class="pixgallery-rhombus-caption pixgallery-rhombus-caption-top" style="justify-content:{captionHalign};"><div class="pixgallery-rhombus-caption-inner">{caption}</div></div></a></div>';
  } else if (captionValign == "center") {
    temp = '<div class="pixgallery-child pixgallery-rhombus-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-rhombus-image" src="{src}"><div class="pixgallery-rhombus-caption pixgallery-rhombus-caption-center" style="justify-content:{captionHalign};"><div class="pixgallery-rhombus-caption-inner">{caption}</div></div></a></div>';
  } else {
    temp = '<div class="pixgallery-child pixgallery-rhombus-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-rhombus-image" src="{src}"><div class="pixgallery-rhombus-caption pixgallery-rhombus-caption-bottom" style="justify-content:{captionHalign};"><div class="pixgallery-rhombus-caption-inner">{caption}</div></div></a></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{src\}/g, src[i]).replace(/\{captionHalign\}/g, captionHalign);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c));
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  el.innerHTML = '<div class="pixgallery-gallery pixgallery-rhombus"><div class="pixgallery-rhombus-container">' + newValues + '</div></div>';

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { initRhombusGallery('#' + el.id, h, gap, borderRadius); });
  } else {
    initRhombusGallery('#' + el.id, h, gap, borderRadius);
  }
}

/* ── hexagon helpers ─────────────────────────────────────────────────────── */

function createRoundedHexagon(size, radius) {
  var sizeValue = typeof size === 'number' ? size : parseFloat(size);
  var radiusValue;
  if (typeof radius === 'number') {
    radiusValue = radius;
  } else if (typeof radius === 'string') {
    var match = radius.match(/^([\d.]+)(.*)$/);
    if (match) {
      var value = parseFloat(match[1]);
      var unit = match[2] || 'px';
      switch (unit) {
        case 'px': radiusValue = value; break;
        case '%': radiusValue = (value / 100) * sizeValue; break;
        case 'em': case 'rem': radiusValue = value * 16; break;
        default: radiusValue = value;
      }
    }
  }
  var width = sizeValue;
  var height = sizeValue * 1.1547;
  var cx = width / 2;
  var points = [
    { x: cx, y: 0 }, { x: width, y: height * 0.25 },
    { x: width, y: height * 0.75 }, { x: cx, y: height },
    { x: 0, y: height * 0.75 }, { x: 0, y: height * 0.25 }
  ];
  var path = '';
  for (var i = 0; i < points.length; i++) {
    var current = points[i];
    var next = points[(i + 1) % points.length];
    var prev = points[(i - 1 + points.length) % points.length];
    var dx1 = next.x - current.x, dy1 = next.y - current.y;
    var len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
    var dx2 = prev.x - current.x, dy2 = prev.y - current.y;
    var len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
    var nx1 = dx1 / len1, ny1 = dy1 / len1;
    var nx2 = dx2 / len2, ny2 = dy2 / len2;
    var p1 = { x: current.x + nx2 * radiusValue, y: current.y + ny2 * radiusValue };
    var p2 = { x: current.x + nx1 * radiusValue, y: current.y + ny1 * radiusValue };
    if (i === 0) path += 'M ' + p1.x + ' ' + p1.y + ' ';
    path += 'Q ' + current.x + ' ' + current.y + ' ' + p2.x + ' ' + p2.y + ' ';
    var nextP1 = { x: next.x - nx1 * radiusValue, y: next.y - ny1 * radiusValue };
    path += 'L ' + nextP1.x + ' ' + nextP1.y + ' ';
  }
  path += 'Z';
  return "path('" + path + "')";
}

function initHexagonGallery(id, s, m, borderRadius) {
  var gallerySelector = id + ' .pixgallery-hexagon';
  var containerSelector = id + ' .pixgallery-hexagon-container';
  var childSelector = id + ' .pixgallery-hexagon-child';
  var gallery = document.querySelector(gallerySelector);
  var container = document.querySelector(containerSelector);
  var children = document.querySelectorAll(childSelector);
  var outerEl = document.querySelector(id);
  if (!gallery || !container || children.length === 0) return;

  var finalS = normalizeCSSValue(s, '150px');
  var finalM = normalizeCSSValue(m, '4px');
  var finalBorderRadius = normalizeCSSValue(borderRadius, '0px');
  var sNumeric = parseFloat(finalS);
  var mNumeric = parseFloat(finalM);
  var f = 1.732 * sNumeric + 4 * mNumeric - 1;

  children.forEach(function(child) {
    child.style.width = finalS;
    child.style.height = 'calc(' + finalS + ' * 1.1547)';
    child.style.margin = finalM;
    child.style.marginBottom = 'calc(' + finalM + ' - ' + finalS + ' * 0.2885)';
    if (borderRadius && parseFloat(finalBorderRadius) > 0) {
      child.style.clipPath = createRoundedHexagon(finalS, finalBorderRadius);
    } else {
      child.style.clipPath = 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)';
    }
    var captionDiv = child.querySelector('.pixgallery-hexagon-caption');
    if (captionDiv) {
      if (borderRadius && parseFloat(finalBorderRadius) > 0) {
        captionDiv.style.clipPath = createRoundedHexagon(finalS, finalBorderRadius);
      } else {
        captionDiv.style.clipPath = 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)';
      }
    }
    var anchor = child.querySelector('a');
    if (anchor) {
      anchor.style.position = 'absolute';
      anchor.style.height = 'calc(' + finalS + ' * 1.1547)';
      anchor.style.width = finalS;
      anchor.style.display = 'block';
      anchor.style.borderRadius = finalBorderRadius;
    }
  });

  var clearfix = document.createElement('div');
  clearfix.style.clear = 'both';
  clearfix.style.height = '0';
  container.appendChild(clearfix);

  var styleId = 'hexagon-gallery-dynamic-styles-' + id.replace(/[^a-zA-Z0-9]/g, '_');
  var styleEl = document.getElementById(styleId);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent =
    containerSelector + ' { overflow: hidden; font-size: 0; } ' +
    childSelector + ' { display: inline-block; font-size: initial; } ' +
    containerSelector + '::before { content: ""; width: calc(' + finalS + ' / 2 + ' + finalM + '); float: left; height: 120%; shape-outside: repeating-linear-gradient(#0000 0 calc(' + f + 'px - 3px), #000 0 ' + f + 'px); } ' +
    containerSelector + '::after { content: ""; display: table; clear: both; } ' +
    id + ' { height: auto !important; overflow: visible !important; } ' +
    gallerySelector + ' { overflow: visible; display: flex; }';

  function updateHeight() {
    var lastChild = children[children.length - 1];
    if (lastChild) {
      var lastRect = lastChild.getBoundingClientRect();
      var containerRect = container.getBoundingClientRect();
      var actualBottom = lastRect.bottom - containerRect.top + (sNumeric * 0.2885 - mNumeric);
      container.style.minHeight = actualBottom + 'px';
      if (outerEl) {
        outerEl.style.setProperty('height', (actualBottom + 20) + 'px', 'important');
        outerEl.style.setProperty('overflow', 'visible', 'important');
      }
    }
  }
  setTimeout(updateHeight, 100);
  var resizeTimeout;
  window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(updateHeight, 150);
  });
}

/* ── hexagon ─────────────────────────────────────────────────────────────── */

function pixgallery_hexagon(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var gap = x.gap;
  var borderRadius = x.border_radius;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-hexagon-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-hexagon-image" src="{src}"></a></div>';
  } else if (captionValign == "top") {
    temp = '<div class="pixgallery-child pixgallery-hexagon-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-hexagon-image" src="{src}"><div class="pixgallery-hexagon-caption pixgallery-hexagon-caption-top" style="justify-content:{captionHalign};"><div class="pixgallery-hexagon-caption-inner">{caption}</div></div></a></div>';
  } else if (captionValign == "center") {
    temp = '<div class="pixgallery-child pixgallery-hexagon-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-hexagon-image" src="{src}"><div class="pixgallery-hexagon-caption pixgallery-hexagon-caption-center" style="justify-content:{captionHalign};"><div class="pixgallery-hexagon-caption-inner">{caption}</div></div></a></div>';
  } else {
    temp = '<div class="pixgallery-child pixgallery-hexagon-child" id="pixgallery-{id}"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-hexagon-image" src="{src}"><div class="pixgallery-hexagon-caption pixgallery-hexagon-caption-bottom" style="justify-content:{captionHalign};"><div class="pixgallery-hexagon-caption-inner">{caption}</div></div></a></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{src\}/g, src[i]).replace(/\{captionHalign\}/g, captionHalign);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c));
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  el.innerHTML = '<div class="pixgallery-gallery pixgallery-hexagon"><div class="pixgallery-hexagon-container">' + newValues + '</div></div>';

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { initHexagonGallery('#' + el.id, h, gap, borderRadius); });
  } else {
    initHexagonGallery('#' + el.id, h, gap, borderRadius);
  }
}

/* ── scroll ──────────────────────────────────────────────────────────────── */

function pixgallery_scroll(el, x) {
  var urls = x.path;
  var src = x.path;
  var caption = x.caption;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var h = x.h;
  var w = x.w;
  var gap = x.gap;
  var borderRadius = x.border_radius;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "200px";
  if (w == null) w = "200px";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var temp;
  if (caption.length === 0 || captionValign == "none") {
    temp = '<div class="pixgallery-child pixgallery-scroll-child" id="pixgallery-{id}" style="height:{h};width:{w};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-scroll-image" style="border-radius:{borderRadius};height:{h};width:{w};" src="{src}"></a></div>';
  } else if (captionValign == "below") {
    temp = '<div class="pixgallery-child pixgallery-scroll-child pixgallery-scroll-child-below" id="pixgallery-{id}" style="grid-template-rows:{h} 1fr;width:{w};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-scroll-image pixgallery-scroll-image-below" style="border-radius:{borderRadius} {borderRadius} 0 0;" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-below" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  } else if (captionValign == "top") {
    temp = '<div class="pixgallery-child pixgallery-scroll-child pixgallery-child-over" id="pixgallery-{id}" style="height:{h};width:{w};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-scroll-image pixgallery-scroll-image-over" style="border-radius:{borderRadius};height:{h};width:{w};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-top" style="border-radius:{borderRadius};text-align:{captionHalign};height:{h};">{caption}</div></div>';
  } else if (captionValign == "center") {
    temp = '<div class="pixgallery-child pixgallery-scroll-child pixgallery-child-over" id="pixgallery-{id}" style="height:{h};width:{w};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-scroll-image pixgallery-scroll-image-over" style="border-radius:{borderRadius};height:{h};width:{w};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-center" style="border-radius:{borderRadius};text-align:{captionHalign};height:{h};">{caption}</div></div>';
  } else {
    temp = '<div class="pixgallery-child pixgallery-scroll-child pixgallery-child-over" id="pixgallery-{id}" style="height:{h};width:{w};"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixgallery-scroll-image pixgallery-scroll-image-over" style="border-radius:{borderRadius};height:{h};width:{w};" src="{src}"></a><div class="pixgallery-caption pixgallery-caption-bottom" style="border-radius:0 0 {borderRadius} {borderRadius};text-align:{captionHalign};">{caption}</div></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace("{id}", el.id).replace(/\{h\}/g, h).replace(/\{w\}/g, w).replace(/\{borderRadius\}/g, borderRadius).replace(/\{src\}/g, src[i]);
    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }
    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c)).replace(/\{captionHalign\}/g, captionHalign);
    }
    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }
    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  el.innerHTML = '<div class="pixgallery-gallery pixgallery-scroll" style="gap:' + gap + ';">' + newValues + '</div>';

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }
}

/* ── carousel ───────────────────────────────────────────────────────────── */

function pixgallery_carousel(el, x) {
  var urls = x.path;
  var src = x.path;
  var h = x.h;
  var caption = x.caption;
  var captionValign = x.caption_valign;
  var captionHalign = x.caption_halign;
  var link = x.link;
  var captionLightbox = x.caption_lightbox;
  var gap = x.gap;
  var borderRadius = x.border_radius;
  var fit = x.fit;
  var position = x.position;

  if (typeof link[0] !== 'boolean') urls = link;
  if (h == null) h = "400px";
  if (gap == null) gap = "0px";
  if (borderRadius == null) borderRadius = "0px";
  if (fit == null || fit === "") fit = "cover";
  if (position == null || position === "") position = "center";

  var caption2;
  if (typeof captionLightbox[0] === 'boolean') {
    caption2 = captionLightbox[0] === true ? caption : new Array(1).fill("");
  } else {
    caption2 = captionLightbox;
  }

  var buttonLeft = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 477.175 477.175" xml:space="preserve"><defs><filter id="thicken"><feMorphology operator="dilate" radius="0.5"/></filter></defs><g filter="url(#thicken)"><path d="M145.188,238.575l215.5-215.5c5.3-5.3,5.3-13.8,0-19.1s-13.8-5.3-19.1,0l-225.1,225.1c-5.3,5.3-5.3,13.8,0,19.1l225.1,225c2.6,2.6,6.1,4,9.5,4s6.9-1.3,9.5-4c5.3-5.3,5.3-13.8,0-19.1L145.188,238.575z"></path></g></svg>';
  var buttonRight = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 477.175 477.175" xml:space="preserve"><defs><filter id="thicken2"><feMorphology operator="dilate" radius="0.5"/></filter></defs><g filter="url(#thicken2)"><path d="M360.731,229.075l-225.1-225.1c-5.3-5.3-13.8-5.3-19.1,0s-5.3,13.8,0,19.1l215.5,215.5l-215.5,215.5c-5.3,5.3-5.3,13.8,0,19.1c2.6,2.6,6.1,4,9.5,4c3.4,0,6.9-1.3,9.5-4l225.1-225.1C365.931,242.875,365.931,234.275,360.731,229.075z"></path></g></svg>';

  var temp;
  if (caption.length === 0 || captionValign === "none" || captionValign === "below") {
    temp = '<div id="pixcarousel-{id}-child" class="pixcarousel-child"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixcarousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};object-fit:{fit};-o-object-fit:{fit};object-position:{position};" src="{src}"></a></div>';
  } else if (captionValign === "top") {
    temp = '<div id="pixcarousel-{id}-child" class="pixcarousel-child pixcarousel-child-over"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixcarousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};object-fit:{fit};-o-object-fit:{fit};object-position:{position};" src="{src}"></a><div class="pixcarousel-caption pixcarousel-caption-top" style="text-align:{captionHalign};margin-right:{gap};margin-left:{gap};">{caption}</div></div>';
  } else if (captionValign === "center") {
    temp = '<div id="pixcarousel-{id}-child" class="pixcarousel-child pixcarousel-child-over"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixcarousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};object-fit:{fit};-o-object-fit:{fit};object-position:{position};" src="{src}"></a><div class="pixcarousel-caption pixcarousel-caption-center" style="text-align:{captionHalign};margin-right:{gap};margin-left:{gap};">{caption}</div></div>';
  } else {
    temp = '<div id="pixcarousel-{id}-child" class="pixcarousel-child pixcarousel-child-over"><a href="{url}" class="glightbox" data-gallery="{id}" data-description="{caption2}"><img class="pixcarousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};object-fit:{fit};-o-object-fit:{fit};object-position:{position};" src="{src}"></a><div class="pixcarousel-caption pixcarousel-caption-bottom" style="text-align:{captionHalign};margin-right:{gap};margin-left:{gap};">{caption}</div></div>';
  }

  var newValues = '', limitItem = src.length;
  for (var i = 0; i < limitItem; ++i) {
    var newValue = temp.replace(/\{id\}/g, el.id).replace(/\{src\}/g, src[i]).replace(/\{h\}/g, h).replace(/\{gap\}/g, gap).replace(/\{fit\}/g, fit).replace(/\{position\}/g, position);

    if (typeof link[0] !== 'boolean') {
      newValue = newValue.replace('class="glightbox"', 'target="_blank"');
    } else if (typeof link[0] == 'boolean' && link[0] === false) {
      newValue = newValue.replace('href="{url}"', 'class="disabled"').replace('class="glightbox"', '');
    }

    if (caption.length !== 0) {
      var c = (caption[i] === null || caption[i] === undefined) ? "" : caption[i];
      newValue = newValue.replace(/\{caption\}/g, escapeHtml(c)).replace(/\{captionHalign\}/g, captionHalign);
    }

    if (caption2.length !== 0) {
      var c2 = (caption2[i] === null || caption2[i] === undefined) ? "" : caption2[i];
      newValue = newValue.replace(/\{caption2\}/g, escapeHtml(c2));
    } else {
      newValue = newValue.replace('data-description="{caption2}"', '');
    }

    newValues += newValue.replace(/\{url\}/g, urls[i]);
  }

  var html = '';
  html += '<div class="pixcarousel glider-contain">';
  html += '<div id="pixcarousel-' + el.id + '" class="glider" style="border-radius:' + borderRadius + ';">' + newValues + '</div>';
  html += '<div class="pixcarousel-controls">';
  html += '<button aria-label="Previous" id="pixcarousel-' + el.id + '-glider-prev" class="glider-prev">' + buttonLeft + '</button>';
  html += '<div role="tablist" id="pixcarousel-' + el.id + '-dots" class="dots"></div>';
  html += '<button aria-label="Next" id="pixcarousel-' + el.id + '-glider-next" class="glider-next">' + buttonRight + '</button>';
  html += '</div></div>';
  el.innerHTML = html;

  var carouselDefault = Object.assign({}, x.carousel || {});
  carouselDefault.dots = '#pixcarousel-' + el.id + '-dots';
  carouselDefault.arrows = {
    prev: '#pixcarousel-' + el.id + '-glider-prev',
    next: '#pixcarousel-' + el.id + '-glider-next'
  };

  new Glider(document.querySelector('#pixcarousel-' + el.id + '.glider'), carouselDefault);

  if (link[0] === true) {
    GLightbox(Object.assign(x.lightbox || {}));
  }
}

if (typeof window !== "undefined") {
  window.pixgallery_base = pixgallery_base;
}
