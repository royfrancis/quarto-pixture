--- @module pixture
--- Quarto shortcode extension for image galleries.
--- Usage: {{< pixture gallery-name >}}

local deps_added = false
local reveal_deps_added = false
local typst_deps_added = false
local gallery_counter = 0
local used_ids = {}
local caption_valigns = { none = true, top = true, center = true, bottom = true, below = true }
local caption_haligns = { left = true, center = true, right = true }
local layouts = {
  grid = true,
  fixed = true,
  mosaic = true,
  elastic = true,
  masonry = true,
  scroll = true,
  justified = true,
  rhombus = true,
  hexagon = true,
  carousel = true,
}
-- Layouts that can be drawn on paper. The others are interactive
local typst_layouts = {
  grid = true,
  fixed = true,
  mosaic = true,
  masonry = true,
  justified = true,
  rhombus = true,
  hexagon = true,
}
local gallery_options = {
  paths = true, path = true, caption = true, layout = true, h = true, w = true,
  fit = true, position = true, gap = true, link = true, shuffle = true,
  carousel = true, lightbox = true, width = true, height = true,
  ["caption-valign"] = true, caption_valign = true,
  ["caption-halign"] = true, caption_halign = true,
  ["border-radius"] = true, border_radius = true,
  ["caption-lightbox"] = true, caption_lightbox = true,
  ["element-id"] = true, element_id = true, elementId = true,
}
local image_options = {
  path = true, src = true, caption = true, link = true,
  ["caption-lightbox"] = true, caption_lightbox = true,
}

local function escape_html_attr(s)
  if s == nil then return "" end
  s = tostring(s)
  s = s:gsub("&", "&amp;")
  s = s:gsub('"', "&quot;")
  s = s:gsub("'", "&#39;")
  s = s:gsub("<", "&lt;")
  s = s:gsub(">", "&gt;")
  return s
end

local function html_message_to_text(s)
  if s == nil then return "" end
  s = tostring(s)
  s = s:gsub("<code>", "`"):gsub("</code>", "`")
  s = s:gsub("<[^>]+>", "")
  s = s:gsub("&lt;", "<"):gsub("&gt;", ">")
  s = s:gsub("&quot;", '"'):gsub("&#39;", "'"):gsub("&amp;", "&")
  return s
end

local function is_html_output()
  return quarto.doc.is_format("html:js") or quarto.doc.is_format("revealjs")
end

local function text_to_inlines(s)
  if s == nil or s == "" then return pandoc.Inlines({}) end
  if quarto.utils and quarto.utils.string_to_inlines then
    return quarto.utils.string_to_inlines(s)
  end
  return pandoc.Inlines({ pandoc.Str(s) })
end

local function add_deps()
  if deps_added then return end
  deps_added = true
  quarto.doc.add_html_dependency({
    -- Quarto has a dependency called "glightbox" with other styles, which this one would replace
    name = "quarto-pixture-glightbox",
    version = "3.3.1",
    scripts = { "assets/glightbox.min.js" },
    stylesheets = { "assets/glightbox.min.css" },
  })
  quarto.doc.add_html_dependency({
    name = "glider",
    version = "1.7.8",
    scripts = { "assets/glider.js" },
    stylesheets = { "assets/glider.css" },
  })
  quarto.doc.add_html_dependency({
    name = "quarto-pixture",
    version = "1.0.0",
    scripts = { "assets/pixgallery.js" },
    stylesheets = { "assets/pixgallery.css" },
  })
end

local function add_revealjs_deps()
  add_deps()
  if reveal_deps_added then return end
  reveal_deps_added = true
  quarto.doc.add_html_dependency({
    name = "quarto-pixture-revealjs",
    version = "1.0.0",
    stylesheets = { "assets/pixgallery-revealjs.css" },
  })
end

local function add_typst_deps()
  if typst_deps_added then return end
  typst_deps_added = true
  quarto.doc.include_file("in-header", "assets/pixgallery.typ")
end

local function stringify(val)
  if val == nil then return nil end
  if type(val) == "string" then return val end
  if type(val) == "number" or type(val) == "boolean" then return tostring(val) end
  local t = pandoc.utils.type(val)
  if t == "boolean" then return tostring(val) end
  if t == "Inlines" or t == "Blocks" then return pandoc.utils.stringify(val) end
  return pandoc.utils.stringify(val)
end

local function get_kwarg(kwargs, key)
  if kwargs == nil then return nil end
  local val = kwargs[key]
  if val == nil then return nil end
  local s = stringify(val)
  if s == "" then return nil end
  return s
end

-- Same form as values in YAML, where null is an empty string and "" is empty text
local function json_to_meta(value)
  if value == pandoc.json.null then return "" end
  if value == "" then return pandoc.Inlines({}) end
  if type(value) == "number" then return math.tointeger(value) or value end
  if type(value) ~= "table" then return value end
  local out = {}
  for key, item in pairs(value) do out[key] = json_to_meta(item) end
  return out
end

local text_options = {
  caption = true, ["caption-lightbox"] = true, caption_lightbox = true,
}

-- Lists and groups of options are written as JSON. Captions can also start with a bracket
local function parse_kwarg_value(key, s)
  local first = s:sub(1, 1)
  if first ~= "[" and (first ~= "{" or text_options[key]) then return s end
  local ok, decoded = pcall(pandoc.json.decode, s, false)
  if ok and type(decoded) == "table" then return json_to_meta(decoded) end
  if text_options[key] and not s:match('^%[%s*"') then return s end
  return nil, "is not valid JSON"
end

local function inline_gallery_from_kwargs(kwargs)
  local out = {}
  local has_any = false
  for key, _ in pairs(kwargs or {}) do
    local s = get_kwarg(kwargs, key)
    if s ~= nil then
      local value, err = parse_kwarg_value(key, s)
      if err then return nil, "<code>" .. escape_html_attr(key) .. "</code> " .. err end
      out[key] = value
      has_any = true
    end
  end
  if not has_any then return nil, "inline shortcode call has no usable parameters" end
  return out
end

local function meta_bool(val)
  if val == nil then return nil end
  if type(val) == "boolean" then return val end
  local t = pandoc.utils.type(val)
  if t == "boolean" then return val end
  local s = pandoc.utils.stringify(val)
  if s == "true" then return true end
  if s == "false" then return false end
  return nil
end

local function error_block(message)
  quarto.log.warning("pixture: " .. html_message_to_text(message))
  if not is_html_output() then
    return pandoc.Para({
      pandoc.Strong({ pandoc.Str("Pixture"), pandoc.Space(), pandoc.Str("Error:") }),
      pandoc.Space(),
      table.unpack(text_to_inlines(html_message_to_text(message))),
    })
  end
  if quarto.doc.is_format("revealjs") then add_revealjs_deps() else add_deps() end
  return pandoc.RawBlock("html",
    '<div class="quarto-pixture-error"><strong>Pixture Error:</strong> ' .. message .. '</div>')
end

local function is_array(tbl)
  if type(tbl) ~= "table" then return false end
  local count = 0
  for k, _ in pairs(tbl) do
    if type(k) ~= "number" then return false end
    count = count + 1
  end
  return count == #tbl
end

local function meta_get(tbl, ...)
  if tbl == nil then return nil end
  for _, key in ipairs({...}) do
    if tbl[key] ~= nil then return tbl[key] end
  end
  return nil
end

local function is_text(value)
  local ptype = pandoc.utils.type(value)
  return ptype == "Inlines" or ptype == "Blocks"
end

local function is_list(value)
  return type(value) == "table" and not is_text(value) and is_array(value)
end

local function is_map(value)
  return type(value) == "table" and not is_text(value) and not (is_array(value) and #value > 0)
end

-- Remove options without a value, so that the default applies. Empty text in 'caption-lightbox' hides the caption
local function without_empty(options)
  local out = {}
  for key, value in pairs(options) do
    local is_lightbox_caption = key == "caption-lightbox" or key == "caption_lightbox"
    local is_empty = value == "" or (not is_lightbox_caption and is_text(value) and stringify(value) == "")
    if not is_empty then out[key] = value end
  end
  return out
end

local function list_from_meta(value)
  if value == nil then return nil end
  if is_list(value) then
    local out = {}
    for _, item in ipairs(value) do
      table.insert(out, stringify(item))
    end
    return out
  end
  return { stringify(value) }
end

local function file_exists(path)
  local file = io.open(path, "r")
  if file then file:close() end
  return file ~= nil
end

local source_text

local function read_source()
  if source_text == nil then
    local file = io.open(quarto.doc.input_file, "r")
    source_text = file and file:read("a") or ""
    if file then file:close() end
  end
  return source_text
end

-- Characters that Markdown removes around formatted text. Text with emphasis has the ones in 'emphasis'
local markdown_marks = { Subscript = "~", Superscript = "^", Strikeout = "~~" }

local function inlines_to_markdown(inlines, emphasis)
  local out = {}
  for _, inline in ipairs(inlines) do
    local mark = markdown_marks[inline.t]
    if inline.t == "Emph" then mark = emphasis end
    if inline.t == "Strong" then mark = emphasis .. emphasis end
    if inline.t == "Quoted" then mark = inline.quotetype == "SingleQuote" and "'" or '"' end
    if mark then
      table.insert(out, mark .. inlines_to_markdown(inline.content, emphasis) .. mark)
    elseif inline.t == "Math" then
      mark = inline.mathtype == "DisplayMath" and "$$" or "$"
      table.insert(out, mark .. inline.text .. mark)
    elseif inline.t == "Code" then
      table.insert(out, "`" .. inline.text .. "`")
    elseif inline.t == "RawInline" then
      table.insert(out, inline.text)
    else
      table.insert(out, pandoc.utils.stringify(inline))
    end
  end
  return table.concat(out)
end

local function plain_characters(text)
  return (text:gsub("—", "---"):gsub("–", "--"):gsub("…", "..."):gsub("‘", "'"):gsub("’", "'")
    :gsub("“", '"'):gsub("”", '"'):gsub("\u{a0}", " "))
end

-- Text as it is written in YAML. Quarto reads it as Markdown, which changes dashes, dots and quotes, and removes
-- formatting such as underscores. It is not known which characters were there, so the variants are compared with
-- the files, if it is a path, and with the document
local function plain_text(value, is_path)
  if value == nil or not is_text(value) then return stringify(value) end
  local inlines = value
  if pandoc.utils.type(value) == "Blocks" then inlines = pandoc.utils.blocks_to_inlines(value) end
  local variants = {}
  for _, emphasis in ipairs({ "_", "*" }) do
    local text = inlines_to_markdown(inlines, emphasis)
    table.insert(variants, plain_characters(text))
    table.insert(variants, text)
  end
  if is_path and not variants[1]:match("^%a[%w+.-]*:") then
    local folder = pandoc.path.directory(quarto.doc.input_file)
    for _, text in ipairs(variants) do
      if text ~= "" and file_exists(pandoc.path.join({ folder, text })) then return text end
    end
  end
  for _, text in ipairs(variants) do
    if read_source():find(text, 1, true) then return text end
  end
  return variants[1]
end

local function check_options(options, allowed, label)
  local unknown = {}
  for key, _ in pairs(options) do
    if not allowed[key] then table.insert(unknown, "<code>" .. escape_html_attr(key) .. "</code>") end
  end
  if #unknown == 0 then return nil end
  table.sort(unknown)
  return label .. " has unknown option" .. (#unknown > 1 and "s " or " ") .. table.concat(unknown, ", ")
end

-- Numbers without a unit are sizes in pixels. Numbers in functions such as calc() can be factors, so they
-- are not changed
local function normalize_css_value(value, default)
  local str = plain_text(value)
  if str == nil or not str:match("%S") or str == "null" then return default end
  if str:find("(", 1, true) then return str end
  return (str:gsub("[^%s/]+", function(part)
    if part:match("^[+-]?[%d.]+$") or part:match("^[+-]?[%d.]+[eE][+-]?%d+$") then return part .. "px" end
  end))
end

local css_units = {}
for unit in ("% px em rem ex rex ch rch ic ric cap rcap lh rlh cm mm q in pt pc"):gmatch("%S+") do
  css_units[unit] = true
end
for _, prefix in ipairs({ "v", "sv", "lv", "dv", "cq" }) do
  for _, side in ipairs({ "w", "h", "i", "b", "min", "max" }) do css_units[prefix .. side] = true end
end

-- Browsers ignore sizes that are not valid without a message. 'max_values' is the largest number of values
-- separated by spaces
local function check_size(name, value, max_values, negative)
  if value == nil then return nil end
  -- Functions such as calc() count as one value and can contain negative numbers
  local text = value:gsub("%b()", "")
  local label = "<code>" .. name .. "</code> "
  local count = 0
  local previous = ""
  for part in text:gmatch("%S+") do
    count = count + 1
    -- Numbers have the unit "px" here
    if css_units[part:match("^[^/]*"):lower()] and previous:match("[%d.]p?x?$") then
      return label .. "has a space between a number and its unit"
    end
    previous = part
  end
  if max_values and count > max_values then
    return label .. (max_values == 1 and "must have one value" or "must have at most " .. max_values .. " values")
  end
  if not negative and (" " .. text):find("[%s/]%-[%d.]") then return label .. "cannot be negative" end
  return nil
end

-- Options for the scripts. Numbers in YAML are read as text, so they are changed back
local function meta_to_plain(value)
  if value == nil then return nil end
  if type(value) == "table" and not is_text(value) then
    if is_array(value) then
      local out = {}
      for _, item in ipairs(value) do
        table.insert(out, meta_to_plain(item))
      end
      return out
    end
    local out = {}
    for k, item in pairs(value) do
      out[tostring(k)] = meta_to_plain(item)
    end
    return out
  end
  local bool_value = meta_bool(value)
  if bool_value ~= nil then return bool_value end
  if type(value) == "number" then return value end
  local text = stringify(value)
  return tonumber(text) or text
end

local function validate_length(name, values, expected)
  if #values ~= expected then
    return "length of <code>" .. escape_html_attr(name) .. "</code> (" .. tostring(#values)
      .. ") must equal the number of images (" .. tostring(expected) .. ")"
  end
  return nil
end

local function is_finite(value)
  return type(value) == "number" and value < math.huge
end

local carousel_flags = {
  "draggable", "scrollLock", "exactWidth", "resizeLock", "rewind", "scrollPropagate", "eventPropagate",
}
local carousel_numbers = { "duration", "scrollLockDelay", "dragVelocity" }

-- The buttons and slides are made by the script, and 'easing' is a function, which cannot be written as text
local carousel_fixed = { "dots", "arrows", "skipTrack", "easing" }

-- The browser freezes if no slides are shown, and slides need a width. An empty value is removed, so that
-- the default applies
local function check_slides(options)
  if type(options) ~= "table" then return nil end
  for _, key in ipairs(carousel_fixed) do options[key] = nil end
  for _, keys in ipairs({ { "slidesToShow", "slidesToScroll", "itemWidth" }, carousel_flags, carousel_numbers }) do
    for _, key in ipairs(keys) do
      if options[key] == "" then options[key] = nil end
    end
  end
  for _, key in ipairs(carousel_flags) do
    if options[key] ~= nil and type(options[key]) ~= "boolean" then
      return "<code>" .. key .. "</code> in <code>carousel</code> must be <code>true</code> or <code>false</code>"
    end
  end
  for _, key in ipairs(carousel_numbers) do
    if options[key] ~= nil and not (is_finite(options[key]) and options[key] >= 0) then
      return "<code>" .. key .. "</code> in <code>carousel</code> must be a number of at least 0"
    end
  end
  local show = options.slidesToShow
  if show ~= nil and show ~= "auto" and not (is_finite(show) and show >= 1) then
    return "<code>slidesToShow</code> in <code>carousel</code> must be <code>auto</code> or a number of at least 1"
  end
  local scroll = options.slidesToScroll
  if scroll ~= nil and scroll ~= "auto" and not (is_finite(scroll) and scroll > 0) then
    return "<code>slidesToScroll</code> in <code>carousel</code> must be <code>auto</code> or a number larger than 0"
  end
  local width = options.itemWidth
  if (show == "auto" or options.exactWidth == true) and not (is_finite(width) and width > 0) then
    return "<code>itemWidth</code> in <code>carousel</code> must be a number larger than 0"
      .. " if <code>slidesToShow</code> is <code>auto</code> or <code>exactWidth</code> is <code>true</code>"
  end
  return nil
end

local function check_carousel(carousel)
  local err = check_slides(carousel)
  if err then return err end
  if carousel.responsive == nil or carousel.responsive == "" then
    carousel.responsive = nil
    return nil
  end
  local responsive_error = "<code>responsive</code> in <code>carousel</code> must be a list,"
    .. " where each item has <code>breakpoint</code> and <code>settings</code>"
  if not is_array(carousel.responsive) then return responsive_error end
  for _, breakpoint in ipairs(carousel.responsive) do
    if type(breakpoint) ~= "table" or not is_finite(breakpoint.breakpoint)
      or type(breakpoint.settings) ~= "table" then
      return responsive_error
    end
    -- An empty value would replace the option of the carousel
    for key, value in pairs(breakpoint.settings) do
      if value == "" then breakpoint.settings[key] = nil end
    end
    for _, key in ipairs(carousel_fixed) do breakpoint.settings[key] = nil end
    -- The settings are added to the other options
    local options = {}
    for key, value in pairs(carousel) do options[key] = value end
    for key, value in pairs(breakpoint.settings) do options[key] = value end
    err = check_slides(options)
    if err then return err end
  end
  return nil
end

-- One value per image: the value of the image, else that of the gallery, else true
local function per_image_values(name, gallery_value, image_values, count, to_text)
  local default = true
  local list
  if gallery_value ~= nil then
    local bool_value = meta_bool(gallery_value)
    if bool_value ~= nil then
      default = bool_value
    else
      list = is_list(gallery_value) and gallery_value or { gallery_value }
      if #list == 1 and count > 1 and meta_bool(list[1]) ~= nil then
        default = meta_bool(list[1])
        list = nil
      else
        local err = validate_length(name, list, count)
        if err then return nil, err end
      end
    end
  end
  local out = {}
  for i = 1, count do
    local value = image_values[i]
    if value == nil and list then value = list[i] end
    if value == nil or value == "" then
      out[i] = default
    else
      local bool_value = meta_bool(value)
      if bool_value == nil then out[i] = to_text(value) else out[i] = bool_value end
    end
  end
  return out
end

local function normalize_gallery(gallery, gallery_name)
  local label = "gallery <code>" .. escape_html_attr(gallery_name) .. "</code>"
  if not is_map(gallery) then return nil, label .. " must be a set of options" end
  local option_error = check_options(gallery, gallery_options, label)
  if option_error then return nil, option_error end
  gallery = without_empty(gallery)

  local paths = {}
  local captions = {}
  local image_links = {}
  local image_lightbox_captions = {}

  local paths_meta = meta_get(gallery, "paths", "path")
  if paths_meta ~= nil and not is_list(paths_meta) then paths_meta = { paths_meta } end
  if paths_meta == nil or #paths_meta == 0 then
    return nil, label .. " has no images in <code>paths</code> or <code>path</code>"
  end

  for i, item in ipairs(paths_meta) do
    local item_path
    local item_caption
    if is_map(item) then
      local image_error = check_options(item, image_options, "an image in " .. label)
      if image_error then return nil, image_error end
      item = without_empty(item)
      item_path = plain_text(meta_get(item, "path", "src"), true)
      item_caption = stringify(item.caption)
      image_links[i] = item.link
      image_lightbox_captions[i] = meta_get(item, "caption-lightbox", "caption_lightbox")
    else
      item_path = plain_text(item, true)
    end

    if not item_path or item_path == "" then
      return nil, "an image in " .. label .. " is missing <code>path</code>"
    end
    paths[i] = item_path
    captions[i] = item_caption
  end

  local gallery_captions = list_from_meta(gallery.caption)
  if gallery_captions ~= nil then
    local caption_error = validate_length("caption", gallery_captions, #paths)
    if caption_error then return nil, caption_error end
  end
  for i = 1, #paths do captions[i] = captions[i] or (gallery_captions and gallery_captions[i]) or "" end

  local caption_valign = stringify(meta_get(gallery, "caption-valign", "caption_valign")) or "none"
  if not caption_valigns[caption_valign] then
    return nil, "<code>caption-valign</code> must be one of <code>none</code>, <code>top</code>, <code>center</code>, <code>bottom</code>, or <code>below</code>"
  end

  local caption_halign = stringify(meta_get(gallery, "caption-halign", "caption_halign")) or "left"
  if not caption_haligns[caption_halign] then
    return nil, "<code>caption-halign</code> must be one of <code>left</code>, <code>center</code>, or <code>right</code>"
  end

  local layout = stringify(gallery.layout) or "grid"
  if not layouts[layout] then
    return nil, "<code>layout</code> must be one of <code>grid</code>, <code>fixed</code>, <code>mosaic</code>, <code>elastic</code>, <code>masonry</code>, <code>scroll</code>, <code>justified</code>, <code>rhombus</code>, <code>hexagon</code>, or <code>carousel</code>"
  end

  local shuffle = meta_bool(gallery.shuffle)
  if shuffle == nil then shuffle = false end

  local links, link_error = per_image_values("link", gallery.link, image_links, #paths, plain_text)
  if link_error then return nil, link_error end
  for i, value in ipairs(links) do
    if value == "" then links[i] = true end
  end

  local lightbox_captions, lightbox_error = per_image_values("caption-lightbox",
    meta_get(gallery, "caption-lightbox", "caption_lightbox"), image_lightbox_captions, #paths, stringify)
  if lightbox_error then return nil, lightbox_error end
  for i, value in ipairs(lightbox_captions) do
    if value == true then lightbox_captions[i] = captions[i] end
    if value == false then lightbox_captions[i] = "" end
  end

  local lightbox = meta_to_plain(gallery.lightbox) or {}
  if type(lightbox) ~= "table" or is_array(lightbox) then lightbox = {} end

  local carousel = meta_to_plain(gallery.carousel) or {}
  if type(carousel) ~= "table" or is_array(carousel) then carousel = {} end
  local carousel_error = check_carousel(carousel)
  if carousel_error then return nil, carousel_error end
  if carousel.draggable == nil then carousel.draggable = true end
  if carousel.scrollLock == nil then carousel.scrollLock = true end

  local fit = plain_text(gallery.fit) or "cover"
  local position = normalize_css_value(gallery.position, "center")
  local h = normalize_css_value(gallery.h, nil)
  local w = normalize_css_value(gallery.w, nil)
  local gap = normalize_css_value(gallery.gap, "5px")
  local border_radius = normalize_css_value(meta_get(gallery, "border-radius", "border_radius"), "0px")
  local width = normalize_css_value(gallery.width, "100%")
  local height = normalize_css_value(gallery.height, nil)
  local size_error = check_size("h", h, 1) or check_size("w", w, 1) or check_size("gap", gap, 2)
    or check_size("border-radius", border_radius) or check_size("position", position, nil, true)
    or check_size("width", width, 1) or check_size("height", height, 1)
  if size_error then return nil, size_error end

  return {
    path = paths,
    caption = captions,
    caption_valign = caption_valign,
    caption_halign = caption_halign,
    link = links,
    caption_lightbox = lightbox_captions,
    h = h,
    w = w,
    gap = gap,
    border_radius = border_radius,
    layout = layout,
    shuffle = shuffle,
    fit = fit,
    position = position,
    carousel = carousel,
    lightbox = lightbox,
    width = width,
    height = height,
    element_id = plain_text(meta_get(gallery, "element-id", "elementId", "element_id")),
  }, nil
end

-- Minimal JSON encoder for the gallery config
local function json_encode_string(s)
  if s == nil then return "null" end
  s = s:gsub('\\', '\\\\')
  s = s:gsub('"', '\\"')
  s = s:gsub('<', '\\u003c')
  s = s:gsub('[\0-\31\127]', function(c) return string.format('\\u%04x', c:byte()) end)
  return '"' .. s .. '"'
end

local function json_encode_value(v)
  if v == nil then return "null" end
  local t = type(v)
  if t == "boolean" then return tostring(v) end
  if t == "number" then return tostring(v) end
  if t == "string" then return json_encode_string(v) end
  if t == "table" then
    -- Array (sequential integer keys or empty)
    local n = #v
    if n == 0 and next(v) == nil then
      return "[]"
    end
    -- Check if it's an array
    local is_array = true
    for k, _ in pairs(v) do
      if type(k) ~= "number" or k < 1 or k > n or math.floor(k) ~= k then
        is_array = false
        break
      end
    end
    if is_array and n > 0 then
      local parts = {}
      for i = 1, n do
        parts[i] = json_encode_value(v[i])
      end
      return "[" .. table.concat(parts, ", ") .. "]"
    end
    -- Object
    local parts = {}
    for k, val in pairs(v) do
      table.insert(parts, json_encode_string(tostring(k)) .. ": " .. json_encode_value(val))
    end
    return "{" .. table.concat(parts, ", ") .. "}"
  end
  return "null"
end

-- One image after the other. The captions are also the alternative texts
local function render_native_gallery(config)
  local blocks = {}
  local is_typst = quarto.doc.is_format("typst")
  -- Numbers would change those of the other figures in the document
  if is_typst then table.insert(blocks, pandoc.RawBlock("typst", "#[\n#set figure(numbering: none, outlined: false)")) end
  for i, path in ipairs(config.path) do
    local caption = config.caption[i]
    if caption ~= "" then
      local text = pandoc.Blocks({ pandoc.Plain(pandoc.Inlines(caption)) })
      table.insert(blocks, pandoc.Figure({ pandoc.Plain({ pandoc.Image(pandoc.Inlines(caption), path) }) }, { long = text }))
    else
      table.insert(blocks, pandoc.Para({ pandoc.Image({}, path) }))
    end
  end
  if is_typst then table.insert(blocks, pandoc.RawBlock("typst", "]")) end
  return pandoc.Div(blocks, pandoc.Attr("", { "quarto-pixture" }))
end

local function typst_string(s)
  s = s:gsub("\\", "\\\\"):gsub('"', '\\"'):gsub("[\r\n]+", " ")
  return '"' .. s .. '"'
end

-- Points per CSS unit, with 96 pixels per inch and 16 pixels per rem
local typst_points = {
  [""] = 0.75, px = 0.75, rem = 12, pt = 1, pc = 12, ["in"] = 72, cm = 72 / 2.54, mm = 72 / 25.4, q = 72 / 101.6,
}

-- Change a CSS size to a Typst size. The default is used for sizes that Typst doesn't have, such as calc()
local function typst_size(value, default)
  local number, unit = (value or ""):lower():match("^%s*%+?(%d*%.?%d+)([%a%%]*)%s*$")
  number = tonumber(number)
  if number == nil then return default end
  if typst_points[unit] then return string.format("%.3fpt", number * typst_points[unit]) end
  if unit == "em" then return string.format("%.3fem", number) end
  if unit == "%" or unit == "vw" then return string.format("%.3f%%", number) end
  if unit == "vh" then return string.format("(vh: %.3f)", number) end
  return default
end

-- Sizes of the top left, top right, bottom right and bottom left corner, from one to four values as in CSS
local function typst_corners(value)
  local sizes = {}
  if value and not value:find("(", 1, true) then
    for part in value:match("^[^/]*"):gmatch("%S+") do table.insert(sizes, typst_size(part, "0pt")) end
  end
  local top_left = sizes[1] or "0pt"
  local top_right = sizes[2] or top_left
  return "(" .. table.concat({ top_left, top_right, sizes[3] or top_left, sizes[4] or top_right }, ", ") .. ")"
end

local function render_typst_gallery(config)
  add_typst_deps()

  local order = {}
  local has_captions = false
  for i = 1, #config.path do
    order[i] = i
    if config.caption[i] ~= "" then has_captions = true end
  end
  if config.shuffle then
    for i = #order, 2, -1 do
      local j = math.random(i)
      order[i], order[j] = order[j], order[i]
    end
  end

  -- The images are kept as images so that Quarto can find them, to download online images and to correct the paths
  local inlines = pandoc.Inlines({ pandoc.RawInline("typst", "#pixture-gallery((") })
  for _, i in ipairs(order) do
    local link = config.link[i]
    if type(link) ~= "string" or link == "" then link = nil end
    inlines:insert(pandoc.RawInline("typst", "(image: ["))
    inlines:insert(pandoc.Image(config.caption[i], config.path[i]))
    inlines:insert(pandoc.RawInline("typst", "], caption: " .. typst_string(config.caption[i])
      .. ", link: " .. (link and typst_string(link) or "none") .. "), "))
  end

  local options = {
    'layout: "' .. config.layout .. '"',
    'valign: "' .. (has_captions and config.caption_valign or "none") .. '"',
    "halign: " .. config.caption_halign,
    "h: " .. typst_size(config.h, "150pt"),
    "w: " .. typst_size(config.w, "150pt"),
    "gap: " .. typst_size(config.gap, "3.75pt"),
    "radius: " .. typst_corners(config.border_radius),
    "width: " .. typst_size(config.width, "100%"),
  }
  inlines:insert(pandoc.RawInline("typst", "), (" .. table.concat(options, ", ") .. "))"))
  return pandoc.Div({ pandoc.Para(inlines) }, pandoc.Attr("", { "quarto-pixture" }))
end

-- The script finds a gallery by its id. A gallery with 'element-id' can be used more than once in a document
local function unique_id(id)
  local unique = id
  local count = 1
  while used_ids[unique] do
    count = count + 1
    unique = id .. "-" .. count
  end
  used_ids[unique] = true
  if unique ~= id then
    quarto.log.warning("pixture: the id `" .. id .. "` is already used, so this gallery has the id `" .. unique .. "`")
  end
  return unique
end

local function render_shortcode(args, kwargs, meta, raw_args, context)
  local is_revealjs = quarto.doc.is_format("revealjs")
  local is_native_gallery = quarto.doc.is_format("typst") or quarto.doc.is_format("docx")
  if not is_html_output() and not is_native_gallery then
    return error_block('output format not yet supported by this extension; wrap the shortcode in a conditional block (e.g. <code>::: {.content-visible when-format="html"}</code>) to skip it for this format')
  end

  local gallery_name = stringify(args and args[1])
  local has_inline_kwargs = kwargs ~= nil and next(kwargs) ~= nil
  local gallery

  if has_inline_kwargs then
    if gallery_name and gallery_name ~= "" then
      return error_block('cannot mix YAML gallery key and inline parameters in one shortcode call; use either <code>{{&lt; pixture gallery-1 &gt;}}</code> or fully inline parameters')
    end
    local inline_error
    gallery, inline_error = inline_gallery_from_kwargs(kwargs)
    if not gallery then return error_block(inline_error) end
    gallery_name = "inline"
  else
    if not gallery_name or gallery_name == "" then
      return error_block('shortcode requires either a gallery name (YAML mode) or inline parameters, e.g. <code>{{&lt; pixture gallery-1 &gt;}}</code> or <code>{{&lt; pixture path="[\"img1.jpg\",\"img2.jpg\"]" &gt;}}</code>')
    end

    -- Read gallery config from YAML metadata (meta.pixture.<gallery_name>)
    local pixture_meta = meta.pixture
    if not pixture_meta then
      return error_block('no <code>pixture</code> key found in document metadata')
    end

    gallery = pixture_meta[gallery_name]
    if not gallery then
      return error_block('gallery <code>' .. escape_html_attr(gallery_name) .. '</code> not found in pixture metadata')
    end
  end

  local config, err = normalize_gallery(gallery, gallery_name)
  if err then return error_block(err) end

  if quarto.doc.is_format("typst") and typst_layouts[config.layout] then return render_typst_gallery(config) end
  if is_native_gallery then return render_native_gallery(config) end

  if is_revealjs then
    add_revealjs_deps()
  else
    add_deps()
  end

  -- Generate unique element ID
  gallery_counter = gallery_counter + 1
  local safe_name = gallery_name:gsub("[^%w%-]", "")
  local el_id = unique_id(config.element_id or ("quarto-pixture-" .. gallery_counter .. "-" .. safe_name))
  local width = config.width or "100%"
  local height = config.height
  config.width = nil
  config.height = nil
  config.element_id = nil

  -- The images and links are written as HTML so that Quarto can find them, to copy or embed the images and to
  -- correct links to other pages. The script moves them into the layout
  local sources = {}
  for i, path in ipairs(config.path) do
    sources[i] = '<img src="' .. escape_html_attr(path) .. '" alt="' .. escape_html_attr(config.caption[i]) .. '">'
    if type(config.link[i]) == "string" then
      sources[i] = '<a href="' .. escape_html_attr(config.link[i]) .. '">' .. sources[i] .. '</a>'
    end
  end
  config.path = nil

  local style = 'width:' .. escape_html_attr(width) .. ';'
  if height ~= nil then
    style = style .. 'height:' .. escape_html_attr(height) .. ';'
  end

  local html = '<div id="' .. escape_html_attr(el_id) .. '" class="quarto-pixture" style="' .. style .. '">'
    .. '<div class="quarto-pixture-sources" hidden>' .. table.concat(sources) .. '</div></div>\n'
    .. '<script>\n'
    .. '(function() {\n'
    .. '  function init() { pixgallery_init(' .. json_encode_string(el_id) .. ', ' .. json_encode_value(config) .. '); }\n'
    .. '  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);\n'
    .. '  else init();\n'
    .. '})();\n'
    .. '</script>'

  return pandoc.RawBlock("html", html)
end

return {
  ["pixture"] = render_shortcode,
}
