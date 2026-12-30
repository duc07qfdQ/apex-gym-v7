import {
  getExportableBackupObject,
  integrations,
  onStatePersist,
  replaceStateFromRemote,
  saveIntegrations,
  state
} from '../state/store.js';

export const SUPABASE_SQL_SETUP = `-- APEX LIFE Cloud-Sync & Social Schema (in Supabase SQL Editor ausführen)
create table if not exists public.user_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.leaderboard_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  gym text default '',
  total_volume numeric not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.buddy_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  mode text not null default 'buddy',
  gym text default '',
  goal text default '',
  bio text default '',
  updated_at timestamptz not null default now()
);

alter table public.user_states enable row level security;
alter table public.leaderboard_profiles enable row level security;
alter table public.buddy_profiles enable row level security;

create policy "own state read" on public.user_states for select using (auth.uid() = user_id);
create policy "own state write" on public.user_states for insert with check (auth.uid() = user_id);
create policy "own state update" on public.user_states for update using (auth.uid() = user_id);

create policy "leaderboard read all" on public.leaderboard_profiles for select using (true);
create policy "own leaderboard insert" on public.leaderboard_profiles for insert with check (auth.uid() = user_id);
create policy "own leaderboard update" on public.leaderboard_profiles for update using (auth.uid() = user_id);

create policy "buddies read all" on public.buddy_profiles for select using (true);
create policy "own buddy insert" on public.buddy_profiles for insert with check (auth.uid() = user_id);
create policy "own buddy update" on public.buddy_profiles for update using (auth.uid() = user_id);`;

let supabaseClient = null;
let currentUser = null;
let syncTimer = null;
let toastFn = () => {};
let statusCb = () => {};

export function configureCloud({ showToast, onStatusChange }) {
  if (typeof showToast === 'function') toastFn = showToast;
  if (typeof onStatusChange === 'function') statusCb = onStatusChange;
  onStatePersist(() => scheduleAutoSync());
}

export function isCloudConfigured() {
  return Boolean(integrations.cloud?.url && integrations.cloud?.anonKey);
}

export function isConnected() {
  return Boolean(supabaseClient && currentUser);
}

export function getCloudUser() {
  return currentUser;
}

function updateStatus() {
  statusCb({
    configured: isCloudConfigured(),
    connected: isConnected(),
    email: currentUser?.email || '',
    lastSyncAt: integrations.cloud?.lastSyncAt || null
  });
}

export async function initCloud() {
  supabaseClient = null;
  currentUser = null;
  if (!isCloudConfigured()) {
    updateStatus();
    return false;
  }
  try {
    const { createClient } = await import('@supabase/supabase-js');
    supabaseClient = createClient(integrations.cloud.url.trim(), integrations.cloud.anonKey.trim(), {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    const { data } = await supabaseClient.auth.getUser();
    currentUser = data?.user || null;
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      currentUser = session?.user || null;
      updateStatus();
    });
    updateStatus();
    return true;
  } catch (e) {
    supabaseClient = null;
    currentUser = null;
    updateStatus();
    return false;
  }
}

export async function saveCloudConfig({ url, anonKey, autoSync, displayName, gym }) {
  saveIntegrations({
    cloud: {
      url: String(url || '').trim(),
      anonKey: String(anonKey || '').trim(),
      autoSync: Boolean(autoSync),
      displayName: String(displayName || '').trim(),
      gym: String(gym || '').trim()
    }
  });
  await initCloud();
  toastFn(isCloudConfigured() ? 'Cloud-Konfiguration gespeichert.' : 'Cloud-Zugang gelöscht (lokaler Modus).');
}

export async function signUpCloud(email, password) {
  if (!supabaseClient) await initCloud();
  if (!supabaseClient) throw new Error('Bitte zuerst Supabase URL & Anon Key speichern.');
  const { data, error } = await supabaseClient.auth.signUp({ email: email.trim(), password });
  if (error) throw error;
  currentUser = data?.user || null;
  updateStatus();
  return data;
}

export async function signInCloud(email, password) {
  if (!supabaseClient) await initCloud();
  if (!supabaseClient) throw new Error('Bitte zuerst Supabase URL & Anon Key speichern.');
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  currentUser = data?.user || null;
  updateStatus();
  return data;
}

export async function signOutCloud() {
  if (supabaseClient) {
    try { await supabaseClient.auth.signOut(); } catch (e) {}
  }
  currentUser = null;
  updateStatus();
  toastFn('Aus der Cloud abgemeldet.');
}

export async function signInWithGoogle() {
  if (!supabaseClient) {
    toastFn('Supabase ist noch nicht eingerichtet – trage URL & Key in ⚙️ ein.');
    return false;
  }
  try {
    const redirectTo = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo }
    });
    if (error) throw error;
    return true;
  } catch (err) {
    toastFn(`Google-Login fehlgeschlagen: ${err.message || err}`);
    return false;
  }
}

export async function signInWithMagicLink(email) {
  const clean = String(email || '').trim();
  if (!clean || !clean.includes('@')) {
    toastFn('Bitte eine gültige E-Mail-Adresse eingeben.');
    return false;
  }
  if (!supabaseClient) {
    toastFn('Supabase ist noch nicht eingerichtet – trage URL & Key in ⚙️ ein.');
    return false;
  }
  try {
    const emailRedirectTo = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;
    const { error } = await supabaseClient.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo }
    });
    if (error) throw error;
    toastFn('✉️ Magic-Link gesendet – prüfe dein Postfach!');
    return true;
  } catch (err) {
    toastFn(`Magic-Link-Fehler: ${err.message || err}`);
    return false;
  }
}

export async function pushCloudState() {
  if (!supabaseClient || !currentUser) throw new Error('Nicht in der Cloud angemeldet.');
  const payload = getExportableBackupObject();
  const { error } = await supabaseClient.from('user_states').upsert({
    user_id: currentUser.id,
    state: payload,
    updated_at: new Date().toISOString()
  });
  if (error) throw error;

  // Optional Freundesliga-Eintrag aktualisieren
  const displayName = integrations.cloud?.displayName || currentUser.email?.split('@')[0] || 'Athlet';
  try {
    await supabaseClient.from('leaderboard_profiles').upsert({
      user_id: currentUser.id,
      display_name: displayName,
      gym: integrations.cloud?.gym || '',
      total_volume: Number(state.totalVolume) || 0,
      updated_at: new Date().toISOString()
    });
  } catch (e) {}

  saveIntegrations({ cloud: { lastSyncAt: new Date().toISOString() } });
  updateStatus();
  return true;
}

export async function pullCloudState() {
  if (!supabaseClient || !currentUser) throw new Error('Nicht in der Cloud angemeldet.');
  const { data, error } = await supabaseClient
    .from('user_states')
    .select('state, updated_at')
    .eq('user_id', currentUser.id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.state) return false;
  replaceStateFromRemote(data.state);
  saveIntegrations({ cloud: { lastSyncAt: new Date().toISOString() } });
  updateStatus();
  return true;
}

export async function fetchSocialData() {
  if (!supabaseClient || !currentUser) return null;
  const result = { leaderboard: null, buddies: { buddy: null, date: null } };

  try {
    const { data: lb } = await supabaseClient
      .from('leaderboard_profiles')
      .select('display_name, total_volume')
      .order('total_volume', { ascending: false })
      .limit(20);
    if (Array.isArray(lb) && lb.length) {
      result.leaderboard = lb.map((r) => ({
        name: r.display_name || 'Athlet',
        v: Number(r.total_volume) || 0
      }));
    }
  } catch (e) {}

  try {
    const { data: bp } = await supabaseClient
      .from('buddy_profiles')
      .select('user_id, display_name, mode, gym, goal, bio')
      .neq('user_id', currentUser.id)
      .limit(40);
    if (Array.isArray(bp) && bp.length) {
      result.buddies = {
        buddy: bp
          .filter((r) => r.mode !== 'date')
          .map((r) => ({ name: r.display_name, gym: r.gym || 'Gym', goal: r.goal || 'Training', bio: r.bio || '' })),
        date: bp
          .filter((r) => r.mode === 'date')
          .map((r) => ({ name: r.display_name, gym: r.gym || 'Gym', goal: r.goal || 'Fitness', bio: r.bio || '' }))
      };
    }
  } catch (e) {}

  return result;
}

export function scheduleAutoSync() {
  if (!integrations.cloud?.autoSync || !isConnected()) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    pushCloudState().catch(() => {});
  }, 2500);
}
