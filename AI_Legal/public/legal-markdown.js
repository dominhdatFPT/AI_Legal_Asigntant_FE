/* ============================================================================
 * Legal Markdown & Interactive Citation Renderer (Zero-dependency, XSS-safe)
 * Dùng chung cho cả trang công khai (welcome.html) và Chatbot (admin-ai-chat.js).
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'legal-md-styles';

  function makeSvgIcon(paths, className, viewBox = '0 0 24 24') {
    if (typeof document.createElementNS !== 'function') return null;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (className) svg.setAttribute('class', className);
    paths.forEach((d) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* ---------- Design tokens (Dark theme default — welcome.html) ---------- */
      .legal-md {
        --lmd-ink: #F5ECE8;
        --lmd-ink-strong: #FFFFFF;
        --lmd-muted: #C4B0AA;
        --lmd-heading-accent: #F2B544;
        --lmd-heading-sub: #F8D89C;
        --lmd-marker: #F2B544;
        --lmd-divider: rgba(255, 255, 255, 0.13);
        --lmd-quote-bg: rgba(242, 181, 68, 0.08);
        --lmd-quote-border: #F2B544;
        --lmd-code-bg: rgba(255, 255, 255, 0.1);
        --lmd-code-ink: #FCD997;
        --lmd-pre-bg: rgba(12, 4, 5, 0.55);
        --lmd-pre-border: rgba(255, 255, 255, 0.12);
        --lmd-table-bg: rgba(255, 255, 255, 0.025);
        --lmd-table-head: rgba(242, 181, 68, 0.12);
        --lmd-table-border: rgba(255, 255, 255, 0.13);
        --lmd-table-hover: rgba(255, 255, 255, 0.045);

        --lmd-cite-bg: rgba(242, 181, 68, 0.16);
        --lmd-cite-ink: #F6C768;
        --lmd-cite-border: rgba(242, 181, 68, 0.44);
        --lmd-cite-hover-bg: #F2B544;
        --lmd-cite-hover-ink: #1F0809;

        --lmd-sources-surface: rgba(0, 0, 0, 0.2);
        --lmd-sources-border: rgba(255, 255, 255, 0.09);
        --lmd-count-bg: rgba(242, 181, 68, 0.16);
        --lmd-count-ink: #F6C768;
        --lmd-source-bg: rgba(255, 255, 255, 0.045);
        --lmd-source-border: rgba(255, 255, 255, 0.1);
        --lmd-source-hover-bg: rgba(242, 181, 68, 0.12);
        --lmd-source-hover-border: rgba(242, 181, 68, 0.48);
        --lmd-source-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        --lmd-source-badge-bg: rgba(242, 181, 68, 0.16);
        --lmd-source-badge-ink: #F6C768;
        --lmd-source-badge-border: rgba(242, 181, 68, 0.36);
        --lmd-source-badge-hover-bg: #F2B544;
        --lmd-source-badge-hover-ink: #1F0809;
        --lmd-source-loc: #F2B544;
        --lmd-source-title: #F5ECE8;
        --lmd-source-arrow: rgba(245, 236, 232, 0.46);

        color: var(--lmd-ink);
        line-height: 1.66;
        overflow-wrap: break-word;
        word-break: normal;
        white-space: normal;
        text-rendering: optimizeLegibility;
      }

      /* ---------- Light theme override (admin-ai-chat.css) ---------- */
      .admin-ai-bubble.legal-md {
        --lmd-ink: #2F1D19;
        --lmd-ink-strong: #1B0E0C;
        --lmd-muted: #7C5E56;
        --lmd-heading-accent: #A63628;
        --lmd-heading-sub: #7E241A;
        --lmd-marker: #B4493A;
        --lmd-divider: #ECE0D9;
        --lmd-quote-bg: #FDF7F0;
        --lmd-quote-border: #C98B2B;
        --lmd-code-bg: #F4EAE4;
        --lmd-code-ink: #84281D;
        --lmd-pre-bg: #FAF4F0;
        --lmd-pre-border: #E8D9D1;
        --lmd-table-bg: #FFFFFF;
        --lmd-table-head: #F7EEEA;
        --lmd-table-border: #E8D8D0;
        --lmd-table-hover: #FCF8F5;

        --lmd-cite-bg: #FDF2E1;
        --lmd-cite-ink: #9A520C;
        --lmd-cite-border: rgba(196, 136, 38, 0.42);
        --lmd-cite-hover-bg: #A63628;
        --lmd-cite-hover-ink: #FFFFFF;

        --lmd-sources-surface: #FAF4F0;
        --lmd-sources-border: #EDE0D9;
        --lmd-count-bg: #EFE0D8;
        --lmd-count-ink: #7E241A;
        --lmd-source-bg: #FFFFFF;
        --lmd-source-border: #EAE0DA;
        --lmd-source-hover-bg: #FFFBF5;
        --lmd-source-hover-border: #CFA05A;
        --lmd-source-shadow: 0 3px 10px rgba(120, 46, 32, 0.08);
        --lmd-source-badge-bg: #FDF3E2;
        --lmd-source-badge-ink: #9A520C;
        --lmd-source-badge-border: rgba(201, 146, 44, 0.38);
        --lmd-source-badge-hover-bg: #A63628;
        --lmd-source-badge-hover-ink: #FFFFFF;
        --lmd-source-loc: #962E22;
        --lmd-source-title: #2F1D19;
        --lmd-source-arrow: #AE8E84;
      }

      .legal-md > *:first-child { margin-top: 0 !important; }
      .legal-md > *:last-child { margin-bottom: 0 !important; }
      .legal-md strong { font-weight: 650; color: var(--lmd-ink-strong); }
      .legal-md em { font-style: italic; opacity: 0.94; }

      /* ---------- Headings ---------- */
      .legal-md-h2 {
        font-size: 1.05em;
        font-weight: 700;
        line-height: 1.4;
        margin: 15px 0 7px;
        padding: 1px 0 1px 9px;
        border-left: 3px solid var(--lmd-heading-accent);
        color: var(--lmd-ink-strong);
        letter-spacing: -0.01em;
      }
      .legal-md-h3 {
        font-size: 0.98em;
        font-weight: 700;
        line-height: 1.42;
        margin: 12px 0 5px;
        color: var(--lmd-heading-sub);
      }
      .legal-md-h4 {
        font-size: 0.94em;
        font-weight: 600;
        line-height: 1.45;
        margin: 9px 0 4px;
        color: var(--lmd-ink-strong);
        opacity: 0.92;
      }

      /* ---------- Paragraphs & Lists ---------- */
      .legal-md-p { margin: 0 0 8px; }
      .legal-md-p:last-child { margin-bottom: 0; }
      .legal-md-ul, .legal-md-ol {
        margin: 6px 0 10px;
        padding-left: 1.35em;
      }
      .legal-md-ul { list-style-type: disc; }
      .legal-md-ol { list-style-type: decimal; }
      .legal-md-li {
        margin: 5px 0;
        padding-left: 2px;
      }
      .legal-md-li::marker {
        color: var(--lmd-marker);
        font-weight: 600;
      }

      /* ---------- Divider, Callout Quote, Code & Tables ---------- */
      .legal-md-hr {
        border: 0;
        height: 1px;
        background: var(--lmd-divider);
        margin: 12px 0;
      }
      .legal-md-quote {
        border-left: 3px solid var(--lmd-quote-border);
        padding: 8px 12px;
        margin: 9px 0;
        font-style: italic;
        background: var(--lmd-quote-bg);
        border-radius: 0 9px 9px 0;
        color: var(--lmd-ink);
      }
      .legal-md-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 0.88em;
        padding: 1px 5px;
        border-radius: 5px;
        background: var(--lmd-code-bg);
        color: var(--lmd-code-ink);
      }
      .legal-md-pre {
        margin: 9px 0;
        padding: 10px 12px;
        border-radius: 9px;
        border: 1px solid var(--lmd-pre-border);
        background: var(--lmd-pre-bg);
        overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 0.86em;
        line-height: 1.55;
        white-space: pre;
      }
      .legal-md-table-wrap {
        overflow-x: auto;
        margin: 10px 0;
        border-radius: 10px;
        border: 1px solid var(--lmd-table-border);
        background: var(--lmd-table-bg);
      }
      .legal-md-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.9em;
        line-height: 1.48;
        text-align: left;
      }
      .legal-md-table th, .legal-md-table td {
        padding: 8px 10px;
        border-bottom: 1px solid var(--lmd-table-border);
        border-right: 1px solid var(--lmd-table-border);
        vertical-align: top;
      }
      .legal-md-table th:last-child, .legal-md-table td:last-child { border-right: 0; }
      .legal-md-table tr:last-child td { border-bottom: 0; }
      .legal-md-table th {
        font-weight: 650;
        color: var(--lmd-ink-strong);
        background: var(--lmd-table-head);
      }
      .legal-md-table tbody tr:hover td { background: var(--lmd-table-hover); }

      /* ---------- Clickable inline citation badge [S1], [1] ---------- */
      .legal-md .legal-cite-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5em;
        height: 1.5em;
        padding: 0 0.42em;
        margin: 0 2px;
        border-radius: 5px;
        border: 1px solid var(--lmd-cite-border);
        background: var(--lmd-cite-bg);
        color: var(--lmd-cite-ink);
        font-family: inherit;
        font-size: 0.72em;
        font-weight: 700;
        line-height: 1;
        letter-spacing: 0.01em;
        white-space: nowrap;
        word-break: keep-all;
        overflow-wrap: normal;
        vertical-align: 0.12em;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease, transform 0.14s ease;
      }
      .legal-md .legal-cite-btn:hover {
        background: var(--lmd-cite-hover-bg);
        color: var(--lmd-cite-hover-ink);
        border-color: var(--lmd-cite-hover-bg);
        transform: translateY(-1px);
      }
      .legal-md .legal-cite-btn:focus-visible {
        outline: 2px solid var(--lmd-heading-accent);
        outline-offset: 2px;
      }

      /* ---------- Structured Footer Citation Shelf ---------- */
      .legal-sources-bar {
        margin-top: 13px;
        padding: 10px;
        border-radius: 12px;
        border: 1px solid var(--lmd-sources-border);
        background: var(--lmd-sources-surface);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .legal-sources-header {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 0 2px 2px;
      }
      .legal-sources-icon {
        width: 1em;
        height: 1em;
        flex: 0 0 auto;
        color: var(--lmd-heading-accent);
        opacity: 0.9;
      }
      .legal-sources-label {
        font-size: 0.78em;
        font-weight: 700;
        letter-spacing: 0.02em;
        text-transform: uppercase;
        color: var(--lmd-muted);
        line-height: 1.25;
      }
      .legal-sources-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.6em;
        height: 1.45em;
        padding: 0 0.45em;
        border-radius: 999px;
        background: var(--lmd-count-bg);
        color: var(--lmd-count-ink);
        font-size: 0.72em;
        font-weight: 700;
        line-height: 1;
        white-space: nowrap;
      }
      .legal-sources-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .legal-md .legal-source-chip {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        width: 100%;
        padding: 8px 10px;
        border-radius: 9px;
        border: 1px solid var(--lmd-source-border);
        background: var(--lmd-source-bg);
        color: inherit;
        font-family: inherit;
        font-size: inherit;
        line-height: 1.4;
        text-align: left;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
      }
      .legal-md .legal-source-chip:hover {
        background: var(--lmd-source-hover-bg);
        border-color: var(--lmd-source-hover-border);
        box-shadow: var(--lmd-source-shadow);
        transform: translateY(-1px);
      }
      .legal-md .legal-source-chip:focus-visible {
        outline: 2px solid var(--lmd-heading-accent);
        outline-offset: 2px;
      }
      .legal-source-chip-key {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.85em;
        height: 1.7em;
        padding: 0 0.42em;
        margin-top: 1px;
        border-radius: 6px;
        border: 1px solid var(--lmd-source-badge-border);
        background: var(--lmd-source-badge-bg);
        color: var(--lmd-source-badge-ink);
        font-size: 0.76em;
        font-weight: 700;
        line-height: 1;
        white-space: nowrap;
        word-break: keep-all;
        overflow-wrap: normal;
        transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      }
      .legal-source-chip:hover .legal-source-chip-key {
        background: var(--lmd-source-badge-hover-bg);
        color: var(--lmd-source-badge-hover-ink);
        border-color: var(--lmd-source-badge-hover-bg);
      }
      .legal-source-chip-body {
        min-width: 0;
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .legal-source-chip-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
      }
      .legal-source-chip-loc {
        font-size: 0.78em;
        font-weight: 700;
        line-height: 1.3;
        color: var(--lmd-source-loc);
      }
      .legal-source-chip-status {
        display: inline-flex;
        align-items: center;
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 0.68em;
        font-weight: 650;
        line-height: 1.3;
        white-space: nowrap;
      }
      .legal-source-chip-status.is-repealed {
        background: rgba(185, 28, 28, 0.14);
        color: #B91C1C;
      }
      .legal-source-chip-status.is-historical {
        background: rgba(180, 83, 9, 0.14);
        color: #B45309;
      }
      .legal-source-chip-status.is-future {
        background: rgba(29, 78, 216, 0.12);
        color: #1D4ED8;
      }
      .bubble-bot .legal-source-chip-status.is-repealed {
        background: rgba(248, 113, 113, 0.2);
        color: #FCA5A5;
      }
      .bubble-bot .legal-source-chip-status.is-historical {
        background: rgba(251, 191, 36, 0.2);
        color: #FCD34D;
      }
      .bubble-bot .legal-source-chip-status.is-future {
        background: rgba(147, 197, 253, 0.2);
        color: #93C5FD;
      }
      .legal-source-chip-title {
        font-size: 0.84em;
        font-weight: 500;
        line-height: 1.42;
        color: var(--lmd-source-title);
        overflow-wrap: break-word;
        word-break: normal;
      }
      .legal-source-chip-body.is-title-only .legal-source-chip-title {
        font-weight: 600;
        padding-top: 1px;
      }
      .legal-source-chip-arrow {
        flex: 0 0 auto;
        align-self: center;
        width: 1.05em;
        height: 1.05em;
        color: var(--lmd-source-arrow);
        transition: transform 0.15s ease, color 0.15s ease;
      }
      .legal-source-chip:hover .legal-source-chip-arrow {
        color: var(--lmd-heading-accent);
        transform: translateX(2px);
      }

      /* ---------- Modal viewer for legal source text ---------- */
      @keyframes legal-modal-in {
        from { opacity: 0; transform: translateY(10px) scale(0.975); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .legal-source-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(16, 7, 7, 0.68);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .legal-source-modal {
        width: min(680px, 100%);
        max-height: min(84vh, 740px);
        display: flex;
        flex-direction: column;
        background: #1B0C0E;
        color: #F7EFEA;
        border: 1px solid rgba(242, 181, 68, 0.34);
        border-top: 3px solid #F2B544;
        border-radius: 16px;
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.58);
        overflow: hidden;
        font-family: inherit;
        animation: legal-modal-in 0.18s ease-out both;
      }
      .legal-source-modal.is-light {
        background: #FFFDFA;
        color: #2F1D19;
        border: 1px solid #E5D4CC;
        border-top: 3px solid #A63628;
        box-shadow: 0 28px 70px rgba(68, 22, 16, 0.28);
      }
      .legal-source-modal-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        padding: 18px 20px 15px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.03);
      }
      .legal-source-modal.is-light .legal-source-modal-header {
        border-bottom-color: #ECE0D9;
        background: #FAF4F0;
      }
      .legal-source-modal-badge {
        display: inline-flex;
        align-items: center;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.02em;
        padding: 3px 9px;
        border-radius: 6px;
        background: rgba(242, 181, 68, 0.18);
        color: #F5C45E;
        border: 1px solid rgba(242, 181, 68, 0.4);
        margin-bottom: 8px;
      }
      .legal-source-modal.is-light .legal-source-modal-badge {
        background: #FDF2E1;
        color: #9A520C;
        border-color: rgba(201, 146, 44, 0.42);
      }
      .legal-source-modal-title {
        font-size: 16.5px;
        font-weight: 700;
        line-height: 1.38;
        margin: 0;
        color: #FFFFFF;
      }
      .legal-source-modal.is-light .legal-source-modal-title {
        color: #1E100D;
      }
      .legal-source-modal-meta {
        font-size: 13px;
        line-height: 1.45;
        color: #F2C97D;
        font-weight: 600;
        margin-top: 5px;
      }
      .legal-source-modal.is-light .legal-source-modal-meta {
        color: #962E22;
      }
      .legal-source-modal-version {
        font-size: 12px;
        font-weight: 500;
        color: #CDBAB4;
        margin-top: 3px;
      }
      .legal-source-modal.is-light .legal-source-modal-version {
        color: #7C5E56;
      }
      .legal-source-modal-close {
        background: rgba(255, 255, 255, 0.08);
        color: #FFFFFF;
        border: 1px solid rgba(255, 255, 255, 0.1);
        width: 34px;
        height: 34px;
        border-radius: 9px;
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .legal-source-modal-close:hover { background: rgba(255, 255, 255, 0.18); }
      .legal-source-modal-close:focus { outline: none; }
      .legal-source-modal-close:focus-visible {
        outline: 2px solid #F2B544;
        outline-offset: 2px;
      }
      .legal-source-modal.is-light .legal-source-modal-close {
        background: #FFFFFF;
        color: #7C5E56;
        border-color: #E5D4CC;
      }
      .legal-source-modal.is-light .legal-source-modal-close:hover {
        background: #F4E6DF;
        color: #8E251B;
      }
      .legal-source-modal.is-light .legal-source-modal-close:focus-visible {
        outline-color: #A63628;
      }
      .legal-source-modal-body {
        padding: 18px 20px 22px;
        overflow-y: auto;
        font-size: 14.5px;
        line-height: 1.76;
        white-space: pre-wrap;
        color: #F3E9E6;
        scrollbar-width: thin;
      }
      .legal-source-modal.is-light .legal-source-modal-body {
        color: #2F1D19;
      }
      .legal-source-modal-excerpt-note {
        font-size: 12px;
        font-weight: 600;
        color: #F2B544;
        padding: 7px 10px;
        border-radius: 8px;
        background: rgba(242, 181, 68, 0.1);
        border: 1px solid rgba(242, 181, 68, 0.24);
        margin-bottom: 12px;
        white-space: normal;
      }
      .legal-source-modal.is-light .legal-source-modal-excerpt-note {
        color: #9A520C;
        background: #FDF6E9;
        border-color: rgba(201, 146, 44, 0.34);
      }
      .legal-source-modal-full {
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px dashed rgba(255, 255, 255, 0.16);
        white-space: normal;
      }
      .legal-source-modal.is-light .legal-source-modal-full {
        border-top-color: #E3D2CA;
      }
      .legal-source-modal-full summary {
        cursor: pointer;
        font-size: 13px;
        font-weight: 650;
        color: #F2B544;
        margin-bottom: 8px;
      }
      .legal-source-modal.is-light .legal-source-modal-full summary {
        color: #962E22;
      }
      .legal-source-modal-full-text {
        white-space: pre-wrap;
        font-size: 13.5px;
        color: #E4D5D0;
      }
      .legal-source-modal.is-light .legal-source-modal-full-text {
        color: #4A312C;
      }
      .legal-source-modal-empty { font-style: italic; opacity: 0.75; }

      @media (prefers-reduced-motion: reduce) {
        .legal-cite-btn,
        .legal-source-chip,
        .legal-source-chip-key,
        .legal-source-chip-arrow,
        .legal-source-modal {
          animation: none !important;
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  const VALIDITY_STATE_LABELS = {
    effective: 'Đang có hiệu lực',
    historical: 'Bản lịch sử có hiệu lực tại ngày tra cứu',
    scheduled_future: 'Dự kiến có hiệu lực trong tương lai',
    repealed: 'Đã bị bãi bỏ',
    unverified: 'Chưa xác minh hiệu lực',
    temporal_index_pending: 'Đang đồng bộ chỉ mục hiệu lực',
  };

  const VALIDITY_BADGE_MAP = {
    repealed: { text: 'Đã bãi bỏ', cls: 'is-repealed' },
    historical: { text: 'Bản lịch sử', cls: 'is-historical' },
    scheduled_future: { text: 'Sắp có hiệu lực', cls: 'is-future' },
  };

  function formatPhuLuc(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    return /^phụ\s+lục\b/i.test(clean) ? clean : `Phụ lục ${clean}`;
  }

  function formatSourceLocation(src) {
    const sec = src?.section_info || {};
    const parts = [];
    if (sec.diem) parts.push(`Điểm ${sec.diem}`);
    if (sec.khoan) parts.push(`Khoản ${sec.khoan}`);
    if (sec.dieu) parts.push(`Điều ${sec.dieu}`);
    if (sec.muc) parts.push(`Mục ${sec.muc}`);
    if (sec.chuong) parts.push(`Chương ${sec.chuong}`);
    const phuLuc = formatPhuLuc(sec.phu_luc);
    if (phuLuc) parts.push(phuLuc);
    return parts.join(' • ');
  }

  function formatSourceChipLocation(src) {
    const sec = src?.section_info || {};
    const main = [];
    if (sec.diem) main.push(`Điểm ${sec.diem}`);
    if (sec.khoan) main.push(`Khoản ${sec.khoan}`);
    if (sec.dieu) main.push(`Điều ${sec.dieu}`);
    const phuLuc = formatPhuLuc(sec.phu_luc);
    const joined = main.join(', ');
    if (joined && phuLuc) return `${joined} • ${phuLuc}`;
    if (joined) return joined;
    if (phuLuc) return phuLuc;
    if (sec.muc) return `Mục ${sec.muc}`;
    if (sec.chuong) return `Chương ${sec.chuong}`;
    return '';
  }

  function formatSourceShortLabel(src) {
    const sec = src?.section_info || {};
    const doc = src?.document || {};
    const loc = [];
    if (sec.khoan) loc.push(`K.${sec.khoan}`);
    if (sec.dieu) loc.push(`Đ.${sec.dieu}`);
    const phuLuc = formatPhuLuc(sec.phu_luc);
    if (phuLuc && !loc.length) loc.push(phuLuc);
    const title = doc.title || 'Văn bản pháp luật';
    return loc.length ? `${loc.join(' ')} — ${title}` : title;
  }

  function formatProvisionValidity(validity, resolvedAsOf) {
    if (!validity) return '';
    if (typeof validity === 'object') {
      const state = String(validity.state || '').trim();
      const label = VALIDITY_STATE_LABELS[state] || state;
      const parts = label ? [label] : [];
      const vFrom = validity.valid_from;
      const vTo = validity.valid_to;
      if (state === 'repealed' && vFrom) parts.push(`từ ${vFrom}`);
      else if (vFrom && vTo) parts.push(`từ ${vFrom} đến trước ${vTo}`);
      else if (vFrom) parts.push(`từ ${vFrom}`);
      else if (vTo) parts.push(`đến trước ${vTo}`);
      if (resolvedAsOf && ['historical', 'scheduled_future', 'repealed'].includes(state)) {
        parts.push(`(tra cứu ngày ${resolvedAsOf})`);
      }
      const note = String(validity.note || '').trim();
      if (note) parts.push(`— ${note}`);
      return parts.join(' ').trim();
    }
    const raw = String(validity).trim();
    return raw && raw.toLowerCase() !== 'chưa xác định' ? raw : '';
  }

  function formatSourceVersionMeta(src) {
    const parts = [];
    if (src?.document_version) parts.push(`Phiên bản: ${src.document_version}`);
    else if (src?.revision_id) parts.push(`Bản lưu: ${String(src.revision_id).slice(0, 8)}`);
    const eff = src?.effective_date || src?.document?.effective_date;
    if (eff) parts.push(`Hiệu lực từ: ${eff}`);
    if (src?.resolved_as_of) parts.push(`Mốc tra cứu: ${src.resolved_as_of}`);
    const validityLine = formatProvisionValidity(src?.provision_validity, src?.resolved_as_of);
    if (validityLine) parts.push(validityLine);
    return parts.join(' • ');
  }

  function renderSourceSnapshotBody(src) {
    // P1-11 (Golden Test #3): Prefer the exact prompt_excerpt the model read when budget-trimmed.
    if (src?.prompt_excerpt && String(src.prompt_excerpt).trim()) {
      return String(src.prompt_excerpt).trim();
    }
    if (src?.content && String(src.content).trim()) {
      return String(src.content).trim();
    }
    if (Array.isArray(src?.context_segments) && src.context_segments.length) {
      return src.context_segments
        .map((seg) => {
          const txt = String(seg?.text || '').trim();
          if (!txt) return '';
          return seg?.role === 'locator' ? `[${txt}]` : txt;
        })
        .filter(Boolean)
        .join('\n')
        .trim();
    }
    return '';
  }

  function openSourceModal(key, src, options = null) {
    injectStyles();
    const existing = document.querySelector('.legal-source-modal-backdrop');
    if (existing) existing.remove();

    const doc = src?.document || {};
    const docTitle = doc.title || 'Văn bản pháp luật';
    const rawDocNum = doc.doc_number ? String(doc.doc_number).trim() : '';
    const docNum = rawDocNum && !docTitle.toLowerCase().includes(rawDocNum.toLowerCase())
      ? ` (${rawDocNum})`
      : '';
    const location = formatSourceLocation(src);
    const versionMeta = formatSourceVersionMeta(src);

    const backdrop = document.createElement('div');
    backdrop.className = 'legal-source-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const modal = document.createElement('div');
    modal.className = options?.theme === 'light' ? 'legal-source-modal is-light' : 'legal-source-modal';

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
    if (versionMeta) {
      const vMeta = document.createElement('div');
      vMeta.className = 'legal-source-modal-meta legal-source-modal-version';
      vMeta.textContent = versionMeta;
      titleWrap.append(vMeta);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'legal-source-modal-close';
    closeBtn.setAttribute('aria-label', 'Đóng');
    closeBtn.textContent = '×';

    header.append(titleWrap, closeBtn);

    const body = document.createElement('div');
    body.className = 'legal-source-modal-body';
    const snapshotText = renderSourceSnapshotBody(src);
    const fullContent = src?.content ? String(src.content).trim() : '';
    const hasTrimmedExcerpt = Boolean(
      src?.prompt_excerpt && String(src.prompt_excerpt).trim() && fullContent && fullContent !== snapshotText
    );
    if (snapshotText) {
      if (hasTrimmedExcerpt) {
        const note = document.createElement('div');
        note.className = 'legal-source-modal-excerpt-note';
        note.textContent = 'Đoạn trích chính xác mô hình đã đọc khi trả lời (đã rút gọn theo ngân sách ngữ cảnh):';
        const excerptEl = document.createElement('div');
        excerptEl.textContent = snapshotText;
        const details = document.createElement('details');
        details.className = 'legal-source-modal-full';
        const summary = document.createElement('summary');
        summary.textContent = 'Xem toàn văn đoạn căn cứ đầy đủ';
        const fullEl = document.createElement('div');
        fullEl.className = 'legal-source-modal-full-text';
        fullEl.textContent = fullContent;
        details.append(summary, fullEl);
        body.append(note, excerptEl, details);
      } else {
        body.textContent = snapshotText;
      }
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
  function appendInline(parent, rawText, sources, modalOptions) {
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
        appendInline(strong, tok.slice(2, -2), sources, modalOptions);
        parent.append(strong);
      } else if (tok.startsWith('*') && tok.endsWith('*')) {
        const em = document.createElement('em');
        appendInline(em, tok.slice(1, -1), sources, modalOptions);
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
          btn.setAttribute('aria-label', `Xem căn cứ [${key}]: ${formatSourceShortLabel(src)}`);
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openSourceModal(key, src, modalOptions);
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

  function isLightBubble(bubble) {
    if (!bubble) return false;
    if (typeof bubble.classList?.contains === 'function' && bubble.classList.contains('admin-ai-bubble')) {
      return true;
    }
    return Boolean(typeof bubble.closest === 'function' && bubble.closest('.admin-ai-bubble'));
  }

  function renderLegalAnswer(bubble, text, sources = null) {
    injectStyles();
    bubble.textContent = '';
    bubble.classList.add('legal-md');

    const modalOptions = isLightBubble(bubble) ? { theme: 'light' } : null;
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code block ```
      if (trimmed.startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length && lines[i].trim().startsWith('```')) i++;
        const pre = document.createElement('pre');
        pre.className = 'legal-md-pre';
        const code = document.createElement('code');
        code.textContent = codeLines.join('\n');
        pre.append(code);
        bubble.append(pre);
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

      // Headings #, ##, ###, ####, #####, ######
      const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const el = document.createElement(level <= 2 ? 'h3' : 'h4');
        el.className = level <= 2 ? 'legal-md-h2' : (level === 3 ? 'legal-md-h3' : 'legal-md-h4');
        appendInline(el, hMatch[2].trim(), sources, modalOptions);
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
          appendInline(th, cell, sources, modalOptions);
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
            appendInline(td, cell, sources, modalOptions);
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
        appendInline(bq, quoteLines.join(' '), sources, modalOptions);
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
          appendInline(li, lines[i].replace(/^\s*[-*•]\s+/, ''), sources, modalOptions);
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
          appendInline(li, lines[i].replace(/^\s*\d+\.\s+/, ''), sources, modalOptions);
          ol.append(li);
          i++;
        }
        bubble.append(ol);
        continue;
      }

      // Regular paragraph
      const p = document.createElement('p');
      p.className = 'legal-md-p';
      appendInline(p, trimmed, sources, modalOptions);
      bubble.append(p);
      i++;
    }

    // Structured interactive legal citations shelf at the bottom if sources exist
    const entries = sources && typeof sources === 'object' ? Object.entries(sources) : [];
    if (entries.length > 0) {
      const bar = document.createElement('div');
      bar.className = 'legal-sources-bar';

      const headerRow = document.createElement('div');
      headerRow.className = 'legal-sources-header';
      const bookIcon = makeSvgIcon(
        ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
        'legal-sources-icon'
      );
      if (bookIcon) headerRow.append(bookIcon);
      const label = document.createElement('span');
      label.className = 'legal-sources-label';
      label.textContent = 'Căn cứ trích dẫn';
      const count = document.createElement('span');
      count.className = 'legal-sources-count';
      count.textContent = String(entries.length);
      headerRow.append(label, count);
      bar.append(headerRow);

      const list = document.createElement('div');
      list.className = 'legal-sources-list';

      entries.forEach(([key, src]) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'legal-source-chip';
        chip.title = `Xem trích đoạn nguyên văn: ${formatSourceShortLabel(src)}`;

        const kSpan = document.createElement('span');
        kSpan.className = 'legal-source-chip-key';
        kSpan.textContent = key;

        const bodyWrap = document.createElement('span');
        bodyWrap.className = 'legal-source-chip-body';

        const locText = formatSourceChipLocation(src);
        const validityState = typeof src?.provision_validity === 'object'
          ? String(src.provision_validity?.state || '').trim()
          : '';
        const validityBadge = VALIDITY_BADGE_MAP[validityState] || null;

        if (locText || validityBadge) {
          const metaRow = document.createElement('span');
          metaRow.className = 'legal-source-chip-meta';
          if (locText) {
            const locSpan = document.createElement('span');
            locSpan.className = 'legal-source-chip-loc';
            locSpan.textContent = locText;
            metaRow.append(locSpan);
          }
          if (validityBadge) {
            const stSpan = document.createElement('span');
            stSpan.className = `legal-source-chip-status ${validityBadge.cls}`;
            stSpan.textContent = validityBadge.text;
            metaRow.append(stSpan);
          }
          bodyWrap.append(metaRow);
        } else {
          bodyWrap.classList.add('is-title-only');
        }

        const titleSpan = document.createElement('span');
        titleSpan.className = 'legal-source-chip-title';
        titleSpan.textContent = src?.document?.title || 'Văn bản pháp luật';
        bodyWrap.append(titleSpan);

        chip.append(kSpan, bodyWrap);

        const chevron = makeSvgIcon(['M9 6l6 6-6 6'], 'legal-source-chip-arrow');
        if (chevron) chip.append(chevron);

        chip.addEventListener('click', () => openSourceModal(key, src, modalOptions));
        list.append(chip);
      });

      bar.append(list);
      bubble.append(bar);
    }
  }

  global.LegalChatUI = {
    renderLegalAnswer,
    openSourceModal,
    formatSourceLocation,
    formatSourceShortLabel,
    formatSourceVersionMeta,
    renderSourceSnapshotBody,
  };
})(typeof window !== 'undefined' ? window : globalThis);
