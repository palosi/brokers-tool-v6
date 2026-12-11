window.BT = window.BT || {};

// The board data and every change to it. No DOM access; storage is passed in by init().
BT.state = (function () {
  const C = BT.config;
  const STORAGE_KEY = 'brokers-tool-board-v6';
  const DEMO_KEY = 'brokers-tool-demo-v6';
  const UNDO_LIMIT = 200;
  const FACTOR_KINDS = C.FACTOR_KINDS.map(function (k) { return k.id; });
  const HORIZON_IDS = C.HORIZONS.map(function (h) { return h.id; });
  // The answers a board holds: those to the questions asked now, and those kept from questions asked before.
  const ASPIRATION_KEYS = C.ASPIRATION_QUESTIONS.map(function (q) { return q.id; }).concat(C.ASPIRATION_KEPT || []);
  const FACTOR_TEXTS = ['notes', 'hinders', 'helps', 'relates'].concat(C.INFLUENCE_QUESTIONS.map(function (q) { return q.id; }));
  const ACTION_TEXTS = ['who'];
  // The views in which the broker places cards by hand (the ones with bands or axes). A card's place in such a
  // view is kept apart from its place on the map.
  const PLACED_VIEWS = C.VIEWS.filter(function (v) { return v.bands || v.axes || v.scale; }).map(function (v) { return v.id; });
  const api = {};

  let board = emptyBoard();
  let pending = null;     // snapshot of the board taken by begin(); non-null while a transaction is open
  let undoStack = [];
  let redoStack = [];
  let listeners = [];
  let storage = null;
  let storageOk = false;
  let seq = 0;
  let ownBoard = null;    // the broker's own board, kept aside while the demo board is shown

  function emptyBoard() {
    const aspiration = {};
    ASPIRATION_KEYS.forEach(function (k) { aspiration[k] = ''; });
    return { version: 1, aspiration: aspiration, items: [], connections: [] };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function save() {
    if (!storage || ownBoard) return;     // the demo board is never saved over the broker's own
    try { storage.setItem(STORAGE_KEY, JSON.stringify(board)); storageOk = true; }
    catch (e) { storageOk = false; }
  }

  function notify() {
    save();
    listeners.slice().forEach(function (fn) { fn(); });
  }

  // The live board. Treat it as read-only; change it only through this module.
  api.getBoard = function () { return board; };
  api.subscribe = function (fn) { listeners.push(fn); };

  // Back to a blank, unsaved state with no listeners. Used by the tests.
  api.reset = function () {
    board = emptyBoard(); pending = null; undoStack = []; redoStack = [];
    listeners = []; storage = null; storageOk = false; seq = 0; ownBoard = null;
  };

  // ---- transactions: everything between begin() and commit() is one undo step ----

  // Returns true if this call opened the transaction, false if one was already open.
  api.begin = function () {
    if (pending) return false;
    pending = clone(board);
    return true;
  };

  api.commit = function () {
    if (!pending) return;
    const before = pending;
    pending = null;
    if (JSON.stringify(before) !== JSON.stringify(board)) {
      undoStack.push(before);
      if (undoStack.length > UNDO_LIMIT) undoStack.shift();
      redoStack = [];
    }
    notify();
  };

  // Throws away everything done since begin().
  api.cancel = function () {
    if (!pending) return;
    board = pending;
    pending = null;
    notify();
  };

  api.inTransaction = function () { return pending !== null; };

  // Runs one change. On its own it is one undo step; inside a transaction it joins that step.
  function mutate(fn) {
    const own = api.begin();
    const result = fn();
    if (own) api.commit(); else notify();
    return result;
  }

  // ---- geometry ----

  api.category = function (kind) {
    return kind === 'note' ? 'note' : kind === 'action' ? 'action' : 'factor';
  };

  // The nearest allowed width for a card. Anything unreadable gives the standard width.
  api.clampWidth = function (w) {
    if (typeof w !== 'number' || !isFinite(w)) return C.ITEM_WIDTH;
    return Math.round(Math.min(C.ITEM_MAX_WIDTH, Math.max(C.ITEM_MIN_WIDTH, w)));
  };

  // A spot around the aim with no item on it, for a new factor.
  api.freeFactorSpot = function () {
    const r = C.NEW_FACTOR_R;
    let p = null;
    for (let i = 0; i < 24; i++) {
      const a = -Math.PI / 2 + i * 2.399963;   // step round by the golden angle, starting at the top
      p = { x: Math.cos(a) * r, y: Math.sin(a) * r };
      const q = p;
      const taken = board.items.some(function (it) { return Math.hypot(it.x - q.x, it.y - q.y) < C.ITEM_WIDTH; });
      if (!taken) return p;
    }
    return p;
  };

  // A spot for a new observation asked for from the observation `id`: straight above it (side 1, for
  // something that follows from it) or straight below it (side -1, for a reason behind it), close enough
  // to stay in the same view.
  // If another item is already there, the spot moves sideways, right then left, until one is free.
  // height: how tall the observation's card is, in board units.
  api.whySpot = function (id, side, height) {
    const src = findItem(id);
    if (!src) return api.freeFactorSpot();
    const gap = 110;     // from the edge of the card to the middle of the new one
    const y = src.y + (side === -1 ? 1 : -1) * ((height || 60) / 2 + gap);
    const step = C.ITEM_WIDTH + 30;
    for (let i = 0; i < 12; i++) {
      const x = src.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step;
      const taken = board.items.some(function (it) {
        return it.id !== id && Math.abs(it.x - x) < C.ITEM_WIDTH && Math.abs(it.y - y) < 90;
      });
      if (!taken) return { x: x, y: y };
    }
    return { x: src.x, y: y };
  };

  // ---- items ----

  // A list of type names, trimmed, without empty ones or repeats, in the order given.
  function cleanTypes(list) {
    const out = [];
    (Array.isArray(list) ? list : []).forEach(function (t) {
      const name = String(t).trim();
      if (name && out.indexOf(name) < 0) out.push(name);
    });
    return out;
  }

  // Whether id is one of the layers of depth an observation can be tagged with.
  function isLayer(id) { return id === C.LAYER_OTHER.id || C.LAYERS.some(function (l) { return l.id === id; }); }
  function readLayer(id) { return (typeof id === 'string' && C.LAYER_OLD[id]) || id; }

  function newId(prefix) {
    let id;
    do { seq += 1; id = prefix + seq; }
    while (board.items.some(function (i) { return i.id === id; }) ||
           board.connections.some(function (c) { return c.id === id; }));
    return id;
  }

  function findItem(id) {
    for (let i = 0; i < board.items.length; i++) if (board.items[i].id === id) return board.items[i];
    return null;
  }
  api.getItem = findItem;

  // kind: 'observation', 'action' or 'note'. ('factor' is an observation whose editor has not been closed yet.)
  // A note belongs to the view it was written in: `on` is the id of an analysis, or nothing for the map. A
  // note of the map is shown in every analysis too; a note of an analysis only there (api.noteShowsIn).
  // Observations are the same in every view.
  api.addItem = function (kind, x, y, on) {
    const known = kind === 'factor' || kind === 'action' || kind === 'note' || FACTOR_KINDS.indexOf(kind) >= 0;
    if (!known) throw new Error('Unknown kind: ' + kind);
    return mutate(function () {
      const item = { id: newId('i'), kind: kind, text: '', x: x, y: y };
      if (kind === 'note' && on && api.getAnalyses().some(function (a) { return a.id === on; })) item.on = on;
      board.items.push(item);
      return item.id;
    });
  };

  // The colour a `tint` stands for (see C.OWN_COLOURS), or '' if it is not one.
  api.ownColour = function (n) {
    const all = [];
    C.OWN_COLOURS.forEach(function (c) { c.shades.forEach(function (s) { all.push(s); }); });
    return typeof n === 'number' && n % 1 === 0 && n >= 1 && n <= all.length ? all[n - 1] : '';
  };

  // patch may hold tint, text, kind, layer (an id from C.LAYERS; anything else clears it), types (a list of names), helps, hinders, notes, horizon, w, x, y. Returns false if the item is missing or the kind change is not allowed.
  api.updateItem = function (id, patch) {
    return mutate(function () {
      const item = findItem(id);
      if (!item) return false;
      const cat = api.category(item.kind);
      if (patch.kind !== undefined && patch.kind !== item.kind) {
        if (cat !== 'factor' || FACTOR_KINDS.indexOf(patch.kind) < 0) return false;
        item.kind = patch.kind;
      }
      if (patch.text !== undefined) item.text = String(patch.text);
      if (cat === 'factor' && patch.layer !== undefined) {
        if (isLayer(readLayer(patch.layer))) item.layer = readLayer(patch.layer); else delete item.layer;
      }
      if (cat === 'factor' && patch.types !== undefined) {
        const types = cleanTypes(patch.types);
        if (types.length) item.types = types; else delete item.types;
      }
      // The longer answers about an observation: additional notes, and its two sides.
      if (cat === 'factor') FACTOR_TEXTS.forEach(function (key) {
        if (patch[key] === undefined) return;
        const value = String(patch[key]);
        if (value.trim()) item[key] = value; else delete item[key];
      });
      if (cat === 'action') ACTION_TEXTS.forEach(function (key) {
        if (patch[key] === undefined) return;
        const value = String(patch[key]);
        if (value.trim()) item[key] = value; else delete item[key];
      });
      if (cat === 'action' && patch.horizon !== undefined) {
        if (HORIZON_IDS.indexOf(patch.horizon) >= 0) item.horizon = patch.horizon; else delete item.horizon;
      }
      // The colour of the broker's own answer under Other: a number from 1; anything else takes it away.
      if (cat === 'factor' && patch.tint !== undefined) {
        if (api.ownColour(patch.tint)) item.tint = patch.tint; else delete item.tint;
      }
      if (patch.w !== undefined) {
        const w = api.clampWidth(patch.w);
        if (w === C.ITEM_WIDTH) delete item.w; else item.w = w;
      }
      if (patch.x !== undefined) item.x = patch.x;
      if (patch.y !== undefined) item.y = patch.y;
      return true;
    });
  };

  // Puts a card at a point in one of the views with bands, or, with no point, takes it out of that view's
  // bands (it then waits beside them). The card's place on the map is not touched.
  api.setPlace = function (id, view, p) {
    if (PLACED_VIEWS.indexOf(view) < 0 && !api.getAnalyses().some(function (a) { return a.id === view; })) return false;
    return mutate(function () {
      const item = findItem(id);
      if (!item) return false;
      if (p) {
        if (!item.views) item.views = {};
        item.views[view] = { x: p.x, y: p.y };
      } else if (item.views) {
        delete item.views[view];
        if (!Object.keys(item.views).length) delete item.views;
      }
      return true;
    });
  };

  // Adds a copy of a card beside it and returns the copy's id, or null. `source` is the card as it was when
  // it was copied (it may have been removed since); `step` is how many times it has been pasted, so that
  // copies do not land on top of one another. The copy has the same words, layer and width, and in each
  // analysis the place beside the original's. Connections are not copied. A copied note belongs to the view
  // it is pasted in (`on`: the id of an analysis, or nothing for the map).
  api.pasteItem = function (source, step, on) {
    if (!source || typeof source !== 'object' || !api.category(source.kind)) return null;
    const d = 28 * Math.max(1, step || 1);
    return mutate(function () {
      const item = JSON.parse(JSON.stringify(source));
      item.id = newId('i');
      item.x = source.x + d; item.y = source.y + d;
      if (item.views) Object.keys(item.views).forEach(function (k) {
        if (api.getAnalyses().some(function (a) { return a.id === k; })) { item.views[k].x += d; item.views[k].y += d; }
        else delete item.views[k];
      });
      if (item.views && !Object.keys(item.views).length) delete item.views;
      delete item.on;
      if (item.kind === 'note' && on && api.getAnalyses().some(function (a) { return a.id === on; })) item.on = on;
      board.items.push(item);
      return item.id;
    });
  };

  // Removes the item and every connection attached to it.
  api.removeItem = function (id) {
    return mutate(function () {
      const before = board.items.length;
      board.items = board.items.filter(function (i) { return i.id !== id; });
      board.connections = board.connections.filter(function (c) { return c.from !== id && c.to !== id; });
      return board.items.length < before;
    });
  };

  // ---- connections ----

  // Returns the new connection's id, or null if the two items cannot be connected.
  // Which ends of a connection have an arrowhead: 'to', 'from' or 'both'. A plain line has none.
  const ARROWS = ['to', 'from', 'both'];

  // Joins two items with a plain line, or with arrowheads if arrow is 'to', 'from' or 'both'.
  api.addConnection = function (from, to, arrow) {
    if (from === to || !findItem(from) || !findItem(to)) return null;
    const exists = board.connections.some(function (c) {
      return (c.from === from && c.to === to) || (c.from === to && c.to === from);
    });
    if (exists) return null;
    return mutate(function () {
      const c = { id: newId('c'), from: from, to: to };
      if (ARROWS.indexOf(arrow) >= 0) c.arrow = arrow;
      board.connections.push(c);
      return c.id;
    });
  };

  // Sets a connection's arrowheads: 'to' (pointing at the item it was drawn to), 'from' (pointing at the
  // item it was drawn from), 'both', or '' for a plain line. Returns false if nothing changed.
  api.setConnectionArrow = function (id, arrow) {
    const c = board.connections.filter(function (x) { return x.id === id; })[0];
    const next = ARROWS.indexOf(arrow) >= 0 ? arrow : '';
    if (!c || (c.arrow || '') === next) return false;
    return mutate(function () {
      if (next) c.arrow = next; else delete c.arrow;
      return true;
    });
  };

  api.removeConnection = function (id) {
    return mutate(function () {
      const before = board.connections.length;
      board.connections = board.connections.filter(function (c) { return c.id !== id; });
      return board.connections.length < before;
    });
  };

  // ---- aspiration answers ----

  // key: the id of one of the aspiration questions in config.js.
  api.setAspiration = function (key, value) {
    if (!Object.prototype.hasOwnProperty.call(board.aspiration, key)) return false;
    return mutate(function () {
      board.aspiration[key] = String(value);
      return true;
    });
  };

  // ---- the broker's own aim, or a shared one ----

  // What the work is about, chosen on the welcome page and changed on Reflect: 'own', 'shared', or '' if not chosen yet.
  const MODES = (C.WELCOME ? C.WELCOME.options : []).map(function (o) { return o.id; });
  api.getMode = function () { return board.mode || ''; };
  api.setMode = function (mode) {
    if (MODES.indexOf(mode) < 0) return false;
    return mutate(function () { board.mode = mode; return true; });
  };

  // ---- the answers on the last page, Carry on ----

  // Known answers only, and only those with something written; null if there are none.
  function cleanCarry(o) {
    if (!o || typeof o !== 'object') return null;
    const out = {};
    C.CARRY.questions.forEach(function (q) { if (typeof o[q.id] === 'string' && o[q.id].trim()) out[q.id] = o[q.id]; });
    return Object.keys(out).length ? out : null;
  }

  // key: the id of one of the questions in C.CARRY.
  api.getCarry = function (key) { return (board.carry && board.carry[key]) || ''; };

  api.setCarry = function (key, value) {
    if (!C.CARRY.questions.some(function (q) { return q.id === key; })) return false;
    return mutate(function () {
      const all = Object.assign({}, board.carry);
      all[key] = String(value);
      const clean = cleanCarry(all);
      // While it is being written an answer is kept as it is, spaces and all; an empty one is not kept.
      if (clean && all[key].trim()) clean[key] = all[key];
      if (clean) board.carry = clean; else delete board.carry;
      return true;
    });
  };

  // ---- what the scales stand for ----

  function cleanLens(l) {
    if (!l || typeof l !== 'object') return null;
    const s = function (v) { return typeof v === 'string' ? v : ''; };
    return { name: s(l.name), high: s(l.high), low: s(l.low) };
  }

  // The stage with a scale can hold several analyses. Each has its own scales (`v` up and down, always
  // there; `h` from left to right, only if the broker adds one) and its own arrangement of the cards,
  // kept on each card under the analysis's id (item.views[id]). The first one has the id 'influence'.
  // Which analysis is showing is not part of the board: it is not saved and not undone.
  let showing = 'influence';

  function defaultLens() { return cleanLens(C.LENSES[0]); }

  // The analyses of a board, as clean copies. A board saved before there could be several has one, from
  // its `lenses`; a board with neither has one with the first of C.LENSES.
  function analysesOf(b) {
    if (Array.isArray(b.analyses) && b.analyses.length) {
      return b.analyses.filter(function (a) { return a && typeof a.id === 'string' && /^(influence|an\d+)$/.test(a.id); })
        .map(function (a) {
          // A ready-made analysis takes the words of its scales from C.PRESETS, so that a board saved earlier
          // follows when they are reworded. Only the broker's own analysis has a name of its own.
          const p = presetOf(a.preset);
          return { id: a.id, v: (p && cleanLens(p.v)) || cleanLens(a.v) || defaultLens(), h: p ? cleanLens(p.h) : cleanLens(a.h), preset: p ? a.preset : null, layers: cleanLayers(a.layers), takeaway: typeof a.takeaway === 'string' ? a.takeaway : '', name: !p && typeof a.name === 'string' ? a.name : '', groups: p && p.groups ? cleanGroups(a.groups) : null };
        });
    }
    // A board saved when there was one analysis with chosen lenses.
    if (b.lenses && typeof b.lenses === 'object') {
      return [{ id: 'influence', v: cleanLens(b.lenses.v) || defaultLens(), h: cleanLens(b.lenses.h), preset: null, layers: null, takeaway: '' }];
    }
    return [fromPreset('influence', presetOf(C.PRESET_DEFAULT) || C.PRESETS[0])];
  }

  function presetOf(id) { return C.PRESETS.filter(function (p) { return p.id === id; })[0] || null; }
  function fromPreset(id, p) { return { id: id, v: cleanLens(p.v) || defaultLens(), h: cleanLens(p.h), preset: p.id, layers: cleanLayers(p.layers), takeaway: '', groups: p.groups ? cleanGroups([]) : null }; }

  // An analysis in columns (its entry in C.PRESETS has `groups`) keeps the names the broker gave the groups
  // they work between: a list of C.GROUPS_MAX texts, '' where no name has been written.
  function cleanGroups(list) {
    const out = [];
    for (let i = 0; i < C.GROUPS_MAX; i++) out.push(Array.isArray(list) && typeof list[i] === 'string' ? list[i] : '');
    return out;
  }
  // What is saved of them: nothing after the last name.
  function storedGroups(list) {
    const out = list.slice();
    while (out.length && !out[out.length - 1].trim()) out.pop();
    return out;
  }

  // Which layers of observations an analysis takes in: a list of ids from C.LAYERS, in their order, or null
  // for all of them (also for anything unreadable, or an empty list).
  function cleanLayers(list) {
    if (!Array.isArray(list)) return null;
    const out = C.LAYERS.map(function (l) { return l.id; }).filter(function (id) { return list.indexOf(id) >= 0; });
    return out.length && out.length < C.LAYERS.length ? out : null;
  }

  function storeAnalyses(all) {
    board.analyses = all.map(function (a) { const o = { id: a.id, v: a.v }; if (a.h) o.h = a.h; if (a.preset) o.preset = a.preset; if (a.layers) o.layers = a.layers; if (a.takeaway && a.takeaway.trim()) o.takeaway = a.takeaway; if (!a.preset && a.name && a.name.trim()) o.name = a.name; if (a.groups && storedGroups(a.groups).length) o.groups = storedGroups(a.groups); return o; });
    delete board.lenses;
  }

  api.getAnalyses = function () {
    const all = analysesOf(board);
    return all.length ? all : [fromPreset('influence', presetOf(C.PRESET_DEFAULT) || C.PRESETS[0])];
  };

  // What a scale is called: its name, or the words at its two ends if the broker wrote their own.
  api.lensName = function (l) {
    if (l.name !== C.LENS_OWN) return l.name;
    const ends = [l.low, l.high].filter(function (s) { return s.trim(); });
    return ends.length ? ends.join(' / ') : C.LENS_OWN;
  };

  // What the broker can choose a scale from: C.LENSES, then the scales of the ready-made analyses in the
  // menu, each name once.
  api.lensChoices = function () {
    const out = C.LENSES.slice();
    C.PRESETS.forEach(function (p) {
      if (p.hidden) return;
      [p.v, p.h].forEach(function (l) {
        if (l && !out.some(function (x) { return x.name === l.name; })) out.push(l);
      });
    });
    return out;
  };

  // What each analysis is called, by its id: the name of the ready-made one; the name the broker gave their
  // own, or its scales. Two of the same
  // kind are told apart by a number: the second is "… 2", the third "… 3".
  api.analysisNames = function () {
    const seen = {}, out = {};
    api.getAnalyses().forEach(function (a) {
      const p = presetOf(a.preset);
      const name = p ? p.title : (a.name || '').trim() || api.lensName(a.v) + (a.h ? ' \u00d7 ' + api.lensName(a.h) : '');
      seen[name] = (seen[name] || 0) + 1;
      out[a.id] = seen[name] > 1 ? name + ' ' + seen[name] : name;
    });
    return out;
  };

  // The id of the analysis that is showing.
  api.currentAnalysis = function () {
    const all = api.getAnalyses();
    return all.some(function (a) { return a.id === showing; }) ? showing : all[0].id;
  };

  api.showAnalysis = function (id) {
    if (!api.getAnalyses().some(function (a) { return a.id === id; })) return false;
    showing = id;
    listeners.slice().forEach(function (fn) { fn(); });
    return true;
  };

  // Adds an analysis and shows it: one of C.PRESETS (by its id), or, with no preset, one where the broker
  // chooses the lenses, starting with the first of C.LENSES. The cards start from their places on the map.
  // Returns its id.
  api.addAnalysis = function (preset) {
    const all = api.getAnalyses();
    let n = 2;
    while (all.some(function (a) { return a.id === 'an' + n; })) n += 1;
    const id = 'an' + n;
    showing = id;
    const p = presetOf(preset);
    // The broker's own analysis starts with the first lens that no analysis with one lens already has, so
    // that two buttons do not get the same name.
    const taken = all.filter(function (a) { return !a.h; }).map(function (a) { return a.v.name; });
    const free = C.LENSES.filter(function (l) { return taken.indexOf(l.name) < 0; })[0] || C.LENSES[0];
    mutate(function () {
      const made = p ? fromPreset(id, p) : { id: id, v: cleanLens(free), h: null, preset: null, layers: null, takeaway: '', name: '' };
      // A new analysis in columns starts with the groups already named in another one on this board.
      if (made.groups) all.forEach(function (a) { if (a.groups && storedGroups(a.groups).length) made.groups = cleanGroups(a.groups); });
      all.push(made); storeAnalyses(all);
    });
    return id;
  };

  // Removes an analysis and the places the cards had in it. The last one cannot be removed.
  api.removeAnalysis = function (id) {
    const all = api.getAnalyses();
    if (all.length < 2 || !all.some(function (a) { return a.id === id; })) return false;
    return mutate(function () {
      storeAnalyses(all.filter(function (a) { return a.id !== id; }));
      // The notes written in it go with it.
      const gone = board.items.filter(function (it) { return it.on === id; }).map(function (it) { return it.id; });
      board.items = board.items.filter(function (it) { return gone.indexOf(it.id) < 0; });
      board.connections = board.connections.filter(function (c) { return gone.indexOf(c.from) < 0 && gone.indexOf(c.to) < 0; });
      board.items.forEach(function (it) {
        if (!it.views) return;
        delete it.views[id];
        if (!Object.keys(it.views).length) delete it.views;
      });
      return true;
    });
  };

  // The scales of the analysis that is showing.
  api.getLenses = function () {
    const id = api.currentAnalysis();
    const a = api.getAnalyses().filter(function (x) { return x.id === id; })[0];
    return { v: a.v, h: a.h };
  };

  // The layers of observations the analysis that is showing takes in: ids from C.LAYERS.
  api.getLayers = function () {
    const id = api.currentAnalysis();
    const a = api.getAnalyses().filter(function (x) { return x.id === id; })[0];
    return a.layers || C.LAYERS.map(function (l) { return l.id; });
  };

  // Chooses them. At least one has to stay in. A ready-made analysis stays what it is.
  api.setLayers = function (list) {
    const ids = C.LAYERS.map(function (l) { return l.id; }).filter(function (x) { return Array.isArray(list) && list.indexOf(x) >= 0; });
    if (!ids.length) return false;
    const id = api.currentAnalysis();
    return mutate(function () {
      const all = api.getAnalyses();
      all.forEach(function (a) { if (a.id === id) a.layers = cleanLayers(ids); });
      storeAnalyses(all);
      return true;
    });
  };

  // The names of the groups in the analysis that is showing, if it is one in columns: C.GROUPS_MAX texts.
  // Null for an analysis with scales.
  api.getGroups = function () {
    const id = api.currentAnalysis();
    const a = api.getAnalyses().filter(function (x) { return x.id === id; })[0];
    return a.groups ? a.groups.slice() : null;
  };

  api.setGroups = function (list) {
    const id = api.currentAnalysis();
    return mutate(function () {
      const all = api.getAnalyses();
      let done = false;
      all.forEach(function (a) { if (a.id === id && a.groups) { a.groups = cleanGroups(list); done = true; } });
      if (done) storeAnalyses(all);
      return done;
    });
  };

  // The columns of the analysis that is showing, from left to right, or null if it has scales: the ones
  // every such analysis starts with (`first` in its entry in C.PRESETS), then one per group, up to the last
  // one the broker has named and at least C.GROUPS_MIN. A group's column keeps its place whatever the others
  // are called. `named` is false for a group still without a name.
  api.getColumns = function () {
    const groups = api.getGroups(), p = api.currentPreset();
    if (!groups || !p || !p.groups) return null;
    const out = (p.groups.first || []).map(function (name) { return { name: name, named: true }; });
    let last = C.GROUPS_MIN - 1;
    groups.forEach(function (g, i) { if (g.trim()) last = Math.max(last, i); });
    groups.slice(0, last + 1).forEach(function (g, i) {
      out.push(g.trim() ? { name: g.trim(), named: true } : { name: p.groups.lines[i] || '', named: false });
    });
    return out;
  };

  // What the broker takes from the analysis that is showing, in their own words.
  api.getTakeaway = function () {
    const id = api.currentAnalysis();
    return api.getAnalyses().filter(function (x) { return x.id === id; })[0].takeaway || '';
  };

  // The name the broker gave the analysis that is showing, if it is their own; '' if none.
  api.getAnalysisName = function () {
    const id = api.currentAnalysis();
    return api.getAnalyses().filter(function (x) { return x.id === id; })[0].name || '';
  };

  api.setAnalysisName = function (text) {
    const id = api.currentAnalysis();
    return mutate(function () {
      const all = api.getAnalyses();
      all.forEach(function (a) { if (a.id === id && !a.preset) a.name = String(text); });
      storeAnalyses(all);
      return true;
    });
  };

  api.setTakeaway = function (text) {
    const id = api.currentAnalysis();
    return mutate(function () {
      const all = api.getAnalyses();
      all.forEach(function (a) { if (a.id === id) a.takeaway = String(text); });
      storeAnalyses(all);
      return true;
    });
  };

  // Whether a note belongs to a view: `view` is the id of an analysis, or nothing for the map. A note with
  // no view of its own (all of those written before notes had one) belongs to the map.
  api.noteIsOn = function (item, view) { return (item.on || '') === (view || ''); };
  // Whether a note is shown in a view. A note written on the map is shown in every analysis too, like the
  // observations it is about (a tester's note seemed lost when they went from Observe to Analyze,
  // 2026-12-01). A note written in an analysis is shown only there.
  api.noteShowsIn = function (item, view) { return !item.on || api.noteIsOn(item, view); };

  // Whether an observation is in the analysis that is showing: one with no layer always is.
  api.inAnalysis = function (item) {
    return !item || !item.layer || !C.LAYER_FILTER || api.getLayers().indexOf(item.layer) >= 0;
  };

  // The ready-made analysis that is showing (its entry in C.PRESETS), or null if the broker chose the lenses.
  api.currentPreset = function () {
    const id = api.currentAnalysis();
    const a = api.getAnalyses().filter(function (x) { return x.id === id; })[0];
    return presetOf(a.preset);
  };

  // axis: 'v' or 'h'. lens: { name, high, low }, or null to take the second scale away.
  api.setLens = function (axis, lens) {
    if (axis !== 'v' && axis !== 'h') return false;
    const clean = cleanLens(lens);
    if (axis === 'v' && !clean) return false;
    const id = api.currentAnalysis();
    return mutate(function () {
      const all = api.getAnalyses();
      // Changing a lens makes a ready-made analysis the broker's own.
      all.forEach(function (a) { if (a.id === id) { a[axis] = clean; a.preset = null; } });
      storeAnalyses(all);
      return true;
    });
  };

  // ---- undo and redo ----

  api.canUndo = function () { return undoStack.length > 0; };
  api.canRedo = function () { return redoStack.length > 0; };

  api.undo = function () {
    if (pending) api.commit();
    if (!undoStack.length) return false;
    redoStack.push(board);
    board = undoStack.pop();
    notify();
    return true;
  };

  api.redo = function () {
    if (pending) api.commit();
    if (!redoStack.length) return false;
    undoStack.push(board);
    board = redoStack.pop();
    notify();
    return true;
  };

  // ---- validation, loading and saving ----

  const FILE_KINDS = FACTOR_KINDS.concat(['action', 'note']);
  // Before observations, a factor was a barrier, an opportunity or an influence.
  const OLD_FACTOR_KINDS = ['barrier', 'opportunity', 'influence'];

  // Returns null if obj is a valid board file, otherwise a message for the user.
  api.validate = function (obj) {
    const bad = function (why) { return 'This file is not a brokers tool board (' + why + ').'; };
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return bad('unexpected contents');
    if (obj.version !== 1) return bad('unknown version');
    const asp = obj.aspiration;
    if (!asp || typeof asp !== 'object') return bad('no aspiration answers');
    for (let i = 0; i < ASPIRATION_KEYS.length; i++) {
      if (typeof asp[ASPIRATION_KEYS[i]] !== 'string') return bad('aspiration answers are incomplete');
    }
    if (!Array.isArray(obj.items) || !Array.isArray(obj.connections)) return bad('no item or connection list');

    const itemIds = {};
    for (let i = 0; i < obj.items.length; i++) {
      const it = obj.items[i];
      if (!it || typeof it !== 'object' || typeof it.id !== 'string' || !it.id) return bad('an item has no id');
      if (itemIds[it.id]) return bad('two items share an id');
      itemIds[it.id] = true;
      if (FILE_KINDS.indexOf(it.kind) < 0) return bad('an item has an unknown kind');
      if (typeof it.text !== 'string') return bad('an item has no text');
      if (typeof it.x !== 'number' || typeof it.y !== 'number' || !isFinite(it.x) || !isFinite(it.y)) return bad('an item has no position');
      if (it.types !== undefined && !(Array.isArray(it.types) && it.types.every(function (t) { return typeof t === 'string'; }))) return bad('an item has unreadable types');
      if (it.layer !== undefined && typeof it.layer !== 'string') return bad('an item has an unreadable layer');
      if (it.on !== undefined && typeof it.on !== 'string') return bad('a note has an unreadable view');
      if (it.w !== undefined && (typeof it.w !== 'number' || !isFinite(it.w))) return bad('an item has an unreadable width');
      for (let k = 0; k < FACTOR_TEXTS.length; k++) {
        if (it[FACTOR_TEXTS[k]] !== undefined && typeof it[FACTOR_TEXTS[k]] !== 'string') return bad('an item has unreadable ' + FACTOR_TEXTS[k]);
      }
      if (it.horizon !== undefined && HORIZON_IDS.indexOf(it.horizon) < 0) return bad('an action has an unknown time horizon');
      if (it.views !== undefined && (!it.views || typeof it.views !== 'object' || Array.isArray(it.views))) return bad('an item has unreadable places');
    }

    const connIds = {}, pairs = {};
    for (let i = 0; i < obj.connections.length; i++) {
      const c = obj.connections[i];
      if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id) return bad('a connection has no id');
      if (connIds[c.id] || itemIds[c.id]) return bad('two things share an id');
      connIds[c.id] = true;
      if (!itemIds[c.from] || !itemIds[c.to]) return bad('a connection points at a missing item');
      if (c.from === c.to) return bad('an item is connected to itself');
      if (c.arrow !== undefined && typeof c.arrow !== 'boolean' && ARROWS.indexOf(c.arrow) < 0) return bad('a connection has an unreadable arrow');
      const pair = [c.from, c.to].sort().join('|');
      if (pairs[pair]) return bad('two items are connected twice');
      pairs[pair] = true;
    }
    return null;
  };

  // A clean copy of a valid board file: known properties only.
  function normalise(obj) {
    const out = emptyBoard();
    ASPIRATION_KEYS.forEach(function (k) { out.aspiration[k] = obj.aspiration[k]; });
    // Kept only if the broker has chosen something: a board that never did has neither.
    const analyses = (Array.isArray(obj.analyses) && obj.analyses.length) || (obj.lenses && typeof obj.lenses === 'object') ? analysesOf(obj) : [];
    if (analyses.length) out.analyses = analyses.map(function (a) { const o = { id: a.id, v: a.v }; if (a.h) o.h = a.h; if (a.preset) o.preset = a.preset; if (a.layers) o.layers = a.layers; if (a.takeaway && a.takeaway.trim()) o.takeaway = a.takeaway; if (!a.preset && a.name && a.name.trim()) o.name = a.name; if (a.groups && storedGroups(a.groups).length) o.groups = storedGroups(a.groups); return o; });
    const carry = cleanCarry(obj.carry);
    if (carry) out.carry = carry;
    if (MODES.indexOf(obj.mode) >= 0) out.mode = obj.mode;
    const placed = PLACED_VIEWS.concat(analyses.map(function (a) { return a.id; }).filter(function (id) { return PLACED_VIEWS.indexOf(id) < 0; }));
    obj.items.forEach(function (it) {
      const cat = api.category(it.kind);
      const item = { id: it.id, kind: it.kind, text: it.text, x: it.x, y: it.y };
      if (cat === 'factor') {
        if (isLayer(readLayer(it.layer))) item.layer = readLayer(it.layer);     // a layer this version does not know is dropped
        // Topic tags from before the layers: no longer shown, kept in the file.
        if (it.types && cleanTypes(it.types).length) item.types = cleanTypes(it.types);
        FACTOR_TEXTS.forEach(function (key) { if (it[key] && it[key].trim()) item[key] = it[key]; });
      }
      // A note of an analysis the board does not have goes back to the map.
      if (cat === 'note' && it.on && analyses.some(function (a) { return a.id === it.on; })) item.on = it.on;
      if (cat === 'action' && it.horizon) item.horizon = it.horizon;
      if (cat === 'action') ACTION_TEXTS.forEach(function (key) { if (typeof it[key] === 'string' && it[key].trim()) item[key] = it[key]; });
      if (it.w !== undefined && api.clampWidth(it.w) !== C.ITEM_WIDTH) item.w = api.clampWidth(it.w);
      if (cat === 'factor' && api.ownColour(it.tint)) item.tint = it.tint;
      // Places in the views with bands. Anything unreadable is dropped: the card then waits beside the bands.
      placed.forEach(function (v) {
        const q = it.views && it.views[v];
        if (!q || typeof q.x !== 'number' || typeof q.y !== 'number' || !isFinite(q.x) || !isFinite(q.y)) return;
        if (!item.views) item.views = {};
        item.views[v] = { x: q.x, y: q.y };
      });
      out.items.push(item);
    });
    obj.connections.forEach(function (c) {
      const conn = { id: c.id, from: c.from, to: c.to };
      // An earlier version saved a one-way arrow as true.
      if (c.arrow === true) conn.arrow = 'to'; else if (c.arrow) conn.arrow = c.arrow;
      out.connections.push(conn);
    });
    return out;
  }

  // Boards saved before the aspiration questions changed used q3 and q4 for two of the answers.
  // Boards saved before observations had barriers, opportunities and influences; each becomes an observation.
  // Returns obj, updated in place where needed.
  api.upgrade = function (obj) {
    if (obj && Array.isArray(obj.items)) obj.items.forEach(function (it) {
      if (it && OLD_FACTOR_KINDS.indexOf(it.kind) >= 0 && FACTOR_KINDS.indexOf(it.kind) < 0) it.kind = 'observation';
      // An observation used to have one type; now it has a list of them.
      if (it && typeof it.type === 'string' && it.types === undefined) {
        if (it.type.trim()) it.types = [it.type.trim()];
        delete it.type;
      }
    });
    const asp = obj && typeof obj === 'object' ? obj.aspiration : null;
    if (asp && typeof asp === 'object') {
      if (asp.change === undefined && typeof asp.q3 === 'string') asp.change = asp.q3;
      if (asp.challenge === undefined && typeof asp.q4 === 'string') asp.challenge = asp.q4;
      // A question added since the board was saved starts unanswered.
      ASPIRATION_KEYS.forEach(function (k) { if (asp[k] === undefined) asp[k] = ''; });
    }
    return obj;
  };

  // Replaces the board with a board file, as one undo step. Returns null, or the validation message.
  api.loadBoard = function (obj) {
    api.upgrade(obj);
    const err = api.validate(obj);
    if (err) return err;
    mutate(function () { board = normalise(obj); });
    return null;
  };

  api.newBoard = function () {
    mutate(function () { board = emptyBoard(); });
  };

  // The board as the text of a board file.
  // ---- demo ----

  api.inDemo = function () { return ownBoard !== null; };

  // Shows a demo board in place of the broker's own, which is kept aside untouched. Changes made to the
  // demo are not saved. Returns an error message if obj is not a valid board, otherwise null.
  api.showDemo = function (obj) {
    obj = clone(obj);
    api.upgrade(obj);
    const err = api.validate(obj);
    if (err) return err;
    if (pending) api.cancel();
    if (!ownBoard) ownBoard = board;
    board = normalise(obj);
    undoStack = []; redoStack = [];
    try { if (storage) storage.setItem(DEMO_KEY, '1'); } catch (e) { /* the demo still shows */ }
    notify();
    return null;
  };

  // Goes back to the broker's own board, as it was when the demo was shown.
  api.leaveDemo = function () {
    if (!ownBoard) return;
    if (pending) api.cancel();
    board = ownBoard;
    ownBoard = null;
    undoStack = []; redoStack = [];
    try { if (storage) storage.removeItem(DEMO_KEY); } catch (e) { /* nothing to remove */ }
    notify();
  };

  // Whether the broker's own board, kept aside or showing, has nothing on it yet: no aim, no answers and no cards.
  api.ownBoardEmpty = function () {
    const b = ownBoard || board;
    if (b.items.length || ASPIRATION_KEYS.some(function (k) { return (b.aspiration[k] || '').trim(); })) return false;
    // Nor anything written in Analyze or on the last page.
    return !Object.keys(b.carry || {}).length && !(b.analyses || []).some(function (a) { return (a.takeaway || '').trim(); });
  };

  // True if the demo was showing when the page was last closed or reloaded.
  api.demoWasOn = function () {
    try { return !!storage && storage.getItem(DEMO_KEY) === '1'; } catch (e) { return false; }
  };

  api.serialise = function () { return JSON.stringify(board, null, 2); };

  api.storageAvailable = function () { return storageOk; };

  // Call once at start-up with window.localStorage (or null). Restores the saved board if there is one.
  api.init = function (store) {
    storage = null; storageOk = false;
    try {
      store.setItem('brokers-tool-probe', '1');
      store.removeItem('brokers-tool-probe');
    } catch (e) { return; }
    storage = store; storageOk = true;

    let obj;
    try { obj = JSON.parse(storage.getItem(STORAGE_KEY)); } catch (e) { return; }
    if (!obj || !Array.isArray(obj.items) || !Array.isArray(obj.connections)) return;
    api.upgrade(obj);
    // The page may have been closed while a new factor's kind was still unchosen.
    const dropped = {};
    obj.items = obj.items.filter(function (it) {
      if (it && it.kind === 'factor') { dropped[it.id] = true; return false; }
      return true;
    });
    obj.connections = obj.connections.filter(function (c) { return c && !dropped[c.from] && !dropped[c.to]; });
    if (api.validate(obj) === null) board = normalise(obj);
  };

  return api;
})();
