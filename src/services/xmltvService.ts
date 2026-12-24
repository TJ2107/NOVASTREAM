import type { MediaItem } from '../store/useAppStore';

export interface XmltvChannel {
  id: string;
  displayName: string;
  icon?: string;
}

export interface XmltvProgramItem {
  id: string;
  xmlChannelId: string;
  title: string;
  category: string;
  startMs: number;
  endMs: number;
  synopsis: string;
}

export interface XmltvGuideStore {
  sourceName: string;
  importedAt: number;
  channels: XmltvChannel[];
  programsByXmlChannel: Record<string, XmltvProgramItem[]>;
  totalPrograms: number;
}

const STORAGE_KEY = 'novastream-xmltv-epg-v1';

export function normalizeChannelName(name: string): string {
  return (name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(hd|fhd|uhd|4k|sd|tv|live|direct|france|fr)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export function parseXmltvTimestamp(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  // Format: YYYYMMDDHHMMSS +ZZZZ or YYYYMMDDHHMMSS
  const match = trimmed.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4}|Z)?/);
  if (!match) {
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const [, yr, mo, da, hr, mi, se, tz] = match;
  let offsetStr = 'Z';
  if (tz && tz !== 'Z') {
    offsetStr = `${tz.slice(0, 3)}:${tz.slice(3, 5)}`;
  }
  const iso = `${yr}-${mo}-${da}T${hr}:${mi}:${se}${offsetStr}`;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? null : ts;
}

export function parseXmltvText(xmlText: string, sourceName = 'XMLTV'): XmltvGuideStore {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('Le fichier XMLTV est mal formé ou invalide.');
  }

  const channels: XmltvChannel[] = [];
  const channelEls = Array.from(doc.querySelectorAll('tv > channel, channel'));
  const seenChannelIds = new Set<string>();

  for (const el of channelEls) {
    const id = el.getAttribute('id')?.trim();
    if (!id || seenChannelIds.has(id)) continue;
    seenChannelIds.add(id);

    const displayName =
      el.querySelector('display-name')?.textContent?.trim() || id;
    const icon = el.querySelector('icon')?.getAttribute('src') || undefined;
    channels.push({ id, displayName, icon });
  }

  const now = Date.now();
  const windowStart = now - 12 * 3600 * 1000;
  const windowEnd = now + 48 * 3600 * 1000;

  const programsByXmlChannel: Record<string, XmltvProgramItem[]> = {};
  const progEls = Array.from(doc.querySelectorAll('tv > programme, programme'));
  let totalPrograms = 0;

  for (let i = 0; i < progEls.length; i++) {
    const pEl = progEls[i];
    const xmlChannelId = pEl.getAttribute('channel')?.trim();
    if (!xmlChannelId) continue;

    const startMs = parseXmltvTimestamp(pEl.getAttribute('start'));
    const endMs = parseXmltvTimestamp(pEl.getAttribute('stop'));
    if (!startMs || !endMs || endMs <= startMs) continue;

    // Keep programs within active +/- 2-day window to prevent localStorage bloat
    if (endMs < windowStart || startMs > windowEnd) continue;

    const title = pEl.querySelector('title')?.textContent?.trim() || 'Programme TV';
    const category = pEl.querySelector('category')?.textContent?.trim() || 'Programme';
    const synopsis =
      pEl.querySelector('desc')?.textContent?.trim() ||
      'Programme importé depuis votre guide XMLTV.';

    if (!programsByXmlChannel[xmlChannelId]) {
      programsByXmlChannel[xmlChannelId] = [];
    }
    programsByXmlChannel[xmlChannelId].push({
      id: `xmltv-${xmlChannelId}-${startMs}-${i}`,
      xmlChannelId,
      title,
      category,
      startMs,
      endMs,
      synopsis
    });
    totalPrograms++;
  }

  // Sort chronological order per channel
  for (const chId of Object.keys(programsByXmlChannel)) {
    programsByXmlChannel[chId].sort((a, b) => a.startMs - b.startMs);
  }

  if (channels.length === 0 && totalPrograms === 0) {
    throw new Error('Aucun canal ni programme XMLTV exploitable trouvé dans ce flux.');
  }

  return {
    sourceName,
    importedAt: Date.now(),
    channels,
    programsByXmlChannel,
    totalPrograms
  };
}

export function saveXmltvGuide(guide: XmltvGuideStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guide));
  } catch (e) {
    console.warn('Could not persist full XMLTV guide to localStorage (quota limit):', e);
  }
}

export function loadXmltvGuide(): XmltvGuideStore | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as XmltvGuideStore;
    if (!parsed || !parsed.programsByXmlChannel) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearXmltvGuide(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function matchChannelToXmltvId(
  channel: MediaItem,
  guide: XmltvGuideStore | null
): string | null {
  if (!guide) return null;

  if (guide.programsByXmlChannel[channel.id]?.length) {
    return channel.id;
  }

  const rawTitle = (channel.title || '').toLowerCase().trim();
  const normTitle = normalizeChannelName(channel.title);
  const normName = channel.name ? normalizeChannelName(channel.name) : '';

  for (const xc of guide.channels) {
    const xcNorm = normalizeChannelName(xc.displayName);
    const xcIdNorm = normalizeChannelName(xc.id);
    if (
      xc.displayName.toLowerCase().trim() === rawTitle ||
      (normTitle && (xcNorm === normTitle || xcIdNorm === normTitle)) ||
      (normName && (xcNorm === normName || xcIdNorm === normName))
    ) {
      if (guide.programsByXmlChannel[xc.id]?.length) return xc.id;
    }
  }

  if (normTitle.length >= 4) {
    for (const xc of guide.channels) {
      const xcNorm = normalizeChannelName(xc.displayName);
      if (
        xcNorm.length >= 4 &&
        (xcNorm.includes(normTitle) || normTitle.includes(xcNorm))
      ) {
        if (guide.programsByXmlChannel[xc.id]?.length) return xc.id;
      }
    }
  }

  return null;
}
