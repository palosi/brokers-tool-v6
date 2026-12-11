window.BT = window.BT || {};

// The side panel in which observations, actions and the aim are edited, and in-place typing for notes.
BT.editor = (function () {
  const C = BT.config, S = BT.state, V = BT.canvas;
  const api = {};

  let box;               // the #editor element
  // What is being edited: { target: 'item' | 'aim', id, cat, own, panel, textarea, fresh }.
  // panel is true for everything but a note, which is typed in place on the board.
  let current = null;

  function make(tag, className, textContent) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (textContent) e.textContent = textContent;
    return e;
  }

  function textArea(value, rows, placeholder, onInput, label) {
    const ta = make('textarea');
    if (label) ta.setAttribute('aria-label', label);
    ta.rows = rows;
    ta.value = value;
    ta.placeholder = placeholder;
    ta.addEventListener('input', function () { onInput(ta.value); });
    return ta;
  }

  function show(className) {
    box.className = 'editor ' + className;
    box.hidden = false;
  }

  function hide() {
    box.hidden = true;
    box.textContent = '';
    V.setKeepSelection(false);
    V.setHighlight(null);
    board().classList.remove('typing');
  }

  function board() { return document.getElementById('board'); }

  // ---- building the panel ----

  // The top of the panel: what is being edited, Delete (for a card) and a button that closes the panel.
  // Returns the part below it, where the questions go, one under another. There is no Done button:
  // everything written is kept as it is typed, and the panel closes from here or by clicking the board.
  function panelBody(title, withDelete) {
    const head = make('div', 'side-head');
    head.appendChild(make('h2', '', title));
    if (withDelete) {
      const del = make('button', 'delete', C.FACTOR_EDITOR.deleteLabel);
      del.type = 'button';
      del.setAttribute('data-delete', '1');
      del.addEventListener('click', function () { api.remove(); });
      head.appendChild(del);
    }
    const x = make('button', 'close', '\u00d7');
    x.type = 'button';
    x.setAttribute('aria-label', C.FACTOR_EDITOR.closeLabel);
    x.setAttribute('data-close', '1');
    x.addEventListener('click', function () { api.close(); });
    head.appendChild(x);
    box.appendChild(head);
    const body = make('div', 'side-body');
    box.appendChild(body);
    return body;
  }

  function block(question) {
    const s = make('section', 'block');
    s.appendChild(make('h3', '', question));
    return s;
  }

  // The observation's questions: what was observed and its layer of depth (and its two sides, if asked). Under
  // them, two buttons that each add a new observation to the board: one for what is behind this one, one
  // for what follows from it.
  function buildFactor(item) {
    const id = item.id, T = C.FACTOR_EDITOR;
    let syncAsk = function () {};
    const left = panelBody(C.FACTOR_KINDS[0].label, true), right = left;

    // The observation itself.
    const descBlock = block(T.descriptionQuestion);
    // Written on a line that grows with the writing, as on the Reflect page.
    const grow = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    const ta = textArea(item.text, 2, '', function (v) { S.updateItem(id, { text: v }); syncAsk(); grow(); }, T.descriptionQuestion);
    ta.className = 'line';
    setTimeout(grow, 0);     // once the panel is showing, so that the height can be measured
    descBlock.appendChild(ta);
    left.appendChild(descBlock);

    // Its two sides: what about it holds the broker back, and what about it helps. Only if the config asks for them.
    (T.sides ? [['hinders', T.hindersQuestion], ['helps', T.helpsQuestion]] : []).forEach(function (side) {
      const b = block(side[1]);
      b.appendChild(textArea(item[side[0]] || '', 3, '', function (v) {
        const patch = {};
        patch[side[0]] = v;
        S.updateItem(id, patch);
      }, side[1]));
      left.appendChild(b);
    });

    // The layer of depth: one button per layer. One can be chosen; clicking the chosen one again takes it
    // away. Nothing is chosen for the broker. What a layer means is shown under the buttons while the
    // pointer or the keyboard is on it.
    const layerBlock = block(T.layerQuestion);
    let chosen = item.layer || '';
    const rows = [];
    // Other: a line for the broker's own words. Writing on it chooses Other; emptying it takes Other away.
    const growR = function () { own.style.height = 'auto'; own.style.height = own.scrollHeight + 'px'; };
    const own = textArea(chosen === C.LAYER_OTHER.id ? item.relates || '' : '', 1, C.LAYER_OTHER.placeholder, function (v) {
      if (v.trim()) chosen = C.LAYER_OTHER.id; else if (chosen === C.LAYER_OTHER.id) { chosen = ''; tint = 0; }
      S.updateItem(id, { relates: v, layer: chosen, tint: tint });
      refresh(); growR();
    }, C.LAYER_OTHER.name);
    own.className = 'own';
    setTimeout(growR, 0);
    // A colour for the broker's own answer: one column per colour, pale at the top. Shown while Other holds
    // words. Pressing the chosen one again takes the colour away.
    let tint = chosen === C.LAYER_OTHER.id && item.tint ? item.tint : 0;
    const palette = make('div', 'own-colours');
    const dots = [];
    C.OWN_COLOURS.forEach(function (c, ci) {
      c.shades.forEach(function (shade, si) {
        const n = ci * c.shades.length + si + 1;
        const dot = make('button', 'own-colour');
        dot.type = 'button';
        dot.setAttribute('data-tint', String(n));
        dot.setAttribute('aria-label', c.name + ' ' + (si + 1));
        dot.style.background = shade;
        dot.style.gridColumn = String(ci + 1);
        dot.style.gridRow = String(si + 1);
        dot.addEventListener('click', function () {
          tint = tint === n ? 0 : n;
          S.updateItem(id, { tint: tint });
          refresh();
        });
        dots.push({ el: dot, n: n });
        palette.appendChild(dot);
      });
    });
    // The broker's own answers already on this board, each once with the colour it was first given: buttons
    // like the types', above the box, to use again. They are read when the panel opens.
    const same = function (a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); };
    const usedList = [];
    S.getBoard().items.forEach(function (it) {
      const words = it.layer === C.LAYER_OTHER.id && it.relates ? it.relates.replace(/\s+/g, ' ').trim() : '';
      if (!words || usedList.some(function (u) { return same(u.words, words); })) return;
      usedList.push({ words: words, tint: it.tint || 0 });
    });
    const used = make('div', 'types used');
    used.hidden = !usedList.length;
    usedList.forEach(function (u) {
      const row = make('button', 'type');
      row.type = 'button';
      row.setAttribute('data-own', u.words);
      const swatch = make('i', 'swatch');
      swatch.style.background = S.ownColour(u.tint) || 'var(--paper)';
      row.appendChild(swatch);
      row.appendChild(make('strong', '', u.words));
      row.addEventListener('click', function () {
        const on = chosen === C.LAYER_OTHER.id && same(own.value, u.words);
        chosen = on ? '' : C.LAYER_OTHER.id;
        own.value = on ? '' : u.words;
        tint = on ? 0 : u.tint;
        S.updateItem(id, { layer: chosen, relates: own.value, tint: tint });
        refresh(); growR();
      });
      u.el = row;
      used.appendChild(row);
    });
    const refresh = function () {
      own.classList.toggle('holds', chosen === C.LAYER_OTHER.id);
      usedList.forEach(function (u) {
        const on = chosen === C.LAYER_OTHER.id && same(own.value, u.words);
        u.el.classList.toggle('selected', on);
        u.el.setAttribute('aria-pressed', String(on));
      });
      palette.hidden = chosen !== C.LAYER_OTHER.id;
      dots.forEach(function (d) { d.el.setAttribute('aria-pressed', String(d.n === tint)); });
      rows.forEach(function (r) {
        r.el.classList.toggle('selected', r.id === chosen);
        r.el.setAttribute('aria-pressed', String(r.id === chosen));
      });
    };
    const button = function (l, tint) {
      const row = make('button', 'type');
      row.type = 'button';
      row.setAttribute('data-layer', l.id);
      // What the word means: shown by the stylesheet right under its row while the pointer or the keyboard is on it.
      if (l.description) row.setAttribute('data-description', l.description);
      const swatch = make('i', 'swatch');
      swatch.style.background = tint;     // the colour this type has on the card
      row.appendChild(swatch);
      row.appendChild(make('strong', '', l.name));
      row.addEventListener('click', function () {
        chosen = chosen === l.id ? '' : l.id;
        refresh();
        // One at a time: choosing a type takes away what was written under Other.
        if (own.value) { own.value = ''; tint = 0; growR(); S.updateItem(id, { layer: chosen, relates: '', tint: 0 }); }
        else S.updateItem(id, { layer: chosen });
      });
      rows.push({ el: row, id: l.id });
      return row;
    };
    // Per theme: its name, then its three types on one row. Other is a fourth name, with the line under it.
    const themes = make('div', 'themes');
    C.LAYER_THEMES.forEach(function (t) {
      themes.appendChild(make('span', 'theme', t.name));
      const list = make('div', 'types');
      C.LAYERS.forEach(function (l, i) { if (l.theme === t.id) list.appendChild(button(l, 'var(--layer-' + (i + 1) + ')')); });
      themes.appendChild(list);
    });
    themes.appendChild(make('span', 'theme', C.LAYER_OTHER.name));
    themes.appendChild(used);
    themes.appendChild(own);
    themes.appendChild(palette);
    layerBlock.appendChild(themes);
    refresh();
    // Straight under the description, so that it is in view without scrolling the panel.
    left.insertBefore(layerBlock, descBlock.nextSibling);

    // Asking on, in its own strip under the questions: each choice adds a new observation above or below this one,
    // joined by an arrow, and shows it in the panel. They wait until this observation has been described.
    // They are plain text with an arrow in front. The arrow shows where the new observation will land: above this one, or below it.
    // What this part asks depends on the stage: on the map, what else the observation makes the broker see;
    // with the action area, what to do about it. With the influence scale alone there is no such part:
    // there the card is dragged.
    const st = stageDef();
    if (st.scale && !st.columns) return ta;
    const ask = block(st.columns ? T.actHeading : T.askHeading);
    ask.classList.add('ask');
    const askRow = make('div', 'ask-buttons');
    const choice = function (arrow, label, attr, value, onClick) {
      const b = make('button');
      b.appendChild(make('i', '', arrow));
      b.appendChild(make('span', '', label));
      b.type = 'button';
      b.setAttribute(attr, value);
      b.addEventListener('click', onClick);
      askRow.appendChild(b);
      return b;
    };
    let askButtons;
    if (st.columns) {
      askButtons = [choice('\u2191', T.actButton, 'data-act', '1', function () { api.openActionFor(id); })];
    } else {
      askButtons = [['next', T.nextButton], ['why', T.whyButton]].map(function (a) {
        return choice(a[0] === 'why' ? '\u2193' : '\u2191', a[1], 'data-ask', a[0], function () { api.openAsk(id, a[0]); });
      });
    }
    syncAsk = function () { askButtons.forEach(function (b) { b.disabled = !ta.value.trim(); }); };
    syncAsk();
    ask.appendChild(askRow);
    box.appendChild(ask);     // under the questions and always in view, however long they are

    return ta;
  }

  // The entry of C.VIEWS for the stage that is showing.
  function stageDef() { return C.VIEWS.filter(function (v) { return v.id === V.getMode(); })[0] || {}; }

  // The action's questions: what the broker can do, and how long it will take (one of a few choices;
  // clicking the chosen one again clears it).
  function buildAction(item) {
    const id = item.id, T = C.ACTION_EDITOR;
    const body = panelBody(T.title, true);

    const desc = block(T.descriptionQuestion);
    const ta = textArea(item.text, 3, '', function (v) { S.updateItem(id, { text: v }); }, T.descriptionQuestion);
    desc.appendChild(ta);
    body.appendChild(desc);

    const horizon = block(T.horizonQuestion);
    const list = make('div', 'types');
    let chosen = item.horizon || '';
    const buttons = [];
    const refresh = function () {
      buttons.forEach(function (b) {
        b.el.classList.toggle('selected', b.id === chosen);
        b.el.setAttribute('aria-pressed', String(b.id === chosen));
      });
    };
    C.HORIZONS.forEach(function (h) {
      const b = make('button', 'type', h.label);
      b.type = 'button';
      b.setAttribute('data-horizon', h.id);
      b.addEventListener('click', function () {
        chosen = chosen === h.id ? '' : h.id;
        refresh();
        S.updateItem(id, { horizon: chosen });
      });
      buttons.push({ el: b, id: h.id });
      list.appendChild(b);
    });
    refresh();
    horizon.appendChild(list);
    // In the stage with the action area the period an action is in says when, so that is not asked here.
    // The panel asks who is needed for it. What the action responds to is shown on the board, by its connections.
    if (!stageDef().columns) { body.appendChild(horizon); return ta; }
    const who = block(T.whoQuestion);
    who.appendChild(textArea(item.who || '', 2, '', function (v) { S.updateItem(id, { who: v }); }, T.whoQuestion));
    body.appendChild(who);

    return ta;
  }

  // sourceId: the observation this new one was asked from, with "Why is that?" or "So what?". It gets a
  // halo on the board for as long as the new one is open.
  // fresh: the item was added just now, by the same click that opened the editor.
  // write: put the cursor in the text. Without it the card is only selected and shown, so that Delete or
  // Backspace removes the card.
  function openItem(id, own, sourceId, fresh, write) {
    const item = S.getItem(id);
    if (!item) { if (own) S.cancel(); return; }
    const cat = S.category(item.kind);
    current = { target: 'item', id: id, cat: cat, own: own, panel: cat !== 'note', textarea: null, fresh: !!fresh, focus: null };
    V.setHighlight(sourceId || null);
    V.select({ type: 'item', id: id });
    box.textContent = '';

    let focus;
    if (cat === 'note') {
      focus = textArea(item.text, 1, '', function (v) { S.updateItem(id, { text: v }); });
      current.textarea = focus;
      box.appendChild(focus);
      show('inline note');
      // While a note is being typed, its connection handle and resize grip are hidden.
      board().classList.add('typing');
    } else {
      focus = cat === 'action' ? buildAction(item) : buildFactor(item);
      show('form factor side');
      V.setKeepSelection(true);
      // The panel covers the right edge of the board; move the board if the card would be under it.
      const r = V.itemScreenRect(id), over = r ? r.left + r.width + 40 - box.getBoundingClientRect().left : 0;
      if (over > 0) V.panBy(-over, 0);
    }
    api.reposition();
    current.focus = focus;
    if (fresh || write || cat === 'note') startWriting();
    else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // Puts the cursor at the end of the first text box of what is open.
  function startWriting() {
    const f = current && current.focus;
    if (!f) return;
    f.focus();
    if (f.tagName === 'TEXTAREA') f.setSelectionRange(f.value.length, f.value.length);
  }

  // ---- public ----

  api.isOpen = function () { return current !== null; };
  // Whether the panel is showing an analysis (and not a card or the aim).
  api.showsAnalysis = function () { return !!current && current.target === 'analysis'; };

  // Shows an existing item in the panel (or, for a note, starts typing in it).
  // write: also put the cursor in its text, as a double-click does.
  api.open = function (id, write) {
    if (current && current.target === 'item' && current.id === id) { if (write) startWriting(); return; }
    api.close();
    openItem(id, S.begin(), null, false, write);
  };

  // Adds an item and opens its editor. kind: 'factor', 'action' or 'note'.
  api.openNew = function (kind, x, y) {
    api.close();
    const own = S.begin();
    // A note belongs to the view it is written in: the analysis that is showing, or the map.
    const id = S.addItem(kind === 'factor' ? C.DEFAULT_FACTOR_KIND : kind, x, y, V.getMode() === 'map' ? null : S.currentAnalysis());
    const it = S.getItem(id);
    V.revealItem(id);
    openItem(id, own, null, true);
    return id;
  };

  // Asks on from an observation: why it is like this (mode 'why') or what follows from it (mode 'next').
  // Adds a new observation below or above it, joined by an arrow, and shows the new one in the panel as
  // an ordinary observation. A reason points at the original; the original points at what follows from it.
  // The new observation and its arrow are one undo step.
  api.openAsk = function (sourceId, mode) {
    api.close();
    const source = S.getItem(sourceId);
    if (!source || S.category(source.kind) !== 'factor' || source.kind === 'factor') return;
    const next = mode === 'next';
    const own = S.begin();
    // A reason goes straight below the observation and what follows straight above it: what lies behind
    // something is under it, here and in the depth view.
    const rect = V.itemScreenRect(sourceId);
    const p = S.whySpot(sourceId, next ? 1 : -1, rect ? rect.height / V.getZoom() : 0);
    const id = S.addItem(C.DEFAULT_FACTOR_KIND, p.x, p.y);
    if (next) S.addConnection(sourceId, id, 'to'); else S.addConnection(id, sourceId, 'to');
    const it = S.getItem(id);
    V.revealItem(id);
    openItem(id, own, sourceId, true);
  };

  // Adds an action that responds to an observation: in the action area, connected to the observation, and
  // shown in the panel. The action and its connection are one undo step.
  api.openActionFor = function (sourceId) {
    api.close();
    const source = S.getItem(sourceId);
    if (!source || S.category(source.kind) !== 'factor') return;
    const own = S.begin();
    const spot = V.newActionSpot(), p = S.freeFactorSpot();
    const id = S.addItem('action', p.x, p.y);
    S.setPlace(id, 'actions', spot);
    S.addConnection(id, sourceId);
    V.revealItem(id);
    openItem(id, own, sourceId, true);
  };

  // Shows the questions about the aim as a page of their own, in the middle of the window, over the board:
  // the Reflect step. Its opening sentence is shown by js/ui.js in the top left corner, like the other steps'. The helping questions come first, to think with. The main question comes last and
  // stands out: its answer is the aim shown above the board.
  api.openAim = function () {
    if (current && current.target === 'aim') return;
    api.close();
    current = { target: 'aim', own: S.begin(), panel: true };
    V.select(null);
    box.textContent = '';
    const body = make('div', 'page-body');
    box.appendChild(body);
    // At the top, the choice made on the welcome page, open to changing: the questions below follow it.
    if (C.WELCOME) {
      const focus = make('div', 'aim-focus');
      const now = S.getMode() || C.WELCOME.options[0].id;
      C.WELCOME.options.forEach(function (o) {
        const b = make('button', '', o.name);
        b.type = 'button';
        b.setAttribute('data-mode', o.id);
        b.setAttribute('aria-pressed', String(o.id === now));
        b.addEventListener('click', function () { BT.ui.setFocus(o.id); });
        focus.appendChild(b);
      });
      body.appendChild(focus);
    }
    const main = C.ASPIRATION_QUESTIONS[0], helpers = C.ASPIRATION_QUESTIONS.slice(1);
    // The questions are not numbered: the steps beside them are, and the order is plain from the page.
    const grown = [];
    const add = function (parent, q) {
      const b = block(q.text);
      // The answer is written straight onto the page, on a line that grows with what is written.
      const grow = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
      const ta = textArea(S.getBoard().aspiration[q.id], q === main ? 1 : 2, '', function (v) { S.setAspiration(q.id, v); grow(); }, q.text);
      b.appendChild(ta);
      parent.appendChild(b);
      grown.push(grow);
      return ta;
    };
    // The aim comes first, the questions that help with it under it (Iida, 2026-12-08; until then the
    // helping questions came first and the aim last).
    const mainPart = make('section', 'aim-main aim-first');
    const mainTa = add(mainPart, main);
    mainTa.setAttribute('data-aim-answer', '1');
    body.appendChild(mainPart);
    const first = mainTa;
    const help = make('section', 'aim-help');
    helpers.forEach(function (q) { add(help, q); });
    body.appendChild(help);
    show('form factor side aim page');
    api.reposition();
    grown.forEach(function (g) { g(); });     // once the page is showing, so that the heights can be measured
    // The page starts at its top, with the cursor in the first question.
    first.focus({ preventScroll: true });
    first.setSelectionRange(first.value.length, first.value.length);
    box.scrollTop = 0;
  };

  // Shows the last step (Articulate; `carry` in the code) as a page like Reflect's: the aim, open to
  // rewriting; two questions, answered on lines that grow; and at the foot the two ways to save the work. Its opening sentence is shown by js/ui.js in the top left corner.
  api.openCarry = function () {
    if (current && current.target === 'carry') return;
    api.close();
    current = { target: 'carry', own: S.begin(), panel: true };
    V.select(null);
    box.textContent = '';
    const body = make('div', 'page-body');
    box.appendChild(body);
    const grown = [];
    const line = function (parent, question, value, rows, onInput) {
      const b = block(question);
      const grow = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
      const ta = textArea(value, rows, '', function (v) { onInput(v); grow(); }, question);
      b.appendChild(ta);
      parent.appendChild(b);
      grown.push(grow);
      return ta;
    };
    // The aim, as on the Reflect page: the same question, the same heavy rule.
    const main = C.ASPIRATION_QUESTIONS[0];
    const mainPart = make('section', 'aim-main');
    line(mainPart, main.text, S.getBoard().aspiration[main.id], 1, function (v) { S.setAspiration(main.id, v); })
      .setAttribute('data-aim-answer', '1');
    body.appendChild(mainPart);
    // The takeaways written in Analyze, for reading while answering: each under the name of its analysis.
    const names = S.analysisNames();
    const taken = S.getAnalyses().filter(function (a) { return a.takeaway && a.takeaway.trim(); });
    if (taken.length) {
      const part = make('section', 'takeaways');
      part.appendChild(make('p', 'takeaways-label', C.CARRY.takeaways));
      taken.forEach(function (a) {
        const one = make('div', 'takeaway');
        one.appendChild(make('h4', '', names[a.id]));
        one.appendChild(make('p', '', a.takeaway.trim()));
        part.appendChild(one);
      });
      body.appendChild(part);
    }
    const asks = make('section', 'aim-help');
    let first = null;
    C.CARRY.questions.forEach(function (q) {
      const ta = line(asks, q.text, S.getCarry(q.id), 2, function (v) { S.setCarry(q.id, v); });
      if (!first) first = ta;
    });
    body.appendChild(asks);
    // The two ways to keep the work, side by side, under a line that says what is kept.
    body.appendChild(make('p', 'endings-label', C.CARRY.save));
    const ends = make('div', 'endings');
    const ending = function (cls, label, run) {
      const b = make('button', cls, label);
      b.type = 'button';
      b.addEventListener('click', run);
      ends.appendChild(b);
    };
    ending('pdf', C.CARRY.pdf, function () { BT.io.savePdf(); });
    ending('file', C.CARRY.file, function () { BT.io.saveFile(); });
    body.appendChild(ends);
    show('form factor side aim page carry');
    api.reposition();
    grown.forEach(function (g) { g(); });
    first.focus({ preventScroll: true });
    first.setSelectionRange(first.value.length, first.value.length);
    box.scrollTop = 0;
  };

  // Shows the analysis that is showing in the side panel: its question, what it is good for, the layers of
  // observations it takes in, and at the foot what the broker takes from it, in their own words. It is what
  // the panel shows in the Analyze step whenever no card is open, so it has no button that closes it.
  api.openAnalysis = function () {
    const id = S.currentAnalysis();
    if (current && current.target === 'analysis' && current.id === id) { current.refresh(); return; }
    api.close();
    current = { target: 'analysis', id: id, own: false, panel: true };
    V.select(null);
    box.textContent = '';
    const head = make('div', 'side-head');
    head.appendChild(make('h2', '', C.ANALYSIS.title));
    box.appendChild(head);
    const body = make('div', 'side-body');
    box.appendChild(body);
    const preset = S.currentPreset() || C.PRESET_OPEN;
    // The broker's own analysis has, in place of a question, a line where they can give it a name.
    let nameInput = null;
    const ask = S.currentPreset() ? block(preset.question) : make('div', 'block');
    ask.classList.add('lead');
    if (!S.currentPreset()) {
      nameInput = make('input', 'name');
      nameInput.type = 'text';
      nameInput.placeholder = C.PRESET_OPEN.name;
      nameInput.setAttribute('aria-label', C.PRESET_OPEN.name);
      nameInput.setAttribute('data-analysis-name', '1');
      nameInput.value = S.getAnalysisName();
      let naming = false;
      nameInput.addEventListener('focus', function () { naming = S.begin(); });
      nameInput.addEventListener('blur', function () { if (naming) S.commit(); naming = false; });
      nameInput.addEventListener('input', function () { S.setAnalysisName(nameInput.value); });
      ask.appendChild(nameInput);
    }
    if (preset.why) ask.appendChild(make('p', 'why', preset.why));
    // The layers: one button per layer, looking like the strip on a card. Pressing it takes the layer in or
    // leaves it out. The last one stays in.
    const filter = block(C.ANALYSIS.layers);
    filter.classList.add('filter');
    const pick = make('div', '');
    pick.id = 'analysis-layers';
    const buttons = C.LAYERS.map(function (l, i) {
      const b = make('button', '', l.name);
      b.type = 'button';
      b.setAttribute('data-layer', l.id);
      b.style.setProperty('--tint', 'var(--layer-' + (i + 1) + ')');
      b.addEventListener('click', function () {
        const on = S.getLayers().filter(function (x) { return x !== l.id; });
        if (b.getAttribute('aria-pressed') !== 'true') on.push(l.id);
        S.setLayers(on);
        current.refresh();
      });
      pick.appendChild(b);
      return b;
    });
    filter.appendChild(pick);
    body.appendChild(ask);
    // The broker's own lenses are chosen here: one block per scale ('v' up and down, 'h' from left to right)
    // with the choice (C.LENSES, LENS_OWN and, for the second scale, LENS_NONE) and the words at its two
    // ends, which can be changed. A ready-made analysis has none.
    const lensRows = [];
    if (!S.currentPreset()) ['v', 'h'].forEach(function (axis) {
      const row = block(C.LENS_LABELS[axis]);
      row.classList.add('lens');
      row.setAttribute('data-axis', axis);
      const sel = make('select', '');
      sel.setAttribute('aria-label', C.LENS_LABELS[axis]);
      const option = function (value, label) {
        const o = make('option', '', label);
        o.value = value; sel.appendChild(o);
      };
      if (axis === 'h') option('none', C.LENS_NONE);
      S.lensChoices().forEach(function (l, i) { option(String(i), l.name); });
      option('own', C.LENS_OWN);
      row.appendChild(sel);
      const ends = make('div', 'ends');
      // The ends are in the order they are seen: top then bottom, left then right.
      (axis === 'v' ? ['high', 'low'] : ['low', 'high']).forEach(function (end) {
        const input = make('input', '');
        input.type = 'text';
        input.setAttribute('data-end', end);
        input.placeholder = C.LENS_ENDS[axis][end];
        input.setAttribute('aria-label', C.LENS_LABELS[axis] + ': ' + C.LENS_ENDS[axis][end]);
        input.addEventListener('input', function () {
          const l = S.getLenses()[axis];
          if (!l) return;
          l[end] = input.value;
          S.setLens(axis, l);
        });
        ends.appendChild(input);
      });
      row.appendChild(ends);
      sel.addEventListener('change', function () {
        if (sel.value === 'none') S.setLens(axis, null);
        else if (sel.value === 'own') S.setLens(axis, { name: C.LENS_OWN, high: '', low: '' });
        else S.setLens(axis, S.lensChoices()[Number(sel.value)]);
        if (sel.value === 'own') ends.querySelector('input').focus();
      });
      body.appendChild(row);
      lensRows.push({ axis: axis, sel: sel, ends: ends });
    });
    // An analysis in columns: the broker names the groups they work between, one on each line. Each name is
    // a column on the board (S.getColumns).
    const groupInputs = [];
    if (S.getGroups()) {
      const g = S.currentPreset().groups;
      const row = block(g.ask);
      row.classList.add('groups');
      let naming = false;
      S.getGroups().forEach(function (name, i) {
        const input = make('input', '');
        input.type = 'text';
        input.placeholder = g.lines[i] || '';
        input.setAttribute('aria-label', g.lines[i] || g.ask);
        input.setAttribute('data-group', String(i));
        input.addEventListener('focus', function () { naming = S.begin(); });
        input.addEventListener('blur', function () { if (naming) S.commit(); naming = false; });
        input.addEventListener('input', function () {
          const all = S.getGroups();
          all[i] = input.value;
          S.setGroups(all);
        });
        row.appendChild(input);
        groupInputs.push(input);
      });
      body.appendChild(row);
    }
    if (C.LAYER_FILTER) body.appendChild(filter);
    // The takeaway, in its own strip at the foot, written on a line that grows.
    const foot = block(C.ANALYSIS.takeaway);
    foot.classList.add('ask');
    const grow = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    const ta = textArea(S.getTakeaway(), 2, '', function (v) { S.setTakeaway(v); grow(); }, C.ANALYSIS.takeaway);
    ta.className = 'line';
    ta.setAttribute('data-takeaway', '1');
    // What is written in one go is one undo step.
    let own = false;
    ta.addEventListener('focus', function () { own = S.begin(); });
    ta.addEventListener('blur', function () { if (own) S.commit(); own = false; });
    foot.appendChild(ta);
    box.appendChild(foot);
    current.refresh = function () {
      const inNow = S.getLayers();
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(inNow.indexOf(b.getAttribute('data-layer')) >= 0)); });
      if (document.activeElement !== ta && ta.value !== S.getTakeaway()) { ta.value = S.getTakeaway(); grow(); }
      if (nameInput && document.activeElement !== nameInput && nameInput.value !== S.getAnalysisName()) nameInput.value = S.getAnalysisName();
      const G = S.getGroups() || [];
      groupInputs.forEach(function (input, i) {
        if (document.activeElement !== input && input.value !== (G[i] || '')) input.value = G[i] || '';
      });
      const L = S.getLenses();
      lensRows.forEach(function (r) {
        const l = L[r.axis];
        let value = 'none';
        if (l) {
          value = 'own';
          S.lensChoices().forEach(function (x, i) { if (x.name === l.name) value = String(i); });
        }
        if (r.sel.value !== value) r.sel.value = value;
        r.ends.hidden = !l;
        const inputs = r.ends.querySelectorAll('input');
        for (let i = 0; i < inputs.length; i++) {
          const v = l ? l[inputs[i].getAttribute('data-end')] : '';
          if (inputs[i].value !== v) inputs[i].value = v;
        }
      });
    };
    current.refresh();
    show('form factor side analysis');
    api.reposition();
    grow();
  };

  // Closes the editor and keeps the changes as one undo step.
  api.close = function () {
    if (!current) return;
    const c = current;
    current = null;
    hide();
    // Reflect shows the aim's questions for as long as it is on, and Analyze shows the analysis whenever no
    // card is open: js/ui.js decides what comes back.
    if (api.onIdle) setTimeout(api.onIdle, 0);
    if (c.target === 'analysis') return;     // nothing of its own to keep or remove
    if (c.target === 'item') {
      const item = S.getItem(c.id);
      // An observation or an action that was added just now and left without a description is removed again.
      if (item && (item.kind === 'factor' || (c.fresh && (c.cat === 'factor' || c.cat === 'action') && !item.text.trim()))) {
        if (c.own && !c.split) S.cancel();
        else { S.removeItem(c.id); if (c.own) S.commit(); }
        return;
      }
      // An empty note is removed.
      if (item && item.kind === 'note' && !item.text.trim()) S.removeItem(c.id);
    }
    if (c.own) S.commit();
  };

  // Called when a card is about to be dragged or resized on the board. What was written in the panel so
  // far becomes its own undo step, so that undoing the move does not take the writing with it.
  api.checkpoint = function () {
    if (!current || !current.own) return;
    S.commit();
    current.own = S.begin();
    current.split = true;
  };

  // Closes the editor and deletes the item it was editing, as one undo step.
  api.remove = function () {
    if (!current || current.target !== 'item') return;
    const c = current;
    current = null;
    hide();
    if (api.onIdle) setTimeout(api.onIdle, 0);
    S.removeItem(c.id);
    if (c.own) S.commit();
  };

  // Keeps a note's text box on top of the note. Called after every state or view change.
  // The panel needs no placing: the stylesheet keeps it on the right edge.
  api.reposition = function () {
    if (!current) return;
    if (current.panel) {
      box.style.width = box.style.left = box.style.top = '';
      return;
    }
    const stage = box.parentNode.getBoundingClientRect();
    const k = V.getZoom();
    const r = V.itemScreenRect(current.id);
    if (!r) return;
    const ta = current.textarea;
    box.style.width = r.width + 'px';
    box.style.left = (r.left - stage.left) + 'px';
    box.style.top = (r.top - stage.top) + 'px';
    ta.style.fontSize = (11 * k) + 'px';
    ta.style.padding = (10 * k) + 'px';
    ta.style.height = 'auto';
    ta.style.height = Math.max(r.height, ta.scrollHeight) + 'px';
  };

  function onStateChange() {
    if (!current) return;
    if (current.target === 'item' && !S.getItem(current.id)) { current = null; hide(); if (api.onIdle) setTimeout(api.onIdle, 0); return; }
    api.reposition();
  }

  api.init = function (element) {
    box = element;
    S.subscribe(onStateChange);

    // Escape closes and keeps what was written. In the panel Enter is a line break, as in any text box.
    // A note typed on the board is a quick line: there Enter closes too, and Shift+Enter is the line break.
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); api.close(); }
      else if (e.key === 'Enter' && !e.shiftKey && current && !current.panel) { e.preventDefault(); api.close(); }
    });

    // A note being typed can be moved by dragging the frame around its text box.
    // The move belongs to the same undo step as the typing.
    box.addEventListener('mousedown', function (e) { if (e.target === box) e.preventDefault(); });
    box.addEventListener('pointerdown', function (e) {
      if (e.target !== box || e.button !== 0 || !current || current.cat !== 'note') return;
      const item = S.getItem(current.id);
      if (!item) return;
      const id = current.id, x0 = item.x, y0 = item.y, sx = e.clientX, sy = e.clientY;
      const move = function (ev) {
        const k = V.getZoom();
        S.updateItem(id, { x: x0 + (ev.clientX - sx) / k, y: y0 + (ev.clientY - sy) / k });
      };
      const stop = function () {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', stop);
        window.removeEventListener('pointercancel', stop);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
    });

    // Pressing outside closes the editor and keeps the changes.
    // With the panel open the board stays in use, so presses on the board are left to the board: a click
    // on another card shows that card in the panel, a click on empty board closes it, and dragging moves
    // things as usual. A note being typed stays where it is and can be connected from its handle.
    document.addEventListener('pointerdown', function (e) {
      if (!current || box.contains(e.target)) return;
      const t = e.target;
      if (t.closest) {
        if (current.panel) {
          if (t.closest('#board') && !t.closest('[data-connection-id]')) return;
        } else {
          const itemEl = t.closest('[data-item-id]');
          if (itemEl && itemEl.getAttribute('data-item-id') === current.id) { e.stopPropagation(); return; }
          const handle = t.closest('[data-handle]');
          if (handle && handle.getAttribute('data-handle') === current.id) return;
        }
      }
      api.close();
    }, true);
  };

  return api;
})();
