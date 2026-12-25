/* pixgallery.js: standalone gallery for Quarto pixture extension */
/* Adapted from the R pixture package (htmlwidgets) */

/* Only pixgallery_init is global, so that the names don't clash with other scripts on the page */
(function() {

  /* ── utilities ──────────────────────────────────────────────────────────── */

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str).replace(/[&<>"']/g, function(c) { return "&#" + c.charCodeAt(0) + ";"; });
  }

  function shuffle(items) {
    for (var i = items.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var item = items[i];
      items[i] = items[j];
      items[j] = item;
    }
  }

  /* Swiping over an element that scrolls sideways does not change the slide */
  function preventSwipe(element) {
    element.setAttribute("data-prevent-swipe", "");
  }

  /* The size depends on the content, such as "auto" or "fit-content" */
  function isContentSize(value) {
    return /auto|content/.test(value);
  }

  /* Convert any CSS length to pixels. Percentages are relative to the width of the gallery. Values that
     depend on the content, such as "auto", have no length, so the default is used */
  function toPixels(el, value, defaultValue) {
    if (isContentSize(value)) return defaultValue;
    if (/^-?[\d.]+$/.test(value)) value += "px";
    var probe = document.createElement("div");
    probe.style.cssText = "visibility:hidden;box-sizing:content-box;flex:none;height:0;max-width:none;margin:0;padding:0;border:0;";
    probe.style.width = value;
    if (!probe.style.width) return defaultValue;
    el.appendChild(probe);
    var pixels = parseFloat(getComputedStyle(probe).width);
    probe.remove();
    return isNaN(pixels) ? defaultValue : pixels;
  }

  /* Run 'update' when the gallery gets wider or narrower. The height is set by the layouts, so it is not used.
     The width is reset when the gallery is hidden, since the window can change size before it is shown again.
     'remove' is run when the gallery is taken off the page */
  function onWidthChange(el, update, remove) {
    var width = el.offsetWidth;
    var frame;
    var observer = new ResizeObserver(function() {
      cancelAnimationFrame(frame);
      if (!el.isConnected) {
        observer.disconnect();
        if (remove) remove();
        return;
      }
      frame = requestAnimationFrame(function() {
        if (el.offsetWidth === width) return;
        width = el.offsetWidth;
        if (width > 0) update();
      });
    });
    observer.observe(el);
  }

  /* Values separated by spaces or slashes. They can contain functions such as calc() */
  function splitValues(value) {
    var depth = 0;
    var values = [""];
    value.trim().split("").forEach(function(character) {
      if (character === "(") depth++;
      if (character === ")") depth--;
      if (depth === 0 && /[\s/]/.test(character)) values.push("");
      else values[values.length - 1] += character;
    });
    return values.filter(function(part) { return part !== ""; });
  }

  /* Columns that share the width of the gallery. They are never wider than the gallery */
  function fluidColumns(w) {
    return "repeat(auto-fit, minmax(min(" + w + ",100%),1fr))";
  }

  /* Link attributes: open in the lightbox, no link, or open an address */
  function linkAttributes(el, item) {
    if (item.link === false) return 'class="disabled"';
    if (item.link !== true) return 'href="' + escapeHtml(item.link) + '" target="_blank"';
    var description = item.lightboxCaption ? "<span>" + escapeHtml(item.lightboxCaption) + "</span>" : "";
    return 'href="' + escapeHtml(item.src) + '" class="glightbox" data-type="image" data-gallery="' + escapeHtml(el.id) +
      '" data-alt="' + escapeHtml(item.caption) + '" data-description="' + escapeHtml(description) + '"';
  }

  /* Fill the template once per image. The part from {#caption} to {/caption} is only used for images with a caption */
  function fillItems(template, el, x, sizes) {
    return x.items.map(function(item) {
      var hasCaption = item.caption !== "";
      var values = Object.assign({
        caption: item.caption,
        src: item.src,
        captionHalign: x.caption_halign,
        imageFit: "object-fit:" + (x.fit || "cover") + ";object-position:" + (x.position || "center") + ";",
        squareBelow: hasCaption ? "border-bottom-left-radius:0;border-bottom-right-radius:0;" : ""
      }, sizes);
      return template.replace(/\{#caption\}(.*?)\{\/caption\}/g, hasCaption ? "$1" : "").replace(/\{(\w+)\}/g, function(match, key) {
        if (key === "link") return linkAttributes(el, item);
        return key in values ? escapeHtml(values[key]) : match;
      });
    }).join("");
  }

  function hasCaptions(x) {
    return x.caption_valign !== "none" && x.items.some(function(item) { return item.caption !== ""; });
  }

  /* The lightbox shows the images of one gallery. On slides, it takes over the keyboard while it is open */
  function addLightbox(el, x) {
    if (!x.items.some(function(item) { return item.link === true; })) return;
    var options = Object.assign({ selector: "#" + CSS.escape(el.id) + " .glightbox" }, x.lightbox);
    /* The short captions on small screens are not escaped by GLightbox */
    var hasMarkup = x.items.some(function(item) { return /[<&]/.test(item.lightboxCaption); });
    if (hasMarkup) options.moreLength = 0;
    var lightbox = GLightbox(options);
    if (window.Reveal && Reveal.configure) {
      var keyboard;
      lightbox.on("open", function() {
        keyboard = Reveal.getConfig().keyboard;
        Reveal.configure({ keyboard: false });
      });
      lightbox.on("close", function() { Reveal.configure({ keyboard: keyboard }); });
    }
  }

  /* ── entry point ────────────────────────────────────────────────────────── */

  /* CSS variables for sizes in percent, and the pixels used if a size is not valid */
  var percentVariables = {
    h: { name: "--quarto-pixture-height", defaultValue: 200 },
    w: { name: "--quarto-pixture-width", defaultValue: 200 },
    row_gap: { name: "--quarto-pixture-row-gap", defaultValue: 5 },
    column_gap: { name: "--quarto-pixture-column-gap", defaultValue: 5 }
  };

  /* Names of the sizes in percent that CSS cannot use, or does not take from the width of the gallery.
     The shapes convert their sizes. Masonry has no height, and is the only layout where CSS cannot use the width */
  function percentSizes(x) {
    if (x.layout === "rhombus" || x.layout === "hexagon") return [];
    return [x.layout === "masonry" ? "w" : "h", "row_gap", "column_gap"].filter(function(size) {
      return /%/.test(x[size]);
    });
  }

  function pixgallery_base(el, x) {
    if (x.shuffle) shuffle(x.items);

    /* The first value is the space between rows, and the second the space between columns */
    var gaps = splitValues(x.gap || "5px");
    x = Object.assign({}, x, { row_gap: gaps[0], column_gap: gaps[1] || gaps[0] });

    /* The layouts use their default for sizes that are not valid */
    ["h", "w"].forEach(function(size) {
      if (x[size] != null && !CSS.supports("width", x[size])) x[size] = null;
    });

    /* Sizes in percent are relative to the width of the gallery, and are set in pixels. The layouts can
       measure the gallery, so the sizes are set first */
    var sizes = percentSizes(x);
    if (sizes.length > 0) {
      var values = Object.assign({}, x);
      sizes.forEach(function(size) { values[size] = "var(" + percentVariables[size].name + ")"; });
      var original = x;
      var setSizes = function() {
        sizes.forEach(function(size) {
          var variable = percentVariables[size];
          el.style.setProperty(variable.name, toPixels(el, original[size], variable.defaultValue) + "px");
        });
      };
      setSizes();
      onWidthChange(el, setSizes);
      x = values;
    }
    x.gap = x.row_gap + " " + x.column_gap;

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

    addLightbox(el, x);
  }

  /* ── grid / fixed ───────────────────────────────────────────────────────── */

  /* In this and the other layouts with columns, the number of columns depends on their width, so it cannot be
     a size such as "auto" */
  function pixgallery_grid(el, x, fixed) {
    var captionValign = hasCaptions(x) ? x.caption_valign : "none";
    var h = x.h;
    var w = x.w;
    var gap = x.gap;
    var borderRadius = x.border_radius;

    if (h == null) h = "200px";
    if (w == null || isContentSize(w)) w = "200px";

    /* Rows can grow to fit long captions. The image fills its cell, but only makes the row higher
       if the height of the rows depends on it */
    var overHeight = "height:{h};";
    if (!fixed) overHeight = isContentSize(h) ? "height:100%;" : "height:0;min-height:100%;";
    /* A long caption in the same row does not move the other captions off their images */
    var overStyle = ' style="border-radius:{borderRadius};' + (fixed ? "align-self:start;" : "") + '"';

    var temp;
    if (captionValign == "none") {
      temp = '<div class="quarto-pixture-child quarto-pixture-grid-child"><a {link}><img class="quarto-pixture-grid-image" style="border-radius:{borderRadius};height:{h};{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "below") {
      temp = '<div class="quarto-pixture-child quarto-pixture-grid-child quarto-pixture-grid-child-below" style="grid-template-rows:{h} 1fr;"><a {link}><img class="quarto-pixture-grid-image quarto-pixture-grid-image-below" style="border-radius:{borderRadius};{squareBelow}height:{h};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-below" style="border-radius:{borderRadius};border-top-left-radius:0;border-top-right-radius:0;text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-grid-child quarto-pixture-child-over"' + overStyle + '><a {link}><img class="quarto-pixture-grid-image quarto-pixture-grid-image-over" style="border-radius:{borderRadius};' + overHeight + '{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-top" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-grid-child quarto-pixture-child-over"' + overStyle + '><a {link}><img class="quarto-pixture-grid-image quarto-pixture-grid-image-over" style="border-radius:{borderRadius};' + overHeight + '{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-center" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-grid-child quarto-pixture-child-over"' + overStyle + '><a {link}><img class="quarto-pixture-grid-image quarto-pixture-grid-image-over" style="border-radius:{borderRadius};' + overHeight + '{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-bottom" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    }

    var newValues = fillItems(temp, el, x, { h: h, borderRadius: borderRadius });

    if (fixed) {
      el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-grid" style="gap:' + gap + ';grid-template-columns: repeat(auto-fit, ' + w + ');">' + newValues + '</div>';
    } else {
      if (captionValign == "none") {
        el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-grid" style="gap:' + gap + ';grid-template-columns: ' + fluidColumns(w) + ';grid-auto-rows:' + h + ';">' + newValues + '</div>';
      } else if (captionValign == "below") {
        el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-grid" style="gap:' + gap + ';grid-template-columns: ' + fluidColumns(w) + ';">' + newValues + '</div>';
      } else {
        el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-grid" style="gap:' + gap + ';grid-template-columns: ' + fluidColumns(w) + ';grid-auto-rows: minmax(' + h + ',1fr);">' + newValues + '</div>';
      }
    }
  }

  /* ── mosaic ──────────────────────────────────────────────────────────────── */

  function pixgallery_mosaic(el, x) {
    var captionValign = x.caption_valign;
    var h = x.h;
    var w = x.w;
    var gap = x.gap;
    var borderRadius = x.border_radius;

    if (h == null) h = "200px";
    if (w == null || isContentSize(w)) w = "200px";

    var captions = hasCaptions(x);
    /* The image does not make the row higher, unless the height of the rows depends on it */
    var imageCaption = isContentSize(h) ? "" : " quarto-pixture-mosaic-image-caption";

    var temp;
    if (!captions) {
      temp = '<div class="quarto-pixture-child quarto-pixture-mosaic-child"><a {link}><img class="quarto-pixture-mosaic-image" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "below") {
      temp = '<div class="quarto-pixture-child quarto-pixture-mosaic-child quarto-pixture-mosaic-child-below" style="grid-template-rows:minmax({h},1fr) min-content;"><a {link}><img class="quarto-pixture-mosaic-image' + imageCaption + '" style="border-radius:{borderRadius};{squareBelow}{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-below" style="border-radius:{borderRadius};border-top-left-radius:0;border-top-right-radius:0;text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-mosaic-child quarto-pixture-child-over" style="border-radius:{borderRadius};"><a {link}><img class="quarto-pixture-mosaic-image' + imageCaption + '" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-top" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-mosaic-child quarto-pixture-child-over" style="border-radius:{borderRadius};"><a {link}><img class="quarto-pixture-mosaic-image' + imageCaption + '" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-center" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-mosaic-child quarto-pixture-child-over" style="border-radius:{borderRadius};"><a {link}><img class="quarto-pixture-mosaic-image' + imageCaption + '" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-bottom" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    }

    var newValues = fillItems(temp, el, x, { h: h, borderRadius: borderRadius });

    /* Rows can grow to fit long captions */
    var rows = captions ? "minmax(" + h + ",auto)" : h;
    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-mosaic" style="gap:' + gap + ';grid-template-columns: ' + fluidColumns(w) + ';grid-auto-rows:' + rows + ';">' + newValues + '</div>';
    var gallery = el.firstElementChild;

    /* Wide images would add a narrow second column if there is only space for one. The columns are counted
       without wide images */
    function update() {
      gallery.classList.add("quarto-pixture-mosaic-single");
      var columns = getComputedStyle(gallery).gridTemplateColumns.split(" ").length;
      gallery.classList.toggle("quarto-pixture-mosaic-single", columns < 2);
    }
    update();
    onWidthChange(el, update);
  }

  /* ── masonry ─────────────────────────────────────────────────────────────── */

  function pixgallery_masonry(el, x) {
    var captionValign = x.caption_valign;
    var w = x.w;
    var borderRadius = x.border_radius;

    if (w == null || isContentSize(w)) w = "200px";

    var temp;
    if (!hasCaptions(x)) {
      temp = '<div class="quarto-pixture-child quarto-pixture-masonry-child" style="margin-bottom:{rowGap};"><a {link}><img class="quarto-pixture-masonry-image" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "below") {
      temp = '<div class="quarto-pixture-child quarto-pixture-masonry-child quarto-pixture-child-below" style="margin-bottom:{rowGap};"><a {link}><img class="quarto-pixture-masonry-image" style="border-radius:{borderRadius};{squareBelow}{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-below" style="border-radius:{borderRadius};border-top-left-radius:0;border-top-right-radius:0;text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-masonry-child quarto-pixture-child-over" style="border-radius:{borderRadius};margin-bottom:{rowGap};"><a {link}><img class="quarto-pixture-masonry-image" style="border-radius:{borderRadius}; height:100%;{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-top" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-masonry-child quarto-pixture-child-over" style="border-radius:{borderRadius};margin-bottom:{rowGap};"><a {link}><img class="quarto-pixture-masonry-image" style="border-radius:{borderRadius}; height:100%;{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-center" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-masonry-child quarto-pixture-child-over" style="border-radius:{borderRadius};margin-bottom:{rowGap};"><a {link}><img class="quarto-pixture-masonry-image" style="border-radius:{borderRadius}; height:100%;{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-bottom" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    }

    var newValues = fillItems(temp, el, x, { rowGap: x.row_gap, borderRadius: borderRadius });

    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-masonry" style="column-gap:' + x.column_gap + ';column-width:' + w + ';">' + newValues + '</div>';
  }

  /* ── justified ───────────────────────────────────────────────────────────── */

  function pixgallery_justified(el, x) {
    var captionValign = x.caption_valign;
    var h = x.h;
    var gap = x.gap;
    var borderRadius = x.border_radius;

    if (h == null) h = "200px";
    /* Images of different heights fill the height of the row, so that the captions are on the images */
    var linkHeight = isContentSize(h) ? "100%" : h;

    var temp;
    if (!hasCaptions(x)) {
      temp = '<div class="quarto-pixture-child quarto-pixture-justified-child"><a {link}><img class="quarto-pixture-justified-image" style="height:{h};border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "below") {
      temp = '<div class="quarto-pixture-child quarto-pixture-justified-child quarto-pixture-child-below"><a {link}><img class="quarto-pixture-justified-image" style="height:{h};border-radius:{borderRadius};{squareBelow}{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-below" style="border-radius:{borderRadius};border-top-left-radius:0;border-top-right-radius:0;text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-justified-over-child" style="border-radius:{borderRadius};"><a {link} style="height:{linkHeight};"><img class="quarto-pixture-justified-over-image" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-justified-caption-top" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-justified-over-child" style="border-radius:{borderRadius};"><a {link} style="height:{linkHeight};"><img class="quarto-pixture-justified-over-image" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-justified-caption-center" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-justified-over-child" style="border-radius:{borderRadius};"><a {link} style="height:{linkHeight};"><img class="quarto-pixture-justified-over-image" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-justified-caption-bottom" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    }

    var newValues = fillItems(temp, el, x, { h: h, linkHeight: linkHeight, borderRadius: borderRadius });

    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-justified" style="gap:' + gap + ';">' + newValues + '</div>';
  }

  /* ── elastic ─────────────────────────────────────────────────────────────── */

  function pixgallery_elastic(el, x) {
    var h = x.h;
    var gap = x.gap;
    var borderRadius = x.border_radius;

    /* The natural height would change with the width when an image is magnified */
    if (h == null || isContentSize(h)) h = "200px";

    var temp = '<div class="quarto-pixture-child quarto-pixture-elastic-child"><a {link}><img class="quarto-pixture-elastic-image" style="border-radius:{borderRadius};{imageFit}" src="{src}" alt="{caption}"></a></div>';

    var newValues = fillItems(temp, el, x, { borderRadius: borderRadius });

    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-elastic" style="height:' + h + ';gap:' + gap + ';">' + newValues + '</div>';
  }

  /* Sizes of the shapes in pixels. A shape is never wider than the gallery. Every second row is moved by half a
     shape. If such a row has no space for a shape, the shapes are below each other without overlap ('single').
     One pixel is added for rounding. There is the same space on all sides of a shape, which is half of the
     space between two shapes */
  function shapeSizes(outerEl, gallery, s, m) {
    var margin = toPixels(outerEl, m, 5) / 2;
    var width = parseFloat(getComputedStyle(gallery).width) || gallery.clientWidth;
    var size = Math.max(Math.min(toPixels(outerEl, s, 200), width - 2 * margin), 1);
    return { size: size, margin: margin, single: width < 1.5 * size + 3 * margin + 1 };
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
    /* At most half of an edge */
    radiusValue = Math.min(radiusValue, width * Math.SQRT1_2 / 2);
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

  function sizeRhombusGallery(outerEl, s, m, borderRadius) {
    var id = '#' + CSS.escape(outerEl.id);
    var gallerySelector = id + ' .quarto-pixture-rhombus';
    var containerSelector = id + ' .quarto-pixture-rhombus-container';
    var childSelector = id + ' .quarto-pixture-rhombus-child';
    var gallery = document.querySelector(gallerySelector);
    var container = document.querySelector(containerSelector);
    var children = document.querySelectorAll(childSelector);
    if (!gallery || !container || children.length === 0) return;

    var sizes = shapeSizes(outerEl, gallery, s, m);
    var sNumeric = sizes.size;
    var mNumeric = sizes.margin;
    var finalS = sNumeric + 'px';
    var finalM = mNumeric + 'px';
    /* The corners of a shape have the same radius */
    borderRadius = splitValues(borderRadius || "0px")[0];
    var finalBorderRadius = /%$/.test(borderRadius) ? borderRadius : toPixels(outerEl, borderRadius, 0) + 'px';
    var r = sNumeric + 4 * mNumeric - 2;
    var fontSize = getComputedStyle(outerEl).fontSize;

    children.forEach(function(child) {
      child.style.fontSize = fontSize;
      child.style.width = finalS;
      child.style.height = finalS;
      child.style.margin = finalM;
      child.style.marginBottom = sizes.single ? finalM : 'calc(' + finalM + ' - ' + finalS + ' * 0.5)';
      child.style.clipPath = createRoundedRhombus(finalS, finalBorderRadius);
      var captionDiv = child.querySelector('.quarto-pixture-rhombus-caption');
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

    var styleId = 'rhombus-gallery-dynamic-styles-' + id.replace(/[^a-zA-Z0-9]/g, '_');
    var styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      containerSelector + ' { overflow: hidden; overflow: clip; } ' +
      containerSelector + '::before { content: ""; width: ' + (sizes.single ? 0 : sNumeric / 2 + mNumeric) + 'px; float: left; height: 140%; shape-outside: repeating-linear-gradient(#0000 0 ' + (r - 3) + 'px, #000 0 ' + r + 'px); } ' +
      containerSelector + '::after { content: ""; display: table; clear: both; } ' +
      id + ' { height: auto !important; overflow: visible !important; } ' +
      gallerySelector + ' { overflow: visible; }';

    container.style.minHeight = '';
    var lastChild = children[children.length - 1];
    var bottom = lastChild.offsetTop + lastChild.offsetHeight;
    var actualBottom = bottom - container.offsetTop + mNumeric;
    container.style.minHeight = actualBottom + 'px';
    outerEl.style.setProperty('height', actualBottom + 'px', 'important');
    outerEl.style.setProperty('overflow', 'visible', 'important');
  }

  /* ── rhombus ─────────────────────────────────────────────────────────────── */

  function pixgallery_rhombus(el, x) {
    var h = x.h;
    var gap = x.row_gap;
    var borderRadius = x.border_radius;
    var captionValign = x.caption_valign;

    if (h == null) h = "200px";

    var temp;
    if (!hasCaptions(x)) {
      temp = '<div class="quarto-pixture-child quarto-pixture-rhombus-child"><a {link}><img class="quarto-pixture-rhombus-image" style="{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-rhombus-child"><a {link}><img class="quarto-pixture-rhombus-image" style="{imageFit}" src="{src}" alt="{caption}">{#caption}<div class="quarto-pixture-rhombus-caption quarto-pixture-rhombus-caption-top" style="text-align:{captionHalign};"><div class="quarto-pixture-rhombus-caption-inner">{caption}</div></div>{/caption}</a></div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-rhombus-child"><a {link}><img class="quarto-pixture-rhombus-image" style="{imageFit}" src="{src}" alt="{caption}">{#caption}<div class="quarto-pixture-rhombus-caption quarto-pixture-rhombus-caption-center" style="justify-content:{captionHalign};text-align:{captionHalign};"><div class="quarto-pixture-rhombus-caption-inner">{caption}</div></div>{/caption}</a></div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-rhombus-child"><a {link}><img class="quarto-pixture-rhombus-image" style="{imageFit}" src="{src}" alt="{caption}">{#caption}<div class="quarto-pixture-rhombus-caption quarto-pixture-rhombus-caption-bottom" style="text-align:{captionHalign};"><div class="quarto-pixture-rhombus-caption-inner">{caption}</div></div>{/caption}</a></div>';
    }

    var newValues = fillItems(temp, el, x, {});

    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-rhombus"><div class="quarto-pixture-rhombus-container">' + newValues + '<div style="clear:both;height:0;"></div></div></div>';

    function update() { sizeRhombusGallery(el, h, gap, borderRadius); }
    update();
    onWidthChange(el, update);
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
    /* At most half of an edge */
    radiusValue = Math.min(radiusValue, height / 4);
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

  function sizeHexagonGallery(outerEl, s, m, borderRadius) {
    var id = '#' + CSS.escape(outerEl.id);
    var gallerySelector = id + ' .quarto-pixture-hexagon';
    var containerSelector = id + ' .quarto-pixture-hexagon-container';
    var childSelector = id + ' .quarto-pixture-hexagon-child';
    var gallery = document.querySelector(gallerySelector);
    var container = document.querySelector(containerSelector);
    var children = document.querySelectorAll(childSelector);
    if (!gallery || !container || children.length === 0) return;

    var sizes = shapeSizes(outerEl, gallery, s, m);
    var sNumeric = sizes.size;
    var mNumeric = sizes.margin;
    var finalS = sNumeric + 'px';
    var finalM = mNumeric + 'px';
    /* The corners of a shape have the same radius */
    borderRadius = splitValues(borderRadius || "0px")[0];
    var finalBorderRadius = /%$/.test(borderRadius) ? borderRadius : toPixels(outerEl, borderRadius, 0) + 'px';
    var f = 1.732 * sNumeric + 4 * mNumeric - 1;
    var fontSize = getComputedStyle(outerEl).fontSize;

    children.forEach(function(child) {
      child.style.fontSize = fontSize;
      child.style.width = finalS;
      child.style.height = 'calc(' + finalS + ' * 1.1547)';
      child.style.margin = finalM;
      child.style.marginBottom = sizes.single ? finalM : 'calc(' + finalM + ' - ' + finalS + ' * 0.2885)';
      if (borderRadius && parseFloat(finalBorderRadius) > 0) {
        child.style.clipPath = createRoundedHexagon(finalS, finalBorderRadius);
      } else {
        child.style.clipPath = 'polygon(0% 25%, 0% 75%, 50% 100%, 100% 75%, 100% 25%, 50% 0%)';
      }
      var captionDiv = child.querySelector('.quarto-pixture-hexagon-caption');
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

    var styleId = 'hexagon-gallery-dynamic-styles-' + id.replace(/[^a-zA-Z0-9]/g, '_');
    var styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      containerSelector + ' { overflow: hidden; overflow: clip; font-size: 0; } ' +
      childSelector + ' { display: inline-block; } ' +
      containerSelector + '::before { content: ""; width: ' + (sizes.single ? 0 : sNumeric / 2 + mNumeric) + 'px; float: left; height: 120%; shape-outside: repeating-linear-gradient(#0000 0 calc(' + f + 'px - 3px), #000 0 ' + f + 'px); } ' +
      containerSelector + '::after { content: ""; display: table; clear: both; } ' +
      id + ' { height: auto !important; overflow: visible !important; } ' +
      gallerySelector + ' { overflow: visible; display: flex; }';

    container.style.minHeight = '';
    var lastChild = children[children.length - 1];
    var bottom = lastChild.offsetTop + lastChild.offsetHeight;
    var actualBottom = bottom - container.offsetTop + mNumeric;
    container.style.minHeight = actualBottom + 'px';
    outerEl.style.setProperty('height', actualBottom + 'px', 'important');
    outerEl.style.setProperty('overflow', 'visible', 'important');
  }

  /* ── hexagon ─────────────────────────────────────────────────────────────── */

  function pixgallery_hexagon(el, x) {
    var h = x.h;
    var gap = x.row_gap;
    var borderRadius = x.border_radius;
    var captionValign = x.caption_valign;

    if (h == null) h = "200px";

    var temp;
    if (!hasCaptions(x)) {
      temp = '<div class="quarto-pixture-child quarto-pixture-hexagon-child"><a {link}><img class="quarto-pixture-hexagon-image" style="{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-hexagon-child"><a {link}><img class="quarto-pixture-hexagon-image" style="{imageFit}" src="{src}" alt="{caption}">{#caption}<div class="quarto-pixture-hexagon-caption quarto-pixture-hexagon-caption-top" style="text-align:{captionHalign};"><div class="quarto-pixture-hexagon-caption-inner">{caption}</div></div>{/caption}</a></div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-hexagon-child"><a {link}><img class="quarto-pixture-hexagon-image" style="{imageFit}" src="{src}" alt="{caption}">{#caption}<div class="quarto-pixture-hexagon-caption quarto-pixture-hexagon-caption-center" style="justify-content:{captionHalign};text-align:{captionHalign};"><div class="quarto-pixture-hexagon-caption-inner">{caption}</div></div>{/caption}</a></div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-hexagon-child"><a {link}><img class="quarto-pixture-hexagon-image" style="{imageFit}" src="{src}" alt="{caption}">{#caption}<div class="quarto-pixture-hexagon-caption quarto-pixture-hexagon-caption-bottom" style="text-align:{captionHalign};"><div class="quarto-pixture-hexagon-caption-inner">{caption}</div></div>{/caption}</a></div>';
    }

    var newValues = fillItems(temp, el, x, {});

    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-hexagon"><div class="quarto-pixture-hexagon-container">' + newValues + '<div style="clear:both;height:0;"></div></div></div>';

    function update() { sizeHexagonGallery(el, h, gap, borderRadius); }
    update();
    onWidthChange(el, update);
  }

  /* ── scroll ──────────────────────────────────────────────────────────────── */

  /* Scroll by dragging with the mouse. Touch screens and touchpads scroll without it */
  function addDrag(track) {
    var start = null;
    var dragged = false;

    function stop() {
      start = null;
      track.classList.remove("quarto-pixture-scroll-dragged");
      /* The click comes after the button is released */
      setTimeout(function() { dragged = false; });
    }

    track.addEventListener("dragstart", function(event) { event.preventDefault(); });
    track.addEventListener("pointerdown", function(event) {
      if (event.pointerType === "mouse" && event.button === 0) start = { x: event.clientX, left: track.scrollLeft };
    });
    track.addEventListener("pointermove", function(event) {
      if (!start) return;
      if (event.buttons === 0) return stop();
      /* RevealJS changes the size of slides using a scale */
      var scale = track.getBoundingClientRect().width / track.offsetWidth || 1;
      var distance = (event.clientX - start.x) / scale;
      if (!dragged && Math.abs(distance) < 5) return;
      if (!dragged) {
        dragged = true;
        track.setPointerCapture(event.pointerId);
        track.classList.add("quarto-pixture-scroll-dragged");
      }
      track.scrollLeft = start.left - distance;
    });
    track.addEventListener("pointerup", stop);
    track.addEventListener("pointercancel", stop);
    /* Dragging does not open the image */
    track.addEventListener("click", function(event) {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  function pixgallery_scroll(el, x) {
    var captionValign = x.caption_valign;
    var h = x.h;
    var w = x.w;
    var gap = x.gap;
    var borderRadius = x.border_radius;

    if (h == null) h = "200px";
    if (w == null) w = "200px";

    var temp;
    if (!hasCaptions(x)) {
      temp = '<div class="quarto-pixture-child quarto-pixture-scroll-child" style="height:{h};width:{w};"><a {link}><img class="quarto-pixture-scroll-image" style="border-radius:{borderRadius};height:{h};{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign == "below") {
      temp = '<div class="quarto-pixture-child quarto-pixture-scroll-child quarto-pixture-scroll-child-below" style="grid-template-rows:{h} 1fr;width:{w};"><a {link}><img class="quarto-pixture-scroll-image quarto-pixture-scroll-image-below" style="border-radius:{borderRadius};{squareBelow}{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-below" style="border-radius:{borderRadius};border-top-left-radius:0;border-top-right-radius:0;text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "top") {
      temp = '<div class="quarto-pixture-child quarto-pixture-scroll-child quarto-pixture-child-over" style="border-radius:{borderRadius};height:{h};width:{w};"><a {link}><img class="quarto-pixture-scroll-image quarto-pixture-scroll-image-over" style="border-radius:{borderRadius};height:{h};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-top" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    } else if (captionValign == "center") {
      temp = '<div class="quarto-pixture-child quarto-pixture-scroll-child quarto-pixture-child-over" style="border-radius:{borderRadius};height:{h};width:{w};"><a {link}><img class="quarto-pixture-scroll-image quarto-pixture-scroll-image-over" style="border-radius:{borderRadius};height:{h};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-center" style="text-align:{captionHalign};height:{h};">{caption}</div>{/caption}</div>';
    } else {
      temp = '<div class="quarto-pixture-child quarto-pixture-scroll-child quarto-pixture-child-over" style="border-radius:{borderRadius};height:{h};width:{w};"><a {link}><img class="quarto-pixture-scroll-image quarto-pixture-scroll-image-over" style="border-radius:{borderRadius};height:{h};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-caption quarto-pixture-caption-bottom" style="text-align:{captionHalign};">{caption}</div>{/caption}</div>';
    }

    var newValues = fillItems(temp, el, x, { h: h, w: w, borderRadius: borderRadius });

    el.innerHTML = '<div class="quarto-pixture-gallery quarto-pixture-scroll" style="gap:' + gap + ';">' + newValues + '</div>';
    preventSwipe(el.firstElementChild);
    addDrag(el.firstElementChild);
  }

  /* ── carousel ───────────────────────────────────────────────────────────── */

  /* Dragging does not open the image. Glider only stops the click after a slow drag */
  function preventDragClick(track, glider) {
    var start = 0;
    track.addEventListener("mousedown", function(event) { start = event.clientX; }, true);
    track.addEventListener("click", function(event) {
      /* 'detail' is 0 if the link is opened using the keyboard */
      if (!glider.opt.draggable || event.detail === 0 || Math.abs(event.clientX - start) < 5) return;
      event.preventDefault();
      event.stopPropagation();
      glider.preventClick = false;
    }, true);
  }

  function pixgallery_carousel(el, x) {
    var h = x.h;
    var captionValign = x.caption_valign;
    /* Each image has half of the space on both sides */
    var gap = "calc(" + x.column_gap + " / 2)";
    var borderRadius = x.border_radius;

    if (h == null) h = "400px";
    if (borderRadius == null) borderRadius = "0px";

    var buttonLeft = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 477.175 477.175" xml:space="preserve"><path d="M145.188,238.575l215.5-215.5c5.3-5.3,5.3-13.8,0-19.1s-13.8-5.3-19.1,0l-225.1,225.1c-5.3,5.3-5.3,13.8,0,19.1l225.1,225c2.6,2.6,6.1,4,9.5,4s6.9-1.3,9.5-4c5.3-5.3,5.3-13.8,0-19.1L145.188,238.575z"></path></svg>';
    var buttonRight = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 477.175 477.175" xml:space="preserve"><path d="M360.731,229.075l-225.1-225.1c-5.3-5.3-13.8-5.3-19.1,0s-5.3,13.8,0,19.1l215.5,215.5l-215.5,215.5c-5.3,5.3-5.3,13.8,0,19.1c2.6,2.6,6.1,4,9.5,4c3.4,0,6.9-1.3,9.5-4l225.1-225.1C365.931,242.875,365.931,234.275,360.731,229.075z"></path></svg>';

    /* Images of the same height stay in line if one has a long caption */
    var overAlign = isContentSize(h) ? "" : ' style="align-content:start;"';

    var temp;
    if (!hasCaptions(x) || captionValign === "below") {
      temp = '<div class="quarto-pixture-carousel-child"><a {link}><img class="quarto-pixture-carousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};{imageFit}" src="{src}" alt="{caption}"></a></div>';
    } else if (captionValign === "top") {
      temp = '<div class="quarto-pixture-carousel-child quarto-pixture-carousel-child-over"' + overAlign + '><a {link}><img class="quarto-pixture-carousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-carousel-caption quarto-pixture-carousel-caption-top" style="text-align:{captionHalign};margin-right:{gap};margin-left:{gap};">{caption}</div>{/caption}</div>';
    } else if (captionValign === "center") {
      temp = '<div class="quarto-pixture-carousel-child quarto-pixture-carousel-child-over"' + overAlign + '><a {link}><img class="quarto-pixture-carousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-carousel-caption quarto-pixture-carousel-caption-center" style="text-align:{captionHalign};margin-right:{gap};margin-left:{gap};">{caption}</div>{/caption}</div>';
    } else {
      temp = '<div class="quarto-pixture-carousel-child quarto-pixture-carousel-child-over"' + overAlign + '><a {link}><img class="quarto-pixture-carousel-image" style="height:{h};padding-right:{gap};padding-left:{gap};{imageFit}" src="{src}" alt="{caption}"></a>{#caption}<div class="quarto-pixture-carousel-caption quarto-pixture-carousel-caption-bottom" style="text-align:{captionHalign};margin-right:{gap};margin-left:{gap};">{caption}</div>{/caption}</div>';
    }

    var newValues = fillItems(temp, el, x, { h: h, gap: gap });

    var html = '';
    html += '<div class="quarto-pixture-carousel glider-contain">';
    html += '<div class="glider" style="border-radius:' + borderRadius + ';">' + newValues + '</div>';
    html += '<div class="quarto-pixture-carousel-controls">';
    html += '<button type="button" aria-label="Previous" class="glider-prev">' + buttonLeft + '</button>';
    html += '<div role="tablist" class="dots"></div>';
    html += '<button type="button" aria-label="Next" class="glider-next">' + buttonRight + '</button>';
    html += '</div></div>';
    el.innerHTML = html;

    /* dots and arrows are always set here, also for breakpoints */
    var controls = {
      dots: el.querySelector('.dots'),
      arrows: {
        prev: el.querySelector('.glider-prev'),
        next: el.querySelector('.glider-next')
      }
    };
    var options = Object.assign({}, x.carousel, controls);
    options.responsive = (options.responsive || []).map(function(item) {
      return { breakpoint: item.breakpoint, settings: Object.assign({}, item.settings, controls) };
    });

    var track = el.querySelector('.glider');
    preventSwipe(track);

    var glider = new Glider(track, options);
    preventDragClick(track, glider);

    /* Option of the current breakpoint, or of the carousel */
    function currentOption(name) {
      var current = options.responsive.filter(function(item) { return item.breakpoint === glider.breakpoint; })[0];
      return current && name in current.settings ? current.settings[name] : options[name];
    }

    function update() {
      /* Glider cannot measure the images while they are hidden */
      if (track.clientWidth === 0) return;
      var slide = glider.slide;
      /* Glider replaces "auto" with a number, and keeps the number until the breakpoint changes */
      if (currentOption("slidesToScroll") === "auto") glider.opt.slidesToScroll = "auto";
      glider.refresh();
      /* The number of dots changes with the number of images shown */
      glider.buildDots();
      /* Glider scrolls later, and gets the current image wrong if it is refreshed again before that */
      if (glider.opt.resizeLock) track.scrollLeft = slide * glider.itemWidth;
      glider.updateControls();
    }

    /* Replaces the listener of Glider. Breakpoints depend on the width of the window */
    window.removeEventListener("resize", glider.resize);
    window.addEventListener("resize", update);
    onWidthChange(el, update, function() {
      window.removeEventListener("resize", update);
      glider.destroy();
    });
  }

  /* Draw a gallery from its images and options. Galleries in hidden tabs or slides are drawn when they are shown */
  window.pixgallery_init = function(id, config) {
    var el = document.getElementById(id);
    if (!el) return;

    config.items = Array.from(el.querySelectorAll(".quarto-pixture-sources img"), function(img, i) {
      /* Quarto corrects the addresses of links in the page, but not in the options */
      var anchor = img.closest(".quarto-pixture-sources a");
      return {
        src: img.getAttribute("src") || img.getAttribute("data-src"),
        caption: config.caption[i],
        link: anchor ? anchor.getAttribute("href") : config.link[i],
        lightboxCaption: config.caption_lightbox[i]
      };
    });

    if (el.offsetWidth > 0) {
      pixgallery_base(el, config);
      return;
    }
    var observer = new ResizeObserver(function() {
      if (el.offsetWidth === 0) return;
      observer.disconnect();
      pixgallery_base(el, config);
    });
    observer.observe(el);
  };
})();
