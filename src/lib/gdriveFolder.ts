import {
  detectDirectFileType,
  extractGoogleDriveInfo,
  extractYouTubeId,
  isSafeUrl,
} from './mediaUtils.ts';
import type { SeriesExternalMediaItem } from '../types.ts';

export interface ResolvedDriveAudioEntry {
  fileId: string;
  title: string;
  streamUrl: string;
  originalUrl: string;
}

const NON_AUDIO_EXT_RE =
  /\.(?:jpe?g|png|gif|webp|avif|svg|bmp|pdf|docx?|xlsx?|pptx?|txt|csv|zip|rar|7z|html?|json)$/i;

const IMAGE_EXT_RE = /\.(?:jpe?g|png|gif|webp|avif|svg|bmp)$/i;
const VIDEO_EXT_RE = /\.(?:mp4|webm|m4v|mov)$/i;
const PDF_EXT_RE = /\.(?:pdf)$/i;
const AUDIO_EXT_RE = /\.(?:mp3|wav|ogg|m4a|aac|flac|opus)$/i;

export function extractGoogleDriveFolderId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'drive.google.com') return null;

    const folderMatch = url.pathname.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
    if (folderMatch) return folderMatch[1];

    if (url.pathname === '/folderview' || url.pathname === '/open') {
      const id = url.searchParams.get('id');
      if (id && /^[a-zA-Z0-9_-]{10,}$/.test(id)) return id;
    }
  } catch {
    return null;
  }
  return null;
}

export function parseMultiUrlInput(raw: string | undefined): string[] {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[\r\n;]+|,(?=\s*(?:https?:\/\/|\/api\/))/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function isValidMultiUrlInput(raw: string | undefined): boolean {
  const entries = parseMultiUrlInput(raw);
  return entries.every((entry) => isSafeUrl(entry));
}

export function buildGdriveAudioProxyUrl(fileId: string): string {
  return `/api/public/gdrive-audio/${encodeURIComponent(fileId)}`;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '));
}

export interface ParsedDriveFolderPage {
  files: ResolvedDriveAudioEntry[];
  subfolderIds: string[];
}

export function parseGoogleDriveEmbeddedFolderPage(
  html: string,
  currentFolderId?: string
): ParsedDriveFolderPage {
  const files: ResolvedDriveAudioEntry[] = [];
  const subfolderIds: string[] = [];
  const seenFileIds = new Set<string>();
  const seenFolderIds = new Set<string>();
  if (currentFolderId) seenFolderIds.add(currentFolderId);

  // Strategy 1: Parse flip-entry blocks from drive.google.com/embeddedfolderview
  const entryRegex = /id="entry-([a-zA-Z0-9_-]{10,})"([\s\S]*?)(?=<div[^>]+id="entry-|<\/body>|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const entryId = match[1];
    const block = match[2] || '';

    const folderHrefMatch = block.match(/\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})/i);
    const isFolderEntry =
      Boolean(folderHrefMatch) ||
      /folder\.png|ic_folder|_folder_|alt=["']Folder["']/i.test(block);

    if (isFolderEntry) {
      const subId = folderHrefMatch?.[1] || entryId;
      if (subId && !seenFolderIds.has(subId)) {
        seenFolderIds.add(subId);
        subfolderIds.push(subId);
      }
      continue;
    }

    if (seenFileIds.has(entryId)) continue;
    const titleMatch = block.match(/class="flip-entry-title"[^>]*>([\s\S]*?)<\/div>/i);
    const rawTitle = titleMatch ? stripTags(titleMatch[1]) : '';
    if (rawTitle && NON_AUDIO_EXT_RE.test(rawTitle)) {
      continue;
    }

    seenFileIds.add(entryId);
    files.push({
      fileId: entryId,
      title: rawTitle ? rawTitle.replace(/\.[a-z0-9]{2,5}$/i, '') : `ملف صوتي (${entryId.slice(0, 6)})`,
      streamUrl: buildGdriveAudioProxyUrl(entryId),
      originalUrl: `https://drive.google.com/file/d/${entryId}/view`,
    });
  }

  // Strategy 2: Fallback direct /folders/ID and /file/d/ID links if Drive changes markup
  const folderLinkRegex =
    /href="https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})[^"]*"/gi;
  while ((match = folderLinkRegex.exec(html)) !== null) {
    const subId = match[1];
    if (subId && !seenFolderIds.has(subId)) {
      seenFolderIds.add(subId);
      subfolderIds.push(subId);
    }
  }

  if (files.length === 0) {
    const linkRegex =
      /href="https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
    while ((match = linkRegex.exec(html)) !== null) {
      const fileId = match[1];
      if (seenFileIds.has(fileId)) continue;
      const rawTitle = stripTags(match[2] || '');
      if (rawTitle && NON_AUDIO_EXT_RE.test(rawTitle)) continue;

      seenFileIds.add(fileId);
      files.push({
        fileId,
        title: rawTitle ? rawTitle.replace(/\.[a-z0-9]{2,5}$/i, '') : `ملف صوتي (${fileId.slice(0, 6)})`,
        streamUrl: buildGdriveAudioProxyUrl(fileId),
        originalUrl: `https://drive.google.com/file/d/${fileId}/view`,
      });
    }
  }

  return { files, subfolderIds };
}

export function parseGoogleDriveEmbeddedFolderHtml(html: string): ResolvedDriveAudioEntry[] {
  return parseGoogleDriveEmbeddedFolderPage(html).files;
}

async function fetchSingleGoogleDriveFolderPage(folderId: string): Promise<ParsedDriveFolderPage> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5500);
  try {
    const targetUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) return { files: [], subfolderIds: [] };
    const html = await res.text();
    return parseGoogleDriveEmbeddedFolderPage(html, folderId);
  } catch {
    return { files: [], subfolderIds: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchGoogleDriveFolderAudioFiles(
  rootFolderId: string
): Promise<ResolvedDriveAudioEntry[]> {
  const MAX_DEPTH = 5;
  const MAX_FOLDERS = 40;
  const CONCURRENCY = 4;

  const visitedFolders = new Set<string>([rootFolderId]);
  const seenFileIds = new Set<string>();
  const allFiles: ResolvedDriveAudioEntry[] = [];
  const queue: Array<{ id: string; depth: number }> = [{ id: rootFolderId, depth: 0 }];

  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY);
    const pages = await Promise.all(batch.map((item) => fetchSingleGoogleDriveFolderPage(item.id)));

    for (let i = 0; i < batch.length; i++) {
      const parentDepth = batch[i].depth;
      const page = pages[i];

      for (const file of page.files) {
        if (seenFileIds.has(file.fileId)) continue;
        seenFileIds.add(file.fileId);
        allFiles.push(file);
      }

      if (parentDepth < MAX_DEPTH) {
        for (const subId of page.subfolderIds) {
          if (visitedFolders.has(subId) || visitedFolders.size >= MAX_FOLDERS) continue;
          visitedFolders.add(subId);
          queue.push({ id: subId, depth: parentDepth + 1 });
        }
      }
    }
  }

  return allFiles;
}

function titleFromDirectAudioUrl(rawUrl: string, fallbackPrefix: string, index: number): string {
  try {
    const parsed = new URL(rawUrl);
    const lastSeg = parsed.pathname.split('/').filter(Boolean).pop() || '';
    const decoded = decodeURIComponent(lastSeg).replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    if (decoded && decoded.length >= 2) return decoded;
  } catch {
    // ignore
  }
  return `${fallbackPrefix} ${index + 1}`;
}

export async function resolveMultiAudioSourceEntries(
  rawInput: string | undefined,
  fallbackPrefix: string
): Promise<Array<{ id: string; title: string; streamUrl: string; gdriveFileId: string | null; originalUrl: string }>> {
  const urls = parseMultiUrlInput(rawInput);
  if (urls.length === 0) return [];

  const resolved: Array<{
    id: string;
    title: string;
    streamUrl: string;
    gdriveFileId: string | null;
    originalUrl: string;
  }> = [];
  const seenStreams = new Set<string>();

  for (let idx = 0; idx < urls.length; idx++) {
    const url = urls[idx];
    if (!isSafeUrl(url)) continue;

    const folderId = extractGoogleDriveFolderId(url);
    if (folderId) {
      const folderItems = await fetchGoogleDriveFolderAudioFiles(folderId);
      for (const item of folderItems) {
        if (seenStreams.has(item.streamUrl)) continue;
        seenStreams.add(item.streamUrl);
        resolved.push({
          id: `gdrive-${item.fileId}`,
          title: item.title,
          streamUrl: item.streamUrl,
          gdriveFileId: item.fileId,
          originalUrl: item.originalUrl,
        });
      }
      continue;
    }

    const driveFile = extractGoogleDriveInfo(url);
    if (driveFile && driveFile.kind === 'file') {
      const proxyUrl = buildGdriveAudioProxyUrl(driveFile.fileId);
      if (seenStreams.has(proxyUrl)) continue;
      seenStreams.add(proxyUrl);
      resolved.push({
        id: `gdrive-${driveFile.fileId}`,
        title: `${fallbackPrefix} ${resolved.length + 1}`,
        streamUrl: proxyUrl,
        gdriveFileId: driveFile.fileId,
        originalUrl: url,
      });
      continue;
    }

    if (!seenStreams.has(url)) {
      seenStreams.add(url);
      resolved.push({
        id: `direct-${idx + 1}`,
        title: titleFromDirectAudioUrl(url, fallbackPrefix, resolved.length),
        streamUrl: url,
        gdriveFileId: null,
        originalUrl: url,
      });
    }
  }

  return resolved;
}

function parseGoogleDriveFolderAllEntries(
  html: string,
  currentFolderId?: string
): {
  files: Array<{
    fileId: string;
    title: string;
    kind: 'audio' | 'video' | 'image' | 'pdf' | 'file';
    streamUrl: string;
    embedUrl: string;
    originalUrl: string;
  }>;
  subfolderIds: string[];
} {
  const files: Array<{
    fileId: string;
    title: string;
    kind: 'audio' | 'video' | 'image' | 'pdf' | 'file';
    streamUrl: string;
    embedUrl: string;
    originalUrl: string;
  }> = [];
  const subfolderIds: string[] = [];
  const seenFileIds = new Set<string>();
  const seenFolderIds = new Set<string>();
  if (currentFolderId) seenFolderIds.add(currentFolderId);

  const classifyKind = (rawName: string): 'audio' | 'video' | 'image' | 'pdf' | 'file' => {
    if (AUDIO_EXT_RE.test(rawName)) return 'audio';
    if (VIDEO_EXT_RE.test(rawName)) return 'video';
    if (IMAGE_EXT_RE.test(rawName)) return 'image';
    if (PDF_EXT_RE.test(rawName)) return 'pdf';
    return 'file';
  };

  const entryRegex = /id="entry-([a-zA-Z0-9_-]{10,})"([\s\S]*?)(?=<div[^>]+id="entry-|<\/body>|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const entryId = match[1];
    const block = match[2] || '';
    const folderHrefMatch = block.match(/\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})/i);
    const isFolderEntry =
      Boolean(folderHrefMatch) ||
      /folder\.png|ic_folder|_folder_|alt=["']Folder["']/i.test(block);

    if (isFolderEntry) {
      const subId = folderHrefMatch?.[1] || entryId;
      if (subId && !seenFolderIds.has(subId)) {
        seenFolderIds.add(subId);
        subfolderIds.push(subId);
      }
      continue;
    }

    if (seenFileIds.has(entryId)) continue;
    seenFileIds.add(entryId);
    const titleMatch = block.match(/class="flip-entry-title"[^>]*>([\s\S]*?)<\/div>/i);
    const rawTitle = titleMatch ? stripTags(titleMatch[1]) : '';
    const kind = rawTitle ? classifyKind(rawTitle) : 'audio';
    files.push({
      fileId: entryId,
      title: rawTitle ? rawTitle.replace(/\.[a-z0-9]{2,5}$/i, '') : `مادة سلسلة (${entryId.slice(0, 6)})`,
      kind,
      streamUrl: kind === 'audio' ? buildGdriveAudioProxyUrl(entryId) : '',
      embedUrl: `https://drive.google.com/file/d/${entryId}/preview`,
      originalUrl: `https://drive.google.com/file/d/${entryId}/view`,
    });
  }

  const folderLinkRegex =
    /href="https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})[^"]*"/gi;
  while ((match = folderLinkRegex.exec(html)) !== null) {
    const subId = match[1];
    if (subId && !seenFolderIds.has(subId)) {
      seenFolderIds.add(subId);
      subfolderIds.push(subId);
    }
  }

  return { files, subfolderIds };
}

async function fetchGoogleDriveFolderSeriesMedia(rootFolderId: string) {
  const MAX_DEPTH = 3;
  const MAX_FOLDERS = 20;
  const visitedFolders = new Set<string>([rootFolderId]);
  const seenFileIds = new Set<string>();
  const allFiles: ReturnType<typeof parseGoogleDriveFolderAllEntries>['files'] = [];
  const queue: Array<{ id: string; depth: number }> = [{ id: rootFolderId, depth: 0 }];

  while (queue.length > 0) {
    const batch = queue.splice(0, 4);
    const pages = await Promise.all(
      batch.map(async (item) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5500);
        try {
          const targetUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(item.id)}#list`;
          const res = await fetch(targetUrl, {
            signal: controller.signal,
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
              Accept: 'text/html,application/xhtml+xml',
            },
          });
          if (!res.ok) return { files: [], subfolderIds: [] };
          const html = await res.text();
          return parseGoogleDriveFolderAllEntries(html, item.id);
        } catch {
          return { files: [], subfolderIds: [] };
        } finally {
          clearTimeout(timeoutId);
        }
      })
    );

    for (let i = 0; i < batch.length; i++) {
      const parentDepth = batch[i].depth;
      const page = pages[i];
      for (const file of page.files) {
        if (seenFileIds.has(file.fileId)) continue;
        seenFileIds.add(file.fileId);
        allFiles.push(file);
      }
      if (parentDepth < MAX_DEPTH) {
        for (const subId of page.subfolderIds) {
          if (visitedFolders.has(subId) || visitedFolders.size >= MAX_FOLDERS) continue;
          visitedFolders.add(subId);
          queue.push({ id: subId, depth: parentDepth + 1 });
        }
      }
    }
  }

  return allFiles;
}

export async function resolveSeriesMediaEntries(
  rawInput: string | undefined,
  fallbackPrefix = 'مادة'
): Promise<SeriesExternalMediaItem[]> {
  const urls = parseMultiUrlInput(rawInput);
  if (urls.length === 0) return [];

  const out: SeriesExternalMediaItem[] = [];
  const seenKeys = new Set<string>();

  for (let idx = 0; idx < urls.length; idx++) {
    const url = urls[idx];
    if (!isSafeUrl(url)) continue;

    const folderId = extractGoogleDriveFolderId(url);
    if (folderId) {
      const folderFiles = await fetchGoogleDriveFolderSeriesMedia(folderId);
      for (const item of folderFiles) {
        if (seenKeys.has(item.fileId)) continue;
        seenKeys.add(item.fileId);
        out.push({
          id: `gdrive-${item.fileId}`,
          title: item.title,
          streamUrl: item.streamUrl || buildGdriveAudioProxyUrl(item.fileId),
          embedUrl: item.embedUrl,
          gdriveFileId: item.fileId,
          originalUrl: item.originalUrl,
          kind: item.kind,
        });
      }
      continue;
    }

    const ytId = extractYouTubeId(url);
    if (ytId) {
      const key = `yt-${ytId}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      out.push({
        id: key,
        title: `${fallbackPrefix} ${out.length + 1}`,
        streamUrl: '',
        embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`,
        gdriveFileId: null,
        originalUrl: url,
        kind: 'video',
      });
      continue;
    }

    const drive = extractGoogleDriveInfo(url);
    if (drive) {
      const key = `gdrive-${drive.fileId}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      out.push({
        id: key,
        title: `${fallbackPrefix} ${out.length + 1}`,
        streamUrl: drive.kind === 'file' ? buildGdriveAudioProxyUrl(drive.fileId) : '',
        embedUrl: drive.embedUrl,
        gdriveFileId: drive.fileId,
        originalUrl: url,
        kind: drive.kind === 'presentation' || drive.kind === 'document' ? 'pdf' : 'file',
      });
      continue;
    }

    if (seenKeys.has(url)) continue;
    seenKeys.add(url);
    const direct = detectDirectFileType(url);
    const kind: SeriesExternalMediaItem['kind'] =
      direct?.contentType === 'audio'
        ? 'audio'
        : direct?.contentType === 'video'
          ? 'video'
          : direct?.contentType === 'image'
            ? 'image'
            : direct?.contentType === 'pdf' || direct?.contentType === 'presentation'
              ? 'pdf'
              : 'audio';
    out.push({
      id: `direct-${idx + 1}`,
      title: titleFromDirectAudioUrl(url, fallbackPrefix, out.length),
      streamUrl: kind === 'audio' ? url : '',
      embedUrl: url,
      gdriveFileId: null,
      originalUrl: url,
      kind,
    });
  }

  return out;
}

