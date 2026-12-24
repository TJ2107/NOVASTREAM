import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { useAppStore, type MediaItem, type ParentalControlConfig, type Playlist } from '../store/useAppStore';

export interface CloudLibraryPayload {
  customSources: MediaItem[];
  favorites: string[];
  playlists: Playlist[];
  continueWatching: Record<string, number>;
  history: MediaItem[];
  parentalControl: ParentalControlConfig;
  updatedAt: number;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefinedDeep(v)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function buildPayload(): CloudLibraryPayload {
  const s = useAppStore.getState();
  const customSources = s.sources
    .filter((item) => item && !item.id.startsWith('demo-'))
    .slice(0, 450);

  return stripUndefinedDeep({
    customSources,
    favorites: s.favorites.slice(0, 450),
    playlists: s.playlists.slice(0, 80),
    continueWatching: s.continueWatching || {},
    history: s.history.slice(0, 50),
    parentalControl: s.parentalControl,
    updatedAt: s.cloudUpdatedAt || Date.now()
  });
}

function computeContentSignature(payload: Omit<CloudLibraryPayload, 'updatedAt'>): string {
  try {
    return JSON.stringify({
      customSources: payload.customSources,
      favorites: payload.favorites,
      playlists: payload.playlists,
      continueWatching: payload.continueWatching,
      history: payload.history.map((h) => h.id),
      parentalControl: payload.parentalControl
    });
  } catch {
    return String(Date.now());
  }
}

let activeUid: string | null = null;
let isApplyingRemote = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let lastPushedSignature = '';

export async function forceCloudPushNow(): Promise<boolean> {
  if (!activeUid) return false;
  const uid = activeUid;
  const refPath = `users/${uid}/sync/library`;
  const payload = buildPayload();
  const sig = computeContentSignature(payload);

  useAppStore.getState().setCloudSyncMeta({ status: 'syncing' });
  try {
    await setDoc(doc(db, 'users', uid, 'sync', 'library'), payload, { merge: true });
    lastPushedSignature = sig;
    useAppStore.getState().setCloudSyncMeta({
      status: 'synced',
      lastSyncedAt: Date.now()
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, refPath);
    useAppStore.getState().setCloudSyncMeta({ status: 'error' });
    return false;
  }
}

export function startCloudLibrarySync(uid: string): () => void {
  activeUid = uid;
  const refPath = `users/${uid}/sync/library`;
  const syncDocRef = doc(db, 'users', uid, 'sync', 'library');

  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  let hasHandledInitialRemote = false;
  lastPushedSignature = computeContentSignature(buildPayload());

  const unsubSnapshot = onSnapshot(
    syncDocRef,
    (snap) => {
      if (snap.exists()) {
        const remote = snap.data() as Partial<CloudLibraryPayload>;
        const localUpdatedAt = useAppStore.getState().cloudUpdatedAt || 0;
        const remoteUpdatedAt = typeof remote.updatedAt === 'number' ? remote.updatedAt : 0;
        const localCustomCount = useAppStore.getState().sources.filter((i) => !i.id.startsWith('demo-')).length;

        const remoteSig = computeContentSignature({
          customSources: Array.isArray(remote.customSources) ? remote.customSources : [],
          favorites: Array.isArray(remote.favorites) ? remote.favorites : [],
          playlists: Array.isArray(remote.playlists) ? remote.playlists : [],
          continueWatching: remote.continueWatching || {},
          history: Array.isArray(remote.history) ? remote.history : [],
          parentalControl: remote.parentalControl || useAppStore.getState().parentalControl
        });

        const shouldApplyRemote =
          remoteUpdatedAt > localUpdatedAt ||
          (!hasHandledInitialRemote && localUpdatedAt === 0 && localCustomCount === 0);

        hasHandledInitialRemote = true;

        if (shouldApplyRemote && remoteSig !== lastPushedSignature) {
          isApplyingRemote = true;
          try {
            useAppStore.getState().applyRemoteSyncData({
              customSources: remote.customSources,
              favorites: remote.favorites,
              playlists: remote.playlists,
              continueWatching: remote.continueWatching,
              history: remote.history,
              parentalControl: remote.parentalControl,
              updatedAt: remoteUpdatedAt || Date.now()
            });
            lastPushedSignature = computeContentSignature(buildPayload());
          } finally {
            isApplyingRemote = false;
          }
        } else {
          useAppStore.getState().setCloudSyncMeta({
            status: 'synced',
            lastSyncedAt: Date.now()
          });
        }
      } else {
        hasHandledInitialRemote = true;
        // First time syncing this account: push current local library up cleanly
        void forceCloudPushNow();
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, refPath);
      useAppStore.getState().setCloudSyncMeta({ status: 'error' });
    }
  );

  const unsubStore = useAppStore.subscribe((state, prevState) => {
    if (isApplyingRemote || !activeUid) return;

    const changed =
      state.cloudUpdatedAt !== prevState.cloudUpdatedAt ||
      state.favorites !== prevState.favorites ||
      state.playlists !== prevState.playlists ||
      state.continueWatching !== prevState.continueWatching ||
      state.parentalControl !== prevState.parentalControl;

    if (!changed) return;

    const nextPayload = buildPayload();
    const nextSig = computeContentSignature(nextPayload);
    if (nextSig === lastPushedSignature) return;

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      void forceCloudPushNow();
    }, 1800);
  });

  return () => {
    if (activeUid === uid) activeUid = null;
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    unsubSnapshot();
    unsubStore();
  };
}
