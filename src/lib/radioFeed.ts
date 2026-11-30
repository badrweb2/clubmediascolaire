import {
  extractGoogleDriveInfo,
  extractYouTubeId,
  isSafeUrl,
  normalizeImageUrl,
} from './mediaUtils.ts';
import { isSettingEnabled, parseRadioCategoryIdsJson } from './settingsDefaults.ts';
import {
  buildGdriveAudioProxyUrl,
  parseMultiUrlInput,
  resolveMultiAudioSourceEntries,
} from './gdriveFolder.ts';
import type { Category, PlatformSettings, RadioJingleItem, RadioTrack, WorkItem } from '../types.ts';

/**
 * Resolves the category & subcategory IDs that supply tracks to the radio.
 * - If admin explicitly selected categories/subcategories in radio_category_ids_json, uses them (expanding any parent category to its children).
 * - Otherwise, automatically selects "الإذاعة المدرسية" (audio-radio / إذاعة|صوت) AND "Club Media" (club media / كلوب ميديا / النادي الإعلامي) plus all their subcategories.
 */
export function selectRadioCategoryIds(
  categories: Category[],
  configuredIdsJson: string | undefined
): number[] {
  const configured = parseRadioCategoryIdsJson(configuredIdsJson);
  const childIdsByParent = new Map<number, number[]>();
  for (const cat of categories) {
    if (cat.parent_id !== null && cat.parent_id !== undefined) {
      const pid = Number(cat.parent_id);
      const list = childIdsByParent.get(pid) || [];
      list.push(Number(cat.id));
      childIdsByParent.set(pid, list);
    }
  }

  const expandIds = (seedIds: number[]): number[] => {
    const out = new Set<number>();
    for (const id of seedIds) {
      out.add(id);
      const children = childIdsByParent.get(id);
      if (children) {
        for (const cid of children) out.add(cid);
      }
    }
    return Array.from(out);
  };

  if (configured.length > 0) {
    return expandIds(configured);
  }

  const autoMatched = categories.filter((c) => {
    const slug = (c.slug || '').toLowerCase();
    const name = c.name || '';
    return (
      slug === 'audio-radio' ||
      /إذاعة|صوت/.test(name) ||
      /club[-_\s]?media/i.test(slug) ||
      /club\s*media|كلوب\s*ميديا|النادي\s*الإعلامي/i.test(name)
    );
  });

  if (autoMatched.length === 0) return [];
  return expandIds(autoMatched.map((c) => Number(c.id)));
}

function buildTrackCandidate(params: {
  key: string;
  work: WorkItem;
  title: string;
  contentType: WorkItem['content_type'];
  sourceMethod: WorkItem['source_method'];
  originalUrl: string;
  embedUrl: string;
  includeVideoAsAudio: boolean;
}): RadioTrack | null {
  const { key, work, title, contentType, sourceMethod, originalUrl, embedUrl, includeVideoAsAudio } = params;

  if (contentType !== 'audio' && !(includeVideoAsAudio && contentType === 'video')) {
    return null;
  }

  const rawPrimary = originalUrl.trim();
  const rawEmbed = embedUrl.trim();
  if (!isSafeUrl(rawPrimary) && !isSafeUrl(rawEmbed)) {
    return null;
  }

  const ytId = extractYouTubeId(rawPrimary) || extractYouTubeId(rawEmbed);
  const gdriveInfo =
    sourceMethod === 'gdrive' || /drive\.google\.com/i.test(rawPrimary)
      ? extractGoogleDriveInfo(rawPrimary) || extractGoogleDriveInfo(rawEmbed)
      : null;

  const gdriveFileId = gdriveInfo?.fileId || null;
  const resolvedSource =
    ytId ? 'youtube' : gdriveFileId ? 'gdrive' : sourceMethod;

  const streamUrl = gdriveFileId
    ? buildGdriveAudioProxyUrl(gdriveFileId)
    : isSafeUrl(rawEmbed)
      ? rawEmbed
      : rawPrimary;

  const thumbCandidate = work.thumbnail_url ? normalizeImageUrl(work.thumbnail_url) : '';
  const thumbnailUrl = isSafeUrl(thumbCandidate)
    ? thumbCandidate
    : ytId
      ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
      : '/src/assets/images/thumb_school_radio_1795563100335.jpg';

  return {
    key,
    workId: work.id,
    title: title.trim() || work.title,
    studentName: work.student_name || 'تلاميذ مدرسة الحسن الداخل',
    categoryName: work.subcategory_name || work.category_name || 'الإذاعة المدرسية',
    contentType,
    sourceMethod: resolvedSource,
    originalUrl: rawPrimary || rawEmbed,
    embedUrl: rawEmbed || rawPrimary,
    streamUrl,
    youtubeId: ytId,
    gdriveFileId,
    thumbnailUrl,
    publishDate: work.publish_date || '',
  };
}

export function extractRadioTracksFromWorks(
  works: WorkItem[],
  includeVideoAsAudio: boolean
): RadioTrack[] {
  const tracks: RadioTrack[] = [];
  const seenKeys = new Set<string>();

  for (const w of works) {
    if (w.status !== 'published' || w.embed_status === 'blocked') continue;

    const primary = buildTrackCandidate({
      key: `work-${w.id}-main`,
      work: w,
      title: w.title,
      contentType: w.content_type,
      sourceMethod: w.source_method,
      originalUrl: w.original_url,
      embedUrl: w.embed_url,
      includeVideoAsAudio,
    });
    if (primary) {
      const dedupeKey = `${primary.workId}:${primary.streamUrl}`;
      if (!seenKeys.has(dedupeKey)) {
        seenKeys.add(dedupeKey);
        tracks.push(primary);
      }
    }

    if (Array.isArray(w.extra_media)) {
      w.extra_media.forEach((extra, idx) => {
        const extraTrack = buildTrackCandidate({
          key: `work-${w.id}-extra-${idx}`,
          work: w,
          title: extra.title?.trim() ? `${w.title} — ${extra.title.trim()}` : `${w.title} (${idx + 2})`,
          contentType: extra.content_type,
          sourceMethod: extra.source_method,
          originalUrl: extra.original_url,
          embedUrl: extra.embed_url,
          includeVideoAsAudio,
        });
        if (extraTrack) {
          const dedupeKey = `${extraTrack.workId}:${extraTrack.streamUrl}`;
          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            tracks.push(extraTrack);
          }
        }
      });
    }
  }

  return tracks;
}

export async function resolveRadioExternalTracks(
  rawInput: string | undefined,
  stationName?: string
): Promise<RadioTrack[]> {
  const entries = await resolveMultiAudioSourceEntries(rawInput, 'فقرة إذاعية');
  return entries.map((entry, idx) => ({
    key: `gdrive-ext-${entry.id}-${idx}`,
    workId: 0,
    title: entry.title,
    studentName: stationName || 'إذاعة براعم الجنوب',
    categoryName: 'أرشيف إذاعي',
    contentType: 'audio',
    sourceMethod: entry.gdriveFileId ? 'gdrive' : 'direct',
    originalUrl: entry.originalUrl,
    embedUrl: entry.gdriveFileId
      ? `https://drive.google.com/file/d/${entry.gdriveFileId}/preview`
      : entry.streamUrl,
    streamUrl: entry.streamUrl,
    youtubeId: null,
    gdriveFileId: entry.gdriveFileId,
    thumbnailUrl: '/src/assets/images/thumb_school_radio_1795563100335.jpg',
    publishDate: '',
  }));
}

export async function resolveRadioJingles(
  rawInput: string | undefined
): Promise<RadioJingleItem[]> {
  const entries = await resolveMultiAudioSourceEntries(rawInput, 'فاصل إعلاني');
  return entries.map((entry) => ({
    id: entry.id,
    title: entry.title,
    streamUrl: entry.streamUrl,
    gdriveFileId: entry.gdriveFileId,
  }));
}

export function mergeRadioTracks(
  externalTracks: RadioTrack[],
  workTracks: RadioTrack[]
): RadioTrack[] {
  const merged: RadioTrack[] = [];
  const seenStreams = new Set<string>();

  for (const t of [...externalTracks, ...workTracks]) {
    const key = t.gdriveFileId ? `gd:${t.gdriveFileId}` : `url:${t.streamUrl}`;
    if (seenStreams.has(key)) continue;
    seenStreams.add(key);
    merged.push(t);
  }
  return merged;
}

export function assemblePublicRadioTracks(
  gdriveAudioUrlInput: string | undefined,
  externalTracks: RadioTrack[],
  workTracks: RadioTrack[]
): { tracks: RadioTrack[]; externalOnly: boolean } {
  const hasConfiguredExternal = parseMultiUrlInput(gdriveAudioUrlInput).length > 0;
  if (hasConfiguredExternal) {
    return {
      tracks: mergeRadioTracks(externalTracks, []),
      externalOnly: true,
    };
  }
  return {
    tracks: workTracks,
    externalOnly: false,
  };
}

export function buildRadioM3uPlaylist(
  tracks: RadioTrack[],
  settings: PlatformSettings,
  origin: string
): string {
  const lines: string[] = [
    '#EXTM3U',
    `#PLAYLIST:${settings.radio_station_name || 'إذاعة براعم الجنوب'}`,
  ];

  const cleanOrigin = origin.replace(/\/+$/, '');
  const toAbs = (url: string) => (url.startsWith('/') ? `${cleanOrigin}${url}` : url);

  if (isSettingEnabled(settings.radio_live_active) && isSafeUrl(settings.radio_live_stream_url)) {
    lines.push(`#EXTINF:-1,🔴 بث مباشر — ${settings.radio_station_name || 'إذاعة براعم الجنوب'}`);
    lines.push(toAbs(settings.radio_live_stream_url.trim()));
  }

  for (const t of tracks) {
    const cleanTitle = `${t.title} - ${t.studentName}`.replace(/[\r\n]+/g, ' ');
    const targetUrl = t.youtubeId ? toAbs(t.originalUrl) : toAbs(t.streamUrl);
    lines.push(`#EXTINF:-1,${cleanTitle}`);
    lines.push(targetUrl);
  }

  return `${lines.join('\n')}\n`;
}
