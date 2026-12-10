window.BT = window.BT || {};

// Export to a board file (JSON) and an image (PNG), and opening a board file.
BT.io = (function () {
  const C = BT.config, S = BT.state, V = BT.canvas;
  const api = {};
  const IMAGE_FAILED = 'The image could not be created. The board file was still exported.';

  function stamp() {
    const d = new Date();
    const p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function download(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  // Downloads brokers-board-<date>-<time>.json and .png.
  api.exportBoard = function () {
    const name = 'brokers-board-' + stamp();
    download(new Blob([S.serialise()], { type: 'application/json' }), name + '.json');

    const out = V.exportSvg();
    // Twice the board size for a sharp image, but never wider or taller than 8000 pixels.
    const scale = Math.min(2, 8000 / Math.max(out.width, out.height));
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(out.width * scale);
      canvas.height = Math.round(out.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(function (blob) {
        if (blob) download(blob, name + '.png'); else BT.ui.notice(IMAGE_FAILED);
      }, 'image/png');
    };
    img.onerror = function () { BT.ui.notice(IMAGE_FAILED); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(out.svg);
  };

  // Downloads the whole board as one file, brokers-board-<date>-<time>.json: the aim and its answers, every
  // card, connection and place in every stage. Opening that file later brings the board back as it was.
  api.saveFile = function () {
    download(new Blob([S.serialise()], { type: 'application/json' }), 'brokers-board-' + stamp() + '.json');
  };

  // Puts the broker's work together as one document and opens the browser's print window, where it can be
  // saved as a PDF: the aim and the Reflect answers; each analysis the broker has worked on, as a picture
  // with its takeaway; and what was written on the Carry on page. Unanswered questions are left out.
  // The document is built in #print-doc, which only shows in print (see the stylesheet).
  api.savePdf = function () {
    let doc = document.getElementById('print-doc');
    if (!doc) { doc = document.createElement('div'); doc.id = 'print-doc'; document.body.appendChild(doc); }
    doc.textContent = '';
    const add = function (parent, tag, text, cls) {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      parent.appendChild(e);
      return e;
    };
    const answer = function (parent, question, text) {
      if (!text || !text.trim()) return;
      add(parent, 'h3', question);
      add(parent, 'p', text.trim());
    };
    const board = S.getBoard(), asp = board.aspiration, main = C.ASPIRATION_QUESTIONS[0];
    const head = add(doc, 'section');
    add(head, 'p', C.AIM_TITLE, 'label');
    add(head, 'h1', (asp[main.id] || '').trim());
    C.ASPIRATION_QUESTIONS.slice(1).forEach(function (q) { answer(head, q.text, asp[q.id]); });

    // The analyses the broker has worked on: those with a card put in place or a takeaway written.
    const stage = C.VIEWS.filter(function (v) { return v.scale && !v.columns && !v.hidden; })[0];
    const worked = S.getAnalyses().filter(function (a) {
      return (a.takeaway && a.takeaway.trim()) || board.items.some(function (it) { return it.views && it.views[a.id]; });
    });
    if (stage && worked.length) {
      const mode = V.getMode(), showing = S.currentAnalysis(), names = S.analysisNames();
      V.setMode(stage.id);
      worked.forEach(function (a) {
        S.showAnalysis(a.id);
        // Each analysis has a page of its own, on its side, so that the cards can be read.
        const part = add(doc, 'section', '', 'sheet wide');
        const preset = S.currentPreset();
        if (preset) add(part, 'p', names[a.id], 'label');
        add(part, 'h2', preset ? preset.question : names[a.id]);
        const pic = add(part, 'div', '', 'picture');
        pic.innerHTML = V.exportSvg({ aim: false }).svg;
        const svg = pic.querySelector('svg');
        if (svg) { svg.removeAttribute('width'); svg.removeAttribute('height'); }
        answer(part, C.ANALYSIS.takeaway, a.takeaway);
      });
      S.showAnalysis(showing);
      V.setMode(mode);
    }

    if (C.CARRY.questions.some(function (q) { return S.getCarry(q.id).trim(); })) {
      const last = add(doc, 'section', '', 'sheet');
      C.CARRY.questions.forEach(function (q) { answer(last, q.text, S.getCarry(q.id)); });
    }
    window.print();
  };

  // Reads a file chosen by the user and, after confirmation, replaces the board with it.
  api.openFile = function (file) {
    const reader = new FileReader();
    reader.onerror = function () { BT.ui.notice('That file could not be read.'); };
    reader.onload = function () {
      let obj;
      try { obj = JSON.parse(reader.result); }
      catch (e) { BT.ui.notice('That file could not be read as a board file.'); return; }
      // A file saved by an earlier version of the tool is brought up to date first.
      const problem = S.validate(S.upgrade(obj));
      if (problem) { BT.ui.notice(problem); return; }
      BT.ui.confirm('Replace the current board with the one in "' + file.name + '"?', 'Open board', function () {
        S.loadBoard(obj);
        BT.ui.boardReplaced();
        BT.ui.notice('');
      });
    };
    reader.readAsText(file);
  };

  return api;
})();
