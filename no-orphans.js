/* Keep the end of each text block together, so no line holds a single word
   (or, in Chinese, a few stray characters). */
(function () {
  var SEL = "p, li, dd, dt, figcaption, blockquote, h1, h2, h3, h4, h5, h6, .profile-lead";
  var BLOCK = "div, p, ul, ol, li, dl, h1, h2, h3, h4, h5, h6, section, figure, table, br";
  var CJK = /[　-〿㐀-鿿＀-￯]$/;

  function wrapTail(node, start) {
    // In a flex or grid parent the tail would become its own item and pick up the gap,
    // so box the whole text first.
    if (/flex|grid/.test(getComputedStyle(node.parentNode).display)) {
      var box = document.createElement("span");
      box.style.cssText = "all: unset";
      node.parentNode.insertBefore(box, node);
      box.appendChild(node);
    }
    var tail = node.splitText(start);
    var span = document.createElement("span");
    // Ignore any "span" rules of the surrounding component.
    span.style.cssText = "all: unset; white-space: nowrap";
    tail.parentNode.insertBefore(span, tail);
    span.appendChild(tail);
  }

  function bind(el) {
    if (el.dataset.noOrphan) return;
    el.dataset.noOrphan = "1";
    if (el.querySelector(BLOCK)) return;
    var text = el.textContent.replace(/\s+$/, "");
    if (text.length < 12) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) if (n.data.trim()) nodes.push(n);
    if (!nodes.length) return;
    var last = nodes[nodes.length - 1];
    var data = last.data.replace(/\s+$/, "");

    // Chinese and other unspaced text: keep the last four characters together.
    if (CJK.test(data) && !/\s\S+$/.test(data.slice(-6))) {
      if (data.length > 4) {
        wrapTail(last, data.length - 4);
      } else if (nodes.length > 1) {
        // A short last node (e.g. "。" after </strong>): punctuation cannot start a line,
        // so keeping the previous node's last four characters together is enough.
        var prev = nodes[nodes.length - 2];
        var pd = prev.data.replace(/\s+$/, "");
        if (pd.length > 4 && CJK.test(pd)) wrapTail(prev, pd.length - 4);
      }
      return;
    }

    // Spaced text: if the last two words sit in the last text node, wrap them in a no-wrap span
    // (this also stops a hyphenated last word from breaking).
    var m = data.match(/(\S+\s+\S+)$/);
    if (m && m[1].length <= 36) {
      wrapTail(last, data.length - m[1].length);
      return;
    }

    // Otherwise the last word starts a new node (e.g. a link): turn the space before it into a no-break space.
    var words = text.split(/\s+/);
    if (words.length < 3 || words[words.length - 1].length > 18) return;
    var seenWord = false;
    var all = [];
    walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    while ((n = walker.nextNode())) all.push(n);
    for (var i = all.length - 1; i >= 0; i--) {
      var t = all[i].data;
      for (var j = t.length - 1; j >= 0; j--) {
        if (/\s/.test(t[j])) {
          if (seenWord && t[j] !== " ") {
            all[i].data = t.slice(0, j) + " " + t.slice(j + 1);
            return;
          }
        } else {
          seenWord = true;
        }
      }
    }
  }

  function run() { document.querySelectorAll(SEL).forEach(bind); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
