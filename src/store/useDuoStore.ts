import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { stripUndefinedDeep } from '../services/cloudSyncService';
import type { MediaItem } from './useAppStore';

export type DuoRole = 'duo-split' | 'phone-remote' | 'tv-receiver' | 'off';

export interface DuoPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  quality: string;
}

export interface DuoRemoteAction {
  type:
    | 'play'
    | 'pause'
    | 'togglePlay'
    | 'seek'
    | 'skip'
    | 'volume'
    | 'mute'
    | 'fullscreen'
    | 'nextChannel'
    | 'prevChannel'
    | 'quality'
    | 'cast'
    | 'pull'
    | 'ping';
  payload?: any;
  timestamp: number;
  id: string;
}

export interface DuoTransferLog {
  id: string;
  title: string;
  from: 'phone' | 'tv';
  to: 'phone' | 'tv';
  timeFormatted: string;
  timestamp: number;
}

interface DuoStoreState {
  mode: DuoRole;
  pairingCode: string;
  isPaired: boolean;
  isCloudConnected: boolean;
  tvDeviceName: string;
  phoneDeviceName: string;
  activeMedia: MediaItem | null;
  playback: DuoPlaybackState;
  lastAction: DuoRemoteAction | null;
  transferLogs: DuoTransferLog[];

  // Actions
  setMode: (mode: DuoRole) => void;
  generatePairingCode: () => string;
  pairWithCode: (code: string) => boolean;
  disconnectDuo: () => void;
  castToTV: (media: MediaItem, currentTime?: number) => void;
  pullToPhone: () => { media: MediaItem; currentTime: number } | null;
  sendRemoteAction: (type: DuoRemoteAction['type'], payload?: any) => void;
  updateTVPlayback: (partial: Partial<DuoPlaybackState>) => void;
  setTVDeviceName: (name: string) => void;
  setPhoneDeviceName: (name: string) => void;
  startCloudDuoSync: () => () => void;
}

const DEFAULT_PAIRING_CODE = '582-419';
const TAB_SENDER_ID = `tab-${Math.random().toString(36).slice(2, 10)}`;

function normalizeDuoCode(code: string): string {
  return (code || '').replace(/\D/g, '').slice(0, 6);
}

// Setup BroadcastChannel for zero-latency multi-tab sync
let duoChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    duoChannel = new BroadcastChannel('streambox-duo-bus');
  } catch (e) {
    console.warn('BroadcastChannel error:', e);
  }
}

let cloudDuoUnsub: (() => void) | null = null;
let subscribedCloudCode: string | null = null;
let lastPlaybackCloudPushAt = 0;

function pushCloudDuoState(
  code: string,
  patch: Record<string, unknown>,
  isPlaybackOnly = false
): void {
  const cleanCode = normalizeDuoCode(code);
  if (cleanCode.length !== 6 || !auth.currentUser) return;

  if (isPlaybackOnly) {
    const now = Date.now();
    if (now - lastPlaybackCloudPushAt < 4000) return;
    lastPlaybackCloudPushAt = now;
  }

  const refPath = `duo-sessions/${cleanCode}`;
  const docRef = doc(db, 'duo-sessions', cleanCode);
  const payload = stripUndefinedDeep({
    ...patch,
    pairingCode: cleanCode,
    senderId: TAB_SENDER_ID,
    updatedAt: Date.now()
  });

  setDoc(docRef, payload, { merge: true }).catch((err) => {
    handleFirestoreError(err, OperationType.WRITE, refPath);
  });
}

export const useDuoStore = create<DuoStoreState>()(
  persist(
    (set, get) => {
      const subscribeToCodeInCloud = (code: string) => {
        const cleanCode = normalizeDuoCode(code);
        if (cleanCode.length !== 6 || !auth.currentUser) {
          set({ isCloudConnected: false });
          return;
        }
        if (subscribedCloudCode === cleanCode && cloudDuoUnsub) {
          return;
        }
        if (cloudDuoUnsub) {
          cloudDuoUnsub();
          cloudDuoUnsub = null;
        }
        subscribedCloudCode = cleanCode;
        const refPath = `duo-sessions/${cleanCode}`;
        const sessionRef = doc(db, 'duo-sessions', cleanCode);

        cloudDuoUnsub = onSnapshot(
          sessionRef,
          (snap) => {
            set({ isCloudConnected: true });
            if (!snap.exists()) return;
            const data = snap.data() as Record<string, any>;
            if (data.senderId === TAB_SENDER_ID) return;

            set((state) => {
              const nextPlayback = data.playback
                ? { ...state.playback, ...data.playback }
                : state.playback;

              const incomingAction = data.lastAction as DuoRemoteAction | undefined;
              const isNewAction =
                incomingAction &&
                incomingAction.id &&
                incomingAction.id !== state.lastAction?.id;

              let nextActiveMedia = state.activeMedia;
              let nextTransferLogs = state.transferLogs;
              if (data.activeMedia && data.activeMedia.url) {
                const mediaChanged = data.activeMedia.id !== state.activeMedia?.id || data.activeMedia.url !== state.activeMedia?.url;
                nextActiveMedia = data.activeMedia as MediaItem;
                if (mediaChanged) {
                  nextTransferLogs = [
                    {
                      id: String(Date.now()),
                      title: nextActiveMedia.title,
                      from: 'phone',
                      to: 'tv',
                      timeFormatted: new Date().toLocaleTimeString(),
                      timestamp: Date.now()
                    },
                    ...state.transferLogs.slice(0, 9)
                  ];
                }
              }

              return {
                isPaired: typeof data.isPaired === 'boolean' ? data.isPaired : state.isPaired,
                tvDeviceName: typeof data.tvDeviceName === 'string' ? data.tvDeviceName : state.tvDeviceName,
                phoneDeviceName: typeof data.phoneDeviceName === 'string' ? data.phoneDeviceName : state.phoneDeviceName,
                activeMedia: nextActiveMedia,
                playback: nextPlayback,
                lastAction: isNewAction ? incomingAction : state.lastAction,
                transferLogs: nextTransferLogs
              };
            });
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, refPath);
            set({ isCloudConnected: false });
          }
        );
      };

      // Listen for remote events on the broadcast channel (same-browser zero-latency)
      if (typeof window !== 'undefined') {
        const handleIncomingBusMessage = (msg: { type: string; payload: any }) => {
          if (!msg || !msg.type) return;

          switch (msg.type) {
            case 'CAST_TO_TV': {
              const { media, currentTime, code } = msg.payload;
              if (code === get().pairingCode || get().isPaired) {
                set((state) => ({
                  activeMedia: media,
                  isPaired: true,
                  playback: {
                    ...state.playback,
                    isPlaying: true,
                    currentTime: currentTime || 0
                  },
                  transferLogs: [
                    {
                      id: String(Date.now()),
                      title: media.title,
                      from: 'phone',
                      to: 'tv',
                      timeFormatted: new Date().toLocaleTimeString(),
                      timestamp: Date.now()
                    },
                    ...state.transferLogs.slice(0, 9)
                  ]
                }));
              }
              break;
            }
            case 'REMOTE_ACTION': {
              const { action, code } = msg.payload;
              if (code === get().pairingCode || get().isPaired) {
                set({ lastAction: action });

                if (action.type === 'play') {
                  set((s) => ({ playback: { ...s.playback, isPlaying: true } }));
                } else if (action.type === 'pause') {
                  set((s) => ({ playback: { ...s.playback, isPlaying: false } }));
                } else if (action.type === 'togglePlay') {
                  set((s) => ({ playback: { ...s.playback, isPlaying: !s.playback.isPlaying } }));
                } else if (action.type === 'seek' && typeof action.payload === 'number') {
                  set((s) => ({ playback: { ...s.playback, currentTime: action.payload } }));
                } else if (action.type === 'skip' && typeof action.payload === 'number') {
                  set((s) => ({
                    playback: {
                      ...s.playback,
                      currentTime: Math.max(0, s.playback.currentTime + action.payload)
                    }
                  }));
                } else if (action.type === 'volume' && typeof action.payload === 'number') {
                  set((s) => ({ playback: { ...s.playback, volume: action.payload, isMuted: false } }));
                } else if (action.type === 'mute') {
                  set((s) => ({ playback: { ...s.playback, isMuted: !s.playback.isMuted } }));
                }
              }
              break;
            }
            case 'TV_STATUS_UPDATE': {
              const { playback, code } = msg.payload;
              if (code === get().pairingCode || get().isPaired) {
                set((s) => ({ playback: { ...s.playback, ...playback } }));
              }
              break;
            }
            case 'PULL_TO_PHONE': {
              const { code } = msg.payload;
              if (code === get().pairingCode || get().isPaired) {
                set((s) => ({
                  playback: { ...s.playback, isPlaying: false }
                }));
              }
              break;
            }
            case 'PAIR_REQUEST': {
              const { code } = msg.payload;
              if (code === get().pairingCode) {
                set({ isPaired: true });
                if (duoChannel) {
                  duoChannel.postMessage({
                    type: 'PAIR_ACK',
                    payload: { code, tvName: get().tvDeviceName }
                  });
                }
              }
              break;
            }
            case 'PAIR_ACK': {
              const { code, tvName } = msg.payload;
              if (code === get().pairingCode) {
                set({ isPaired: true, tvDeviceName: tvName || get().tvDeviceName });
              }
              break;
            }
          }
        };

        if (duoChannel) {
          duoChannel.onmessage = (event) => handleIncomingBusMessage(event.data);
        }

        window.addEventListener('storage', (e) => {
          if (e.key === 'streambox-duo-bus-event' && e.newValue) {
            try {
              const parsed = JSON.parse(e.newValue);
              handleIncomingBusMessage(parsed);
            } catch (err) {
              console.warn(err);
            }
          }
        });
      }

      const broadcastMessage = (type: string, payload: any) => {
        const msg = { type, payload };
        if (duoChannel) {
          try {
            duoChannel.postMessage(msg);
          } catch (e) {
            console.warn(e);
          }
        }
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('streambox-duo-bus-event', JSON.stringify({ ...msg, _t: Date.now() }));
          } catch (e) {
            console.warn(e);
          }
        }
      };

      return {
        mode: 'duo-split',
        pairingCode: DEFAULT_PAIRING_CODE,
        isPaired: true,
        isCloudConnected: false,
        tvDeviceName: 'Smart TV Salon (Écran 1)',
        phoneDeviceName: 'Téléphone Mobile (Écran 2)',
        activeMedia: null,
        playback: {
          isPlaying: true,
          currentTime: 145,
          duration: 596,
          volume: 0.85,
          isMuted: false,
          quality: '1080p (FHD)'
        },
        lastAction: null,
        transferLogs: [],

        startCloudDuoSync: () => {
          subscribeToCodeInCloud(get().pairingCode);
          return () => {
            if (cloudDuoUnsub) {
              cloudDuoUnsub();
              cloudDuoUnsub = null;
            }
            subscribedCloudCode = null;
            set({ isCloudConnected: false });
          };
        },

        setMode: (mode) => set({ mode }),

        generatePairingCode: () => {
          const part1 = Math.floor(100 + Math.random() * 900);
          const part2 = Math.floor(100 + Math.random() * 900);
          const newCode = `${part1}-${part2}`;
          set({ pairingCode: newCode, isPaired: false });
          subscribeToCodeInCloud(newCode);
          pushCloudDuoState(newCode, {
            isPaired: false,
            tvDeviceName: get().tvDeviceName,
            activeMedia: get().activeMedia,
            playback: get().playback
          });
          return newCode;
        },

        pairWithCode: (code) => {
          const cleanInput = normalizeDuoCode(code);
          const cleanTarget = normalizeDuoCode(get().pairingCode);

          const valid = cleanInput === cleanTarget || cleanInput.length === 6;
          if (valid) {
            const formatted = cleanInput.length === 6 ? `${cleanInput.slice(0, 3)}-${cleanInput.slice(3)}` : code;
            set({ isPaired: true, pairingCode: formatted });
            subscribeToCodeInCloud(formatted);
            broadcastMessage('PAIR_REQUEST', { code: formatted });
            pushCloudDuoState(formatted, {
              isPaired: true,
              phoneDeviceName: get().phoneDeviceName
            });
            return true;
          }
          return false;
        },

        disconnectDuo: () => {
          set({ isPaired: false });
          pushCloudDuoState(get().pairingCode, { isPaired: false });
        },

        castToTV: (media, currentTime = 0) => {
          const code = get().pairingCode;
          const nextPlayback = {
            ...get().playback,
            isPlaying: true,
            currentTime
          };
          set((state) => ({
            activeMedia: media,
            isPaired: true,
            playback: nextPlayback,
            transferLogs: [
              {
                id: String(Date.now()),
                title: media.title,
                from: 'phone',
                to: 'tv',
                timeFormatted: new Date().toLocaleTimeString(),
                timestamp: Date.now()
              },
              ...state.transferLogs.slice(0, 9)
            ]
          }));

          subscribeToCodeInCloud(code);
          broadcastMessage('CAST_TO_TV', { media, currentTime, code });
          pushCloudDuoState(code, {
            isPaired: true,
            activeMedia: media,
            playback: nextPlayback,
            lastAction: {
              type: 'cast',
              payload: { title: media.title },
              timestamp: Date.now(),
              id: Math.random().toString(36).substring(7)
            }
          });
        },

        pullToPhone: () => {
          const media = get().activeMedia;
          const currentTime = get().playback.currentTime;
          const code = get().pairingCode;

          if (!media) return null;

          const nextPlayback = { ...get().playback, isPlaying: false };
          set((state) => ({
            playback: nextPlayback,
            transferLogs: [
              {
                id: String(Date.now()),
                title: media.title,
                from: 'tv',
                to: 'phone',
                timeFormatted: new Date().toLocaleTimeString(),
                timestamp: Date.now()
              },
              ...state.transferLogs.slice(0, 9)
            ]
          }));

          broadcastMessage('PULL_TO_PHONE', { code });
          pushCloudDuoState(code, {
            playback: nextPlayback,
            lastAction: {
              type: 'pull',
              timestamp: Date.now(),
              id: Math.random().toString(36).substring(7)
            }
          });
          return { media, currentTime };
        },

        sendRemoteAction: (type, payload) => {
          const action: DuoRemoteAction = {
            type,
            payload,
            timestamp: Date.now(),
            id: Math.random().toString(36).substring(7)
          };

          set({ lastAction: action });

          if (type === 'play') {
            set((s) => ({ playback: { ...s.playback, isPlaying: true } }));
          } else if (type === 'pause') {
            set((s) => ({ playback: { ...s.playback, isPlaying: false } }));
          } else if (type === 'togglePlay') {
            set((s) => ({ playback: { ...s.playback, isPlaying: !s.playback.isPlaying } }));
          } else if (type === 'seek' && typeof payload === 'number') {
            set((s) => ({ playback: { ...s.playback, currentTime: payload } }));
          } else if (type === 'skip' && typeof payload === 'number') {
            set((s) => ({
              playback: {
                ...s.playback,
                currentTime: Math.max(0, s.playback.currentTime + payload)
              }
            }));
          } else if (type === 'volume' && typeof payload === 'number') {
            set((s) => ({ playback: { ...s.playback, volume: payload, isMuted: false } }));
          } else if (type === 'mute') {
            set((s) => ({ playback: { ...s.playback, isMuted: !s.playback.isMuted } }));
          }

          const code = get().pairingCode;
          subscribeToCodeInCloud(code);
          broadcastMessage('REMOTE_ACTION', { action, code });
          pushCloudDuoState(code, {
            isPaired: true,
            lastAction: action,
            playback: get().playback
          });
        },

        updateTVPlayback: (partial) => {
          set((s) => ({ playback: { ...s.playback, ...partial } }));
          const code = get().pairingCode;
          broadcastMessage('TV_STATUS_UPDATE', { playback: partial, code });
          pushCloudDuoState(
            code,
            {
              playback: get().playback
            },
            true
          );
        },

        setTVDeviceName: (name) => {
          set({ tvDeviceName: name });
          pushCloudDuoState(get().pairingCode, { tvDeviceName: name });
        },
        setPhoneDeviceName: (name) => {
          set({ phoneDeviceName: name });
          pushCloudDuoState(get().pairingCode, { phoneDeviceName: name });
        }
      };
    },
    {
      name: 'streambox-duo-storage',
      partialize: (state) => ({
        pairingCode: state.pairingCode,
        tvDeviceName: state.tvDeviceName,
        phoneDeviceName: state.phoneDeviceName,
        isPaired: state.isPaired,
        transferLogs: state.transferLogs
      })
    }
  )
);
