--- @module pixture
--- Quarto shortcode extension for image galleries.
--- Usage: {{< pixture gallery-name >}}

local deps_added = false
local gallery_counter = 0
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

local function add_deps()
  if deps_added then return end
  deps_added = true
  quarto.doc.add_html_dependency({
    name = "glightbox",
    version = "3.3.1",
    scripts = { "assets/glightbox.min.js" },
    stylesheets = { "assets/glightbox.min.css" },
  })
  quarto.doc.add_html_dependency({
    name = "pixgallery",
    version = "1.0.0",
    scripts = { "assets/pixgallery.js" },
    stylesheets = { "assets/pixgallery.css" },
  })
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
  return pandoc.RawBlock("html",
    '<p class="pixture-error" style="color:red;"><strong>pixture error:</strong> ' .. message .. '</p>')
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

local function list_from_meta(value)
  if value == nil then return nil end
  if type(value) == "table" and is_array(value) then
    local out = {}
    for _, item in ipairs(value) do
      table.insert(out, stringify(item))
    end
    return out
  end
  return { stringify(value) }
end

local function bool_or_string_list(value, default)
  if value == nil then return { default } end
  local bool_value = meta_bool(value)
  if bool_value ~= nil then return { bool_value } end
  local list = list_from_meta(value)
  if list == nil then return { default } end
  return list
end

local function normalize_css_value(value, default)
  local str = stringify(value)
  if str == nil or str == "" or str == "null" then return default end
  return str
end

local function meta_to_plain(value)
  if value == nil then return nil end
  local bool_value = meta_bool(value)
  if bool_value ~= nil then return bool_value end
  if type(value) == "number" or type(value) == "string" then return value end
  local ptype = pandoc.utils.type(value)
  if ptype == "Inlines" or ptype == "Blocks" or ptype == "string" then return stringify(value) end
  if type(value) == "table" then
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
  return stringify(value)
end

local function validate_length(name, values, expected)
  if values == nil then return nil end
  if #values ~= 1 and #values ~= expected then
    return "length of <code>" .. escape_html_attr(name) .. "</code> (" .. tostring(#values)
      .. ") must be 1 or equal to the number of images (" .. tostring(expected) .. ")"
  end
  return nil
end

local function normalize_gallery(gallery, gallery_name)
  local paths = {}
  local captions = {}
  local item_links = {}
  local item_caption_lightbox = {}
  local has_caption = false
  local has_item_link = false
  local has_item_caption_lightbox = false

  local paths_meta = gallery.paths or gallery.path
  if not paths_meta then
    return nil, "gallery <code>" .. escape_html_attr(gallery_name) .. "</code> has no <code>paths</code> or <code>path</code>"
  end

  if type(paths_meta) ~= "table" or not is_array(paths_meta) then
    paths_meta = { paths_meta }
  end

  for _, item in ipairs(paths_meta) do
    local item_path
    local item_caption
    local item_link
    local item_lightbox_caption

    if type(item) == "table" and (item.path ~= nil or item.src ~= nil or item.caption ~= nil or item.link ~= nil) then
      item_path = stringify(item.path or item.src)
      item_caption = stringify(item.caption)
      item_link = item.link
      item_lightbox_caption = meta_get(item, "caption-lightbox", "caption_lightbox")
    else
      item_path = stringify(item)
    end

    if not item_path or item_path == "" then
      return nil, "an image in gallery <code>" .. escape_html_attr(gallery_name) .. "</code> is missing <code>path</code>"
    end

    table.insert(paths, item_path)
    if item_caption and item_caption ~= "" then has_caption = true end
    table.insert(captions, item_caption or "")

    if item_link ~= nil then has_item_link = true end
    table.insert(item_links, item_link)

    if item_lightbox_caption ~= nil then has_item_caption_lightbox = true end
    table.insert(item_caption_lightbox, item_lightbox_caption)
  end

  local gallery_captions = list_from_meta(gallery.caption)
  if gallery_captions ~= nil then
    if #gallery_captions ~= #paths then
      return nil, "length of <code>caption</code> (" .. tostring(#gallery_captions)
        .. ") must equal the number of images (" .. tostring(#paths) .. ")"
    end
    captions = gallery_captions
    has_caption = #captions > 0
  end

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
    return nil, "<code>layout</code> must be one of <code>grid</code>, <code>fixed</code>, <code>mosaic</code>, <code>elastic</code>, <code>masonry</code>, <code>scroll</code>, <code>justified</code>, <code>rhombus</code>, or <code>hexagon</code>"
  end

  local shuffle = meta_bool(gallery.shuffle)
  if shuffle == nil then shuffle = false end

  local link
  if gallery.link ~= nil then
    link = bool_or_string_list(gallery.link, true)
  elseif has_item_link then
    local all_bool = true
    local all_false = true
    local all_true_or_nil = true
    local link_strings = {}
    for i, item_link in ipairs(item_links) do
      local item_bool = meta_bool(item_link)
      if item_link == nil or item_bool == true then
        all_false = false
        link_strings[i] = paths[i]
      elseif item_bool == false then
        all_true_or_nil = false
        link_strings[i] = paths[i]
      else
        all_bool = false
        all_false = false
        all_true_or_nil = false
        link_strings[i] = stringify(item_link)
      end
    end
    if all_false then
      link = { false }
    elseif all_bool and all_true_or_nil then
      link = { true }
    elseif all_bool then
      return nil, "per-image <code>link</code> values cannot mix <code>true</code> and <code>false</code>; use gallery-level <code>link: true</code> or <code>link: false</code>"
    else
      link = link_strings
    end
  else
    link = { true }
  end
  local link_error = validate_length("link", link, #paths)
  if link_error then return nil, link_error end

  local caption_lightbox
  local gallery_caption_lightbox = meta_get(gallery, "caption-lightbox", "caption_lightbox")
  if gallery_caption_lightbox ~= nil then
    caption_lightbox = bool_or_string_list(gallery_caption_lightbox, true)
  elseif has_item_caption_lightbox then
    caption_lightbox = {}
    for _, value in ipairs(item_caption_lightbox) do
      local bool_value = meta_bool(value)
      if bool_value ~= nil then
        table.insert(caption_lightbox, bool_value and true or "")
      else
        table.insert(caption_lightbox, stringify(value) or "")
      end
    end
  else
    caption_lightbox = { true }
  end
  local caption_lightbox_error = validate_length("caption-lightbox", caption_lightbox, #paths)
  if caption_lightbox_error then return nil, caption_lightbox_error end

  local lightbox = meta_to_plain(gallery.lightbox) or {}
  if type(lightbox) ~= "table" or is_array(lightbox) then lightbox = {} end
  if lightbox.selector == nil then lightbox.selector = ".glightbox" end

  return {
    path = paths,
    caption = has_caption and captions or {},
    caption_valign = caption_valign,
    caption_halign = caption_halign,
    link = link,
    caption_lightbox = caption_lightbox,
    h = normalize_css_value(gallery.h, nil),
    w = normalize_css_value(gallery.w, nil),
    gap = normalize_css_value(gallery.gap, "5px"),
    border_radius = normalize_css_value(meta_get(gallery, "border-radius", "border_radius"), "0px"),
    layout = layout,
    shuffle = shuffle,
    lightbox = lightbox,
    width = normalize_css_value(gallery.width, "100%"),
    height = normalize_css_value(gallery.height, nil),
    element_id = stringify(meta_get(gallery, "element-id", "elementId", "element_id")),
  }, nil
end

-- Minimal JSON encoder for the gallery config
local function json_encode_string(s)
  if s == nil then return "null" end
  s = s:gsub('\\', '\\\\')
  s = s:gsub('"', '\\"')
  s = s:gsub('\n', '\\n')
  s = s:gsub('\r', '\\r')
  s = s:gsub('\t', '\\t')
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

local function render_shortcode(args, kwargs, meta, raw_args, context)
  if not quarto.doc.is_format("html:js") then
    return pandoc.Null()
  end

  -- Get gallery name from first positional argument
  local gallery_name = pandoc.utils.stringify(args[1])
  if not gallery_name or gallery_name == "" then
    return error_block('shortcode requires a gallery name, e.g. <code>{{&lt; pixture gallery-1 &gt;}}</code>')
  end

  -- Read gallery config from YAML metadata (meta.pixture.<gallery_name>)
  local pixture_meta = meta.pixture
  if not pixture_meta then
    return error_block('no <code>pixture</code> key found in document metadata')
  end

  local gallery = pixture_meta[gallery_name]
  if not gallery then
    return error_block('gallery <code>' .. escape_html_attr(gallery_name) .. '</code> not found in pixture metadata')
  end

  add_deps()

  local config, err = normalize_gallery(gallery, gallery_name)
  if err then return error_block(err) end

  -- Generate unique element ID
  gallery_counter = gallery_counter + 1
  local safe_name = gallery_name:gsub("[^%w%-]", "")
  local el_id = config.element_id or ("pixgallery-" .. gallery_counter .. "-" .. safe_name)
  local width = config.width or "100%"
  local height = config.height
  config.width = nil
  config.height = nil
  config.element_id = nil

  -- Serialize config to JSON
  local config_json = json_encode_value(config)

  -- Build the HTML output
  local style = 'width:' .. escape_html_attr(width) .. ';'
  if height ~= nil then
    style = style .. 'height:' .. escape_html_attr(height) .. ';'
  end

  local html = '<div id="' .. escape_html_attr(el_id) .. '" class="pixture-gallery" style="' .. style .. '"></div>\n'
    .. '<script>\n'
    .. '(function() {\n'
    .. '  function _init() {\n'
    .. '    var el = document.getElementById("' .. escape_html_attr(el_id) .. '");\n'
    .. '    if (!el) return;\n'
    .. '    var config = ' .. config_json .. ';\n'
    .. '    if (typeof pixgallery_base === "function") { pixgallery_base(el, config); }\n'
    .. '  }\n'
    .. '  if (document.readyState === "loading") {\n'
    .. '    document.addEventListener("DOMContentLoaded", _init);\n'
    .. '  } else {\n'
    .. '    _init();\n'
    .. '  }\n'
    .. '})();\n'
    .. '</script>'

  return pandoc.RawBlock("html", html)
end

return {
  ["pixture"] = render_shortcode,
}
