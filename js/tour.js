window.BT = window.BT || {};

// The tour: it shows someone new what the tool is and how it is used, on the demo board. It opens with a
// window that says what the tool is and names the four steps; then a strip along the bottom takes them
// through the steps a screen at a time, with a light on the part of the page each caption is about; then the
// demo board is left open to try things in, with a way out to a board of their own. Every word of it, and
// what each screen shows, is in C.TOUR (js/config.js).
// It is in one of four states: null (not showing), 'welcome' (the window), 'stops' (the screens) and
// 'after' (the demo board left open).
BT.tour = (function () {
  const C = BT.config;
  const api = {};
  // Whether the window has opened by itself in this browser. (A new name on 2026-11-30, so that those who
  // met the earlier offer are shown the window once too.)
  const SEEN_KEY = 'brokers-tool-tour-seen-v6';
  const $ = function (id) { return document.getElementById(id); };
  // Whether the tour is offered: C.TOUR_ON, or ?tour in the address of the page.
  const on = C.TOUR_ON || /[?&]tour\b/.test((window.location || {}).search || "");
  let state = null;
  let at = 0;           // which of C.TOUR.stops is showing
  let busy = false;     // while the tour itself is changing the board, which is no reason to put the strip away
  let example = false;  // an example map asked for in the address: shown as it is, with no tour
  let following = null; // the timer that keeps the light on its target
  let settled = false;  // whether the screen that is showing has been set up, so that the light can be put on it

  // The board a stop shows: the demo board, or only the cards the stop names, with the connections between them.
  api.boardFor = function (stop) {
    const b = JSON.parse(JSON.stringify(BT.demoBoard));
    if (!stop || !stop.items) return b;
    const keep = {};
    stop.items.forEach(function (id) { keep[id] = true; });
    b.items = b.items.filter(function (it) { return keep[it.id]; });
    b.connections = b.connections.filter(function (c) { return keep[c.from] && keep[c.to]; });
    return b;
  };

  // The name of the step a stop is in, as the rail shows it ("2 Observe"), unless the stop has its own title.
  api.titleOf = function (stop) {
    if (stop.title !== undefined) return stop.title;
    const def = [C.REFLECT, C.CARRY].concat(C.VIEWS).filter(function (v) { return v.id === stop.step; })[0];
    return def ? def.label.replace(/\s+/g, ' ') : '';
  };

  // Whether the tour has been gone through to its end in this browser.
  const TAKEN_KEY = 'brokers-tool-tour-taken-v6';
  function taken() { try { return window.localStorage.getItem(TAKEN_KEY) === '1'; } catch (e) { return false; } }
  function seen() { try { return window.localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return true; } }
  function setSeen() { try { window.localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* offered again next time */ } }

  // ---- the light ----

  // Where one lit part of the page is, in window pixels, or null. `what` is a CSS selector, 'cards' (all the
  // cards on the board), 'board' (everything the board shows: in Analyze the whole area of the analysis, with
  // the names at its ends) or 'item:<id>' (one card).
  function rectOf(what, pad) {
    let r = null;
    const card = function (id) {
      const c = BT.canvas.itemScreenRect(id);
      if (!c) return;
      const b = { l: c.left, t: c.top, r: c.left + c.width, b: c.top + c.height };
      r = r ? { l: Math.min(r.l, b.l), t: Math.min(r.t, b.t), r: Math.max(r.r, b.r), b: Math.max(r.b, b.b) } : b;
    };
    if (what === 'cards') BT.state.getBoard().items.forEach(function (it) { card(it.id); });
    else if (what.indexOf('item:') === 0) card(what.slice(5));
    else if (what === 'board') {
      const b = BT.canvas.contentBounds(), a = BT.canvas.toScreen(b.x, b.y), z = BT.canvas.toScreen(b.x + b.w, b.y + b.h);
      r = { l: a.x, t: a.y, r: z.x, b: z.y };
    } else {
      // Several elements (a selector with commas) are lit as one.
      const all = document.querySelectorAll(what), el = all[0];
      for (let i = 0; i < all.length; i++) {
        const c = all[i].getBoundingClientRect();
        if (!c.width || !c.height) continue;
        r = r ? { l: Math.min(r.l, c.left), t: Math.min(r.t, c.top), r: Math.max(r.r, c.right), b: Math.max(r.b, c.bottom) } : { l: c.left, t: c.top, r: c.right, b: c.bottom };
      }
      // On a page of questions, what has scrolled under the step's own sentence is not lit.
      if (r && document.body.classList.contains('reflecting') && el.closest('#editor')) {
        r.t = Math.max(r.t, $('view-caption').getBoundingClientRect().bottom + pad);
      }
    }
    if (!r) return null;
    // What is on the board is lit only where the board is seen, beside the rail of steps.
    if (what === 'cards' || what === 'board' || what.indexOf('item:') === 0) {
      const rail = document.body.classList.contains('steps-rail') && !document.body.classList.contains('rail-away') ? $('view-switch').getBoundingClientRect().right : 0;
      r.l = Math.max(r.l, rail + pad + 6);
    }
    // A little room around it, and never over the edge of the window or the strip.
    const strip = $('tour').getBoundingClientRect();
    const l = Math.max(6, r.l - pad), t = Math.max(6, r.t - pad);
    const right = Math.min(window.innerWidth - 6, r.r + pad), bottom = Math.min(strip.top - 6, r.b + pad);
    return right - l > 8 && bottom - t > 8 ? { x: l, y: t, w: right - l, h: bottom - t } : null;
  }

  let lit = null;       // where the frame is now, on its way to where it belongs

  // Draws the light: the page washed out in white, with an opening and a frame where the caption points
  // (`spot`), and plain openings on what else the caption speaks of (`also`) and on the step that is showing
  // in the rail. The frame glides from one place to the next, which is what draws the eye.
  function follow() {
    const box = $('tour-spot');
    const stop = state === 'stops' && settled ? C.TOUR.stops[at] : null;
    const target = stop && stop.spot ? rectOf(stop.spot, stop.pad === undefined ? 12 : stop.pad) : null;
    if (!target) { box.setAttribute('hidden', ''); lit = null; }
    else {
      if (!lit) lit = target;
      else ['x', 'y', 'w', 'h'].forEach(function (k) {
        const d = target[k] - lit[k];
        lit[k] = Math.abs(d) < 1 ? target[k] : lit[k] + d * 0.3;
      });
      const holes = [lit];
      (stop.also || []).concat(['#view-switch [aria-pressed="true"]']).forEach(function (w) {
        const r = rectOf(w, w.charAt(0) === '#' && w.indexOf('view-switch') > 0 ? 0 : 8);
        if (r) holes.push(r);
      });
      // The openings are cut out of the wash by a mask, so that two that overlap are still open.
      const g = $('tour-holes');
      while (g.childNodes.length > holes.length) g.removeChild(g.lastChild);
      while (g.childNodes.length < holes.length) g.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'rect'));
      const place = function (el, r) { el.setAttribute('x', r.x); el.setAttribute('y', r.y); el.setAttribute('width', r.w); el.setAttribute('height', r.h); };
      holes.forEach(function (r, i) { place(g.childNodes[i], r); });
      place(box.lastChild, lit);
      box.removeAttribute('hidden');
    }
    if (state !== 'stops') { window.clearInterval(following); following = null; }
  }

  // ---- the strip and the window ----

  function render() {
    const T = C.TOUR, stops = state === 'stops';
    $('tour-welcome').hidden = state !== 'welcome';
    // With the tour switched off there is no strip under the example: the Example button is the way back.
    $('tour').hidden = !stops && (state !== 'after' || !on);
    if (!stops) { $('tour-spot').setAttribute('hidden', ''); lit = null; }
    if (!stops && state !== 'after') return;
    $('tour-step').textContent = stops ? api.titleOf(T.stops[at]) : '';
    $('tour-text').textContent = stops ? T.stops[at].text : T.after;
    $('tour-count').textContent = stops ? (at + 1) + ' / ' + T.stops.length : '';
    $('tour-count').hidden = $('tour-back').hidden = $('tour-next').hidden = !stops;
    $('tour-back').textContent = T.back;
    $('tour-back').disabled = at === 0;
    $('tour-next').textContent = at === T.stops.length - 1 ? T.last : T.next;
    $('tour').classList.toggle('last', stops && at === T.stops.length - 1);
    $('tour').classList.toggle('after', !stops);
    $('tour-replay').hidden = stops || !on;
    $('tour-replay').textContent = taken() ? T.replayAgain : T.replay;
    $('tour-leave').textContent = BT.state.ownBoardEmpty() ? T.leave : T.leaveBack;
    // The way out is a quiet link until the last screen. There, and afterwards, it is the filled button.
    const ending = !stops || at === T.stops.length - 1;
    $('tour-leave').className = ending ? 'primary' : 'link';
    $('tour-next').className = ending ? '' : 'primary';
  }

  // Shows one stop: its part of the demo board, its step, the card it opens, the part of the board it looks
  // at, and the light on what it is about.
  function show(i) {
    const stop = C.TOUR.stops[i];
    at = i;
    state = 'stops';
    settled = false;
    render();
    busy = true;
    BT.ui.setDemo(true, api.boardFor(stop));
    busy = false;
    BT.ui.go(stop.step);
    BT.canvas.fit();
    if (stop.open) BT.editor.open(stop.open);
    // After the card is open: opening it may move the board out from under the panel.
    if (stop.look) BT.canvas.lookAt(stop.look.x, stop.look.y, stop.look.k, stop.open ? 400 : 0);
    if (!following) following = window.setInterval(follow, 30);
    // Once the page has settled (the side panel is put back a moment after a step changes).
    setTimeout(function () {
      if (state !== 'stops' || at !== i) return;
      // A page of questions is shown from its top, or from its foot, or from the part the stop names.
      const page = $('editor');
      if (BT.ui.step() === C.REFLECT.id || BT.ui.step() === C.CARRY.id) {
        const to = stop.scroll && stop.scroll !== 'bottom' ? document.querySelector(stop.scroll) : null;
        page.scrollTop = 0;
        if (stop.scroll === 'bottom') page.scrollTop = page.scrollHeight;
        else if (to) page.scrollTop = to.getBoundingClientRect().top - $('view-caption').getBoundingClientRect().bottom - 32;
      }
      settled = true;
      const frame = $('tour-spot').lastChild;     // the frame
      frame.classList.remove('pulse');
      void frame.getBoundingClientRect();     // so that the pulse starts again
      frame.classList.add('pulse');
      follow();
      // The keyboard is on Next, so that Enter goes on, and not in a text of the example. On the last
      // screen it is on the way out.
      $(i === C.TOUR.stops.length - 1 ? 'tour-leave' : 'tour-next').focus({ preventScroll: true });
    }, 60);
  }

  // The screens are over: the whole demo board is left open, in the step where the tour ended.
  function finish() {
    const whole = state !== 'stops' || !C.TOUR.stops[at].items;
    if (state === 'stops' && at === C.TOUR.stops.length - 1) { try { window.localStorage.setItem(TAKEN_KEY, '1'); } catch (e) { /* it says Take the tour again */ } }
    state = 'after';
    if (!whole) { const step = BT.ui.step(); busy = true; BT.ui.setDemo(true); busy = false; BT.ui.go(step); }
    BT.editor.close();
    render();
    BT.canvas.fit();
    // The cursor is not left in a text of the example.
    setTimeout(function () { if (state === 'after' && on) $('tour-leave').focus({ preventScroll: true }); }, 60);
  }

  // Opens the window the tour begins with.
  api.start = function () {
    if (!BT.demoBoard) return;
    // An example map asked for in the address has taken the demo board's place: it is shown as it is.
    if (example) { BT.ui.setDemo(true); return; }
    state = 'welcome';
    render();
    $('tour-welcome-yes').focus();
  };

  // Shows the example board as it is left after the tour, to explore: what the button in the toolbar does.
  // The tour can be taken from the strip.
  api.explore = function () {
    if (!BT.demoBoard) return;
    if (example) { BT.ui.setDemo(true); return; }
    state = 'after';
    busy = true; BT.ui.setDemo(true); busy = false;
    render();
    BT.canvas.fit();
  };

  // Closes the window without the tour.
  function decline() {
    if (state !== 'welcome') return;
    setSeen();
    state = null;
    render();
  }

  // Closes the demo and goes to the broker's own board, in the step that is showing: the Example button
  // only swaps the board (Iida, 2026-12-01: it must not send you back to Reflect). `toStart`: the way out
  // of the tour's strip, where an empty board starts at the first step.
  api.leave = function (toStart) {
    state = null;
    BT.ui.setDemo(false);
    render();
    if (toStart === true && BT.state.ownBoardEmpty()) BT.ui.go(C.REFLECT.id);
    BT.canvas.fit();
  };

  api.state = function () { return state; };
  api.at = function () { return at; };
  // Whether the screen that is showing has been set up (the scripted checks wait for this).
  api.settled = function () { return state !== 'stops' || settled; };
  // Where the frame of the light is, or null; and whether it has reached where it belongs.
  api.spot = function () { return $('tour-spot').hasAttribute('hidden') || !lit ? null : { left: lit.x, top: lit.y, right: lit.x + lit.w, bottom: lit.y + lit.h, width: lit.w, height: lit.h }; };

  function buildWelcome() {
    const W = C.TOUR.welcome;
    $('tour-welcome-title').textContent = W.title;
    $('tour-welcome-lead').textContent = W.lead;
    $('tour-welcome-lead').hidden = !W.lead;
    const steps = [C.REFLECT, C.CARRY].concat(C.VIEWS);
    W.steps.forEach(function (s) {
      const def = steps.filter(function (v) { return v.id === s.step; })[0];
      const parts = /^(\d+)\s+(.*)$/.exec(def ? def.label : '') || [null, '', s.step];
      const li = document.createElement('li');
      [['b', parts[1]], ['strong', parts[2]], ['span', s.text]].forEach(function (p) {
        const e = document.createElement(p[0]);
        e.textContent = p[1];
        li.appendChild(e);
      });
      $('tour-welcome-steps').appendChild(li);
    });
    $('tour-welcome-offer').textContent = W.offer;
    $('tour-welcome-note').textContent = W.note || '';
    $('tour-welcome-note').hidden = !W.note;
    $('tour-welcome-yes').textContent = W.yes;
    $('tour-welcome-no').textContent = W.no;
  }

  // Call once at start-up, after the tool is showing. opts.example: an example map was asked for in the address.
  api.init = function (opts) {
    example = !!(opts && opts.example);
    buildWelcome();
    $('tour-welcome-yes').addEventListener('click', function () { setSeen(); show(0); });
    $('tour-welcome-no').addEventListener('click', decline);
    // A press beside the window closes it, like No.
    $('tour-welcome').addEventListener('mousedown', function (e) { if (e.target === $('tour-welcome')) decline(); });
    $('tour-back').addEventListener('click', function () { if (at > 0) show(at - 1); });
    $('tour-next').addEventListener('click', function () {
      if (at < C.TOUR.stops.length - 1) show(at + 1);
      else finish();
    });
    $('tour-replay').addEventListener('click', function () { show(0); });
    $('tour-leave').addEventListener('click', function () { api.leave(true); });
    // Before the tool's own keys (js/ui.js), so that Escape closes the window and nothing else.
    document.addEventListener('keydown', function (e) {
      if (state === 'welcome') {
        if (e.key === 'Escape') decline();
        // The keyboard stays in the window while it is open.
        if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('tour-welcome-yes') ? $('tour-welcome-no') : $('tour-welcome-yes')).focus(); }
        if (e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
        return;
      }
      if (state !== 'stops' || !$('dialog').hidden) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;     // the browser's own back and forward
      if (e.key === 'ArrowRight') { e.preventDefault(); $('tour-next').click(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); $('tour-back').click(); }
    }, true);
    // Whatever else closes the demo (opening a file), the strip goes with it.
    BT.state.subscribe(function () {
      if (example || busy) return;
      if ((state === 'stops' || state === 'after') && !BT.state.inDemo()) { state = null; render(); }
    });
    if (example) return;
    // The demo was on when the page was reloaded: it is still open, to try things in.
    if (BT.state.inDemo()) { state = 'after'; render(); BT.canvas.fit(); }
    // The first time the tool is opened in a browser, the window is shown: also to someone who already has
    // a board from before there was a tour.
    else if (on && BT.demoBoard && !seen()) { setSeen(); BT.ui.afterBeta(api.start); }
  };

  return api;
})();
