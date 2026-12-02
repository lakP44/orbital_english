import { accountConfig } from './account-config.js';

function isPublicKey(key) {
  if (key.startsWith('sb_publishable_')) return true;
  try {
    const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'anon';
  } catch {
    return false;
  }
}

async function createCloudClient() {
  const { url, publishableKey } = accountConfig;
  if (!url && !publishableKey) return { client: null, error: '' };

  try {
    const endpoint = new URL(url);
    const isLocal = ['localhost', '127.0.0.1'].includes(endpoint.hostname);
    if ((endpoint.protocol !== 'https:' && !isLocal) || !isPublicKey(publishableKey)) {
      throw new Error('Invalid public account configuration');
    }

    const { createClient } = await import('./vendor/supabase-2.120.0.mjs');
    const client = createClient(endpoint.href, publishableKey, { auth: { flowType: 'pkce' } });
    return { client, error: '' };
  } catch {
    return { client: null, error: '계정 저장 설정을 불러오지 못했습니다.' };
  }
}

const { client, error: configError } = await createCloudClient();

export function useCloudAccount({ useState, useEffect }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!client);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(configError);

  useEffect(() => {
    if (!client) return;

    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setReady(true);
    });
    client.auth.initialize().then(({ error: initializationError }) => {
      if (active && initializationError) {
        setError('Google 로그인 결과를 확인하지 못했습니다. 다시 시도해 주세요.');
        setReady(true);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn() {
    setWorking(true);
    setError('');
    try {
      const { error: signInError } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: new URL('./', location.href).href,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (signInError) throw signInError;
    } catch {
      setError('Google 로그인 창을 열지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setWorking(false);
    }
  }

  async function signOut() {
    setWorking(true);
    setError('');
    try {
      const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
      if (signOutError) throw signOutError;
      return true;
    } catch {
      setError('로그아웃하지 못했습니다. 다시 시도해 주세요.');
      return false;
    } finally {
      setWorking(false);
    }
  }

  return { user, enabled: !!client, ready, working, error, signIn, signOut };
}

export async function getAccountSlot(userId, slot) {
  const { data, error } = await client.from('orbital_saves')
    .select('slot,version,snapshot,saved_at')
    .eq('user_id', userId).eq('slot', slot).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listAccountSlots(userId) {
  const { data, error } = await client.from('orbital_saves')
    .select('slot,snapshot').eq('user_id', userId);
  if (error) throw error;
  return data;
}

export async function saveAccountSlot(userId, slot, version, snapshot) {
  const { data, error } = await client.rpc('save_orbital_slot', {
    save_owner: userId,
    save_slot: slot,
    expected_version: version,
    save_snapshot: snapshot,
  }).maybeSingle();
  if (error) throw error;
  return data;
}

export function readAccountBackups(slotKey) {
  try {
    return JSON.parse(localStorage.getItem(`${slotKey}:backups`) ?? '[]');
  } catch {
    return [];
  }
}

export async function archiveAccountBackup(slotKey, name, raw) {
  const backupKey = `${slotKey}:backups`;
  const archive = () => {
    const backups = readAccountBackups(slotKey);
    if (backups.some(backup => backup.name === name && JSON.stringify(backup.save) === raw)) return;
    backups.unshift({
      kind: 'orbital-profile-v1', name, savedAt: new Date().toISOString(), save: JSON.parse(raw),
    });
    localStorage.setItem(backupKey, JSON.stringify(backups));
  };
  if (navigator.locks) await navigator.locks.request(backupKey, archive);
  else archive();
}

export function downloadAccountBackup(backup, slot) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `orbital-account-slot-${slot}-backup.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
