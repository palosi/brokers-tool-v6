// index.html?example=<id> shows that example (js/examples.js, and on this computer js/interviews.local.js)
// in place of the demo board, in the stage it names.
(function () {
  const asked = /[?&]example=([a-z0-9-]+)/.exec(window.location.search);
  const all = Object.assign({}, BT.examples || {}, BT.interviewBoards || {});
  if (!asked || !all[asked[1]]) return;
  BT.demoBoard = all[asked[1]].board;
  BT.startExample = { stage: all[asked[1]].stage || 'map' };
})();
