// Bell: small DOM helpers shared by the views.

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsa(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

export function subjectChip(subject, fallback = 'Other') {
  const name = subject ? subject.name : fallback;
  const color = subject ? subject.color : '#64748b';
  return `<span class="chip" style="--c:${esc(color)}">${esc(name)}</span>`;
}

export function emptyState(iconSvg, title, text) {
  return `<div class="empty"><div class="empty-icon">${iconSvg}</div><p class="empty-title">${esc(title)}</p><p class="empty-text">${esc(text)}</p></div>`;
}

export function optionList(items, selected) {
  return items.map((item) => `<option value="${esc(item.value)}"${String(item.value) === String(selected) ? ' selected' : ''}>${esc(item.label)}</option>`).join('');
}
