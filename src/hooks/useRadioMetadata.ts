import { useState, useEffect } from 'react';

export interface RadioLiveMetadata {
  rawTitle: string | null;
  artist: string | null;
  track: string | null;
  stationName: string | null;
  artworkUrl: string | null;
  bitrate?: string | null;
  updatedAt: number;
}

const metadataCache = new Map<string, RadioLiveMetadata>();
const artworkCache = new Map<string, string | null>();

function splitArtistTrack(raw: string): { artist: string | null; track: string } {
  const cleaned = raw
    .replace(/\s*\([^)]*live[^)]*\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.includes(' - ')) {
    const [artistPart, ...rest] = cleaned.split(' - ');
    return {
      artist: artistPart.trim() || null,
      track: rest.join(' - ').trim() || cleaned
    };
  }
  return { artist: null, track: cleaned };
}

async function fetchArtworkFromItunes(query: string): Promise<string | null> {
  const key = query.toLowerCase().trim();
  if (!key || key.length < 3) return null;
  if (artworkCache.has(key)) return artworkCache.get(key) ?? null;

  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(key)}&entity=song&limit=1`
    );
    if (!res.ok) {
      artworkCache.set(key, null);
      return null;
    }
    const data = await res.json();
    const item = data?.results?.[0];
    const art = item?.artworkUrl100
      ? String(item.artworkUrl100).replace('100x100bb', '400x400bb')
      : null;
    artworkCache.set(key, art);
    return art;
  } catch {
    artworkCache.set(key, null);
    return null;
  }
}

export function useRadioMetadata(streamUrl?: string | null, isActive = true): RadioLiveMetadata | null {
  const [metadata, setMetadata] = useState<RadioLiveMetadata | null>(() => {
    if (!streamUrl) return null;
    return metadataCache.get(streamUrl) || null;
  });

  useEffect(() => {
    if (!streamUrl || !isActive || !/^https?:\/\//i.test(streamUrl)) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`/api/radio-metadata?url=${encodeURIComponent(streamUrl)}`);
        if (!res.ok) return;
        const data = await res.json();
        const rawTitle: string | null = data?.streamTitle ? String(data.streamTitle).trim() : null;

        if (!rawTitle && !data?.stationName) {
          return;
        }

        let artist: string | null = null;
        let track: string | null = null;
        let artworkUrl: string | null = null;

        if (rawTitle) {
          const parsed = splitArtistTrack(rawTitle);
          artist = parsed.artist;
          track = parsed.track;

          // Only search cover art if it looks like a real song title (skip generic station slogans)
          if (artist && track && !/^(en direct|direct|live|journal|publicit|pub|info)/i.test(track)) {
            artworkUrl = await fetchArtworkFromItunes(`${artist} ${track}`);
          }
        }

        const next: RadioLiveMetadata = {
          rawTitle,
          artist,
          track,
          stationName: data?.stationName || null,
          artworkUrl,
          bitrate: data?.bitrate || null,
          updatedAt: Date.now()
        };

        metadataCache.set(streamUrl, next);
        if (!cancelled) {
          setMetadata(next);
        }
      } catch {
        // Silently ignore metadata polling errors
      }
    };

    // Fetch immediately on tune-in, then every 25s
    load();
    const interval = setInterval(load, 25000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [streamUrl, isActive]);

  return metadata;
}
