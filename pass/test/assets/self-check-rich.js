/* Formatted question text. The Questions tab keeps a few plain tags in the cell, so it still
   reads well in the Sheet and needs no other column:
     <b>bold</b>  <i>italic</i>  <u>underline</u>  H<sub>2</sub>O  x<sup>2</sup>
     <ul><li>a bulleted list</li></ul>  <ol><li>a numbered list</li></ol>   a line break in the cell = a new line
   Since 2026-12-15, also:
     <color #c0392b>red words</color>   <size big>larger</size>  <size small>smaller</size>
     <img /assets/images/x.webp>  or  <img https://...>   a picture on its own line
   Since 2026-12-19 (the Google Forms style question editor's full toolbar), also:
     <s>crossed out</s>   <mark #fff59d>highlighted</mark> (no color = yellow)   <a https://...>a link</a>
     <center>a centered line</center>  <right>a line on the right</right>
     <table><tr><th>Head</th></tr><tr><td>cell</td></tr></table>   line breaks between rows and cells are only for reading the cell
   Only those tags are drawn; anything else that looks like a tag (x < 5, <3) stays plain text, and nothing is
   ever put in as HTML. The Assignments page writes them from its B / I / U buttons (assignments-page.js).
   SCK_RICH.into(node, text)  draws the text into node.
   SCK_RICH.plain(text)       the words without the tags, for reading aloud, lists and titles. */
(function () {
  var TAG = /<(\/?)(b|strong|i|em|u|s|sup|sub|ul|ol|li|br|color|size|img|mark|a|center|right|table|tr|td|th)(?:\s+([#\w.:\/?=&%~+\-@,;!*()$]{1,400}))?\s*\/?>/gi;
  var COLOR = /^#[0-9a-f]{6}$/i, SIZE = { big: 'sck-big', small: 'sck-small', huge: 'sck-huge' };
  // tags that are drawn as a span or a div of their own (their closing tag finds them by data-tag)
  var OWN = { color: 1, size: 1, mark: 1, a: 1, center: 1, right: 1 };
  // inside these, the line breaks and spaces between the parts are only for reading the cell
  var HOLDS = /^(UL|OL|TABLE|TR)$/;
  function linkOk(v) { return /^https:\/\/[^\s"'<>\\]+$/.test(v || ''); }
  function picOk(v) { return /^(https:\/\/|\/assets\/)[^\s"'<>\\]+$/.test(v || ''); }
  function picSrc(v) {
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/.exec(v);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200' : v;
  }
  var SAME = { strong: 'b', em: 'i' };
  // How light or dark a word on a highlight may be and still be read (OKLCH lightness): page-styles.css uses it when the page is dark or has a style
  function inkRange(n, c) {
    var l = [1, 3, 5].map(function (i) { var x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    var y = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2], light = y > 0.18;
    n.style.setProperty('--mk-lo', light ? '0' : Math.min(1, Math.cbrt((y + 0.05) * 4.6 - 0.05) * 1.1).toFixed(3));
    n.style.setProperty('--mk-hi', light ? (Math.cbrt(Math.max(0, (y + 0.05) / 4.6 - 0.05)) * 0.9).toFixed(3) : '1');
  }
  function own(name, arg) {
    var n;
    if (name === 'center' || name === 'right') { n = document.createElement('div'); n.style.textAlign = name; n.className = 'sck-al-' + name; }
    else if (name === 'a') {
      n = document.createElement(linkOk(arg) ? 'a' : 'span');
      if (linkOk(arg)) { n.href = arg; n.target = '_blank'; n.rel = 'noopener noreferrer'; n.setAttribute('data-href', arg); }
    } else {
      n = document.createElement('span');
      if (name === 'color' && COLOR.test(arg || '')) { n.style.color = arg; n.style.setProperty('--tc', arg); n.setAttribute('data-color', arg.toLowerCase()); }
      else if (name === 'size' && SIZE[(arg || '').toLowerCase()]) n.className = SIZE[arg.toLowerCase()];
      else if (name === 'mark') { var c = COLOR.test(arg || '') ? arg.toLowerCase() : '#fff59d'; n.style.backgroundColor = c; inkRange(n, c); n.setAttribute('data-mark', c); n.className = 'sck-mark'; }
    }
    n.setAttribute('data-tag', name);
    return n;
  }

  function has(text) { TAG.lastIndex = 0; var y = TAG.test(String(text || '')); TAG.lastIndex = 0; return y; }

  function addText(node, s) {
    var parts = String(s).split('\n');
    parts.forEach(function (p, i) {
      if (i) node.appendChild(document.createElement('br'));
      if (p) node.appendChild(document.createTextNode(p));
    });
  }

  function into(node, text) {
    text = String(text == null ? '' : text);
    if (!has(text)) { addText(node, text); return node; }
    var stack = [node], at = 0, m;
    var top = function () { return stack[stack.length - 1]; };
    TAG.lastIndex = 0;
    while ((m = TAG.exec(text))) {
      var before = text.slice(at, m.index);
      at = TAG.lastIndex;
      var cur = top(), inList = HOLDS.test(cur.nodeName);
      // a list, a table or a centered line starts on its own line already
      if (/^(ul|ol|table|center|right)$/i.test(m[2]) && !m[1]) before = before.replace(/\n$/, '');
      // the line breaks between list items are only for reading the cell
      if (before && !(inList && !before.trim())) addText(cur, inList ? before.trim() : before);
      var close = !!m[1], name = (SAME[m[2].toLowerCase()] || m[2].toLowerCase());
      if (name === 'br') { cur.appendChild(document.createElement('br')); continue; }
      if (name === 'img') {
        if (!close && picOk(m[3])) { var im = document.createElement('img'); im.src = picSrc(m[3]); im.alt = ''; im.className = 'sck-rpic'; im.setAttribute('data-src', m[3]); cur.appendChild(im); if (text.charAt(at) === '\n') at++; }   // a picture ends its own line: no empty line after it
        continue;
      }
      if (OWN[name] && !close) { var sp = own(name, m[3]); top().appendChild(sp); stack.push(sp); continue; }
      if (OWN[name] && close) {
        for (var k = stack.length - 1; k > 0; k--) if (stack[k].getAttribute && stack[k].getAttribute('data-tag') === name) { stack.length = k; break; }
        // a line break right after a centered line is part of its end
        if ((name === 'center' || name === 'right') && text.charAt(at) === '\n') at++;
        continue;
      }
      if (close) {
        for (var i = stack.length - 1; i > 0; i--) if (stack[i].nodeName.toLowerCase() === name) { stack.length = i; break; }
        // a line break right after a list or a table is part of its end
        if ((name === 'ul' || name === 'ol' || name === 'table') && text.charAt(at) === '\n') at++;
        continue;
      }
      if (name === 'li' && top().nodeName === 'LI') stack.pop();   // an item not closed before the next one
      if (name === 'li' && !/^(UL|OL)$/.test(top().nodeName)) { var ul = document.createElement('ul'); top().appendChild(ul); stack.push(ul); }
      // a cell or a row not closed before the next one, and a row or a cell outside a table
      if ((name === 'td' || name === 'th') && /^(TD|TH)$/.test(top().nodeName)) stack.pop();
      if (name === 'tr') { while (stack.length > 1 && /^(TD|TH|TR)$/.test(top().nodeName)) stack.pop(); }
      if (name === 'tr' && top().nodeName !== 'TABLE') { var tb = document.createElement('table'); tb.className = 'sck-table'; top().appendChild(tb); stack.push(tb); }
      if ((name === 'td' || name === 'th') && top().nodeName !== 'TR') {
        if (top().nodeName !== 'TABLE') { var tb2 = document.createElement('table'); tb2.className = 'sck-table'; top().appendChild(tb2); stack.push(tb2); }
        var tr = document.createElement('tr'); top().appendChild(tr); stack.push(tr);
      }
      var n = document.createElement(name);
      if (name === 'table') n.className = 'sck-table';
      top().appendChild(n);
      stack.push(n);
    }
    var rest = text.slice(at);
    if (rest && !(HOLDS.test(top().nodeName) && !rest.trim())) addText(top(), HOLDS.test(top().nodeName) ? rest.trim() : rest);
    node.classList && node.classList.add('sck-rich');
    return node;
  }

  function plain(text) {
    text = String(text == null ? '' : text);
    if (!has(text)) return text;
    return text.replace(/<li\s*>/gi, '\n• ').replace(/<img[^>]*>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/t[dh]\s*>/gi, ' ').replace(TAG, '').replace(/[ \t]*\n\s*\n+/g, '\n').trim();
  }

  window.SCK_RICH = { into: into, plain: plain, has: has };
})();
