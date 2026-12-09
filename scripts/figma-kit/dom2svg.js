// In-page half of scripts/figma-kit/export.mjs: vectorizes one element's
// subtree into an SVG string that Figma imports as editable layers.
//
//   rects    backgrounds and uniform borders (per-side borders become lines),
//            0-blur box-shadow rings as strokes, linear gradients as defs
//   text     <text> per line box, baseline from the font's real metrics
//   icons    the inline Lucide <svg>, transformed into place
//   canvas   an embedded PNG (the histogram)
//   ranges   track and thumb drawn from styles.css's input[type="range"] values
//
// Colours go through a 1×1 canvas, so oklab()/color-mix() come out as the
// sRGB the browser paints. Everything is clipped to its overflow ancestors.
// Figma names layers from `id`, so ids are the UI's names (unique).
// Not drawn: blurred shadows, mask-image fades, hover/focus states.
window.__dom2svg = (root, name) => {
  const R = root.getBoundingClientRect();
  const W = Math.round(R.width), H = Math.round(R.height);
  const out = [];
  const defs = [];
  const clipIds = new Map();
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const num = (n) => +n.toFixed(2);
  // Any CSS color (rgb, oklab, color-mix…) through a 1×1 canvas, so what
  // comes out is the sRGB the browser actually paints.
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const parseColor = (c) => {
    if (!c || c === "transparent" || c === "none") return null;
    if (memo.has(c)) return memo.get(c);
    let res = null;
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      const a = p.length > 3 ? p[3] : 1;
      if (a > 0) res = { hex: "#" + p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""), a };
    } else {
      cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      if (d[3] > 0) res = { hex: "#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join(""), a: +(d[3] / 255).toFixed(3) };
    }
    memo.set(c, res);
    return res;
  };
  const cssVar = (n) => getComputedStyle(root).getPropertyValue(n).trim();
  // Split a computed list on top-level commas.
  const splitTop = (s) => { const out = []; let d = 0, cur = ""; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && d === 0) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
  const COLOR_RE = /^((?:rgba?|oklab|oklch|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]+|[a-z]+)/i;
  const paint = (c, attr) => { const p = parseColor(c); return p ? `${attr}="${p.hex}"${p.a < 1 ? ` ${attr}-opacity="${num(p.a)}"` : ""}` : `${attr}="none"`; };
  const opacityOf = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || opacityOf(el) <= 0.01) return false;
    // Screen-reader-only text: there for assistive tech, never painted.
    if (cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clipPath === "inset(50%)") return false;
    const r = el.getBoundingClientRect();
    if (cs.position === "absolute" && r.width <= 1 && r.height <= 1 && cs.overflow === "hidden") return false;
    return true;
  };
  // The clip rect: the intersection of every overflow-clipping ancestor up to root.
  const clipOf = (el) => {
    let x0 = R.left, y0 = R.top, x1 = R.right, y1 = R.bottom;
    for (let e = el.parentElement; e && e !== root.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (/(hidden|auto|scroll|clip)/.test(cs.overflow + cs.overflowX + cs.overflowY)) {
        const r = e.getBoundingClientRect();
        x0 = Math.max(x0, r.left); y0 = Math.max(y0, r.top); x1 = Math.min(x1, r.right); y1 = Math.min(y1, r.bottom);
      }
    }
    return { x0, y0, x1, y1 };
  };
  const clipAttr = (el, r) => {
    const c = clipOf(el);
    if (r.right <= c.x0 || r.left >= c.x1 || r.bottom <= c.y0 || r.top >= c.y1) return null; // fully clipped
    if (r.left >= c.x0 - 0.5 && r.top >= c.y0 - 0.5 && r.right <= c.x1 + 0.5 && r.bottom <= c.y1 + 0.5) return "";
    const key = [c.x0, c.y0, c.x1, c.y1].map((v) => num(v)).join(",");
    if (!clipIds.has(key)) {
      const id = `clip${clipIds.size}`;
      clipIds.set(key, id);
      defs.push(`<clipPath id="${id}"><rect x="${num(c.x0 - R.left)}" y="${num(c.y0 - R.top)}" width="${num(c.x1 - c.x0)}" height="${num(c.y1 - c.y0)}"/></clipPath>`);
    }
    return ` clip-path="url(#${clipIds.get(key)})"`;
  };
  const X = (v) => num(v - R.left), Y = (v) => num(v - R.top);
  // Figma names layers from `id`, so ids are the layer names (unique).
  const used = new Map();
  const uid = (s) => { const base = s.replace(/&/g, "and").replace(/[^A-Za-z0-9 _·-]+/g, "").trim().replace(/\s+/g, "-").slice(0, 48) || "layer"; const n = (used.get(base) || 0) + 1; used.set(base, n); return n === 1 ? base : `${base}-${n}`; };
  const groupName = (el) => {
    const tag = el.tagName.toLowerCase();
    const role = el.getAttribute("role");
    const aria = el.getAttribute("aria-label");
    const slot = el.getAttribute("data-slot") || el.getAttribute("data-testid");
    if (tag === "button" || role === "radio" || role === "tab") return `${role === "radio" ? "Option" : "Button"} ${aria || el.textContent.trim() || "icon"}`;
    if (aria) return aria;
    if (slot) return slot;
    if (["group", "radiogroup", "toolbar", "region", "tablist"].includes(role)) return role;
    return null;
  };
  const boxes = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 0.5 || r.height < 0.5) return;
    const clip = clipAttr(el, r); if (clip === null) return;
    const op = opacityOf(el);
    const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2, r.width / 2);
    const bg = parseColor(cs.backgroundColor);
    const bw = ["Top", "Right", "Bottom", "Left"].map((s) => ({ s, w: parseFloat(cs[`border${s}Width`]) || 0, c: cs[`border${s}Color`], st: cs[`border${s}Style`] }));
    const uniform = bw.every((b) => b.w === bw[0].w && b.c === bw[0].c && b.st !== "none") && bw[0].w > 0 && parseColor(bw[0].c);
    const g = `${op < 0.999 ? ` opacity="${num(op)}"` : ""}${clip}`;
    // background-image: linear gradients become SVG gradients.
    if (cs.backgroundImage && cs.backgroundImage.startsWith("linear-gradient")) {
      for (const gi of splitTop(cs.backgroundImage).filter((x) => x.startsWith("linear-gradient")).reverse()) {
        const parts = splitTop(gi.slice("linear-gradient(".length, -1));
        let dir = "to bottom";
        if (/^(to |-?[\d.]+deg)/.test(parts[0])) dir = parts.shift();
        const deg = dir.endsWith("deg") ? parseFloat(dir) : { "to top": 0, "to right": 90, "to bottom": 180, "to left": 270 }[dir] ?? 180;
        const rad2 = (deg * Math.PI) / 180;
        const dx = Math.sin(rad2) / 2, dy = -Math.cos(rad2) / 2;
        const stops = parts.map((st, i) => {
          const cm = st.match(COLOR_RE); const col = parseColor(cm ? cm[1] : st);
          const pos = st.slice(cm ? cm[1].length : 0).trim().split(/\s+/)[0];
          const off = pos && pos.endsWith("%") ? parseFloat(pos) / 100 : i / Math.max(1, parts.length - 1);
          return `<stop offset="${num(off)}" stop-color="${col ? col.hex : "#000"}" stop-opacity="${col ? col.a : 0}"/>`;
        });
        const id = `grad${defs.length}`;
        defs.push(`<linearGradient id="${id}" x1="${num(0.5 - dx)}" y1="${num(0.5 - dy)}" x2="${num(0.5 + dx)}" y2="${num(0.5 + dy)}">${stops.join("")}</linearGradient>`);
        out.push(`<rect x="${X(r.left)}" y="${Y(r.top)}" width="${num(r.width)}" height="${num(r.height)}"${rad ? ` rx="${num(rad)}"` : ""} fill="url(#${id})"${g}/>`);
      }
    }
    // box-shadow: a 0-offset, 0-blur shadow with spread is a ring; draw it as a stroke.
    if (cs.boxShadow && cs.boxShadow !== "none") {
      for (const sh of splitTop(cs.boxShadow)) {
        const inset = /\binset\b/.test(sh);
        const cm = sh.replace(/\binset\b/, "").trim().match(COLOR_RE);
        const col = parseColor(cm ? cm[1] : "");
        const nums = sh.replace(cm ? cm[1] : "", "").match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
        const [ox = 0, oy = 0, blur = 0, spread = 0] = nums;
        if (!col || ox || oy || blur || spread <= 0) continue;
        const o = inset ? -spread / 2 : spread / 2;
        out.push(`<rect x="${X(r.left - o)}" y="${Y(r.top - o)}" width="${num(r.width + 2 * o)}" height="${num(r.height + 2 * o)}"${rad ? ` rx="${num(Math.max(0, rad + o))}"` : ""} fill="none" stroke="${col.hex}"${col.a < 1 ? ` stroke-opacity="${col.a}"` : ""} stroke-width="${spread}"${g} id="${uid("ring")}"/>`);
      }
    }
    if (bg || uniform) {
      const sw = uniform ? bw[0].w : 0;
      out.push(`<rect x="${X(r.left + sw / 2)}" y="${Y(r.top + sw / 2)}" width="${num(r.width - sw)}" height="${num(r.height - sw)}"${rad ? ` rx="${num(Math.max(0, rad - sw / 2))}"` : ""} ${bg ? paint(cs.backgroundColor, "fill") : 'fill="none"'}${uniform ? ` ${paint(bw[0].c, "stroke")} stroke-width="${sw}"${bw[0].st === "dashed" ? ` stroke-dasharray="${sw * 3} ${sw * 2}"` : ""}` : ""}${g}/>`);
    }
    if (!uniform) for (const b of bw) {
      if (!b.w || b.st === "none" || !parseColor(b.c)) continue;
      const [x1, y1, x2, y2] = b.s === "Top" ? [r.left, r.top + b.w / 2, r.right, r.top + b.w / 2]
        : b.s === "Bottom" ? [r.left, r.bottom - b.w / 2, r.right, r.bottom - b.w / 2]
        : b.s === "Left" ? [r.left + b.w / 2, r.top, r.left + b.w / 2, r.bottom] : [r.right - b.w / 2, r.top, r.right - b.w / 2, r.bottom];
      out.push(`<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" ${paint(b.c, "stroke")} stroke-width="${b.w}"${g}/>`);
    }
  };
  const fontAttrs = (cs) => {
    const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    const ls = parseFloat(cs.letterSpacing);
    return `font-family="${esc(fam)}" font-size="${num(parseFloat(cs.fontSize))}" font-weight="${cs.fontWeight}"${ls ? ` letter-spacing="${num(ls)}"` : ""} ${paint(cs.color, "fill")}`;
  };
  // The font's real ascent/descent (what a text range's box is built from).
  const metrics = (cs) => {
    cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = cx.measureText("Hg");
    return { asc: m.fontBoundingBoxAscent, desc: m.fontBoundingBoxDescent };
  };
  const textRuns = (node) => {
    const el = node.parentElement;
    const cs = getComputedStyle(el);
    const raw = node.textContent;
    if (!raw.trim()) return;
    const tr = (s) => (cs.textTransform === "uppercase" ? s.toUpperCase() : s);
    const range = document.createRange();
    const tokens = [...raw.matchAll(/\S+/g)];
    const lines = [];
    for (const t of tokens) {
      range.setStart(node, t.index); range.setEnd(node, t.index + t[0].length);
      const rr = range.getBoundingClientRect();
      if (rr.width === 0) continue;
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.top - rr.top) < 2) { last.end = t.index + t[0].length; last.right = rr.right; }
      else lines.push({ start: t.index, end: t.index + t[0].length, left: rr.left, right: rr.right, top: rr.top, h: rr.height });
    }
    const op = opacityOf(el);
    for (const l of lines) {
      const r = { left: l.left, right: l.right, top: l.top, bottom: l.top + l.h };
      const clip = clipAttr(el, r); if (clip === null) continue;
      const { asc, desc } = metrics(cs);
      const base = l.top + (l.h - (asc + desc)) / 2 + asc;
      out.push(`<text x="${X(l.left)}" y="${Y(base)}" ${fontAttrs(cs)} xml:space="preserve"${op < 0.999 ? ` opacity="${num(op)}"` : ""}${clip}>${esc(tr(raw.slice(l.start, l.end)))}</text>`);
    }
  };
  const fieldText = (el, text) => {
    if (!text) return;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const clip = clipAttr(el, r); if (clip === null) return;
    const fs = parseFloat(cs.fontSize);
    const right = cs.textAlign === "right" || cs.textAlign === "end";
    const x = right ? r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth) : r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
    const { asc, desc } = metrics(cs);
    const base = r.top + r.height / 2 + (asc - desc) / 2;
    const op = opacityOf(el);
    out.push(`<text x="${X(x)}" y="${Y(base)}"${right ? ' text-anchor="end"' : ""} ${fontAttrs(cs)} xml:space="preserve"${op < 0.999 ? ` opacity="${num(op)}"` : ""}${clip}>${esc(text)}</text>`);
  };
  // A native range: its track and thumb are pseudo-elements, so draw them
  // from the stylesheet's own values (styles.css, input[type="range"]).
  const rangeInput = (el) => {
    const r = el.getBoundingClientRect();
    const clip = clipAttr(el, r); if (clip === null) return;
    const op = opacityOf(el);
    const g = `${op < 0.999 ? ` opacity="${num(op)}"` : ""}${clip}`;
    const plain = !/(slider-input|slider-overlay|color-range)/.test(el.className);
    const tw = el.classList.contains("slider-input") ? 20 : 16;
    const min = parseFloat(el.min || "0"), max = parseFloat(el.max || "100"), v = parseFloat(el.value);
    const f = max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0;
    const cy = el.classList.contains("slider-input") ? r.top - 2 + tw / 2 : r.top + r.height / 2;
    const track = parseColor(cssVar("--bg-tertiary")), accent = parseColor(cssVar("--accent"));
    if (plain && track) out.push(`<rect x="${X(r.left)}" y="${Y(r.top + r.height / 2 - 2)}" width="${num(r.width)}" height="4" rx="2" fill="${track.hex}"${g} id="${uid("slider-track")}"/>`);
    const cxp = r.left + tw / 2 + f * (r.width - tw);
    if (accent) out.push(`<circle cx="${X(cxp)}" cy="${Y(cy)}" r="${tw / 2}" fill="${accent.hex}"${g} id="${uid("slider-thumb")}"/>`);
  };
  const walk = (el) => {
    if (!visible(el)) return;
    const tag = el.tagName.toLowerCase();
    if (tag === "svg") {
      const r = el.getBoundingClientRect();
      if (r.width < 0.5) return;
      const clip = clipAttr(el, r); if (clip === null) return;
      const c = el.cloneNode(true);
      const color = parseColor(getComputedStyle(el).color);
      const s = new XMLSerializer().serializeToString(c).replace(/currentColor/g, color ? color.hex : "#000");
      const vb = el.getAttribute("viewBox") || `0 0 ${r.width} ${r.height}`;
      const op = opacityOf(el) * (color ? color.a : 1);
      const inner = s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
      const sw = el.getAttribute("stroke-width"), stroke = el.getAttribute("stroke"), fill = el.getAttribute("fill");
      const [vx, vy, vw, vh] = vb.split(/[ ,]+/).map(Number);
      const k = r.width / vw;
      const ink = color ? color.hex : "#000";
      const iconName = [...el.classList].find((c) => c.startsWith("lucide-") && c !== "lucide-icon")?.slice(7) ?? "icon";
      out.push(`<g${clip}${op < 0.999 ? ` opacity="${num(op)}"` : ""} id="${uid(`icon-${iconName}`)}"><g transform="translate(${X(r.left)} ${Y(r.top)}) scale(${num(k)}) translate(${-vx} ${-vy})" fill="${(fill || "none").replace("currentColor", ink)}" stroke="${(stroke || "none").replace("currentColor", ink)}"${sw ? ` stroke-width="${sw}"` : ""} stroke-linecap="round" stroke-linejoin="round">${inner}</g></g>`);
      return;
    }
    const gname = el === root ? name : groupName(el);
    if (gname) out.push(`<g id="${uid(gname)}">`);
    boxes(el);
    if (tag === "canvas") {
      const r = el.getBoundingClientRect(); const clip = clipAttr(el, r);
      if (clip !== null) {
        try { out.push(`<image x="${X(r.left)}" y="${Y(r.top)}" width="${num(r.width)}" height="${num(r.height)}" href="${el.toDataURL("image/png")}"${clip} id="${uid("histogram-bitmap")}"/>`); } catch { /* a tainted canvas cannot be read; leave it out */ }
      }
    } else if (tag === "input" && el.type === "range") rangeInput(el);
    else if (tag === "input") { if (!["checkbox", "radio", "file", "hidden"].includes(el.type)) fieldText(el, el.value || el.placeholder); }
    else if (tag === "select") fieldText(el, el.selectedOptions[0]?.textContent ?? "");
    else for (const n of el.childNodes) {
      if (n.nodeType === 3) textRuns(n);
      else if (n.nodeType === 1) walk(n);
    }
    if (gname) out.push("</g>");
  };
  walk(root);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">\n<title>${esc(name)}</title>\n<defs>${defs.join("")}</defs>\n${out.join("\n")}\n</svg>\n`;
};
