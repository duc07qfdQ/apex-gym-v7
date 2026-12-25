// Zentraler barrierefreier Modal-Manager (Esc, Backdrop-Klick, Fokus-Rückgabe)
const openStack = [];
let initialized = false;

export function initModals() {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openStack.length > 0) {
      e.preventDefault();
      closeTopModal();
    }
  });

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (target && target.dataset && target.dataset.modal !== undefined && !target.classList.contains('hidden')) {
      const id = target.id;
      if (id) closeModal(id);
    }
  });
}

export function openModal(id, onClose = null) {
  initModals();
  const el = document.getElementById(id);
  if (!el) return;
  const existingIdx = openStack.findIndex((m) => m.id === id);
  if (existingIdx !== -1) openStack.splice(existingIdx, 1);

  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  openStack.push({ id, onClose, prevFocus });
  el.classList.remove('hidden');

  // Fokus auf erstes Eingabefeld oder Schließen-Button legen
  setTimeout(() => {
    if (!el.classList.contains('hidden')) {
      const focusable = el.querySelector('input:not([type="hidden"]), select, textarea, button:not([disabled])');
      if (focusable instanceof HTMLElement) focusable.focus({ preventScroll: true });
    }
  }, 20);
}

export function closeModal(id, { skipCallback = false } = {}) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');

  const idx = openStack.findIndex((m) => m.id === id);
  if (idx !== -1) {
    const entry = openStack.splice(idx, 1)[0];
    if (!skipCallback && typeof entry.onClose === 'function') {
      try { entry.onClose(); } catch (e) {}
    }
    if (entry.prevFocus && typeof entry.prevFocus.focus === 'function') {
      try { entry.prevFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }
}

export function closeTopModal() {
  if (!openStack.length) return;
  const top = openStack[openStack.length - 1];
  closeModal(top.id);
}

export function isModalOpen(id) {
  const el = document.getElementById(id);
  return Boolean(el && !el.classList.contains('hidden'));
}
