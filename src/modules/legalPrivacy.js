/**
 * APEX GYM — Rechtliches, DSGVO-Datenschutz, Cache-Leerung & Datenlöschung
 * Lazy-loaded Modul (0 Bytes im Haupt-Bundle).
 */
import { clearOpenFoodFactsCache, getOffCacheStats } from '../utils/openFoodFacts.js';
import { closeModal, openModal } from './modals.js';

let toastFn = () => {};
let exportBackupFn = null;
let currentLegalTab = 'impressum';

export function configureLegalPrivacy({ showToast, exportBackup }) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof exportBackup === 'function') exportBackupFn = exportBackup;
}

function renderLegalContent() {
  const box = document.getElementById('legal-modal-content');
  const impBtn = document.getElementById('legal-tab-impressum');
  const priBtn = document.getElementById('legal-tab-privacy');
  if (impBtn) {
    impBtn.className = currentLegalTab === 'impressum'
      ? 'py-1.5 rounded-full accent-bg text-[11px] font-black transition'
      : 'py-1.5 rounded-full text-muted text-[11px] font-bold transition';
  }
  if (priBtn) {
    priBtn.className = currentLegalTab === 'privacy'
      ? 'py-1.5 rounded-full accent-bg text-[11px] font-black transition'
      : 'py-1.5 rounded-full text-muted text-[11px] font-bold transition';
  }
  if (!box) return;

  const offStats = getOffCacheStats();

  if (currentLegalTab === 'impressum') {
    box.innerHTML = `
      <div class="space-y-3 text-[11px] leading-relaxed">
        <div class="surface-soft p-3.5 rounded-2xl space-y-1">
          <div class="text-[10px] font-bold uppercase tracking-wider accent-text">Angaben gemäß § 5 DDG & § 18 Abs. 2 MStV</div>
          <p><b>APEX LIFE Web-App (Progressive Web App)</b></p>
          <p class="text-muted">Betreiber: [Vor- und Nachname / Unternehmensname]<br>Anschrift: [Straße & Hausnummer, PLZ Ort, Deutschland]<br>E-Mail: [kontakt@deine-domain.de]</p>
          <p class="text-[10px] text-amber-400/90 mt-1">Hinweis: Bitte vor einer kommerziellen Veröffentlichung die Platzhalter in den Betreiberangaben durch die realen Kontaktdaten ersetzen.</p>
        </div>
        <div class="surface-soft p-3.5 rounded-2xl space-y-1">
          <div class="font-extrabold">⚕️ Medizinischer Haftungsausschluss</div>
          <p class="text-muted">APEX LIFE dient der allgemeinen Trainings-, Ernährungs-, Lebenszeit- und Regenerations-Dokumentation und ersetzt keine ärztliche, physiotherapeutische oder ernährungsmedizinische Beratung. Alle KI- und Mikronährstoff-Hinweise sind unverbindliche Empfehlungen.</p>
        </div>
        <div class="surface-soft p-3.5 rounded-2xl space-y-1">
          <div class="font-extrabold">🧩 Lizenzen & Open-Source-Nachweise</div>
          <ul class="list-disc pl-4 text-muted space-y-0.5">
            <li>3D-Anatomie: <b>BodyParts3D</b> (Database Center for Life Science, <code>CC BY-SA 2.1 JP</code>)</li>
            <li>Lebensmitteldaten (Online): <b>OpenFoodFacts</b> (<code>ODbL 1.0</code>)</li>
            <li>3D-Rendering: <b>Three.js</b> (<code>MIT License</code>)</li>
            <li>Icons: <b>Lucide Icons</b> (<code>ISC License</code>)</li>
          </ul>
        </div>
      </div>`;
    return;
  }

  box.innerHTML = `
    <div class="space-y-3 text-[11px] leading-relaxed">
      <div class="surface-soft p-3.5 rounded-2xl space-y-1">
        <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-400">100 % Local-First • Keine Tracking-Cookies</div>
        <p><b>DSGVO-Datenschutzerklärung (Art. 13/14 DSGVO)</b></p>
        <p class="text-muted">Deine Workouts, PRs, Ernährungstagebücher, Körpermaße, Fotos (Form-Check) und Einstellungen werden grundsätzlich <b>ausschließlich lokal auf deinem Gerät</b> (<code>localStorage</code> & <code>IndexedDB</code>) gespeichert. Es werden keine Werbe-Tracker, Google Analytics oder Tracking-Cookies eingesetzt.</p>
      </div>
      <div class="surface-soft p-3.5 rounded-2xl space-y-1">
        <div class="font-extrabold">🔌 Optionale externe Dienste (nur bei aktiver Nutzung)</div>
        <ul class="list-disc pl-4 text-muted space-y-1">
          <li><b>OpenFoodFacts</b> (Suche/Barcode): Übermittelt nur den Suchbegriff bzw. die EAN. Aktueller Offline-Cache: ${offStats.cachedProducts} Produkte.</li>
          <li><b>Kamera Form-Coach & Foto-Scanner:</b> Kamera-Frames verbleiben lokal auf dem Gerät (kein Video-Upload).</li>
          <li><b>Spotify / Apple Music:</b> Direktverbindung nur nach ausdrücklicher Aktivierung; Tokens bleiben lokal im Browser und werden nie in Backups exportiert.</li>
          <li><b>Supabase Cloud-Sync / WebRTC Live-Room:</b> Nur aktiv, wenn du dich selbst verbindest bzw. einen Raum-Code öffnest.</li>
          <li><b>Web Bluetooth Pulsgurt:</b> Direkte BLE-Verbindung zwischen Browser und Sensor, keine Server-Übertragung.</li>
        </ul>
      </div>
      <div class="surface-soft p-3.5 rounded-2xl space-y-2">
        <div class="font-extrabold">🛡️ Deine Rechte (Art. 15–21 DSGVO)</div>
        <p class="text-muted">Du hast jederzeit das Recht auf Auskunft/Export (Art. 20 DSGVO) sowie auf sofortige, vollständige Löschung deiner lokal gespeicherten Daten (Art. 17 DSGVO).</p>
        <div class="grid grid-cols-1 gap-1.5 pt-1">
          <button type="button" onclick="clearAppCacheOnly()" class="w-full py-2 rounded-full surface-card border text-[11px] font-extrabold">🧹 App-Cache leeren (Daten behalten)</button>
          <button type="button" onclick="exportBackupAndShow()" class="w-full py-2 rounded-full surface-card border text-[11px] font-extrabold accent-text">📤 Daten-Export (JSON Backup)</button>
          <button type="button" onclick="deleteAllUserDataGdpr()" class="w-full py-2 rounded-full bg-rose-600 text-white text-[11px] font-black">🗑️ Alle meine Daten unwiderruflich löschen</button>
        </div>
      </div>
    </div>`;
}

export function openLegalModal(tab = 'impressum') {
  currentLegalTab = tab === 'privacy' ? 'privacy' : 'impressum';
  renderLegalContent();
  openModal('legal-modal');
}

export function switchLegalTab(tab = 'impressum') {
  currentLegalTab = tab === 'privacy' ? 'privacy' : 'impressum';
  renderLegalContent();
}

export function exportBackupAndShow() {
  if (typeof exportBackupFn === 'function') {
    exportBackupFn();
    return;
  }
  toastFn('Backup-Export im Tab Einstellungen → Allgemein verfügbar.');
}

/**
 * Leert ausschließlich Service-Worker-Caches und den OpenFoodFacts-Produkt-Cache.
 * Sämtliche Workouts, Ernährungstagebücher, PRs & Einstellungen bleiben unberührt!
 */
export async function clearAppCacheOnly() {
  let clearedCaches = 0;
  try {
    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      clearedCaches = keys.length;
    }
  } catch {}
  try {
    clearOpenFoodFactsCache();
  } catch {}
  try {
    if (currentLegalTab === 'privacy' && document.getElementById('legal-modal') && !document.getElementById('legal-modal').classList.contains('hidden')) {
      renderLegalContent();
    }
  } catch {}
  toastFn(`🧹 App-Cache geleert (${clearedCaches} Cache${clearedCaches === 1 ? '' : 's'} + OFF-Cache) — deine Trainingsdaten bleiben erhalten!`);
  return { clearedCaches };
}

/**
 * DSGVO-Voll-Löschung (Art. 17): Entfernt localStorage, sessionStorage,
 * alle IndexedDB-Datenbanken sowie Service-Worker-Caches und lädt die App sauber neu.
 */
export async function deleteAllUserDataGdpr({ skipConfirm = false } = {}) {
  if (!skipConfirm && typeof window !== 'undefined' && typeof window.confirm === 'function') {
    const ok1 = window.confirm('⚠️ DSGVO-Datenlöschung: Möchtest du wirklich ALLE gespeicherten Workouts, PRs, Ernährungstagebücher, Fotos und Einstellungen dauerhaft löschen?');
    if (!ok1) return false;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) toRemove.push(k);
      }
      toRemove.forEach((k) => {
        try { localStorage.removeItem(k); } catch {}
      });
    }
  } catch {}
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.clear();
  } catch {}
  try {
    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {}
  try {
    if (typeof indexedDB !== 'undefined') {
      const dbsToDelete = new Set(['apex-gym-vault', 'apex-gym-formcheck', 'apex-gym-media', 'apex_gym_vault']);
      if (typeof indexedDB.databases === 'function') {
        const listed = await indexedDB.databases();
        listed.forEach((d) => { if (d?.name) dbsToDelete.add(d.name); });
      }
      await Promise.all([...dbsToDelete].map((name) => new Promise((resolve) => {
        try {
          const req = indexedDB.deleteDatabase(name);
          req.onsuccess = () => resolve(true);
          req.onerror = () => resolve(false);
          req.onblocked = () => resolve(false);
        } catch {
          resolve(false);
        }
      })));
    }
  } catch {}
  closeModal('legal-modal');
  toastFn('🗑️ Alle Daten wurden DSGVO-konform gelöscht. Lade neu...');
  if (typeof window !== 'undefined' && !skipConfirm) {
    setTimeout(() => { try { window.location.reload(); } catch {} }, 600);
  }
  return true;
}
