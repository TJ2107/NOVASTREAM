/**
 * NOVASTREAM DVR Service
 * Stores recorded live TV clips and replays in IndexedDB for offline playback & export.
 */

export interface DVRRecordingItem {
  id: string;
  channelId: string;
  channelTitle: string;
  channelLogo?: string;
  programTitle?: string;
  createdAt: number;
  durationSeconds: number;
  sizeBytes: number;
  mimeType: string;
  blob?: Blob;
}

const DB_NAME = 'novastream_dvr_db';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';

function openDVRDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return reject(new Error('IndexedDB non supporté sur ce navigateur'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event: any) => {
      resolve(event.target.result);
    };

    request.onerror = (event: any) => {
      reject(event.target.error);
    };
  });
}

/**
 * Save a newly recorded video blob to IndexedDB
 */
export async function saveDVRRecording(recording: DVRRecordingItem, videoBlob: Blob): Promise<void> {
  const db = await openDVRDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    const recordToSave = {
      ...recording,
      blob: videoBlob,
      sizeBytes: videoBlob.size,
      mimeType: videoBlob.type || 'video/webm'
    };

    const req = store.put(recordToSave);
    req.onsuccess = () => resolve();
    req.onerror = (e: any) => reject(e.target.error);
  });
}

/**
 * Retrieve all DVR recordings metadata (and blobs for playback)
 */
export async function getAllDVRRecordings(): Promise<DVRRecordingItem[]> {
  try {
    const db = await openDVRDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const list = (req.result || []) as DVRRecordingItem[];
        // Sort newest first
        list.sort((a, b) => b.createdAt - a.createdAt);
        resolve(list);
      };
      req.onerror = (e: any) => reject(e.target.error);
    });
  } catch (err) {
    console.warn('[DVR] Erreur lecture enregistrements:', err);
    return [];
  }
}

/**
 * Retrieve a specific recording by ID with its playable Blob
 */
export async function getDVRRecordingById(id: string): Promise<DVRRecordingItem | null> {
  try {
    const db = await openDVRDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);

      req.onsuccess = () => resolve(req.result || null);
      req.onerror = (e: any) => reject(e.target.error);
    });
  } catch {
    return null;
  }
}

/**
 * Delete a recording from IndexedDB
 */
export async function deleteDVRRecording(id: string): Promise<void> {
  const db = await openDVRDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);

    req.onsuccess = () => resolve();
    req.onerror = (e: any) => reject(e.target.error);
  });
}

/**
 * Trigger browser file download of recorded video
 */
export function downloadDVRRecording(item: DVRRecordingItem, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeTitle = (item.channelTitle || 'chaine')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .slice(0, 30);
  const ext = item.mimeType?.includes('mp4') ? 'mp4' : 'webm';
  a.href = url;
  a.download = `NOVASTREAM_${safeTitle}_${new Date(item.createdAt).toISOString().slice(0, 10)}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
