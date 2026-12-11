window.BT = window.BT || {};

// Draws the board in SVG and handles pan, zoom, select, drag and connect.
// It reads the board from BT.state and redraws everything after each change.
BT.canvas = (function () {
  const C = BT.config, S = BT.state;
  const NS = 'http://www.w3.org/2000/svg';
  const PAD = 18, LINE_H = 19, LABEL_H = 22, TEXT_SIZE = 13;
  const LABEL_SIZE = 9, LABEL_SPACING = 1.5, TAG_SIZE = 10;
  const NOTE_SIZE = 11, NOTE_LINE_H = 16;
  const WHY_SIZE = 11, ARROW_GAP = 5;     // the gap keeps an arrowhead clear of the card's outline
  const ACTION_STRIP = '\u0000action';     // the name of the strip of an action, which no type can have
  const BAR_H = 24, BAR_SPACING = 1;     // the strip along the bottom of an observation (its layer) or an action

  // handlers are set by ui.js: onItemClick(id), onEditItem(id) (a double-click), onBackgroundClick(),
  // onGestureStart() (a drag or a resize is about to begin), onBackgroundDoubleClick({x, y}),
  // onViewChange(), onSelectionChange()
  const api = { handlers: {} };

  let svg, viewport, measureCtx;
  const layers = {};
  let style = {};
  let view = { x: 0, y: 0, k: 1 };      // screen = board * k + (x, y)
  let selection = null;                 // { type: 'item' | 'connection', id }
  let sizes = {};                       // item id -> { w, h } in board units
  let gesture = null;                   // the pointer gesture in progress
  let tempLine = null;                  // the line shown while dragging out a connection
  let lastClick = null;
  let pressCount = 0;                   // every pointer press anywhere on the page
  let highlight = null;                 // the id of a card with a grey halo behind it, or null
  let keepSelection = false;            // set while the side panel is open: a press on empty board does not deselect
  let mode = 'map';                     // which view of the board is showing: the id of one of C.VIEWS
  let layouts = {};                     // item id -> what the card shows and its size (see layout)
  let places = {};                      // item id -> { x, y }: where each card drawn in this view sits
  let frame = null;                     // what is drawn behind the cards in this view: bands and labels
  const savedViews = {};                // view id -> the pan and zoom it was left with
  let rightRoom = 0;                    // and how much of the right, by a panel that stays open
  let topRoom = 100, leftRoom = 0;      // how much of the top and the left of the board is covered by the stage's question and the steps, in pixels
  let stage = null;                     // in a stage with a scale: where the scale and the action area are

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function call(name, arg) {
    if (typeof api.handlers[name] === 'function') api.handlers[name](arg);
  }

  // Style values come from the CSS variables in styles.css and are written onto the SVG
  // elements as attributes, so an exported image looks the same as the board.
  function readStyle() {
    const cs = getComputedStyle(document.documentElement);
    const v = function (name) { return cs.getPropertyValue(name).trim(); };
    style = {
      ink: v('--ink'), muted: v('--muted'), band: v('--band'), paper: v('--paper'), wash: v('--halo'), font: v('--font'),
      layers: C.LAYERS.map(function (l, i) { return v('--layer-' + (i + 1)); }),
      line: parseFloat(v('--line')), heavy: parseFloat(v('--line-heavy'))
    };
  }

  // Splits text into lines no wider than maxWidth. Line breaks typed by the user are kept.
  function wrap(str, maxWidth, fontSize, italic) {
    measureCtx.font = (italic ? 'italic ' : '') + fontSize + 'px ' + style.font;
    const out = [];
    String(str).split('\n').forEach(function (para) {
      let line = '';
      para.split(' ').forEach(function (word) {
        const trial = line ? line + ' ' + word : word;
        if (line && measureCtx.measureText(trial).width > maxWidth) { out.push(line); line = word; }
        else line = trial;
      });
      out.push(line);
    });
    return out;
  }

  function text(parent, str, x, y, size, opts) {
    const t = el('text', {
      x: x, y: y, 'font-family': style.font, 'font-size': size,
      fill: opts.fill || style.ink, 'text-anchor': opts.anchor || 'start'
    }, parent);
    if (opts.weight) t.setAttribute('font-weight', opts.weight);
    if (opts.spacing) t.setAttribute('letter-spacing', opts.spacing);
    if (opts.italic) t.setAttribute('font-style', 'italic');
    t.textContent = str;
    return t;
  }

  // ---- drawing ----

  function horizonLabel(id) {
    for (let i = 0; i < C.HORIZONS.length; i++) if (C.HORIZONS[i].id === id) return C.HORIZONS[i].label;
    return '';
  }

  // The entry of C.LAYERS an observation is tagged with, and its place in the list; null if it has none.
  function layerOf(item) {
    for (let i = 0; i < C.LAYERS.length; i++) if (C.LAYERS[i].id === item.layer) return { def: C.LAYERS[i], index: i };
    return null;
  }

  // What an item shows and how big it is.
  function layout(item) {
    const cat = S.category(item.kind);
    const w = item.w || C.ITEM_WIDTH;
    // A note is written smaller and in italics, to set it apart from factors and actions.
    const size = cat === 'note' ? NOTE_SIZE : TEXT_SIZE, lineH = cat === 'note' ? NOTE_LINE_H : LINE_H;
    const lines = wrap(item.text, w - PAD * 2, size, cat === 'note');
    // An action is named in a dark strip along its bottom edge (see below), not on its top row.
    const label = '';
    let tag = cat === 'action' ? horizonLabel(item.horizon) : '';
    // The tag shares the top row with the label, so a long one is cut to fit.
    if (tag) {
      measureCtx.font = LABEL_SIZE + 'px ' + style.font;
      const room = w - PAD * 2 - 12 - measureCtx.measureText(label).width - label.length * LABEL_SPACING;
      measureCtx.font = TAG_SIZE + 'px ' + style.font;
      if (room < 30) tag = '';     // a narrow card has no room for it
      else if (measureCtx.measureText(tag).width > room) {
        while (tag.length > 1 && measureCtx.measureText(tag + '\u2026').width > room) tag = tag.slice(0, -1);
        tag = tag.trim() + '\u2026';
      }
    }
    // What holds back and what helps are not shown on the card; they are read in the observation's panel.
    let h = PAD * 2 + (label || tag ? LABEL_H : 0) + lines.length * lineH;
    // An observation's layer is named in a strip along its bottom edge, across the whole card. The three
    // layers are one colour in three strengths, palest at the surface. An observation with no layer has no strip.
    const bar = [];
    // "Other" shows what the broker wrote (or its own name while nothing is written), in the colour they chose for it, if any.
    let layer = cat === 'factor' ? layerOf(item) : null;
    if (cat === 'factor' && item.layer === C.LAYER_OTHER.id) {
      const own = (item.relates || '').replace(/\s+/g, ' ').trim();
      layer = { def: { id: C.LAYER_OTHER.id, name: own || C.LAYER_OTHER.name }, index: -1, fill: S.ownColour(item.tint) };
    }
    if (layer) {
      // On a card made narrower than the name, the name is cut short.
      measureCtx.font = LABEL_SIZE + 'px ' + style.font;
      const width = function (s) { return measureCtx.measureText(s).width + s.length * BAR_SPACING; };
      let str = layer.def.name.toUpperCase();
      if (width(str) > w - 12) {
        while (str.length > 1 && width(str + '\u2026') > w - 12) str = str.slice(0, -1);
        str = str.trim() + '\u2026';
      }
      bar.push([{ name: layer.def.id, str: str, need: w, fill: layer.index < 0 ? layer.fill || style.paper : style.layers[layer.index] }]);
      h += BAR_H;
    }
    // An action has the same square card as an observation, with one dark strip along its bottom edge that
    // says what it is: the strip of an observation names its layer, in a tint; this one is solid.
    if (cat === 'action') {
      bar.push([{ name: ACTION_STRIP, str: C.ACTION_EDITOR.title.toUpperCase(), need: w }]);
      h += BAR_H;
    }
    return { cat: cat, lines: lines, label: label, tag: tag, bar: bar, w: w, h: h, size: size, lineH: lineH };
  }

  // ---- notes that belong to an observation ----

  // The observation a note belongs to: the first one it is connected to. Null for a note with no such
  // connection, and for anything that is not a note.
  function hostOf(noteId) {
    const note = S.getItem(noteId);
    if (!note || S.category(note.kind) !== 'note') return null;
    const conns = S.getBoard().connections;
    for (let i = 0; i < conns.length; i++) {
      const c = conns[i];
      if (c.from !== noteId && c.to !== noteId) continue;
      const other = S.getItem(c.from === noteId ? c.to : c.from);
      if (other && S.category(other.kind) === 'factor') return other.id;
    }
    return null;
  }

  // The notes that belong to an observation. They move with it when it is dragged.
  function notesOf(id) {
    const it = S.getItem(id);
    if (!it || S.category(it.kind) !== 'factor') return [];
    return S.getBoard().items.filter(function (n) { return hostOf(n.id) === id && places[n.id]; }).map(function (n) { return n.id; });
  }

  // ---- views: where each card sits ----

  function viewDef() {
    for (let i = 0; i < C.VIEWS.length; i++) if (C.VIEWS[i].id === mode) return C.VIEWS[i];
    return C.VIEWS[0];
  }

  // Where a card sits in the view that is showing.
  function P(item) { return places[item.id] || item; }

  const WAIT_GAP = 90, STACK_GAP = 24, BAND_TOP = 56;

  // Stacks the cards that have no place of their own in a column whose right edge is at `right`, starting
  // at `top`. When a column gets taller than `maxH` the next one starts further left.
  // Returns where the label of the column goes.
  function stackWaiting(list, right, top, maxH) {
    let colRight = right, y = top, colW = 0;
    list.forEach(function (it) {
      const sz = sizes[it.id];
      if (y > top && y + sz.h > top + maxH) { colRight -= colW + STACK_GAP; y = top; colW = 0; }
      places[it.id] = { x: colRight - sz.w / 2, y: y + sz.h / 2 };
      y += sz.h + STACK_GAP;
      colW = Math.max(colW, sz.w);
    });
    return { x: colRight - colW, right: right };
  }

  // A view with bands: a card sits where the broker dragged it; the others wait in a column on the left.
  function arrangeBands(def, items) {
    const n = def.bands.length, CW = C.BAND_COLUMN_WIDTH, RH = C.BAND_ROW_HEIGHT;
    const waiting = [];
    let x2 = def.across ? n * CW : 1500, y1 = 0, y2 = def.across ? 900 : n * RH;
    items.forEach(function (it) {
      const q = it.views && it.views[mode];
      if (!q) { waiting.push(it); return; }
      places[it.id] = { x: q.x, y: q.y };
      const sz = sizes[it.id];
      if (def.across) { y1 = Math.min(y1, q.y - sz.h / 2 - BAND_TOP); y2 = Math.max(y2, q.y + sz.h / 2 + 40); }
      else x2 = Math.max(x2, q.x + sz.w / 2 + 40);
    });
    frame = { box: { x1: 0, y1: y1, x2: x2, y2: y2 }, bands: [], lines: [], labels: [] };
    def.bands.forEach(function (label, i) {
      if (def.across) {
        frame.lines.push({ x1: i * CW, y1: y1, x2: i * CW, y2: y2 });
        frame.labels.push({ str: label, x: i * CW + 18, y: y1 + 30 });
      } else {
        frame.lines.push({ x1: 0, y1: i * RH, x2: x2, y2: i * RH });
        frame.labels.push({ str: label, x: 18, y: i * RH + 30 });
      }
    });
    // The far end of the bands. In a view that leads to the aim it is a heavy line, the aim's mark.
    const end = def.across ? { x1: n * CW, y1: y1, x2: n * CW, y2: y2 } : { x1: 0, y1: n * RH, x2: x2, y2: n * RH };
    if (def.aimAtEnd) { end.heavy = true; frame.labels.push({ str: C.AIM_TITLE, x: n * CW + 18, y: y1 + 30, aim: true }); }
    frame.lines.push(end);
    if (waiting.length) {
      const at = stackWaiting(waiting, -WAIT_GAP, y1 + BAND_TOP, Math.max(700, y2 - y1 - BAND_TOP));
      frame.labels.push({ str: def.waiting, x: at.x, y: y1 + 30, muted: true });
      frame.box.x1 = at.x;
    }
  }

  // An analysis in columns (S.getColumns). The columns are drawn like the scales, in fine dots: a dotted rule
  // between each two, and the name of each above it (muted while a group has no name yet). They do not
  // follow the room the cards take up on the map: the first column always starts at the same place and all
  // are equally wide, so that a card put in a column is still in it when the map changes or a group is added
  // at the end. They are as high as what has been put in them needs.
  // An observation the broker has not put anywhere yet waits to the left of the columns, in a pile as high
  // as the columns, so that nothing looks sorted before it is. Once dropped it stays where it was dropped,
  // as in every analysis. A note with no place of its own here stays beside its observation.
  function arrangeColumns(columns, obs, key) {
    const n = columns.length, gap = 24, colW = C.GROUP_COLUMN_WIDTH;
    const x1 = -2 * colW, x2 = x1 + n * colW, y1 = -C.GROUP_COLUMN_HEIGHT / 2;
    let y2 = y1 + C.GROUP_COLUMN_HEIGHT;
    const isNote = function (it) { return S.category(it.kind) === 'note'; };
    const placed = function (it) { return it.views && it.views[key]; };
    obs.forEach(function (it) { if (placed(it)) y2 = Math.max(y2, it.views[key].y + sizes[it.id].h / 2 + 60); });
    stage = { x1: x1, y1: y1, x2: x2, y2: y2 };
    frame = { box: { x1: x1, y1: y1 - 40, x2: x2, y2: y2 }, lines: [], labels: [] };
    for (let i = 0; i < n; i++) {
      if (i) frame.lines.push({ x1: x1 + i * colW, y1: y1, x2: x1 + i * colW, y2: y2, ink: true, dash: '0.01 10' });
      frame.labels.push({ str: columns[i].name, x: x1 + (i + 0.5) * colW, y: y1 - 18, anchor: 'middle', size: 13, muted: !columns[i].named });
    }
    // The pile: the observations with no place here, in the order they have on the map from the top, one
    // under the other, and a new pile further left when one is as high as the columns.
    const waiting = obs.filter(function (it) { return !isNote(it) && !placed(it); })
      .sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    let right = x1 - 60, wide = 0, py = y1;
    waiting.forEach(function (it) {
      const sz = sizes[it.id];
      if (py > y1 && py + sz.h > y2) { right -= wide + gap; wide = 0; py = y1; }
      places[it.id] = { x: right - sz.w / 2, y: py + sz.h / 2 };
      wide = Math.max(wide, sz.w);
      py += sz.h + gap;
    });
    if (waiting.length) frame.box.x1 = right - wide - 20;
    obs.forEach(function (it) {
      if (!isNote(it) || placed(it)) return;
      const host = S.getItem(hostOf(it.id));
      if (host && places[host.id]) places[it.id] = { x: it.x + places[host.id].x - host.x, y: it.y + places[host.id].y - host.y };
    });
  }

  // A stage with a scale, and perhaps an area for actions. Everything is in the map's own coordinates, so
  // nothing jumps when the stage is switched: an observation starts where it is on the map, and the scale
  // is drawn behind the observations, around the room they take up on the map. An observation the broker
  // has dragged in a stage with a scale sits where it was dropped; that place is kept under 'influence'
  // and is the same in every such stage. Actions sit in the action area, to the right of the scale; their
  // place is kept under 'actions', counted from the top left corner of that area.
  function arrangeStage(def, items) {
    // Where the cards are in the analysis that is showing.
    const key = S.currentAnalysis();
    // The notes here are the ones written on the map and the ones written in this analysis.
    const every = items.filter(function (it) { return S.category(it.kind) === 'note' ? S.noteShowsIn(it, key) : S.category(it.kind) !== 'action'; });
    // An analysis takes in the observations of the layers chosen for it (and those with no layer). The
    // others are not shown here, nor are the notes that belong to them, nor the arrows to them.
    const obs = every.filter(function (it) {
      if (S.category(it.kind) === 'note') { const host = S.getItem(hostOf(it.id)); return !host || S.inAnalysis(host); }
      return S.inAnalysis(it);
    });
    const acts = items.filter(function (it) { return S.category(it.kind) === 'action'; });
    // The room all the observations take up on the map, whichever are shown, so that the area stays where it
    // is when the layers are changed. It does not change when cards are dragged here.
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    every.forEach(function (it) {
      const sz = sizes[it.id];
      x1 = Math.min(x1, it.x - sz.w / 2); x2 = Math.max(x2, it.x + sz.w / 2);
      y1 = Math.min(y1, it.y - sz.h / 2); y2 = Math.max(y2, it.y + sz.h / 2);
    });
    if (!every.length) { x1 = -300; x2 = 300; y1 = -200; y2 = 200; }
    x1 -= 110; x2 += 110; y1 -= 110; y2 += 110;
    if (y2 - y1 < 700) { const mid = (y1 + y2) / 2; y1 = mid - 350; y2 = mid + 350; }
    if (x2 - x1 < 1000) { const mid = (x1 + x2) / 2; x1 = mid - 500; x2 = mid + 500; }
    obs.forEach(function (it) {
      const q = it.views && it.views[key];
      places[it.id] = q ? { x: q.x, y: q.y } : { x: it.x, y: it.y };
    });
    // A note that is connected to an observation stays beside it: unless the note has been given a place
    // of its own here, it is as far from where the observation is now as it is from it on the map.
    obs.forEach(function (it) {
      if (S.category(it.kind) !== 'note' || (it.views && it.views[key])) return;
      const host = S.getItem(hostOf(it.id));
      if (host && places[host.id]) places[it.id] = { x: it.x + places[host.id].x - host.x, y: it.y + places[host.id].y - host.y };
    });
    // An analysis in columns (S.getColumns) has no scales: see arrangeColumns.
    const columns = S.getColumns();
    if (columns) { arrangeColumns(columns, obs, key); return; }
    stage = { x1: x1, y1: y1, x2: x2, y2: y2 };
    frame = { box: { x1: x1, y1: y1, x2: x2, y2: y2 }, lines: [], labels: [] };
    // The scales are drawn in fine dots, so that they are not taken for connections, and have no
    // arrowheads. With one scale there is a dotted rule above the cards and one below, each with the name
    // of that end. With two there is a cross through the middle of the area, which makes four quarters,
    // with a name at each of its four ends. The area has no walls: a card can be put beyond it. What the
    // ends are called is the broker's choice (S.getLenses).
    const lens = S.getLenses(), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    const line = function (ax, ay, bx, by) { frame.lines.push({ x1: ax, y1: ay, x2: bx, y2: by, ink: true, dash: '0.01 10' }); };
    frame.labels.push({ str: lens.v.high, x: cx, y: y1 - 18, anchor: 'middle', size: 13 });
    frame.labels.push({ str: lens.v.low, x: cx, y: y2 + 30, anchor: 'middle', size: 13 });
    frame.box.y1 = y1 - 10; frame.box.y2 = y2 + 50;
    // An analysis can quote the broker's own answers from the aim panel at its two ends, just inside the
    // area: what they wrote, cut short if it is long.
    const quoted = S.currentPreset() && S.currentPreset().quote;
    if (quoted) {
      const words = function (key) {
        const t = (S.getBoard().aspiration[key] || '').replace(/\s+/g, ' ').trim();
        return t.length > 110 ? t.slice(0, 107).replace(/\s+\S*$/, '') + '\u2026' : t;
      };
      if (words(quoted.high)) frame.labels.push({ str: '\u201c' + words(quoted.high) + '\u201d', x: cx, y: y1 + 30, anchor: 'middle', quote: true });
      if (words(quoted.low)) frame.labels.push({ str: '\u201c' + words(quoted.low) + '\u201d', x: cx, y: y2 - 18, anchor: 'middle', quote: true });
    }
    if (lens.h) {
      line(cx, y1, cx, y2);
      line(x1, cy, x2, cy);
      frame.labels.push({ str: lens.h.low, x: x1 - 16, y: cy + 5, anchor: 'end', size: 13 });
      frame.labels.push({ str: lens.h.high, x: x2 + 16, y: cy + 5, size: 13 });
      // Room for the names at the two sides when the board is fitted to the window.
      const room = function (s) { return 30 + s.length * 11; };
      frame.box.x1 = x1 - room(lens.h.low); frame.box.x2 = x2 + room(lens.h.high);
      // A ready-made analysis names its four quarters, in the corners of the area.
      const preset = S.currentPreset(), q = preset && preset.quarters;
      if (q) {
        // Small muted capitals in the four corners of the area. (A large light name in the middle of each
        // quarter and a large bold one in its corner were both tried on 2026-11-29 and were worse.)
        frame.labels.push({ str: q.tl, x: x1 + 20, y: y1 + 34, size: 17, muted: true });
        frame.labels.push({ str: q.tr, x: x2 - 20, y: y1 + 34, size: 17, muted: true, anchor: 'end' });
        frame.labels.push({ str: q.bl, x: x1 + 20, y: y2 - 22, size: 17, muted: true });
        frame.labels.push({ str: q.br, x: x2 - 20, y: y2 - 22, size: 17, muted: true, anchor: 'end' });
      }
    } else {
      line(x1, y1, x2, y1);
      line(x1, y2, x2, y2);
    }
    if (!def.columns) return;
    // The action area: a bar across the top, as wide as the scale, with one part per period, read from
    // left to right. It sits above the observations so that both are in sight at once and an action can
    // be connected to what it is about.
    const n = def.columns.length, h = C.ACTION_BAR_HEIGHT;
    const bar = stage.bar = { x: x1, y: y1 - 50 - h, w: x2 - x1, h: h, n: n };
    const part = bar.w / n;
    def.columns.forEach(function (label, i) {
      if (i) frame.lines.push({ x1: bar.x + i * part, y1: bar.y, x2: bar.x + i * part, y2: bar.y + h });
      frame.labels.push({ str: label, x: bar.x + i * part + 18, y: bar.y + 26 });
    });
    [[bar.x, bar.y, bar.x + bar.w, bar.y], [bar.x, bar.y + h, bar.x + bar.w, bar.y + h],
     [bar.x, bar.y, bar.x, bar.y + h], [bar.x + bar.w, bar.y, bar.x + bar.w, bar.y + h]].forEach(function (l) {
      frame.lines.push({ x1: l[0], y1: l[1], x2: l[2], y2: l[3], ink: true });
    });
    frame.box.y1 = bar.y;
    // An action that has not been given a place waits in the first part, under the ones already there.
    let waiting = 0;
    acts.forEach(function (it) {
      const q = it.views && it.views.actions;
      places[it.id] = fromBar(q || api.newActionSpot(waiting));
      if (!q) waiting += 1;
    });
  }

  // An action's place is kept as how far across the action area it is (0 at the left edge, 1 at the right)
  // and how far down from its top edge, in board units. These turn that into a board point and back.
  function fromBar(q) { return { x: stage.bar.x + q.x * stage.bar.w, y: stage.bar.y + q.y }; }
  function toBar(p) { return { x: (p.x - stage.bar.x) / stage.bar.w, y: p.y - stage.bar.y }; }

  // A free spot for a new action in the first part of the action area. skip: how many spots to pass over.
  api.newActionSpot = function (skip) {
    const n = stage && stage.bar ? stage.bar.n : 4, step = 96;
    const taken = S.getBoard().items.filter(function (it) { return it.views && it.views.actions; })
      .map(function (it) { return it.views.actions; });
    let y = 90, left = skip || 0;
    for (let i = 0; i < 40; i++) {
      const yy = y;
      const free = !taken.some(function (q) { return q.x < 1 / n && Math.abs(q.y - yy) < step - 10; });
      if (free) { if (!left) break; left -= 1; }
      y += step;
    }
    return { x: 0.5 / n, y: y };
  };

  // A view with two axes: one open area, with the first axis up its left side and the second along its
  // bottom, and a name at each end. A card sits where the broker dragged it; the others wait in the middle.
  function arrangeAxes(def, items) {
    const W = C.MATRIX_WIDTH, H = C.MATRIX_HEIGHT;
    // Cards that have not been placed yet sit together in the middle of the area, in rows. Each card has
    // its own spot there, so the others do not move when one is dragged away.
    const cols = Math.max(1, Math.ceil(Math.sqrt(items.length * 1.4)));
    const rows = Math.ceil(items.length / cols);
    let cellW = 0, cellH = 0;
    items.forEach(function (it) { cellW = Math.max(cellW, sizes[it.id].w + 24); cellH = Math.max(cellH, sizes[it.id].h + 24); });
    items.forEach(function (it, i) {
      const q = it.views && it.views[mode];
      if (q) { places[it.id] = { x: q.x, y: q.y }; return; }
      places[it.id] = {
        x: W / 2 + (i % cols - (cols - 1) / 2) * cellW,
        y: H / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * cellH
      };
    });
    // The names of the ends of the side axis are to the left of it, and those of the bottom axis under it,
    // so that no name sits where the two axes meet.
    frame = { box: { x1: -200, y1: 0, x2: W, y2: H + 44 }, lines: [], labels: [] };
    frame.lines.push({ x1: 0, y1: 0, x2: 0, y2: H, ink: true });
    frame.lines.push({ x1: 0, y1: H, x2: W, y2: H, ink: true });
    frame.labels.push({ str: def.axes.up, x: -18, y: 12, anchor: 'end' });
    frame.labels.push({ str: def.axes.down, x: -18, y: H - 4, anchor: 'end' });
    frame.labels.push({ str: def.axes.left, x: 18, y: H + 30 });
    frame.labels.push({ str: def.axes.right, x: W, y: H + 30, anchor: 'end' });
  }

  // The depth view: the cards are laid out by their arrows. An arrow from A to B says that A is a reason
  // behind B, so A sits under B. The top row is the surface; each row under it holds the reasons behind
  // the row above. Each group of cards joined by arrows gets its own stretch of the
  // view; cards with no arrow wait in a column on the left.
  function arrangeDepth(def, items) {
    const byId = {}, preds = {}, succs = {};
    items.forEach(function (it) { byId[it.id] = it; preds[it.id] = []; succs[it.id] = []; });
    S.getBoard().connections.forEach(function (c) {
      const a = c.arrow === 'to' ? c.from : c.arrow === 'from' ? c.to : null;
      const b = c.arrow === 'to' ? c.to : c.arrow === 'from' ? c.from : null;
      if (!a || !byId[a] || !byId[b]) return;
      succs[a].push(b); preds[b].push(a);
    });
    // A card's row is how far under the surface it lies. A card that nothing follows from is on the
    // surface, in the top row; a reason is one row under the lowest thing that follows from it.
    // Arrows that go round in a circle are not followed.
    const level = {}, visiting = {};
    const lv = function (id) {
      if (level[id] !== undefined) return level[id];
      if (visiting[id]) return -1;
      visiting[id] = true;
      let l = 0;
      succs[id].forEach(function (n) { const q = lv(n); if (q >= 0) l = Math.max(l, q + 1); });
      visiting[id] = false;
      return (level[id] = l);
    };
    const linked = items.filter(function (it) { return preds[it.id].length || succs[it.id].length; });
    const waiting = items.filter(function (it) { return !preds[it.id].length && !succs[it.id].length; });
    linked.forEach(function (it) { lv(it.id); });

    // Groups of cards joined by arrows.
    const group = {};
    const find = function (id) { while (group[id] !== id) id = group[id]; return id; };
    linked.forEach(function (it) { group[it.id] = it.id; });
    linked.forEach(function (it) { succs[it.id].forEach(function (b) { group[find(b)] = find(it.id); }); });
    const groups = [], seen = {};
    linked.forEach(function (it) {
      const root = find(it.id);
      if (seen[root] === undefined) { seen[root] = groups.length; groups.push([]); }
      groups[seen[root]].push(it);
    });

    // Rows share their height across the groups, so that the same depth is at the same height everywhere.
    const ROW_GAP = 90, LABEL_W = 210;
    const rowH = [];
    linked.forEach(function (it) { const l = level[it.id]; rowH[l] = Math.max(rowH[l] || 0, sizes[it.id].h); });
    const rowY = [0];
    for (let l = 1; l < rowH.length; l++) rowY[l] = rowY[l - 1] + rowH[l - 1] / 2 + ROW_GAP + rowH[l] / 2;

    // The rows are named at their left end, so the cards start to the right of the names.
    let left = LABEL_W;
    groups.forEach(function (list) {
      const rows = [];
      let slot = 0;
      list.forEach(function (it) { (rows[level[it.id]] = rows[level[it.id]] || []).push(it); slot = Math.max(slot, sizes[it.id].w + 40); });
      let most = 0;
      rows.forEach(function (r) { most = Math.max(most, r.length); });
      const width = most * slot;
      const spread = function (row) {
        row.forEach(function (it, i) {
          places[it.id] = { x: left + width / 2 + (i - (row.length - 1) / 2) * slot, y: rowY[level[it.id]] };
        });
      };
      rows.forEach(function (row) { if (row) spread(row); });
      // Each row is put in the order of the cards it is joined to, to keep the arrows short and uncrossed.
      const tidy = function (row) {
        if (!row) return;
        const key = {};
        row.forEach(function (it) {
          const near = preds[it.id].concat(succs[it.id]);
          key[it.id] = near.length ? near.reduce(function (sum, id) { return sum + places[id].x; }, 0) / near.length : places[it.id].x;
        });
        row.sort(function (a, b) { return key[a.id] - key[b.id]; });
        spread(row);
      };
      for (let pass = 0; pass < 2; pass++) {
        for (let l = 0; l < rows.length; l++) tidy(rows[l]);
        for (let l = rows.length - 1; l >= 0; l--) tidy(rows[l]);
      }
      left += width + 60;
    });

    const top = rowH.length ? -rowH[0] / 2 - ROW_GAP / 2 : 0;
    const last = rowH.length - 1;
    const bottom = rowH.length ? rowY[last] + rowH[last] / 2 + ROW_GAP / 2 : 0;
    const right = Math.max(left - 60, LABEL_W + 600);
    frame = { box: { x1: 0, y1: top, x2: linked.length ? right : 0, y2: bottom }, lines: [], labels: [] };
    // A line over each row and its name at the left: the surface at the top, and under it the reasons behind
    // it, row by row.
    rowH.forEach(function (h, l) {
      const y = rowY[l] - h / 2 - ROW_GAP / 2;
      frame.lines.push({ x1: 0, y1: y, x2: right, y2: y });
      frame.labels.push({ str: def.rows[Math.min(l, def.rows.length - 1)], x: 18, y: y + 30 });
    });
    if (rowH.length) frame.lines.push({ x1: 0, y1: bottom, x2: right, y2: bottom });
    if (waiting.length) {
      const at = stackWaiting(waiting, -WAIT_GAP, top + BAND_TOP, Math.max(700, bottom - top - BAND_TOP));
      frame.labels.push({ str: def.waiting, x: at.x, y: top + 30, muted: true });
      frame.box.x1 = at.x;
    }
  }

  // Measures every card and works out where each one sits in the view that is showing.
  function arrange() {
    const def = viewDef();
    layouts = {}; sizes = {}; places = {}; frame = null; stage = null;
    // Actions belong to the stage with the action area. (One made before the stages existed has no place
    // there yet and still shows on the map.)
    const items = S.getBoard().items.filter(function (it) {
      if (S.category(it.kind) !== 'action') return true;
      return def.columns || (mode === 'map' && !(it.views && it.views.actions));
    });
    items.forEach(function (it) {
      const L = layout(it);
      layouts[it.id] = L;
      sizes[it.id] = { w: L.w, h: L.h };
    });
    if (def.scale) arrangeStage(def, items);
    else if (def.bands) arrangeBands(def, items);
    else if (def.axes) arrangeAxes(def, items);
    else if (mode === 'depth') arrangeDepth(def, items);
    // On the map: every observation, and the notes written on the map.
    else items.forEach(function (it) { if (S.category(it.kind) !== 'note' || S.noteIsOn(it, null)) places[it.id] = { x: it.x, y: it.y }; });
  }

  // The bands and labels behind the cards.
  function renderFrame() {
    const g = layers.frame;
    g.textContent = '';
    if (!frame) return;
    frame.lines.forEach(function (ln) {
      el('line', {
        x1: ln.x1, y1: ln.y1, x2: ln.x2, y2: ln.y2,
        stroke: ln.heavy || ln.ink ? style.ink : style.band, 'stroke-width': ln.heavy ? style.heavy : ln.dash ? 3 : style.line,
        'stroke-dasharray': ln.dash || 'none', 'stroke-linecap': ln.dash ? 'round' : 'butt'
      }, g);
    });
    frame.labels.forEach(function (lb) {
      const t = lb.title
        ? text(g, lb.str, lb.x, lb.y, 30, { weight: 'bold', fill: style.ink, anchor: lb.anchor })
        : lb.quote
        ? text(g, lb.str, lb.x, lb.y, 15, { italic: true, fill: style.muted, anchor: lb.anchor })
        : text(g, lb.str.toUpperCase(), lb.x, lb.y, lb.size || 11, { weight: 'bold', spacing: 1.5, fill: lb.muted ? style.muted : style.ink, anchor: lb.anchor });
      if (lb.aim) t.setAttribute('data-aim', '1');
    });
  }

  function renderItems() {
    const g = layers.items;
    g.textContent = '';
    S.getBoard().items.forEach(function (it) {
      if (!places[it.id]) return;
      const L = layouts[it.id];
      const item = { id: it.id, x: places[it.id].x, y: places[it.id].y };
      const selected = selection && selection.type === 'item' && selection.id === item.id;
      const node = el('g', {
        'data-item-id': item.id, cursor: 'move',
        transform: 'translate(' + (item.x - L.w / 2) + ' ' + (item.y - L.h / 2) + ')'
      }, g);
      // The card a new observation was asked from has a grey halo behind it while the new one is written.
      if (item.id === highlight) {
        el('rect', { x: -9, y: -9, width: L.w + 18, height: L.h + 18, fill: style.wash, stroke: 'none', 'data-halo': '1' }, node);
      }
      // Every card is white with a dark, square outline. Notes have a dotted one.
      const box = {
        fill: style.paper, stroke: style.ink,
        'stroke-width': selected ? style.heavy : style.line, 'stroke-linejoin': 'round'
      };
      box.x = 0; box.y = 0; box.width = L.w; box.height = L.h;
      if (L.cat === 'note') { box['stroke-dasharray'] = '1 5'; box['stroke-linecap'] = 'round'; }
      el('rect', box, node);

      // The strip is part of the card's frame: a cell with the tint of the observation's layer (or solid,
      // for an action), divided from the card by the same thin line as the outline.
      if (L.bar.length) {
        let by = L.h - L.bar.length * BAR_H;
        L.bar.forEach(function (row) {
          const spare = (L.w - row.reduce(function (sum, s) { return sum + s.need; }, 0)) / row.length;
          let bx = 0;
          row.forEach(function (s) {
            const solid = s.name === ACTION_STRIP;
            const sw = s.need + spare, c = { fill: solid ? style.ink : s.fill };
            const seg = el('g', solid ? { 'data-action-strip': '1' } : { 'data-layer-section': s.name }, node);
            el('rect', { x: bx, y: by, width: sw, height: BAR_H, fill: c.fill, stroke: 'none' }, seg);
            text(seg, s.str, bx + sw / 2 + BAR_SPACING / 2, by + 15.5, LABEL_SIZE, { anchor: 'middle', spacing: BAR_SPACING, fill: solid ? style.paper : style.ink });
            if (bx > 0) el('line', { x1: bx, y1: by, x2: bx, y2: by + BAR_H, stroke: style.ink, 'stroke-width': style.line }, node);
            bx += sw;
          });
          el('line', { x1: 0, y1: by, x2: L.w, y2: by, stroke: style.ink, 'stroke-width': style.line }, node);
          by += BAR_H;
        });
        el('rect', Object.assign({}, box, { fill: 'none' }), node);
      }

      let y = PAD;
      // Top row: an action's label on the left and its time horizon on the right; an observation's types.
      const small = style.muted;
      if (L.label || L.tag) {
        if (L.label) text(node, L.label, PAD, y + 9, LABEL_SIZE, { spacing: LABEL_SPACING, fill: small });
        if (L.tag && L.label) text(node, L.tag, L.w - PAD, y + 9, TAG_SIZE, { anchor: 'end', fill: small });
        else if (L.tag) text(node, L.tag, PAD, y + 9, TAG_SIZE, { fill: small });
        y += LABEL_H;
      }
      L.lines.forEach(function (ln) { text(node, ln, PAD, y + L.size, L.size, { italic: L.cat === 'note' }); y += L.lineH; });

      // The connection handle also shows while the pointer is over the card, so that it is found without
      // selecting the card first. (A selected card has its handle drawn in the overlay; see renderOverlay.)
      if (!selected) handle(el('g', { 'class': 'hover-handle' }, node), item.id, L.w + 4, L.h / 2);
    });
  }

  // Where the straight line from (fromX, fromY) to the centre of `item` meets the edge of its card.
  function edgePoint(item, fromX, fromY) {
    const L = sizes[item.id];
    const dx = fromX - item.x, dy = fromY - item.y;
    if (!dx && !dy) return { x: item.x, y: item.y };
    const hw = L.w / 2 + ARROW_GAP, hh = L.h / 2 + ARROW_GAP;
    const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    return { x: item.x + dx * Math.min(1, t), y: item.y + dy * Math.min(1, t) };
  }

  function renderConnections() {
    const g = layers.connections;
    g.textContent = '';
    S.getBoard().connections.forEach(function (c) {
      // Only between cards that are drawn in this view, and from where they sit in it.
      if (!places[c.from] || !places[c.to]) return;
      const a = { id: c.from, x: places[c.from].x, y: places[c.from].y }, b = { id: c.to, x: places[c.to].x, y: places[c.to].y };
      const selected = selection && selection.type === 'connection' && selection.id === c.id;
      const ends = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
      // An arrowhead sits where the line meets the card it points at. The visible line stops inside the
      // arrowhead, so that the tip of the arrowhead is also the end of the line.
      const len = selected ? 16 : 13, half = selected ? 7 : 5.5;
      const shown = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
      const heads = [];
      const head = function (target, other, xKey, yKey) {
        const tip = edgePoint(target, other.x, other.y);
        const ang = Math.atan2(target.y - other.y, target.x - other.x);
        const bx = tip.x - Math.cos(ang) * len, by = tip.y - Math.sin(ang) * len;
        const px = -Math.sin(ang) * half, py = Math.cos(ang) * half;
        heads.push([tip.x, tip.y, bx + px, by + py, bx - px, by - py]);
        shown[xKey] = tip.x - Math.cos(ang) * len * 0.6;
        shown[yKey] = tip.y - Math.sin(ang) * len * 0.6;
      };
      if (c.arrow === 'to' || c.arrow === 'both') head(b, a, 'x2', 'y2');
      if (c.arrow === 'from' || c.arrow === 'both') head(a, b, 'x1', 'y1');
      const tone = style.ink;
      el('line', Object.assign({ stroke: tone, 'stroke-width': selected ? style.heavy : style.line }, shown), g);
      heads.forEach(function (pts) {
        el('polygon', { points: pts.map(function (n) { return n.toFixed(1); }).join(' '), fill: tone, stroke: 'none' }, g);
      });
      // A wide invisible line on top makes the connection easy to click.
      el('line', Object.assign({ stroke: 'transparent', 'stroke-width': 14, 'data-connection-id': c.id, cursor: 'pointer' }, ends), g);
    });
  }

  // The connection handle: a black dot on a card's right edge with a white arrow pointing away from the
  // card. Dragging from it draws a connection.
  function handle(parent, id, x, y) {
    const h = el('g', { 'data-handle': id, cursor: 'crosshair', transform: 'translate(' + x + ' ' + y + ')' }, parent);
    el('circle', { cx: 0, cy: 0, r: 12, fill: style.ink, stroke: style.paper, 'stroke-width': 2 }, h);
    el('path', {
      d: 'M-6 0H5M1 -4.5L5.5 0L1 4.5', fill: 'none', stroke: style.paper, 'stroke-width': 1.8,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }, h);
  }

  function renderOverlay() {
    const g = layers.overlay;
    g.textContent = '';
    if (selection && selection.type === 'item') {
      const it = places[selection.id], sz = sizes[selection.id];
      if (it && sz) handle(el('g', { 'class': 'selected-handle' }, g), selection.id, it.x + sz.w / 2 + 4, it.y);
    }
    // The resize grip: a small square on the bottom right corner of the selected card.
    // Dragging it sideways changes the card's width; the height follows the text.
    if (selection && selection.type === 'item') {
      const it = places[selection.id], sz = sizes[selection.id];
      if (it && sz) {
        el('rect', {
          x: it.x + sz.w / 2 - 6, y: it.y + sz.h / 2 - 6, width: 12, height: 12,
          fill: style.ink, stroke: style.paper, 'stroke-width': 2, 'data-resize': selection.id, cursor: 'ew-resize'
        }, g);
      }
    }
    if (tempLine) {
      el('line', Object.assign({
        stroke: style.ink, 'stroke-width': style.line, 'stroke-dasharray': '4 4', 'pointer-events': 'none'
      }, tempLine), g);
    }
  }

  function render() {
    if (selection) {
      const b = S.getBoard();
      const list = selection.type === 'item' ? b.items : b.connections;
      const id = selection.id;
      if (!list.some(function (x) { return x.id === id; })) selection = null;
    }
    arrange();
    if (selection && selection.type === 'item' && !places[selection.id]) selection = null;
    renderFrame();
    renderConnections();
    renderItems();
    renderOverlay();
  }

  // ---- view ----

  function applyView() {
    viewport.setAttribute('transform', 'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')');
    call('onViewChange');
  }

  function toBoard(clientX, clientY) {
    const r = svg.getBoundingClientRect();
    return { x: (clientX - r.left - view.x) / view.k, y: (clientY - r.top - view.y) / view.k };
  }

  // Board coordinates to page (client) coordinates.
  api.toScreen = function (x, y) {
    const r = svg.getBoundingClientRect();
    return { x: r.left + view.x + x * view.k, y: r.top + view.y + y * view.k };
  };

  api.getZoom = function () { return view.k; };

  // The board point in the middle of the visible area.
  api.viewCentre = function () {
    const r = svg.getBoundingClientRect();
    return toBoard(r.left + r.width / 2, r.top + r.height / 2);
  };

  // The box around the middle of the board, the space around it, and every item, in board units.
  api.contentBounds = function () {
    let x1 = -C.VIEW_HALF_WIDTH, y1 = -C.VIEW_HALF_HEIGHT, x2 = C.VIEW_HALF_WIDTH, y2 = C.VIEW_HALF_HEIGHT;
    // The other views show their bands and labels in place of the space around the middle of the map.
    if (frame) { x1 = frame.box.x1; y1 = frame.box.y1 - 40; x2 = frame.box.x2 + (viewDef().aimAtEnd ? 70 : 0); y2 = frame.box.y2; }
    S.getBoard().items.forEach(function (item) {
      const it = places[item.id], sz = sizes[item.id];
      if (!it) return;
      x1 = Math.min(x1, it.x - sz.w / 2); x2 = Math.max(x2, it.x + sz.w / 2);
      y1 = Math.min(y1, it.y - sz.h / 2); y2 = Math.max(y2, it.y + sz.h / 2);
    });
    if (x2 - x1 < 600) { const mid = (x1 + x2) / 2; x1 = mid - 300; x2 = mid + 300; }
    if (y2 - y1 < 400) { const mid = (y1 + y2) / 2; y1 = mid - 200; y2 = mid + 200; }
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };

  // Zooms and pans so the middle of the board and every item are visible.
  api.fit = function () {
    const r = svg.getBoundingClientRect(), b = api.contentBounds(), m = mode === 'map' ? 20 : 30;
    // The question of the current stage is shown over the top of the board; the board is fitted into the
    // room under it.
    const top = topRoom, bottom = 0;
    const k = Math.min((r.width - leftRoom - rightRoom - m * 2) / b.w, (r.height - top - bottom - m * 2) / b.h);
    // Never larger than full size.
    view.k = Math.max(0.1, Math.min(1, k));
    view.x = leftRoom + (r.width - leftRoom - rightRoom) / 2 - (b.x + b.w / 2) * view.k;
    view.y = top + (r.height - top - bottom) / 2 - (b.y + b.h / 2) * view.k;
    applyView();
  };

  // Shows a part of the board up close: the board point (x, y) in the middle of the room that is left beside
  // a side panel `right` pixels wide, at zoom k (1 is full size).
  api.lookAt = function (x, y, k, right) {
    const r = svg.getBoundingClientRect();
    view.k = k;
    view.x = leftRoom + (r.width - leftRoom - (right || 0)) / 2 - x * k;
    view.y = topRoom + (r.height - topRoom) / 2 - y * k;
    applyView();
  };

  // Makes sure the board point is in view, with some room around it. If it already is, nothing moves;
  // otherwise the board moves only as far as it takes, so that what was on screen stays on screen.
  api.reveal = function (x, y) {
    const r = svg.getBoundingClientRect(), p = api.toScreen(x, y);
    const mx = Math.min(140, r.width / 4), my = Math.min(90, r.height / 4);
    const dx = p.x < r.left + mx ? r.left + mx - p.x : p.x > r.right - mx ? r.right - mx - p.x : 0;
    const dy = p.y < r.top + my ? r.top + my - p.y : p.y > r.bottom - my ? r.bottom - my - p.y : 0;
    if (dx || dy) api.panBy(dx, dy);
  };

  // How much room to leave at the top and at the left of the board, in pixels, when it is fitted to the window.
  api.setRoom = function (top, left, right) { topRoom = top; leftRoom = left || 0; rightRoom = right || 0; };

  // Makes sure a card is in view, where it sits in the view that is showing.
  api.revealItem = function (id) { if (places[id]) api.reveal(places[id].x, places[id].y); };

  // ---- switching between views ----

  api.getMode = function () { return mode; };

  // Shows another view of the same board. Each view keeps the pan and zoom it was left with; the first
  // time a view is shown it is fitted to the window.
  api.setMode = function (id) {
    if (id === mode || !C.VIEWS.some(function (v) { return v.id === id; })) return;
    savedViews[mode] = { x: view.x, y: view.y, k: view.k };
    mode = id;
    selection = null;
    render();
    if (savedViews[id]) { view = savedViews[id]; applyView(); } else api.fit();
    call('onSelectionChange');
  };

  // Forgets the pan and zoom of the views that are not showing. Used when another board is shown.
  api.forgetViews = function () { for (const k in savedViews) delete savedViews[k]; };

  // The band a card has been placed in, in the view that is showing: its label, or null.
  api.bandOf = function (id) {
    const def = viewDef(), it = S.getItem(id), q = def.bands && it && it.views && it.views[mode];
    if (!q) return null;
    const i = Math.floor(def.across ? q.x / C.BAND_COLUMN_WIDTH : q.y / C.BAND_ROW_HEIGHT);
    return def.bands[Math.max(0, Math.min(def.bands.length - 1, i))];
  };

  // Where a card has been placed in a view with axes, as two numbers from 0 to 1: `across` from the left
  // end of the bottom axis to its right end, and `up` from the bottom of the side axis to its top. Null
  // if the card is not placed or the view has no axes.
  api.placeOf = function (id) {
    const def = viewDef(), it = S.getItem(id), q = def.axes && it && it.views && it.views[mode];
    return q ? { across: q.x / C.MATRIX_WIDTH, up: 1 - q.y / C.MATRIX_HEIGHT } : null;
  };

  // In a stage with a scale: how high on the scale an observation has been put, from 0 (the bottom, out
  // of my hands) to 1 (the top, I can change this). Null if it has not been dragged there yet.
  api.influenceOf = function (id) {
    const it = S.getItem(id), q = stage && it && it.views && it.views[S.currentAnalysis()];
    return q ? 1 - (q.y - stage.y1) / (stage.y2 - stage.y1) : null;
  };

  // In the stage with the action area: the name of the part an action is in, or null.
  api.columnOf = function (id) {
    const def = viewDef(), q = places[id], it = S.getItem(id);
    if (!stage || !stage.bar || !q || !it || S.category(it.kind) !== 'action') return null;
    const i = Math.floor(toBar(q).x * stage.bar.n);
    return def.columns[Math.max(0, Math.min(def.columns.length - 1, i))];
  };

  // How wide one part of the action area is, in board units (0 when there is no action area).
  api.actionPartWidth = function () { return stage && stage.bar ? stage.bar.w / stage.bar.n : 0; };

  // Whether a board point is inside the action area.
  api.inActionArea = function (p) {
    const bar = stage && stage.bar;
    return !!bar && p.x >= bar.x && p.x <= bar.x + bar.w && p.y >= bar.y && p.y <= bar.y + bar.h;
  };

  // A board point as a place in the action area.
  api.toActionArea = function (p) { return toBar(p); };

  // Moves the view by a number of screen pixels.
  api.panBy = function (dx, dy) {
    view.x += dx; view.y += dy;
    applyView();
  };

  // Puts a grey halo behind one card, or behind none (null).
  api.setHighlight = function (id) { highlight = id || null; render(); };

  // While on, pressing empty board moves the view without deselecting. Used while the side panel is open.
  api.setKeepSelection = function (on) { keepSelection = !!on; };

  function zoomAt(clientX, clientY, factor) {
    const p = toBoard(clientX, clientY), r = svg.getBoundingClientRect();
    view.k = Math.max(0.15, Math.min(3, view.k * factor));
    view.x = clientX - r.left - p.x * view.k;
    view.y = clientY - r.top - p.y * view.k;
    applyView();
  }

  // ---- selection ----

  api.getSelection = function () { return selection; };

  // sel: { type: 'item' | 'connection', id } or null.
  api.select = function (sel) { selection = sel; render(); call('onSelectionChange'); };

  // The middle of a connection on the page, in client pixels, or null.
  api.connectionScreenMid = function (id) {
    const c = S.getBoard().connections.filter(function (x) { return x.id === id; })[0];
    const a = c && places[c.from], b = c && places[c.to];
    if (!a || !b) return null;
    return api.toScreen((a.x + b.x) / 2, (a.y + b.y) / 2);
  };

  // Deletes the selected item or connection. Returns false if nothing was selected.
  api.deleteSelection = function () {
    if (!selection) return false;
    const s = selection;
    selection = null;
    if (s.type === 'item') S.removeItem(s.id); else S.removeConnection(s.id);
    return true;
  };

  // Where an item is on the page: { left, top, width, height } in client pixels, or null.
  api.itemScreenRect = function (id) {
    const it = places[id], sz = sizes[id];
    if (!it || !sz) return null;
    const p = api.toScreen(it.x - sz.w / 2, it.y - sz.h / 2);
    return { left: p.x, top: p.y, width: sz.w * view.k, height: sz.h * view.k };
  };

  // ---- pointer gestures ----

  function itemIdAt(clientX, clientY) {
    const at = document.elementFromPoint(clientX, clientY);
    const node = at && at.closest ? at.closest('[data-item-id]') : null;
    return node ? node.getAttribute('data-item-id') : null;
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    const t = e.target;
    const handle = t.closest('[data-handle]');
    const itemEl = t.closest('[data-item-id]');
    const connEl = t.closest('[data-connection-id]');
    const grip = t.closest('[data-resize]');
    if (grip) {
      // The card keeps its centre, so both sides move: the corner follows the pointer.
      const id = grip.getAttribute('data-resize');
      const it = S.getItem(id), p = toBoard(e.clientX, e.clientY);
      gesture = { mode: 'resize', id: id, extra: (it.w || C.ITEM_WIDTH) - 2 * (p.x - places[id].x), sx: e.clientX, sy: e.clientY, moved: false, own: false };
    } else if (handle) {
      gesture = { mode: 'connect', from: handle.getAttribute('data-handle'), sx: e.clientX, sy: e.clientY };
    } else if (itemEl) {
      const id = itemEl.getAttribute('data-item-id');
      const it = places[id], p = toBoard(e.clientX, e.clientY);
      api.select({ type: 'item', id: id });
      gesture = { mode: 'drag', id: id, dx: it.x - p.x, dy: it.y - p.y, sx: e.clientX, sy: e.clientY, moved: false, own: false };
    } else if (connEl) {
      api.select({ type: 'connection', id: connEl.getAttribute('data-connection-id') });
      return;
    } else {
      if (!keepSelection) api.select(null);
      gesture = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }

  function onPointerMove(e) {
    if (!gesture) return;
    const far = Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) >= 4;
    if (gesture.mode === 'pan') {
      if (far) gesture.moved = true;
      view.x = gesture.vx + e.clientX - gesture.sx;
      view.y = gesture.vy + e.clientY - gesture.sy;
      applyView();
    } else if (gesture.mode === 'drag') {
      // In the depth view the arrows decide where a card sits, so it cannot be dragged.
      if (mode === 'depth') return;
      if (!gesture.moved) {
        if (!far) return;
        gesture.moved = true;
        call('onGestureStart');
        gesture.own = S.begin();     // the whole drag is one undo step
        svg.classList.add('busy');   // no hover handles while dragging
      }
      const p = toBoard(e.clientX, e.clientY);
      const to = { x: p.x + gesture.dx, y: p.y + gesture.dy };
      const dragged = S.getItem(gesture.id);
      // The notes that belong to the card come along, each keeping its distance from it.
      const from = places[gesture.id] || to;
      const carried = notesOf(gesture.id).map(function (n) {
        return { id: n, x: places[n].x + to.x - from.x, y: places[n].y + to.y - from.y };
      });
      carried.forEach(function (n) {
        if (mode === 'map') S.updateItem(n.id, { x: n.x, y: n.y });
        else if (stage) S.setPlace(n.id, S.currentAnalysis(), { x: n.x, y: n.y });
      });
      if (mode === 'map') S.updateItem(gesture.id, to);
      else if (stage && dragged && S.category(dragged.kind) === 'action') {
        if (stage.bar) S.setPlace(gesture.id, 'actions', toBar(to));
      }
      else if (stage) S.setPlace(gesture.id, S.currentAnalysis(), to);
      else S.setPlace(gesture.id, mode, to);
    } else if (gesture.mode === 'resize') {
      if (!gesture.moved) {
        if (!far) return;
        gesture.moved = true;
        call('onGestureStart');
        gesture.own = S.begin();     // the whole resize is one undo step
        svg.classList.add('busy');
      }
      const it = places[gesture.id];
      if (!it) return;
      S.updateItem(gesture.id, { w: 2 * (toBoard(e.clientX, e.clientY).x - it.x) + gesture.extra });
    } else if (gesture.mode === 'connect') {
      const it = places[gesture.from];
      if (!it) return;
      const p = toBoard(e.clientX, e.clientY);
      tempLine = { x1: it.x, y1: it.y, x2: p.x, y2: p.y };
      svg.classList.add('busy');
      renderOverlay();
    }
  }

  function onPointerUp(e) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    const g = gesture;
    gesture = null;
    svg.classList.remove('busy');
    if (!g) return;
    if (g.mode === 'connect') {
      tempLine = null;
      const target = itemIdAt(e.clientX, e.clientY);
      if (target && target !== g.from) S.addConnection(g.from, target);
      render();
      return;
    }
    if (g.mode === 'drag' && g.moved) settle(g.id);
    if ((g.mode === 'drag' || g.mode === 'resize') && g.moved && g.own) S.commit();
    if (g.mode === 'resize') return;
    if (g.moved) return;
    // A press without movement is a click: on a card, or on empty board.
    const where = g.mode === 'drag' ? 'item:' + g.id : 'board';
    // A click on a card can move the board (to keep the card clear of the panel), so the second click of a
    // double-click may land on empty board. That one is not a click on the board.
    const stray = where === 'board' && lastClick && lastClick.where !== 'board' &&
      lastClick.press === pressCount - 1 && Date.now() - lastClick.t < 400;
    if (g.mode === 'drag') call('onItemClick', g.id);
    else if (!stray) call('onBackgroundClick', toBoard(e.clientX, e.clientY));
    if (!stray) detectDoubleClick(e, where);
  }

  // A card dropped in a view with bands: left of the bands it goes back to waiting; past their other
  // edges it is brought back inside the nearest band.
  function settle(id) {
    const def = viewDef(), it = S.getItem(id);
    // In a stage with a scale: an observation stays on the scale, and an action stays in the action area.
    if (stage && it && it.views) {
      const clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
      if (S.category(it.kind) === 'action') {
        const a = it.views.actions;
        if (!a || !stage.bar) return;
        const sz = sizes[id] || { w: C.ITEM_WIDTH, h: 60 }, bar = stage.bar;
        const halfW = (sz.w / 2 + 8) / bar.w;
        const x = clamp(a.x, halfW, 1 - halfW), y = clamp(a.y, 40 + sz.h / 2, bar.h - sz.h / 2 - 8);
        if (x !== a.x || y !== a.y) S.setPlace(id, 'actions', { x: x, y: y });
      }
      // An observation stays where it is dropped, also outside the area: not everything fits a scale.
      return;
    }
    const q = (def.bands || def.axes) && it && it.views && it.views[mode];
    if (!q) return;
    // In a view with axes a card dropped outside the area is brought back just inside it.
    if (def.axes) {
      const x = Math.min(C.MATRIX_WIDTH - 30, Math.max(30, q.x)), y = Math.min(C.MATRIX_HEIGHT - 30, Math.max(30, q.y));
      if (x !== q.x || y !== q.y) S.setPlace(id, mode, { x: x, y: y });
      return;
    }
    if (q.x < 0) { S.setPlace(id, mode, null); return; }
    const n = def.bands.length;
    if (def.across && q.x > n * C.BAND_COLUMN_WIDTH - 30) S.setPlace(id, mode, { x: n * C.BAND_COLUMN_WIDTH - 30, y: q.y });
    if (!def.across) {
      const y = Math.max(30, Math.min(n * C.BAND_ROW_HEIGHT - 30, q.y));
      if (y !== q.y) S.setPlace(id, mode, { x: q.x, y: y });
    }
  }

  // Two clicks in the same place within 400 ms. Done by hand because the board is redrawn
  // between the clicks, which makes the browser's own dblclick event unreliable here.
  function detectDoubleClick(e, where) {
    const now = Date.now();
    // The second click must be the very next press after the first, so a click elsewhere in between does not count.
    const isSecond = lastClick && now - lastClick.t < 400 && lastClick.press === pressCount - 1 &&
      lastClick.where === where && Math.hypot(e.clientX - lastClick.x, e.clientY - lastClick.y) < 6;
    if (!isSecond) { lastClick = { t: now, x: e.clientX, y: e.clientY, press: pressCount, where: where }; return; }
    lastClick = null;
    const at = document.elementFromPoint(e.clientX, e.clientY);
    if (!at || !svg.contains(at)) return;
    const itemEl = at.closest('[data-item-id]');
    if (itemEl) { call('onEditItem', itemEl.getAttribute('data-item-id')); return; }
    if (at.closest('[data-connection-id]') || at.closest('[data-handle]')) return;
    call('onBackgroundDoubleClick', toBoard(e.clientX, e.clientY));
  }

  function onWheel(e) {
    e.preventDefault();
    // A trackpad pinch arrives as a wheel event with ctrlKey set and small deltas.
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }

  // ---- export ----

  // The whole board as a standalone SVG: { svg: string, width, height }. Nothing is shown as selected.
  // With { aim: false } the aim is not written above the board.
  api.exportSvg = function (opts) {
    const keep = selection;
    selection = null;
    render();
    const b = api.contentBounds(), m = 40;
    // The aim is the heading of the page, not part of the board, so it is written above the board here.
    const aim = opts && opts.aim === false ? '' : (S.getBoard().aspiration[C.ASPIRATION_QUESTIONS[0].id] || '').trim();
    const w = Math.ceil(b.w + m * 2);
    const aimLines = aim ? wrap(aim, w - m * 2, 30) : [];
    const top = aim ? 70 + aimLines.length * 40 : 0;
    const h = Math.ceil(b.h + m * 2) + top;
    const out = el('svg', { width: w, height: h, viewBox: (b.x - m) + ' ' + (b.y - m - top) + ' ' + w + ' ' + h });
    el('rect', { x: b.x - m, y: b.y - m - top, width: w, height: h, fill: style.paper }, out);
    if (aim) {
      text(out, C.AIM_TITLE.toUpperCase(), b.x, b.y - m - top + 44, 14, { weight: 'bold', spacing: 2 });
      aimLines.forEach(function (ln, i) { text(out, ln, b.x, b.y - m - top + 86 + i * 40, 30, {}); });
      el('line', { x1: b.x - m, y1: b.y - m - 2, x2: b.x - m + w, y2: b.y - m - 2, stroke: style.ink, 'stroke-width': 3 }, out);
    }
    ['frame', 'connections', 'items'].forEach(function (name) { out.appendChild(layers[name].cloneNode(true)); });
    const buttons = out.querySelectorAll('.hover-handle, [data-halo]');
    for (let i = 0; i < buttons.length; i++) buttons[i].parentNode.removeChild(buttons[i]);
    const str = new XMLSerializer().serializeToString(out);
    selection = keep;
    render();
    return { svg: str, width: w, height: h };
  };

  // ---- start-up ----

  api.init = function (svgElement) {
    svg = svgElement;
    readStyle();
    measureCtx = document.createElement('canvas').getContext('2d');
    viewport = el('g', {}, svg);
    ['frame', 'connections', 'items', 'overlay'].forEach(function (name) { layers[name] = el('g', {}, viewport); });
    document.addEventListener('pointerdown', function () { pressCount += 1; }, true);
    svg.addEventListener('pointerdown', onPointerDown);
    // A press on the board does not take the cursor out of the panel's text box.
    svg.addEventListener('mousedown', function (e) { e.preventDefault(); });
    svg.addEventListener('wheel', onWheel, { passive: false });
    S.subscribe(render);
    render();
    api.fit();
  };

  return api;
})();
