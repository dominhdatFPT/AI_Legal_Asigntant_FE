import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../AI_Legal');

function createFakeDom() {
  const makeEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      id: '',
      textContent: '',
      children: [],
      attrs: {},
      classList: {
        items: new Set(),
        add(...names) { names.forEach((n) => this.items.add(n)); },
      },
      append(...nodes) { this.children.push(...nodes); },
      appendChild(node) { this.children.push(node); return node; },
      setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener() {},
      remove() {},
      focus() {},
    };
    return el;
  };
  const head = makeEl('head');
  const body = makeEl('body');
  const doc = {
    head,
    body,
    getElementById() { return null; },
    querySelector() { return null; },
    createElement: makeEl,
    createTextNode(text) { return { nodeType: 3, textContent: text }; },
    addEventListener() {},
    removeEventListener() {},
  };
  return { document: doc, head, body };
}

function loadLegalMarkdown() {
  const src = fs.readFileSync(path.join(root, 'public/legal-markdown.js'), 'utf8');
  const { document, body } = createFakeDom();
  const sandbox = { document, globalThis: {} };
  sandbox.window = sandbox;
  vm.runInNewContext(src, sandbox);
  return { ui: sandbox.LegalChatUI, body, src };
}

test('legal-markdown renders Phụ lục, version/validity metadata, and immutable snapshot body', () => {
  const { ui, body, src } = loadLegalMarkdown();
  assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML/);

  const snapshot = {
    chunk_id: 'chunk-1',
    document: { title: 'Luật Kinh doanh BĐS 2023', doc_number: '29/2023/QH15', effective_date: '2024-08-01' },
    section_info: { dieu: '23', khoan: '5', phu_luc: 'Phụ lục I' },
    document_version: 'rev:1',
    revision_id: '11111111-1111-4111-8111-111111111111',
    effective_date: '2024-08-01',
    resolved_as_of: '2025-06-01',
    provision_validity: { state: 'effective', valid_from: '2024-08-01', valid_to: null, verified: true },
    content: '[Chương III · Điều 23]\n5. Chủ đầu tư chỉ được thu đặt cọc tối đa 5%.\n6. Trừ trường hợp nhà ở xã hội.',
  };

  assert.equal(ui.formatSourceLocation(snapshot), 'Khoản 5 • Điều 23 • Phụ lục I');
  const vMeta = ui.formatSourceVersionMeta(snapshot);
  assert.match(vMeta, /Phiên bản: rev:1/);
  assert.match(vMeta, /Hiệu lực từ: 2024-08-01/);
  assert.match(vMeta, /Mốc tra cứu: 2025-06-01/);
  assert.match(vMeta, /Đang có hiệu lực/);

  // Fallback rendering directly from context_segments matches prompts.render_chunk_body verbatim.
  const segOnly = {
    context_segments: [
      { role: 'locator', text: 'Chương III · Điều 23' },
      { role: 'matched', text: '5. Đặt cọc tối đa 5%.' },
      { role: 'sibling', text: '6. Trừ trường hợp ngoại lệ.' },
    ],
  };
  assert.equal(
    ui.renderSourceSnapshotBody(segOnly),
    '[Chương III · Điều 23]\n5. Đặt cọc tối đa 5%.\n6. Trừ trường hợp ngoại lệ.',
  );

  // Opening modal appends immutable snapshot elements without fetching live DB.
  ui.openSourceModal('1', snapshot);
  const backdrop = body.children.at(-1);
  assert.equal(backdrop.className, 'legal-source-modal-backdrop');
  const modal = backdrop.children[0];
  const header = modal.children[0];
  const modalBody = modal.children[1];
  const titleWrap = header.children[0];
  const metaTexts = titleWrap.children.map((c) => c.textContent).join(' | ');
  assert.match(metaTexts, /Phụ lục I/);
  assert.match(metaTexts, /Phiên bản: rev:1/);
  assert.equal(modalBody.textContent, snapshot.content);
});

test('legal-markdown prioritizes prompt_excerpt for Golden Test #3 parity and reveals full content safely', () => {
  const { ui, body, src } = loadLegalMarkdown();
  assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML/);

  const clipped = {
    chunk_id: 'chunk-2',
    document: { title: 'Luật Đất đai 2024', doc_number: '31/2024/QH15' },
    section_info: { dieu: '45', khoan: '1' },
    content: 'Điều 45. Điều kiện thực hiện các quyền...\n1. Toàn văn rất dài gồm nhiều điều kiện chi tiết.',
    prompt_excerpt: 'Điều 45. Điều kiện thực hiện các quyền...\n1. Đoạn rút gọn mô hình thực sự đọc…',
  };

  assert.equal(ui.renderSourceSnapshotBody(clipped), clipped.prompt_excerpt);

  ui.openSourceModal('S2', clipped);
  const backdrop = body.children.at(-1);
  const modalBody = backdrop.children[0].children[1];
  assert.equal(modalBody.children.length, 3);
  assert.match(modalBody.children[0].textContent, /mô hình đã đọc/i);
  assert.equal(modalBody.children[1].textContent, clipped.prompt_excerpt);
  assert.equal(modalBody.children[2].tagName, 'DETAILS');
  assert.equal(modalBody.children[2].children[1].textContent, clipped.content);
});

test('legal-markdown renders structured citation cards, inline badges, and fenced code safely', () => {
  const { ui, src } = loadLegalMarkdown();
  assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML/);

  const bubble = {
    tagName: 'DIV',
    className: 'admin-ai-bubble',
    textContent: '',
    children: [],
    classList: {
      items: new Set(['admin-ai-bubble']),
      add(...names) { names.forEach((n) => this.items.add(n)); },
      contains(name) { return this.items.has(name); },
    },
    append(...nodes) { this.children.push(...nodes); },
  };

  const sources = {
    '1': {
      document: { title: 'Bộ luật Hình sự 2015 (sửa đổi 2017)', doc_number: '100/2015/QH13' },
      section_info: { dieu: '324' },
      provision_validity: { state: 'effective' },
      content: 'Điều 324...',
    },
    '2': {
      document: { title: 'Nghị định 339/2026/NĐ-CP xử phạt VPHC xây dựng và kinh doanh BĐS', doc_number: '339/2026/NĐ-CP' },
      section_info: { khoan: '2', dieu: '66' },
      provision_validity: { state: 'repealed' },
      content: 'Khoản 2 Điều 66...',
    },
  };

  ui.renderLegalAnswer(
    bubble,
    '## Kết luận\n\nÁp dụng chế tài [1] và [2].\n\n```\nMức tối thiểu = 2/3 * suất\n```',
    sources,
  );

  assert.ok(bubble.classList.contains('legal-md'));
  assert.equal(bubble.children[0].className, 'legal-md-h2');
  assert.equal(bubble.children[1].className, 'legal-md-p');
  const citeBtns = bubble.children[1].children.filter((n) => n.className === 'legal-cite-btn');
  assert.deepEqual(citeBtns.map((b) => b.textContent), ['1', '2']);
  assert.equal(bubble.children[2].className, 'legal-md-pre');

  const sourcesBar = bubble.children[3];
  assert.equal(sourcesBar.className, 'legal-sources-bar');
  const header = sourcesBar.children[0];
  assert.equal(header.className, 'legal-sources-header');
  assert.equal(header.children.at(-1).textContent, '2');

  const list = sourcesBar.children[1];
  assert.equal(list.className, 'legal-sources-list');
  assert.equal(list.children.length, 2);

  const chip2 = list.children[1];
  assert.equal(chip2.className, 'legal-source-chip');
  assert.equal(chip2.children[0].className, 'legal-source-chip-key');
  assert.equal(chip2.children[0].textContent, '2');
  const metaRow = chip2.children[1].children[0];
  assert.equal(metaRow.children[0].textContent, 'Khoản 2, Điều 66');
  assert.equal(metaRow.children[1].textContent, 'Đã bãi bỏ');
  assert.equal(chip2.children[1].children[1].textContent, 'Nghị định 339/2026/NĐ-CP xử phạt VPHC xây dựng và kinh doanh BĐS');
});
