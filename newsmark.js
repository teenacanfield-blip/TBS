/* Turns the plain text of a news post into HTML.
 *
 * Shared by the site and the editor, so a post looks the same in the editor's
 * preview as it does live. It understands a small, forgiving set of marks:
 *
 *   ## Heading            ### Smaller heading
 *   **bold**   *italic*   `code`   [link text](https://example.com)
 *   - a list item         1. a numbered item
 *   > a quote
 *   ![caption](picture.jpg)   on a line of its own: a picture
 *   ---                   a divider line
 *
 * A blank line starts a new paragraph. Everything else is shown as typed.
 *
 * Safety: all text is escaped first, so HTML typed or pasted into a post is
 * shown as text and can never run. Links only go to http(s), mailto, the site's
 * own pages, or (for pictures) images embedded by the editor.
 */
const NewsMark = (() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Only addresses that cannot run script are let through.
  function safeUrl(u, image) {
    const s = String(u || '').trim();
    if (!s) return '';
    if (image && /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(s)) return s;
    if (/^(https?:|mailto:)/i.test(s)) return s;
    // Relative paths and in-page links: no scheme at all.
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s) && !s.startsWith('//')) return s;
    return '';
  }

  // Inline marks, on text that is already escaped.
  function inline(t) {
    return t
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => {
        const u = safeUrl(url.replace(/&amp;/g, '&'), false);
        if (!u) return text;
        const ext = /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '';
        return `<a href="${esc(u)}"${ext}>${text}</a>`;
      })
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  }

  function picture(line) {
    const m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (!m) return null;
    const src = safeUrl(m[2], true);
    if (!src) return '';
    const cap = m[1].trim();
    return `<figure class="nm-fig"><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy">` +
      (cap ? `<figcaption>${inline(esc(cap))}</figcaption>` : '') + `</figure>`;
  }

  function render(text) {
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let para = [], list = null, quote = [];

    const flushPara = () => { if (para.length) { out.push(`<p>${para.map((l) => inline(esc(l))).join('<br>')}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(esc(i))}</li>`).join('')}</${list.tag}>`); list = null; } };
    const flushQuote = () => { if (quote.length) { out.push(`<blockquote>${quote.map((l) => inline(esc(l))).join('<br>')}</blockquote>`); quote = []; } };
    const flush = () => { flushPara(); flushList(); flushQuote(); };

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { flush(); continue; }

      const pic = picture(line);
      if (pic !== null) { flush(); if (pic) out.push(pic); continue; }

      let m;
      if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
        flush();
        const tag = m[1].length === 3 ? 'h4' : 'h3';
        out.push(`<${tag}>${inline(esc(m[2]))}</${tag}>`);
        continue;
      }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { flush(); out.push('<hr>'); continue; }
      if ((m = line.match(/^[-*•]\s+(.*)$/))) {
        flushPara(); flushQuote();
        if (!list || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; }
        list.items.push(m[1]);
        continue;
      }
      if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
        flushPara(); flushQuote();
        if (!list || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; }
        list.items.push(m[1]);
        continue;
      }
      if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); continue; }

      flushList(); flushQuote();
      para.push(line);
    }
    flush();
    return out.join('\n');
  }

  // Plain words, for summaries and search: marks stripped.
  function plain(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/^\s*(#{1,3}|[-*•]|\d+[.)]|>|-{3,})\s*/gm, '')   // headings, list markers, quotes, dividers
      .replace(/([^.!?:\s])\s*\n+/g, '$1. ')                     // a line break reads as the end of a sentence
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[#*_`>]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return { render, plain, safeUrl, esc };
})();
