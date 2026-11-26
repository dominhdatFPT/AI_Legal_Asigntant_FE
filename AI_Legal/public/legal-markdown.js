/* ============================================================================
 * Legal Markdown & Interactive Citation Renderer (Zero-dependency, XSS-safe)
 * Dùng chung cho cả trang công khai (welcome*.html) và Chatbot Admin (admin-ai-chat.js).
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'legal-md-styles';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .legal-md { line-height: 1.65; word-break: break-word; white-space: normal; }
      .legal-md > *:first-child { margin-top: 0 !important; }
      .legal-md > *:last-child { margin-bottom: 0 !important; }
      .legal-md-h2 { font-size: 1.08em; font-weight: 700; margin: 14px 0 6px; color: inherit; letter-spacing: -0.01em; }
      .legal-md-h3 { font-size: 1.01em; font-weight: 700; margin: 12px 0 4px; color: inherit; }
      .legal-md-h4 { font-size: 0.96em; font-weight: 600; margin: 8px 0 4px; opacity: 0.95; }
      .legal-md-p { margin: 6px 0; }
      .legal-md-ul, .legal-md-ol { margin: 6px 0 8px; padding-left: 20px; }
      .legal-md-ul { list-style-type: disc; }
      .legal-md-ol { list-style-type: decimal; }
      .legal-md-li { margin: 4px 0; }
      .legal-md-hr { border: 0; border-top: 1px solid rgba(148, 163, 184, 0.28); margin: 12px 0; }
      .legal-md-quote { border-left: 3px solid #D99B26; padding: 4px 10px; margin: 8px 0; opacity: 0.92; font-style: italic; background: rgba(217, 155, 38, 0.08); border-radius: 0 6px 6px 0; }
      .legal-md-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; padding: 1px 5px; border-radius: 4px; background: rgba(148, 163, 184, 0.18); }
      .legal-md-table-wrap { overflow-x: auto; margin: 10px 0; border-radius: 8px; border: 1px solid rgba(148, 163, 184, 0.28); }
      .legal-md-table { width: 100%; border-collapse: collapse; font-size: 0.92em; text-align: left; }
      .legal-md-table th, .legal-md-table td { padding: 7px 10px; border-bottom: 1px solid rgba(148, 163, 184, 0.22); border-right: 1px solid rgba(148, 163, 184, 0.16); vertical-align: top; }
      .legal-md-table th:last-child, .legal-md-table td:last-child { border-right: 0; }
      .legal-md-table tr:last-child td { border-bottom: 0; }
      .legal-md-table th { font-weight: 600; background: rgba(148, 163, 184, 0.14); }

      /* Clickable inline citation pill [S1], [S2]... */
      .legal-cite-btn {
        display: inline-flex; align-items: center; justify-content: center;
        font-size: 0.78em; font-weight: 700; line-height: 1.2;
        padding: 1px 6px; margin: 0 2px; border-radius: 999px;
        border: 1px solid rgba(217, 155, 38, 0.55);
        background: rgba(217, 155, 38, 0.16); color: #F2B544;
        cursor: pointer; vertical-align: baseline; transition: transform 0.12s ease, background 0.12s ease;
      }
      .legal-cite-btn:hover { background: rgba(217, 155, 38, 0.32); transform: translateY(-1px); }
      /* Light theme adjustments (admin panel) */
      .admin-ai-bubble .legal-cite-btn {
        background: #FEF3C7; color: #92400E; border-color: #F59E0B;
      }
      .admin-ai-bubble .legal-cite-btn:hover { background: #FDE68A; }

      /* Footer source pills bar */
      .legal-sources-bar {
        margin-top: 10px; padding-top: 8px;
        border-top: 1px dashed rgba(148, 163, 184, 0.3);
        display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
      }
      .legal-sources-label {
        font-size: 0.78em; font-weight: 600; opacity: 0.8; margin-right: 2px;
      }
      .legal-source-chip {
        display: inline-flex; align-items: center; gap: 5px;
        font-size: 0.78em; padding: 3px 9px; border-radius: 999px;
        border: 1px solid rgba(217, 155, 38, 0.45);
        background: rgba(217, 155, 38, 0.1); color: inherit;
        cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease;
        max-width: 100%; text-align: left;
      }
      .legal-source-chip:hover { background: rgba(217, 155, 38, 0.24); border-color: rgba(217, 155, 38, 0.8); }
      .legal-source-chip-key { font-weight: 700; color: #F2B544; }
      .admin-ai-bubble .legal-source-chip { background: #FFFBEB; border-color: #FCD34D; color: #78350F; }
      .admin-ai-bubble .legal-source-chip:hover { background: #FEF3C7; }
      .admin-ai-bubble .legal-source-chip-key { color: #B45309; }

      /* Modal viewer for legal source text */
      .legal-source-modal-backdrop {
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(10, 6, 6, 0.72); backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .legal-source-modal {
        width: min(680px, 100%); max-height: min(82vh, 720px);
        display: flex; flex-direction: column;
        background: #1C0D0E; color: #F7EFEA;
        border: 1px solid rgba(242, 181, 68, 0.35);
        border-radius: 14px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
        overflow: hidden; font-family: inherit;
      }
      .legal-source-modal-header {
        display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
        padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.03);
      }
      .legal-source-modal-badge {
        display: inline-block; font-size: 12px; font-weight: 700;
        padding: 2px 8px; border-radius: 999px;
        background: rgba(242, 181, 68, 0.2); color: #F2B544;
        border: 1px solid rgba(242, 181, 68, 0.45); margin-bottom: 6px;
      }
      .legal-source-modal-title { font-size: 16px; font-weight: 700; line-height: 1.35; margin: 0; color: #fff; }
      .legal-source-modal-meta { font-size: 13px; color: #D5C4BE; margin-top: 4px; }
      .legal-source-modal-close {
        background: rgba(255, 255, 255, 0.08); color: #fff; border: 0;
        width: 32px; height: 32px; border-radius: 8px; font-size: 18px;
        cursor: pointer; flex-shrink: 0; display: grid; place-items: center;
      }
      .legal-source-modal-close:hover { background: rgba(255, 255, 255, 0.18); }
      .legal-source-modal-body {
        padding: 18px 20px; overflow-y: auto; font-size: 14.5px;
        line-height: 1.75; white-space: pre-wrap; color: #F3E9E6;
      }
      .legal-source-modal-empty { font-style: italic; opacity: 0.75; }
    `;
    document.head.appendChild(style);
  }

  function formatSourceLocation(src) {
    const sec = src?.section_info || {};
    const parts = [];
    if (sec.diem) parts.push(`Điểm ${sec.diem}`);
    if (sec.khoan) parts.push(`Khoản ${sec.khoan}`);
    if (sec.dieu) parts.push(`Điều ${sec.dieu}`);
    if (sec.muc) parts.push(`Mục ${sec.muc}`);
    if (sec.chuong) parts.push(`Chương ${sec.chuong}`);
    return parts.join(' • ');
  }

  function formatSourceShortLabel(src) {
    const sec = src?.section_info || {};
    const doc = src?.document || {};
    const loc = [];
    if (sec.khoan) loc.push(`K.${sec.khoan}`);
    if (sec.dieu) loc.push(`Đ.${sec.dieu}`);
    const title = doc.title || 'Văn bản pháp luật';
    return loc.length ? `${loc.join(' ')} — ${title}` : title;
  }

  function openSourceModal(key, src) {
    injectStyles();
    const existing = document.querySelector('.legal-source-modal-backdrop');
    if (existing) existing.remove();

    const doc = src?.document || {};
    const docTitle = doc.title || 'Văn bản pháp luật';
    const docNum = doc.doc_number ? ` (${doc.doc_number})` : '';
    const location = formatSourceLocation(src);

    const backdrop = document.createElement('div');
    backdrop.className = 'legal-source-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const modal = document.createElement('div');
    modal.className = 'legal-source-modal';

    const header = document.createElement('div');
    header.className = 'legal-source-modal-header';

    const titleWrap = document.createElement('div');
    const badge = document.createElement('span');
    badge.className = 'legal-source-modal-badge';
    badge.textContent = `Nguồn [${key}]`;

    const title = document.createElement('h3');
    title.className = 'legal-source-modal-title';
    title.textContent = `${docTitle}${docNum}`;

    titleWrap.append(badge, title);
    if (location) {
      const meta = document.createElement('div');
      meta.className = 'legal-source-modal-meta';
      meta.textContent = location;
      titleWrap.append(meta);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'legal-source-modal-close';
    closeBtn.setAttribute('aria-label', 'Đóng');
    closeBtn.textContent = '×';

    header.append(titleWrap, closeBtn);

    const body = document.createElement('div');
    body.className = 'legal-source-modal-body';
    if (src?.content && String(src.content).trim()) {
      body.textContent = String(src.content).trim();
    } else {
      body.classList.add('legal-source-modal-empty');
      body.textContent = 'Không có nội dung chi tiết trích đoạn cho nguồn này.';
    }

    modal.append(header, body);
    backdrop.append(modal);
    document.body.appendChild(backdrop);

    const close = () => {
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onKey);
    closeBtn.focus();
  }

  // Inline parser: **bold**, *italic*, `code`, and [S1] / [1] citation badges
  function appendInline(parent, rawText, sources) {
    const tokenRe = /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`|\[(?:S?\d+)\])/g;
    let last = 0;
    let m;
    while ((m = tokenRe.exec(rawText)) !== null) {
      if (m.index > last) {
        parent.append(document.createTextNode(rawText.slice(last, m.index)));
      }
      const tok = m[0];
      if (tok.startsWith('**') && tok.endsWith('**')) {
        const strong = document.createElement('strong');
        appendInline(strong, tok.slice(2, -2), sources);
        parent.append(strong);
      } else if (tok.startsWith('*') && tok.endsWith('*')) {
        const em = document.createElement('em');
        appendInline(em, tok.slice(1, -1), sources);
        parent.append(em);
      } else if (tok.startsWith('`') && tok.endsWith('`')) {
        const code = document.createElement('code');
        code.className = 'legal-md-code';
        code.textContent = tok.slice(1, -1);
        parent.append(code);
      } else if (tok.startsWith('[') && tok.endsWith(']')) {
        const key = tok.slice(1, -1);
        const src = sources && (sources[key] || sources[key.replace(/^S/, '')]);
        if (src) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'legal-cite-btn';
          btn.textContent = key;
          btn.title = `Xem trích đoạn: ${formatSourceShortLabel(src)}`;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openSourceModal(key, src);
          });
          parent.append(btn);
        } else {
          parent.append(document.createTextNode(tok));
        }
      }
      last = tokenRe.lastIndex;
    }
    if (last < rawText.length) {
      parent.append(document.createTextNode(rawText.slice(last)));
    }
  }

  function isTableRow(line) {
    const t = line.trim();
    return t.startsWith('|') && t.endsWith('|') && t.includes('|');
  }

  function isTableSep(line) {
    return /^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/.test(line);
  }

  function parseTableCells(line) {
    return line.trim().slice(1, -1).split('|').map((c) => c.trim());
  }

  function renderLegalAnswer(bubble, text, sources = null) {
    injectStyles();
    bubble.textContent = '';
    bubble.classList.add('legal-md');

    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Horizontal rule ---
      if (/^[-*_]{3,}$/.test(trimmed)) {
        const hr = document.createElement('hr');
        hr.className = 'legal-md-hr';
        bubble.append(hr);
        i++;
        continue;
      }

      // Headings #, ##, ###, ####
      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const el = document.createElement(level <= 2 ? 'h3' : 'h4');
        el.className = level <= 2 ? 'legal-md-h2' : (level === 3 ? 'legal-md-h3' : 'legal-md-h4');
        appendInline(el, hMatch[2].trim(), sources);
        bubble.append(el);
        i++;
        continue;
      }

      // Markdown table
      if (isTableRow(line) && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        const wrap = document.createElement('div');
        wrap.className = 'legal-md-table-wrap';
        const table = document.createElement('table');
        table.className = 'legal-md-table';
        const thead = document.createElement('thead');
        const trHead = document.createElement('tr');
        parseTableCells(line).forEach((cell) => {
          const th = document.createElement('th');
          appendInline(th, cell, sources);
          trHead.append(th);
        });
        thead.append(trHead);
        table.append(thead);

        const tbody = document.createElement('tbody');
        i += 2;
        while (i < lines.length && isTableRow(lines[i])) {
          const tr = document.createElement('tr');
          parseTableCells(lines[i]).forEach((cell) => {
            const td = document.createElement('td');
            appendInline(td, cell, sources);
            tr.append(td);
          });
          tbody.append(tr);
          i++;
        }
        table.append(tbody);
        wrap.append(table);
        bubble.append(wrap);
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const bq = document.createElement('blockquote');
        bq.className = 'legal-md-quote';
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        appendInline(bq, quoteLines.join(' '), sources);
        bubble.append(bq);
        continue;
      }

      // Unordered list (- , * , • )
      if (/^\s*[-*•]\s+/.test(line)) {
        const ul = document.createElement('ul');
        ul.className = 'legal-md-ul';
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          const li = document.createElement('li');
          li.className = 'legal-md-li';
          appendInline(li, lines[i].replace(/^\s*[-*•]\s+/, ''), sources);
          ul.append(li);
          i++;
        }
        bubble.append(ul);
        continue;
      }

      // Ordered list (1. , 2. )
      if (/^\s*\d+\.\s+/.test(line)) {
        const ol = document.createElement('ol');
        ol.className = 'legal-md-ol';
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const li = document.createElement('li');
          li.className = 'legal-md-li';
          appendInline(li, lines[i].replace(/^\s*\d+\.\s+/, ''), sources);
          ol.append(li);
          i++;
        }
        bubble.append(ol);
        continue;
      }

      // Regular paragraph
      const p = document.createElement('p');
      p.className = 'legal-md-p';
      appendInline(p, trimmed, sources);
      bubble.append(p);
      i++;
    }

    // Interactive citation pills bar at the bottom if sources exist
    const entries = sources && typeof sources === 'object' ? Object.entries(sources) : [];
    if (entries.length > 0) {
      const bar = document.createElement('div');
      bar.className = 'legal-sources-bar';
      const label = document.createElement('span');
      label.className = 'legal-sources-label';
      label.textContent = 'Căn cứ trích dẫn:';
      bar.append(label);

      entries.forEach(([key, src]) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'legal-source-chip';
        const kSpan = document.createElement('span');
        kSpan.className = 'legal-source-chip-key';
        kSpan.textContent = `[${key}]`;
        const tSpan = document.createElement('span');
        tSpan.textContent = formatSourceShortLabel(src);
        chip.append(kSpan, tSpan);
        chip.addEventListener('click', () => openSourceModal(key, src));
        bar.append(chip);
      });
      bubble.append(bar);
    }
  }

  global.LegalChatUI = {
    renderLegalAnswer,
    openSourceModal,
  };
})(window);
