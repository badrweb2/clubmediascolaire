import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebReadableStream } from 'node:stream/web';
import { createServer as createViteServer } from 'vite';
import crypto from 'node:crypto';
import {
  buildPublicWorkVisibilitySql,
  db,
  getCategoriesWithCounts,
  getPublicSiteStats,
  getSettings,
  initDatabase,
  mapWorkRow,
  recordAuditLog,
} from './server/db.ts';
import { getSamplePdf, getSampleWav } from './server/samples.ts';
import {
  createAdminSession,
  getAdminUserByUsername,
  getEnvAdminUsername,
  hasClaimedAdminUser,
  hasReqPermission,
  hashPassword,
  inspectExternalMediaUrl,
  isAssistantTeacherOnly,
  isEnvAdminConfigured,
  parseStoredPermissions,
  requireAdmin,
  requireAnyPermission,
  requirePermission,
  revokeAdminSession,
  safeTextCompare,
  sanitizePermissions,
  verifyAdminToken,
  verifyPasswordHash,
} from './server/security.ts';
import type { AdminRequest } from './server/security.ts';
import {
  isSafeUrl,
  normalizeImageUrl,
  parseMediaUrlClient,
  sanitizeCustomUrlSlug,
} from './src/lib/mediaUtils.ts';
import {
  isValidMultiUrlInput,
  parseMultiUrlInput,
  resolveMultiAudioSourceEntries,
  resolveSeriesMediaEntries,
} from './src/lib/gdriveFolder.ts';
import {
  ALL_ADMIN_PERMISSIONS,
  SETTING_KEYS,
  VALID_ANNOUNCEMENT_SPEEDS,
  VALID_CERT_THEMES,
  VALID_CLUBS_PLACEMENTS,
  VALID_CLUBS_STYLES,
  VALID_COMMENTS_PLACEMENTS,
  VALID_COMMENTS_STYLES,
  VALID_COMPETITIONS_PLACEMENTS,
  VALID_COMPETITIONS_STYLES,
  VALID_EVENTS_CARD_RADII,
  VALID_EVENTS_CARD_SHADOWS,
  VALID_EVENTS_CARD_THEMES,
  VALID_EVENTS_FONT_SIZES,
  VALID_EVENTS_PLACEMENTS,
  VALID_EVENTS_STYLES,
  VALID_FONT_FAMILIES,
  VALID_FONT_SIZE_SCALES,
  VALID_GALLERY_LAYOUT_MODES,
  VALID_HEADING_FONT_FAMILIES,
  VALID_HEADING_WEIGHTS,
  VALID_HOME_PROMO_VIDEO_PLACEMENTS,
  VALID_HOME_SECTION_LIMITS,
  VALID_HONOR_ROLL_PLACEMENTS,
  VALID_HONOR_ROLL_STYLES,
  VALID_JINGLE_FREQUENCIES,
  VALID_RADIO_FONT_SCALES,
  VALID_RADIO_REQUESTS_PLACEMENTS,
  VALID_RADIO_REQUESTS_STYLES,
  VALID_RADIO_SCHEDULE_PLACEMENTS,
  VALID_RADIO_SCHEDULE_STYLES,
  VALID_RADIO_THEMES,
  VALID_SERIES_NAV_POSITIONS,
  VALID_SERIES_PLACEMENTS,
  VALID_SERIES_STYLES,
  VALID_SOCIAL_ICONS,
  VALID_UI_SOUND_PRESETS,
  computeStudentBadgeStats,
  doesWorkMatchClub,
  isSafeSocialUrl,
  isSettingEnabled,
  isValidHexColor,
  parseClubsListJson,
  parseCompetitionsJson,
  parseEventsCalendarJson,
  parseRadioScheduleJson,
  parseSeriesItemsJson,
  parseStudentBadgesJson,
  resolveEffectiveCompetitionStatus,
} from './src/lib/settingsDefaults.ts';
import { applyOgMetadataToHtml, resolveOgMetadataForRoute } from './src/lib/ogMeta.ts';
import {
  assemblePublicRadioTracks,
  buildRadioM3uPlaylist,
  extractRadioTracksFromWorks,
  resolveRadioExternalTracks,
  resolveRadioJingles,
  selectRadioCategoryIds,
} from './src/lib/radioFeed.ts';
import { isSafeBackgroundValue, normalizeBackgroundValue } from './src/lib/themePresets.ts';
import type {
  AdminUserSummary,
  AuditLogItem,
  CompetitionPublicView,
  ContentType,
  ExtraMediaItem,
  HonorRollEntry,
  PublishStatus,
  RadioRequestItem,
  RadioTickerExtra,
  SourceMethod,
  TermReportData,
  WorkCommentItem,
  WorkItem,
} from './src/types.ts';

initDatabase();

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '5mb' }));

const VALID_CONTENT_TYPES: ContentType[] = [
  'video',
  'audio',
  'image',
  'pdf',
  'presentation',
  'project',
];
const VALID_SOURCE_METHODS: SourceMethod[] = ['gdrive', 'direct', 'youtube', 'project_bundle'];
const VALID_STATUSES: PublishStatus[] = ['published', 'draft', 'pending_review', 'scheduled'];
const CUSTOM_WORK_ORDER_SQL =
  'CASE WHEN w.sort_order > 0 THEN 0 ELSE 1 END ASC, w.sort_order ASC, w.publish_date DESC, w.id DESC';

function queryWorksWithJoins(whereClause: string, params: Array<string | number>, orderBy: string, limit?: number) {
  const limitSql = typeof limit === 'number' ? `LIMIT ${Math.max(1, Math.min(200, limit))}` : '';
  const sql = `
    SELECT w.*,
           c.name AS category_name,
           sc.name AS subcategory_name,
           (SELECT COUNT(*) FROM work_comments wc WHERE wc.work_id = w.id AND wc.status = 'approved') AS comments_count
    FROM work_items w
    LEFT JOIN categories c ON c.id = w.category_id
    LEFT JOIN categories sc ON sc.id = w.subcategory_id
    ${whereClause}
    ORDER BY ${orderBy}
    ${limitSql}
  `;
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map(mapWorkRow);
}

function getCategoryTreeIds(categoryId: number): number[] {
  const children = db
    .prepare('SELECT id FROM categories WHERE parent_id = ?')
    .all(categoryId) as Array<{ id: number }>;
  return Array.from(new Set([categoryId, ...children.map((c) => Number(c.id))]));
}

function buildCategoryFilterSql(categoryIds: number[]): { sql: string; params: number[] } {
  const uniqueIds = Array.from(new Set(categoryIds.filter((n) => Number.isInteger(n) && n > 0)));
  if (uniqueIds.length === 0) return { sql: '1 = 0', params: [] };
  const placeholders = uniqueIds.map(() => '?').join(', ');
  const sql = `(
    w.category_id IN (${placeholders})
    OR w.subcategory_id IN (${placeholders})
    OR (json_valid(w.extra_category_ids) AND EXISTS (
      SELECT 1 FROM json_each(w.extra_category_ids)
      WHERE CAST(value AS INTEGER) IN (${placeholders})
    ))
  )`;
  return { sql, params: [...uniqueIds, ...uniqueIds, ...uniqueIds] };
}

function getCornerCategoryIds(matchType: 'audio' | 'art' | 'video' | 'project'): number[] {
  const cats = db.prepare('SELECT id, slug, name, parent_id FROM categories').all() as Array<{
    id: number;
    slug: string;
    name: string;
    parent_id: number | null;
  }>;
  const mains = cats.filter((c) => c.parent_id === null);
  let targetRoots: number[] = [];
  if (matchType === 'audio') {
    const m = mains.find((c) => c.slug === 'audio-radio') || mains.find((c) => /إذاعة|صوت/.test(c.name));
    if (m) targetRoots = [Number(m.id)];
  } else if (matchType === 'art') {
    const m = mains.find((c) => c.slug === 'arts-photos') || mains.find((c) => /فنون|تشكيلية|صور/.test(c.name));
    if (m) targetRoots = [Number(m.id)];
  } else if (matchType === 'video') {
    const m = mains.find((c) => c.slug === 'videos') || mains.find((c) => /فيديو/.test(c.name));
    if (m) targetRoots = [Number(m.id)];
  } else if (matchType === 'project') {
    targetRoots = mains
      .filter((c) => c.slug === 'projects' || c.slug === 'research-presentations' || /مشاريع|ابتكار|عروض|بحوث/.test(c.name))
      .map((c) => Number(c.id));
  }
  if (targetRoots.length === 0) return [];
  const rootSet = new Set(targetRoots);
  const allIds = [...targetRoots];
  for (const c of cats) {
    if (c.parent_id && rootSet.has(Number(c.parent_id))) {
      allIds.push(Number(c.id));
    }
  }
  return allIds;
}

// ---------- Self-contained Sample Media Endpoints ----------
app.get('/api/samples/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (filename.endsWith('.wav')) {
    const wav = getSampleWav(filename);
    if (!wav) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(wav.length));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(wav);
    return;
  }
  if (filename.endsWith('.pdf')) {
    const pdf = getSamplePdf(filename);
    if (!pdf) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', String(pdf.length));
    res.send(pdf);
    return;
  }
  res.status(404).send('Not found');
});

// ---------- Public Visitor Endpoints (Published Content Only) ----------
app.get('/api/public/bootstrap', async (_req, res) => {
  const settings = getSettings();
  const categories = getCategoriesWithCounts(true);
  const vis = buildPublicWorkVisibilitySql('w.');

  const latest = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.embed_status != 'blocked'`,
    [...vis.params],
    CUSTOM_WORK_ORDER_SQL,
    8
  );
  const mostViewed = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.embed_status != 'blocked'`,
    [...vis.params],
    'w.views_count DESC, w.id DESC',
    8
  );
  const featured = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.featured = 1 AND w.embed_status != 'blocked'`,
    [...vis.params],
    CUSTOM_WORK_ORDER_SQL,
    8
  );
  const radioIds = getCornerCategoryIds('audio');
  const radioFilter = buildCategoryFilterSql(radioIds);
  const radioCorner = radioIds.length
    ? queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND ${radioFilter.sql}`,
        [...vis.params, ...radioFilter.params],
        CUSTOM_WORK_ORDER_SQL,
        8
      )
    : [];

  const artIds = getCornerCategoryIds('art');
  const artFilter = buildCategoryFilterSql(artIds);
  const artCorner = artIds.length
    ? queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND ${artFilter.sql}`,
        [...vis.params, ...artFilter.params],
        CUSTOM_WORK_ORDER_SQL,
        8
      )
    : [];

  const videoIds = getCornerCategoryIds('video');
  const videoFilter = buildCategoryFilterSql(videoIds);
  const videoCorner = videoIds.length
    ? queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND ${videoFilter.sql}`,
        [...vis.params, ...videoFilter.params],
        CUSTOM_WORK_ORDER_SQL,
        8
      )
    : [];

  const projectIds = getCornerCategoryIds('project');
  const projectFilter = buildCategoryFilterSql(projectIds);
  const projectCorner = projectIds.length
    ? queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND ${projectFilter.sql}`,
        [...vis.params, ...projectFilter.params],
        CUSTOM_WORK_ORDER_SQL,
        8
      )
    : [];

  const siteStats = getPublicSiteStats();
  const globalAudioIntros = (settings.global_audio_intro_url || '').trim()
    ? await resolveMultiAudioSourceEntries(settings.global_audio_intro_url, 'مقدمة صوتية')
        .then((entries) => entries.map((e) => e.streamUrl).filter(Boolean))
        .catch(() => [])
    : [];

  res.json({
    settings,
    categories,
    siteStats,
    globalAudioIntros,
    sections: {
      latest,
      mostViewed,
      featured,
      radioCorner,
      artCorner,
      videoCorner,
      projectCorner,
    },
  });
});

async function loadPublicRadioPayload() {
  const settings = getSettings();
  const hasExternalSource = parseMultiUrlInput(settings.radio_gdrive_audio_url).length > 0;
  let workTracks: ReturnType<typeof extractRadioTracksFromWorks> = [];
  const vis = buildPublicWorkVisibilitySql('w.');

  if (!hasExternalSource) {
    const categories = getCategoriesWithCounts(true);
    const radioCatIds = selectRadioCategoryIds(categories, settings.radio_category_ids_json);
    const includeVideo = isSettingEnabled(settings.radio_include_video_as_audio);

    let works: WorkItem[] = [];
    if (radioCatIds.length > 0) {
      const radioFilter = buildCategoryFilterSql(radioCatIds);
      works = queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND ${radioFilter.sql}`,
        [...vis.params, ...radioFilter.params],
        CUSTOM_WORK_ORDER_SQL
      );
    } else {
      works = queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND w.content_type = 'audio'`,
        [...vis.params],
        CUSTOM_WORK_ORDER_SQL
      );
    }

    workTracks = extractRadioTracksFromWorks(works, includeVideo);
  }

  const [externalTracks, jingles] = await Promise.all([
    resolveRadioExternalTracks(settings.radio_gdrive_audio_url, settings.radio_station_name),
    resolveRadioJingles(settings.radio_jingle_url),
  ]);
  const { tracks, externalOnly } = assemblePublicRadioTracks(
    settings.radio_gdrive_audio_url,
    externalTracks,
    workTracks
  );

  const approvedTickerExtras: RadioTickerExtra[] = [];
  if (isSettingEnabled(settings.radio_ticker_include_requests)) {
    const reqRows = db
      .prepare(
        `SELECT sender_name, request_type, target_person, message FROM radio_requests WHERE status = 'approved' ORDER BY id DESC LIMIT 8`
      )
      .all() as Array<{
      sender_name: string;
      request_type: string;
      target_person: string;
      message: string;
    }>;
    for (const r of reqRows) {
      const prefix =
        r.request_type === 'dedication'
          ? `💌 إهداء من ${r.sender_name}${r.target_person ? ` إلى ${r.target_person}` : ''}:`
          : `💡 اقتراح إذاعي من ${r.sender_name}:`;
      approvedTickerExtras.push({ text: `${prefix} ${r.message}`, source: 'request' });
    }
  }
  if (isSettingEnabled(settings.radio_ticker_include_comments) && isSettingEnabled(settings.comments_enabled)) {
    const commentRows = db
      .prepare(
        `SELECT wc.author_name, wc.message, w.title AS work_title
         FROM work_comments wc
         JOIN work_items w ON w.id = wc.work_id
         WHERE wc.status = 'approved' AND ${vis.sql}
         ORDER BY wc.id DESC LIMIT 8`
      )
      .all(...vis.params) as Array<{
      author_name: string;
      message: string;
      work_title: string;
    }>;
    for (const c of commentRows) {
      approvedTickerExtras.push({
        text: `🌟 تشجيع من ${c.author_name} حول «${c.work_title}»: ${c.message}`,
        source: 'comment',
      });
    }
  }

  return { settings, tracks, jingles, externalOnly, approvedTickerExtras };
}

app.get('/api/public/radio', async (_req, res) => {
  const { settings, tracks, jingles, externalOnly, approvedTickerExtras } = await loadPublicRadioPayload();
  res.json({
    station: {
      name: settings.radio_station_name,
      subtitle: settings.radio_station_subtitle,
      ticker: settings.radio_ticker_text,
      theme: settings.radio_theme,
      logo_url: settings.radio_logo_url,
      on_air_image_url: settings.radio_on_air_image_url || '',
      live_stream_url: settings.radio_live_stream_url,
      live_active: isSettingEnabled(settings.radio_live_active),
      jingle_url: settings.radio_jingle_url,
      jingle_frequency: settings.radio_jingle_frequency || '1',
      badge_visible: isSettingEnabled(settings.radio_badge_visible),
      badge_text: settings.radio_badge_text || '98.4 FM • ON AIR',
      gdrive_audio_url: settings.radio_gdrive_audio_url,
      gdrive_only: externalOnly,
      pinned_below_announcement: settings.radio_pinned_below_announcement === '1',
      effects_enabled: isSettingEnabled(settings.radio_effects_enabled),
      shuffle_enabled: isSettingEnabled(settings.radio_shuffle_enabled),
      show_visualizer: isSettingEnabled(settings.radio_show_visualizer),
      include_video_as_audio: isSettingEnabled(settings.radio_include_video_as_audio),
      ticker_include_requests: isSettingEnabled(settings.radio_ticker_include_requests),
      ticker_include_comments: isSettingEnabled(settings.radio_ticker_include_comments),
      font_scale: settings.radio_font_scale || 'normal',
      requests_font_scale: settings.radio_requests_font_scale || 'normal',
      ticker_speed: settings.radio_ticker_speed || 'normal',
      ticker_marquee: isSettingEnabled(settings.radio_ticker_marquee),
    },
    approvedTickerExtras,
    tracks,
    jingles,
    total: tracks.length,
  });
});

app.get('/api/public/radio.m3u', async (req, res) => {
  const { settings, tracks } = await loadPublicRadioPayload();
  const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
  const m3u = buildRadioM3uPlaylist(tracks, settings, origin);
  res.setHeader('Content-Type', 'audio/x-mpegurl; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="radio-bara3im-aljanoub.m3u"');
  res.send(m3u);
});

app.get('/api/public/gdrive-audio/:fileId', async (req, res) => {
  const fileId = String(req.params.fileId || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,80}$/.test(fileId)) {
    res.status(400).json({ error: 'معرّف ملف Google Drive غير صالح.' });
    return;
  }

  const reqHeaders: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  };
  if (typeof req.headers.range === 'string' && req.headers.range) {
    reqHeaders.Range = req.headers.range;
  }

  const candidateUrls = [
    `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}&confirm=t`,
  ];

  for (const candidateUrl of candidateUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const upstream = await fetch(candidateUrl, {
        headers: reqHeaders,
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timer);

      const contentType = upstream.headers.get('content-type') || '';
      if (!upstream.ok || contentType.toLowerCase().includes('text/html')) {
        continue;
      }

      res.status(upstream.status);
      res.setHeader(
        'Content-Type',
        contentType && !contentType.includes('octet-stream') ? contentType : 'audio/mpeg'
      );
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=1800');

      if (!upstream.body) {
        res.end();
        return;
      }
      const nodeStream = Readable.fromWeb(upstream.body as unknown as NodeWebReadableStream);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
      });
      nodeStream.pipe(res);
      return;
    } catch {
      clearTimeout(timer);
    }
  }

  res.status(502).json({
    error: 'تعذر تشغيل الملف الصوتي من Google Drive. تأكد من تفعيل مشاركة الملف أو المجلد للعموم.',
  });
});

app.post('/api/public/visit', (req, res) => {
  const pathVal = typeof req.body?.path === 'string' ? req.body.path.slice(0, 120) : '/';
  const visitorHash =
    typeof req.body?.visitor_id === 'string' ? req.body.visitor_id.trim().slice(0, 64) : '';
  db.prepare(`INSERT INTO platform_visits (visit_date, path, visitor_hash) VALUES (date('now'), ?, ?)`).run(
    pathVal,
    visitorHash
  );
  res.json({ ok: true, siteStats: getPublicSiteStats() });
});

app.get('/api/public/works', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const contentType = typeof req.query.contentType === 'string' ? req.query.contentType.trim() : '';
  const gradeLevel = typeof req.query.gradeLevel === 'string' ? req.query.gradeLevel.trim() : '';
  const seriesId = typeof req.query.seriesId === 'string' ? req.query.seriesId.trim() : '';
  const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom.trim() : '';
  const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'custom';

  const vis = buildPublicWorkVisibilitySql('w.');
  const conditions: string[] = [vis.sql, `w.embed_status != 'blocked'`];
  const params: Array<string | number> = [...vis.params];

  if (q) {
    conditions.push(`(
      w.title LIKE ? OR
      w.description LIKE ? OR
      w.student_name LIKE ? OR
      w.keywords LIKE ?
    )`);
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (categoryId && Number.isFinite(categoryId)) {
    const catFilter = buildCategoryFilterSql(getCategoryTreeIds(categoryId));
    conditions.push(catFilter.sql);
    params.push(...catFilter.params);
  }
  if (contentType && VALID_CONTENT_TYPES.includes(contentType as ContentType)) {
    conditions.push(`w.content_type = ?`);
    params.push(contentType);
  }
  if (gradeLevel) {
    conditions.push(`w.grade_level = ?`);
    params.push(gradeLevel);
  }
  if (seriesId) {
    conditions.push(`w.series_id = ?`);
    params.push(seriesId);
  }
  if (dateFrom) {
    conditions.push(`w.publish_date >= ?`);
    params.push(dateFrom);
  }
  if (dateTo) {
    conditions.push(`w.publish_date <= ?`);
    params.push(dateTo);
  }

  let orderBy = CUSTOM_WORK_ORDER_SQL;
  if (sort === 'newest') orderBy = 'w.publish_date DESC, w.id DESC';
  else if (sort === 'views') orderBy = 'w.views_count DESC, w.id DESC';
  else if (sort === 'oldest') orderBy = 'w.publish_date ASC, w.id ASC';

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const items = queryWorksWithJoins(whereClause, params, orderBy);
  res.json({ items });
});

function buildPublicWorkDetailPayload(item: WorkItem) {
  const settings = getSettings();
  const vis = buildPublicWorkVisibilitySql('w.');
  const relIds = [
    item.category_id,
    ...(item.subcategory_id ? [item.subcategory_id] : []),
    ...item.extra_category_ids,
  ];
  const relFilter = buildCategoryFilterSql(relIds);
  const related = queryWorksWithJoins(
    `WHERE w.id != ? AND ${vis.sql} AND w.embed_status != 'blocked' AND ${relFilter.sql}`,
    [item.id, ...vis.params, ...relFilter.params],
    'w.views_count DESC, w.publish_date DESC',
    4
  );

  const commentLimitRaw = Number(settings.comments_limit);
  const commentLimit = Number.isFinite(commentLimitRaw)
    ? Math.max(1, Math.min(50, Math.floor(commentLimitRaw)))
    : 20;
  const comments = isSettingEnabled(settings.comments_enabled)
    ? (db
        .prepare(
          `SELECT id, work_id, author_name, author_role, message, status, admin_note, created_at
           FROM work_comments WHERE work_id = ? AND status = 'approved' ORDER BY id DESC LIMIT ?`
        )
        .all(item.id, commentLimit) as unknown as WorkCommentItem[])
    : [];

  let seriesInfo: ReturnType<typeof parseSeriesItemsJson>[number] | null = null;
  let seriesWorks: WorkItem[] = [];
  if (item.series_id && isSettingEnabled(settings.series_enabled)) {
    const allSeries = parseSeriesItemsJson(settings.series_items_json);
    const found = allSeries.find((s) => s.id === item.series_id && s.enabled);
    if (found) {
      seriesInfo = found;
      seriesWorks = queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND w.series_id = ?`,
        [...vis.params, item.series_id],
        'w.series_order ASC, w.id ASC'
      );
    }
  }

  const matchingClubs = isSettingEnabled(settings.clubs_enabled)
    ? parseClubsListJson(settings.clubs_list_json).filter((c) => c.enabled && doesWorkMatchClub(item, c))
    : [];

  return { item, related, comments, seriesInfo, seriesWorks, matchingClubs };
}

function resolvePublicWorkMatch(params: {
  idParam?: string;
  typeParam?: string;
  pathParam?: string;
}): WorkItem | null {
  const vis = buildPublicWorkVisibilitySql('w.');
  const rawType = typeof params.typeParam === 'string' ? params.typeParam.trim() : '';
  const validType = VALID_CONTENT_TYPES.includes(rawType as ContentType) ? rawType : '';
  const cleanSlugPath = sanitizeCustomUrlSlug(params.pathParam || '');

  // 1) Exact match by custom url_slug (e.g. "128/nature" or "2/jeux")
  if (cleanSlugPath) {
    const exactBySlug = queryWorksWithJoins(
      `WHERE w.url_slug = ? AND ${vis.sql} AND w.embed_status != 'blocked'`,
      [cleanSlugPath, ...vis.params],
      validType ? `CASE WHEN w.content_type = '${validType}' THEN 0 ELSE 1 END, w.id DESC` : 'w.id DESC',
      1
    );
    if (exactBySlug.length > 0) return exactBySlug[0];
  }

  // 2) Numeric ID from idParam or leading segment of pathParam
  const idCandidateRaw = params.idParam || (cleanSlugPath ? cleanSlugPath.split('/')[0] : '');
  const numericId = Number(idCandidateRaw);
  if (Number.isInteger(numericId) && numericId > 0) {
    const byId = queryWorksWithJoins(
      `WHERE w.id = ? AND ${vis.sql} AND w.embed_status != 'blocked'`,
      [numericId, ...vis.params],
      'w.id DESC',
      1
    );
    if (byId.length > 0) return byId[0];
  }

  // 3) Single-segment slug fallback from idParam
  const fallbackSlug = sanitizeCustomUrlSlug(params.idParam || '');
  if (fallbackSlug) {
    const bySlug = queryWorksWithJoins(
      `WHERE w.url_slug = ? AND ${vis.sql} AND w.embed_status != 'blocked'`,
      [fallbackSlug, ...vis.params],
      'w.id DESC',
      1
    );
    if (bySlug.length > 0) return bySlug[0];
  }

  return null;
}

app.get('/api/public/works/resolve', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const idParam = typeof req.query.id === 'string' ? req.query.id : '';
  const typeParam = typeof req.query.type === 'string' ? req.query.type : '';
  const pathParam = typeof req.query.path === 'string' ? req.query.path : '';
  if (!idParam && !pathParam) {
    res.status(400).json({ error: 'معرف الإنتاج غير صالح.' });
    return;
  }
  const item = resolvePublicWorkMatch({ idParam, typeParam, pathParam });
  if (!item) {
    res.status(404).json({ error: 'الإنتاج المطلوب غير متاح.' });
    return;
  }
  res.json(buildPublicWorkDetailPayload(item));
});

app.get('/api/public/works/:id', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const rawIdOrSlug = String(req.params.id || '').trim();
  if (!rawIdOrSlug) {
    res.status(400).json({ error: 'معرف الإنتاج غير صالح.' });
    return;
  }
  const item = resolvePublicWorkMatch({ idParam: rawIdOrSlug });
  if (!item) {
    res.status(404).json({ error: 'الإنتاج المطلوب غير متاح.' });
    return;
  }
  res.json(buildPublicWorkDetailPayload(item));
});

app.post('/api/public/works/:id/comments', (req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.comments_enabled)) {
    res.status(403).json({ error: 'تم تعطيل التعليقات التشجيعية حالياً من إعدادات المنصة.' });
    return;
  }
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف الإنتاج غير صالح.' });
    return;
  }
  const vis = buildPublicWorkVisibilitySql('');
  const exists = db
    .prepare(`SELECT id FROM work_items WHERE id = ? AND ${vis.sql}`)
    .get(id, ...vis.params) as { id: number } | undefined;
  if (!exists) {
    res.status(404).json({ error: 'الإنتاج المطلوب غير موجود أو غير منشور حالياً.' });
    return;
  }

  const authorName = typeof req.body?.author_name === 'string' ? req.body.author_name.trim().slice(0, 80) : '';
  const authorRole = typeof req.body?.author_role === 'string' ? req.body.author_role.trim().slice(0, 60) : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 450) : '';

  if (authorName.length < 2) {
    res.status(400).json({ error: 'يرجى كتابة الاسم (حرفان على الأقل).' });
    return;
  }
  if (message.length < 3) {
    res.status(400).json({ error: 'يرجى كتابة العبارة التشجيعية (3 أحرف على الأقل).' });
    return;
  }

  const autoApprove = settings.comments_auto_approve === '1';
  const commentStatus = autoApprove ? 'approved' : 'pending';
  const result = db
    .prepare(
      `INSERT INTO work_comments (work_id, author_name, author_role, message, status)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(id, authorName, authorRole, message, commentStatus);

  res.status(201).json({
    ok: true,
    id: Number(result.lastInsertRowid),
    status: commentStatus,
    message: autoApprove
      ? 'تم نشر عبارتك التشجيعية بنجاح!'
      : 'تم إرسال رسالتك التشجيعية بنجاح، وستظهر مباشرة بعد مراجعتها واعتمادها من الإدارة.',
  });
});

app.get('/api/public/series', async (_req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.series_enabled)) {
    res.json({ enabled: false, items: [] });
    return;
  }
  const seriesList = parseSeriesItemsJson(settings.series_items_json).filter((s) => s.enabled);
  const vis = buildPublicWorkVisibilitySql('w.');
  const allWorks = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND w.series_id != ''`,
    [...vis.params],
    'w.series_order ASC, w.id ASC'
  );
  const items = await Promise.all(
    seriesList.map(async (series) => {
      const externalMedia = series.media_url
        ? await resolveSeriesMediaEntries(series.media_url, series.title || 'مادة').catch(() => [])
        : [];
      return {
        ...series,
        works: allWorks.filter((w) => w.series_id === series.id),
        external_media: externalMedia,
      };
    })
  );
  res.json({ enabled: true, items });
});

app.get('/api/public/clubs', (_req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.clubs_enabled)) {
    res.json({ enabled: false, items: [] });
    return;
  }
  const clubs = parseClubsListJson(settings.clubs_list_json).filter((c) => c.enabled);
  const vis = buildPublicWorkVisibilitySql('w.');
  const allWorks = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.embed_status != 'blocked'`,
    [...vis.params],
    CUSTOM_WORK_ORDER_SQL
  );
  const items = clubs.map((club) => ({
    ...club,
    works: allWorks.filter((w) => doesWorkMatchClub(w, club)),
  }));
  res.json({ enabled: true, items });
});

app.get('/api/public/competitions', (req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.competitions_enabled)) {
    res.json({ enabled: false, items: [] });
    return;
  }
  const voterIdRaw = typeof req.query.voterId === 'string' ? req.query.voterId.trim().slice(0, 80) : '';
  const voterHash = voterIdRaw
    ? crypto.createHash('sha256').update(voterIdRaw).digest('hex').slice(0, 48)
    : '';
  const competitions = parseCompetitionsJson(settings.competitions_json).filter((c) => c.enabled);
  const vis = buildPublicWorkVisibilitySql('w.');
  const allWorks = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.embed_status != 'blocked'`,
    [...vis.params],
    CUSTOM_WORK_ORDER_SQL
  );
  const workById = new Map<number, WorkItem>(allWorks.map((w) => [w.id, w]));

  const voteCountsRows = db
    .prepare(`SELECT competition_id, work_id, COUNT(*) AS cnt FROM competition_votes GROUP BY competition_id, work_id`)
    .all() as Array<{ competition_id: string; work_id: number; cnt: number }>;

  const votesMap = new Map<string, Map<number, number>>();
  for (const r of voteCountsRows) {
    let compMap = votesMap.get(r.competition_id);
    if (!compMap) {
      compMap = new Map<number, number>();
      votesMap.set(r.competition_id, compMap);
    }
    compMap.set(Number(r.work_id), Number(r.cnt));
  }

  const userVotes = new Map<string, number>();
  if (voterHash) {
    const uRows = db
      .prepare(`SELECT competition_id, work_id FROM competition_votes WHERE voter_hash = ?`)
      .all(voterHash) as Array<{ competition_id: string; work_id: number }>;
    for (const ur of uRows) userVotes.set(ur.competition_id, Number(ur.work_id));
  }

  const items: CompetitionPublicView[] = competitions.map((comp) => {
    const compVotes = votesMap.get(comp.id);
    const nominees = comp.work_ids
      .map((wid) => workById.get(wid))
      .filter((w): w is WorkItem => Boolean(w))
      .map((work) => ({
        work,
        votes: compVotes?.get(work.id) || 0,
      }))
      .sort((a, b) => b.votes - a.votes || a.work.id - b.work.id);

    const totalVotes = nominees.reduce((sum, n) => sum + n.votes, 0);
    const effectiveStatus = resolveEffectiveCompetitionStatus(comp);
    return {
      ...comp,
      effective_status: effectiveStatus,
      total_votes: totalVotes,
      user_voted_work_id: userVotes.get(comp.id) ?? null,
      nominees,
    };
  });

  res.json({ enabled: true, items });
});

app.post('/api/public/competitions/:id/vote', (req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.competitions_enabled) || !isSettingEnabled(settings.competitions_allow_voting)) {
    res.status(403).json({ error: 'التصويت التفاعلي مغلق حالياً من الإعدادات.' });
    return;
  }
  const competitionId = String(req.params.id || '').trim().slice(0, 60);
  const workId = Number(req.body?.work_id);
  const clientVisitorId =
    typeof req.body?.voter_id === 'string' ? req.body.voter_id.trim().slice(0, 80) : '';

  if (!competitionId || !Number.isInteger(workId) || workId <= 0) {
    res.status(400).json({ error: 'بيانات التصويت غير صالحة.' });
    return;
  }

  const competitions = parseCompetitionsJson(settings.competitions_json);
  const comp = competitions.find((c) => c.id === competitionId && c.enabled);
  if (!comp) {
    res.status(404).json({ error: 'المسابقة غير موجودة أو غير مفعلة.' });
    return;
  }
  const effectiveStatus = resolveEffectiveCompetitionStatus(comp);
  if (effectiveStatus !== 'active') {
    res.status(400).json({ error: 'هذه المسابقة ليست مفتوحة للتصويت حالياً.' });
    return;
  }
  if (!comp.work_ids.includes(workId)) {
    res.status(400).json({ error: 'الإنتاج المحدد غير مرشح ضمن هذه المسابقة.' });
    return;
  }

  const voterSeed =
    clientVisitorId || `${req.ip || 'anon'}::${String(req.headers['user-agent'] || '').slice(0, 80)}`;
  const voterHash = crypto.createHash('sha256').update(voterSeed).digest('hex').slice(0, 48);

  const existing = db
    .prepare(`SELECT id, work_id FROM competition_votes WHERE competition_id = ? AND voter_hash = ?`)
    .get(competitionId, voterHash) as { id: number; work_id: number } | undefined;

  if (existing) {
    res.status(409).json({
      error: 'تم تسجيل تصويتك مسبقاً في هذه المسابقة من نفس المتصفح.',
      voted_work_id: Number(existing.work_id),
    });
    return;
  }

  db.prepare(
    `INSERT INTO competition_votes (competition_id, work_id, voter_hash) VALUES (?, ?, ?)`
  ).run(competitionId, workId, voterHash);

  res.status(201).json({
    ok: true,
    competition_id: competitionId,
    voted_work_id: workId,
    message: 'تم تسجيل صوتك التشجيعي بنجاح! شكراً لمشاركتك.',
  });
});

app.post('/api/public/works/:id/view', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID' });
    return;
  }
  const vis = buildPublicWorkVisibilitySql('');
  const result = db
    .prepare(`UPDATE work_items SET views_count = views_count + 1 WHERE id = ? AND ${vis.sql}`)
    .run(id, ...vis.params);
  const row = db
    .prepare('SELECT views_count FROM work_items WHERE id = ?')
    .get(id) as { views_count: number } | undefined;
  res.json({ ok: result.changes > 0, views_count: Number(row?.views_count || 0) });
});

app.post('/api/public/works/:id/like', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف الإنتاج غير صالح.' });
    return;
  }
  const vis = buildPublicWorkVisibilitySql('');
  const isUnlike = req.body?.action === 'unlike';
  const result = isUnlike
    ? db
        .prepare(
          `UPDATE work_items SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END WHERE id = ? AND ${vis.sql}`
        )
        .run(id, ...vis.params)
    : db
        .prepare(`UPDATE work_items SET likes_count = likes_count + 1 WHERE id = ? AND ${vis.sql}`)
        .run(id, ...vis.params);
  const row = db
    .prepare('SELECT likes_count FROM work_items WHERE id = ?')
    .get(id) as { likes_count: number } | undefined;
  res.json({ ok: result.changes > 0, likes_count: Number(row?.likes_count || 0) });
});

app.post('/api/public/works/:id/unlike', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف الإنتاج غير صالح.' });
    return;
  }
  const vis = buildPublicWorkVisibilitySql('');
  const result = db
    .prepare(
      `UPDATE work_items SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END WHERE id = ? AND ${vis.sql}`
    )
    .run(id, ...vis.params);
  const row = db
    .prepare('SELECT likes_count FROM work_items WHERE id = ?')
    .get(id) as { likes_count: number } | undefined;
  res.json({ ok: result.changes > 0, likes_count: Number(row?.likes_count || 0) });
});

app.get('/api/public/students', (req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.privacy_show_student_name)) {
    res.json({ privacy_hidden: true, honorRoll: [], student: null, works: [] });
    return;
  }

  const showGrade = isSettingEnabled(settings.privacy_show_grade_section);
  const limitRaw = Number(settings.honor_roll_limit);
  const limit = Number.isFinite(limitRaw) ? Math.max(3, Math.min(24, Math.floor(limitRaw))) : 6;
  const studentNameQuery = typeof req.query.name === 'string' ? req.query.name.trim() : '';

  const vis = buildPublicWorkVisibilitySql('w.');
  const allWorks = queryWorksWithJoins(
    `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND TRIM(w.student_name) != ''`,
    [...vis.params],
    'w.publish_date DESC, w.id DESC'
  );

  const grouped = new Map<
    string,
    {
      student_name: string;
      student_avatar_url: string;
      grade_level: string;
      class_section: string;
      works_count: number;
      total_views: number;
      total_likes: number;
      latest_thumbnail: string;
      latest_title: string;
      categories: Set<string>;
      works: WorkItem[];
    }
  >();

  for (const w of allWorks) {
    const key = w.student_name.trim();
    if (!key) continue;
    let bucket = grouped.get(key);
    if (!bucket) {
      bucket = {
        student_name: key,
        student_avatar_url: w.student_avatar_url || '',
        grade_level: showGrade ? w.grade_level : '',
        class_section: showGrade ? w.class_section : '',
        works_count: 0,
        total_views: 0,
        total_likes: 0,
        latest_thumbnail: w.thumbnail_url,
        latest_title: w.title,
        categories: new Set<string>(),
        works: [],
      };
      grouped.set(key, bucket);
    }
    bucket.works_count += 1;
    bucket.total_views += Number(w.views_count || 0);
    bucket.total_likes += Number(w.likes_count || 0);
    if (!bucket.student_avatar_url && w.student_avatar_url) {
      bucket.student_avatar_url = w.student_avatar_url;
    }
    if (!bucket.latest_thumbnail && w.thumbnail_url) {
      bucket.latest_thumbnail = w.thumbnail_url;
    }
    if (showGrade && !bucket.grade_level && w.grade_level) {
      bucket.grade_level = w.grade_level;
    }
    if (showGrade && !bucket.class_section && w.class_section) {
      bucket.class_section = w.class_section;
    }
    if (w.category_name) bucket.categories.add(w.category_name);
    bucket.works.push(w);
  }

  const clubsList = parseClubsListJson(settings.clubs_list_json);
  const competitionsList = parseCompetitionsJson(settings.competitions_json).filter((c) => c.enabled);
  const compVoteRows = db
    .prepare(`SELECT competition_id, work_id, COUNT(*) AS cnt FROM competition_votes GROUP BY competition_id, work_id`)
    .all() as Array<{ competition_id: string; work_id: number; cnt: number }>;
  const compVotesByComp = new Map<string, Map<number, number>>();
  for (const row of compVoteRows) {
    let cm = compVotesByComp.get(row.competition_id);
    if (!cm) {
      cm = new Map<number, number>();
      compVotesByComp.set(row.competition_id, cm);
    }
    cm.set(Number(row.work_id), Number(row.cnt));
  }

  const workAwardMap = new Map<number, { nominated: number; podium: number; winner: number; votes: number }>();
  for (const comp of competitionsList) {
    const cm = compVotesByComp.get(comp.id);
    const ranked = comp.work_ids
      .map((wid) => ({ wid, votes: cm?.get(wid) || 0 }))
      .sort((a, b) => b.votes - a.votes || a.wid - b.wid);
    ranked.forEach((entry, idx) => {
      const prev = workAwardMap.get(entry.wid) || { nominated: 0, podium: 0, winner: 0, votes: 0 };
      prev.nominated += 1;
      prev.votes += entry.votes;
      if (idx < 3 && entry.votes > 0) prev.podium += 1;
      if (idx === 0 && entry.votes > 0) prev.winner += 1;
      workAwardMap.set(entry.wid, prev);
    });
  }

  const computeAwardsForWorks = (studentWorks: WorkItem[]) => {
    let nominatedCount = 0;
    let podiumCount = 0;
    let winnerCount = 0;
    let totalVotes = 0;
    for (const w of studentWorks) {
      const a = workAwardMap.get(w.id);
      if (a) {
        nominatedCount += a.nominated;
        podiumCount += a.podium;
        winnerCount += a.winner;
        totalVotes += a.votes;
      }
    }
    return { nominatedCount, podiumCount, winnerCount, totalVotes };
  };

  const sortedEntries: HonorRollEntry[] = Array.from(grouped.values())
    .sort(
      (a, b) =>
        b.works_count - a.works_count ||
        b.total_likes - a.total_likes ||
        b.total_views - a.total_views ||
        a.student_name.localeCompare(b.student_name, 'ar')
    )
    .map((b) => ({
      student_name: b.student_name,
      student_avatar_url: b.student_avatar_url,
      grade_level: b.grade_level,
      class_section: b.class_section,
      works_count: b.works_count,
      total_views: b.total_views,
      total_likes: b.total_likes,
      latest_thumbnail: b.latest_thumbnail,
      latest_title: b.latest_title,
      categories: Array.from(b.categories),
      badge_stats: computeStudentBadgeStats({
        studentName: b.student_name,
        works: b.works,
        clubs: clubsList,
        compAwards: computeAwardsForWorks(b.works),
      }),
    }));

  const requestedBucket = studentNameQuery ? grouped.get(studentNameQuery) : undefined;
  const requestedEntry = requestedBucket ? sortedEntries.find((e) => e.student_name === requestedBucket.student_name) : undefined;

  res.json({
    privacy_hidden: false,
    honorRoll: sortedEntries.slice(0, limit),
    allStudents: sortedEntries,
    student: requestedBucket
      ? {
          student_name: requestedBucket.student_name,
          student_avatar_url: requestedBucket.student_avatar_url,
          grade_level: requestedBucket.grade_level,
          class_section: requestedBucket.class_section,
          works_count: requestedBucket.works_count,
          total_views: requestedBucket.total_views,
          total_likes: requestedBucket.total_likes,
          categories: Array.from(requestedBucket.categories),
          badge_stats: requestedEntry?.badge_stats,
        }
      : null,
    works: requestedBucket ? requestedBucket.works : [],
  });
});

app.get('/api/public/radio/requests', (_req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.radio_requests_enabled) || !isSettingEnabled(settings.radio_requests_show_approved)) {
    res.json({ items: [] });
    return;
  }
  const rows = db
    .prepare(
      `SELECT id, sender_name, sender_role, request_type, target_person, message, status, admin_note, created_at
       FROM radio_requests WHERE status = 'approved' ORDER BY id DESC LIMIT 16`
    )
    .all() as unknown as RadioRequestItem[];
  res.json({ items: rows });
});

app.post('/api/public/radio/requests', (req, res) => {
  const settings = getSettings();
  if (!isSettingEnabled(settings.radio_requests_enabled)) {
    res.status(403).json({ error: 'صندوق الإهداءات والاقتراحات معطل حالياً من الإعدادات.' });
    return;
  }
  const senderName = typeof req.body?.sender_name === 'string' ? req.body.sender_name.trim().slice(0, 80) : '';
  const senderRole = typeof req.body?.sender_role === 'string' ? req.body.sender_role.trim().slice(0, 60) : '';
  const requestType = req.body?.request_type === 'suggestion' ? 'suggestion' : 'dedication';
  const targetPerson =
    typeof req.body?.target_person === 'string' ? req.body.target_person.trim().slice(0, 80) : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 400) : '';

  if (senderName.length < 2) {
    res.status(400).json({ error: 'يرجى كتابة الاسم (حرفان على الأقل).' });
    return;
  }
  if (message.length < 3) {
    res.status(400).json({ error: 'يرجى كتابة نص الإهداء أو الاقتراح.' });
    return;
  }

  const autoApproveReq = settings.radio_requests_auto_approve === '1';
  const reqStatus = autoApproveReq ? 'approved' : 'pending';
  const result = db
    .prepare(
      `INSERT INTO radio_requests (sender_name, sender_role, request_type, target_person, message, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(senderName, senderRole, requestType, targetPerson, message, reqStatus);

  res.status(201).json({
    ok: true,
    id: Number(result.lastInsertRowid),
    status: reqStatus,
    message: autoApproveReq
      ? 'تم نشر رسالتك في قائمة الإذاعة بنجاح!'
      : 'تم إرسال رسالتك إلى فريق الإذاعة والإدارة للمراجعة بنجاح.',
  });
});

// ---------- Authentication Endpoints ----------
app.get('/api/auth/status', (req, res) => {
  const envConfigured = isEnvAdminConfigured();
  const hasDbAdmin = hasClaimedAdminUser();
  const needsSetup = !envConfigured && !hasDbAdmin;

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const verified = verifyAdminToken(authHeader.slice(7).trim());
    if (verified.valid && verified.username) {
      if (envConfigured) {
        res.json({
          needsSetup: false,
          authenticated: true,
          username: verified.username,
          displayName: verified.username,
          permissions: [...ALL_ADMIN_PERMISSIONS],
          isPrimary: true,
          envManaged: true,
        });
        return;
      }
      const user = getAdminUserByUsername(verified.username);
      if (user && user.is_active) {
        res.json({
          needsSetup: false,
          authenticated: true,
          username: user.username,
          displayName: user.display_name || user.username,
          permissions: parseStoredPermissions(user.permissions_json, Boolean(user.is_primary)),
          isPrimary: Boolean(user.is_primary),
          envManaged: false,
        });
        return;
      }
    }
  }

  res.json({
    needsSetup,
    authenticated: false,
    username: null,
    permissions: [],
    envManaged: envConfigured,
  });
});

app.post('/api/auth/setup', (req, res) => {
  if (isEnvAdminConfigured()) {
    res.status(409).json({ error: 'تم إعداد حساب المدير مسبقاً عبر إعدادات البيئة.' });
    return;
  }
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (username.length < 3 || username.length > 40) {
    res.status(400).json({ error: 'يجب أن يتكون اسم المستخدم من 3 أحرف على الأقل.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const allPermsJson = JSON.stringify([...ALL_ADMIN_PERMISSIONS]);
  try {
    db.exec('BEGIN IMMEDIATE');
    const existing = db.prepare('SELECT COUNT(*) as count FROM admin_users').get() as { count: number };
    if (existing.count > 0) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'تم إنشاء حساب المدير مسبقاً.' });
      return;
    }
    db.prepare(
      'INSERT INTO admin_users (username, password_hash, display_name, permissions_json, is_active, is_primary) VALUES (?, ?, ?, ?, 1, 1)'
    ).run(username, passwordHash, username, allPermsJson);
    db.exec('COMMIT');
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'تعذر إتمام الإعداد الأولي لحساب المدير.' });
    return;
  }

  const token = createAdminSession(username);
  res.status(201).json({
    token,
    username,
    displayName: username,
    permissions: [...ALL_ADMIN_PERMISSIONS],
    isPrimary: true,
    envManaged: false,
  });
});

app.post('/api/auth/login', (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
    return;
  }

  if (isEnvAdminConfigured()) {
    const expectedUser = getEnvAdminUsername();
    const expectedPass = process.env.ADMIN_PASSWORD || '';
    if (safeTextCompare(username, expectedUser) && safeTextCompare(password, expectedPass)) {
      const token = createAdminSession(expectedUser);
      res.json({
        token,
        username: expectedUser,
        displayName: expectedUser,
        permissions: [...ALL_ADMIN_PERMISSIONS],
        isPrimary: true,
        envManaged: true,
      });
      return;
    }
    res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
    return;
  }

  const row = getAdminUserByUsername(username);
  if (!row || !verifyPasswordHash(password, row.password_hash)) {
    res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
    return;
  }
  if (!row.is_active) {
    res.status(403).json({ error: 'هذا الحساب معطل حالياً. يرجى التواصل مع المدير العام للمنصة.' });
    return;
  }

  const permissions = parseStoredPermissions(row.permissions_json, Boolean(row.is_primary));
  const token = createAdminSession(row.username);
  res.json({
    token,
    username: row.username,
    displayName: row.display_name || row.username,
    permissions,
    isPrimary: Boolean(row.is_primary),
    envManaged: false,
  });
});

app.post('/api/auth/logout', requireAdmin, (req: AdminRequest, res) => {
  if (req.adminTokenId) {
    revokeAdminSession(req.adminTokenId);
  }
  res.json({ ok: true });
});

app.post('/api/auth/change-password', requireAdmin, (req: AdminRequest, res) => {
  if (isEnvAdminConfigured()) {
    res.status(400).json({
      error: 'بيانات المدير مضبوطة عبر متغيرات البيئة في الخادم ولا يمكن تعديلها من الواجهة.',
    });
    return;
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newUsername = typeof req.body?.newUsername === 'string' ? req.body.newUsername.trim() : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  const currentUser = getAdminUserByUsername(req.adminUsername || '');
  if (!currentUser || !verifyPasswordHash(currentPassword, currentUser.password_hash)) {
    res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
    return;
  }

  const targetUsername = newUsername.length >= 3 ? newUsername : currentUser.username;
  if (newUsername && (newUsername.length < 3 || newUsername.length > 40)) {
    res.status(400).json({ error: 'يجب أن يتكون اسم المستخدم من 3 إلى 40 حرفاً.' });
    return;
  }
  if (newPassword && (newPassword.length < 6 || newPassword.length > 128)) {
    res.status(400).json({ error: 'يجب أن تكون كلمة المرور الجديدة 6 أحرف على الأقل.' });
    return;
  }

  if (targetUsername !== currentUser.username && getAdminUserByUsername(targetUsername)) {
    res.status(409).json({ error: 'اسم المستخدم الجديد مستخدم بالفعل.' });
    return;
  }

  const nextHash = newPassword ? hashPassword(newPassword) : currentUser.password_hash;
  db.prepare(
    `UPDATE admin_users SET username = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(targetUsername, nextHash, currentUser.id);
  if (targetUsername !== currentUser.username) {
    db.prepare(`UPDATE admin_sessions SET username = ? WHERE username = ?`).run(
      targetUsername,
      currentUser.username
    );
  }

  res.json({
    ok: true,
    username: targetUsername,
    displayName: currentUser.display_name || targetUsername,
    permissions: parseStoredPermissions(currentUser.permissions_json, Boolean(currentUser.is_primary)),
    isPrimary: Boolean(currentUser.is_primary),
  });
});

// ---------- Protected Admin Endpoints ----------
app.get('/api/admin/stats', requireAdmin, (req: AdminRequest, res) => {
  const assistantOnly = isAssistantTeacherOnly(req);
  const whereOwn = assistantOnly ? `WHERE created_by = ?` : '';
  const ownParams = assistantOnly ? [req.adminUsername || ''] : [];

  const counts = db
    .prepare(`
      SELECT
        COUNT(*) AS total_items,
        SUM(CASE WHEN content_type = 'video' THEN 1 ELSE 0 END) AS total_videos,
        SUM(CASE WHEN content_type = 'audio' THEN 1 ELSE 0 END) AS total_audio,
        SUM(CASE WHEN content_type = 'image' THEN 1 ELSE 0 END) AS total_images,
        SUM(CASE WHEN content_type = 'project' THEN 1 ELSE 0 END) AS total_projects,
        SUM(CASE WHEN content_type = 'pdf' THEN 1 ELSE 0 END) AS total_pdfs,
        SUM(CASE WHEN content_type = 'presentation' THEN 1 ELSE 0 END) AS total_presentations,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_count,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft_count,
        SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END) AS pending_review_count,
        SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) AS scheduled_count,
        COALESCE(SUM(views_count), 0) AS total_views,
        COALESCE(SUM(likes_count), 0) AS total_likes
      FROM work_items
      ${whereOwn}
    `)
    .get(...ownParams) as Record<string, number>;

  const pendingCommentsRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM work_comments WHERE status = 'pending'`)
    .get() as { cnt: number };

  const latestItems = assistantOnly
    ? queryWorksWithJoins('WHERE w.created_by = ?', [req.adminUsername || ''], 'w.created_at DESC, w.id DESC', 6)
    : queryWorksWithJoins('', [], 'w.created_at DESC, w.id DESC', 6);
  const siteStats = getPublicSiteStats();

  res.json({
    total_items: Number(counts.total_items || 0),
    total_videos: Number(counts.total_videos || 0),
    total_audio: Number(counts.total_audio || 0),
    total_images: Number(counts.total_images || 0),
    total_projects: Number(counts.total_projects || 0),
    total_pdfs: Number(counts.total_pdfs || 0),
    total_presentations: Number(counts.total_presentations || 0),
    published_count: Number(counts.published_count || 0),
    draft_count: Number(counts.draft_count || 0),
    pending_review_count: Number(counts.pending_review_count || 0),
    scheduled_count: Number(counts.scheduled_count || 0),
    pending_comments_count: Number(pendingCommentsRow?.cnt || 0),
    total_views: Number(counts.total_views || 0),
    total_likes: Number(counts.total_likes || 0),
    total_site_visits: siteStats.total_site_visits,
    today_site_visits: siteStats.today_site_visits,
    unique_visitors: siteStats.unique_visitors,
    latest_items: latestItems,
  });
});

app.post('/api/admin/stats/reset', requirePermission('manage_settings'), (req: AdminRequest, res) => {
  db.prepare('DELETE FROM platform_visits').run();
  db.prepare('UPDATE work_items SET views_count = 0').run();
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'reset_stats',
    entityType: 'system',
    entityTitle: 'إحصائيات الزوار والمشاهدات',
  });
  res.json({ ok: true });
});

// ---------- Admin Multi-User Management ----------
function listAdminUserSummaries(): AdminUserSummary[] {
  const rows = db
    .prepare(
      'SELECT id, username, display_name, permissions_json, is_active, is_primary, created_at, updated_at FROM admin_users ORDER BY is_primary DESC, id ASC'
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    username: String(r.username),
    display_name: String(r.display_name || r.username),
    permissions: parseStoredPermissions(String(r.permissions_json || '[]'), Boolean(r.is_primary)),
    is_active: Boolean(r.is_active),
    is_primary: Boolean(r.is_primary),
    created_at: String(r.created_at || ''),
    updated_at: String(r.updated_at || ''),
  }));
}

app.get('/api/admin/users', requirePermission('manage_users'), (_req, res) => {
  res.json({ users: listAdminUserSummaries(), envManaged: isEnvAdminConfigured() });
});

app.post('/api/admin/users', requirePermission('manage_users'), (req: AdminRequest, res) => {
  if (isEnvAdminConfigured()) {
    res.status(400).json({ error: 'إدارة المستخدمين غير متاحة عند ضبط الحساب عبر متغيرات البيئة.' });
    return;
  }
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const displayName =
    typeof req.body?.display_name === 'string' ? req.body.display_name.trim().slice(0, 80) : '';
  const permissions = sanitizePermissions(req.body?.permissions);
  const isActive = req.body?.is_active !== false;

  if (username.length < 3 || username.length > 40) {
    res.status(400).json({ error: 'يجب أن يتكون اسم المستخدم من 3 إلى 40 حرفاً.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.' });
    return;
  }
  if (permissions.length === 0) {
    res.status(400).json({ error: 'يرجى تحديد مهمة واحدة على الأقل للمستخدم الجديد.' });
    return;
  }
  if (getAdminUserByUsername(username)) {
    res.status(409).json({ error: 'اسم المستخدم مسجل مسبقاً. اختر اسماً آخر.' });
    return;
  }

  const hash = hashPassword(password);
  const result = db.prepare(
    `INSERT INTO admin_users (username, password_hash, display_name, permissions_json, is_active, is_primary)
     VALUES (?, ?, ?, ?, ?, 0)`
  ).run(username, hash, displayName || username, JSON.stringify(permissions), isActive ? 1 : 0);

  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'create',
    entityType: 'user',
    entityId: Number(result.lastInsertRowid),
    entityTitle: displayName || username,
    details: `الصلاحيات: ${permissions.join(', ')}`,
  });

  res.status(201).json({ users: listAdminUserSummaries() });
});

app.put('/api/admin/users/:id', requirePermission('manage_users'), (req: AdminRequest, res) => {
  if (isEnvAdminConfigured()) {
    res.status(400).json({ error: 'إدارة المستخدمين غير متاحة عند ضبط الحساب عبر متغيرات البيئة.' });
    return;
  }
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف المستخدم غير صالح.' });
    return;
  }
  const existing = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as
    | {
        id: number;
        username: string;
        password_hash: string;
        display_name: string;
        permissions_json: string;
        is_active: number;
        is_primary: number;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'المستخدم غير موجود.' });
    return;
  }

  const nextDisplayName =
    typeof req.body?.display_name === 'string'
      ? req.body.display_name.trim().slice(0, 80) || existing.username
      : existing.display_name;
  const nextPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  const nextActive = req.body?.is_active !== undefined ? Boolean(req.body.is_active) : Boolean(existing.is_active);
  const nextPermissions =
    existing.is_primary === 1
      ? [...ALL_ADMIN_PERMISSIONS]
      : req.body?.permissions !== undefined
        ? sanitizePermissions(req.body.permissions)
        : parseStoredPermissions(existing.permissions_json, false);

  if (existing.is_primary === 1 && !nextActive) {
    res.status(400).json({ error: 'لا يمكن تعطيل حساب المدير الرئيسي للمنصة.' });
    return;
  }
  if (existing.username === req.adminUsername && (!nextActive || !nextPermissions.includes('manage_users'))) {
    res.status(400).json({ error: 'لا يمكنك إزالة صلاحية إدارة المستخدمين أو تعطيل حسابك الحالي.' });
    return;
  }
  if (nextPermissions.length === 0) {
    res.status(400).json({ error: 'يجب تحديد مهمة واحدة على الأقل للمستخدم.' });
    return;
  }
  if (nextPassword && (nextPassword.length < 6 || nextPassword.length > 128)) {
    res.status(400).json({ error: 'يجب أن تكون كلمة المرور الجديدة 6 أحرف على الأقل.' });
    return;
  }

  const nextHash = nextPassword ? hashPassword(nextPassword) : existing.password_hash;
  db.prepare(
    `UPDATE admin_users
     SET display_name = ?, password_hash = ?, permissions_json = ?, is_active = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextDisplayName, nextHash, JSON.stringify(nextPermissions), nextActive ? 1 : 0, id);

  if (!nextActive) {
    db.prepare('DELETE FROM admin_sessions WHERE username = ?').run(existing.username);
  }

  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'update',
    entityType: 'user',
    entityId: id,
    entityTitle: nextDisplayName || existing.username,
    details: nextActive ? `الصلاحيات: ${nextPermissions.join(', ')}` : 'تم تعطيل الحساب',
  });

  res.json({ users: listAdminUserSummaries() });
});

app.delete('/api/admin/users/:id', requirePermission('manage_users'), (req: AdminRequest, res) => {
  if (isEnvAdminConfigured()) {
    res.status(400).json({ error: 'إدارة المستخدمين غير متاحة عند ضبط الحساب عبر متغيرات البيئة.' });
    return;
  }
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف المستخدم غير صالح.' });
    return;
  }
  const existing = db
    .prepare('SELECT id, username, is_primary FROM admin_users WHERE id = ?')
    .get(id) as { id: number; username: string; is_primary: number } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'المستخدم غير موجود.' });
    return;
  }
  if (existing.is_primary) {
    res.status(400).json({ error: 'لا يمكن حذف حساب المدير الرئيسي للمنصة.' });
    return;
  }
  if (existing.username === req.adminUsername) {
    res.status(400).json({ error: 'لا يمكنك حذف حسابك أثناء تسجيل الدخول به.' });
    return;
  }

  db.prepare('DELETE FROM admin_sessions WHERE username = ?').run(existing.username);
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'delete',
    entityType: 'user',
    entityId: id,
    entityTitle: existing.username,
  });
  res.json({ users: listAdminUserSummaries() });
});

app.get('/api/admin/works', requireAnyPermission(['manage_works', 'submit_pending_works']), (req: AdminRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const contentType = typeof req.query.contentType === 'string' ? req.query.contentType.trim() : '';
  const gradeLevel = typeof req.query.gradeLevel === 'string' ? req.query.gradeLevel.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (isAssistantTeacherOnly(req)) {
    conditions.push(`w.created_by = ?`);
    params.push(req.adminUsername || '');
  }

  if (q) {
    conditions.push(`(w.title LIKE ? OR w.student_name LIKE ? OR w.keywords LIKE ?)`);
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (categoryId && Number.isFinite(categoryId)) {
    const catFilter = buildCategoryFilterSql(getCategoryTreeIds(categoryId));
    conditions.push(catFilter.sql);
    params.push(...catFilter.params);
  }
  if (contentType && VALID_CONTENT_TYPES.includes(contentType as ContentType)) {
    conditions.push(`w.content_type = ?`);
    params.push(contentType);
  }
  if (gradeLevel) {
    conditions.push(`w.grade_level = ?`);
    params.push(gradeLevel);
  }
  if (status && VALID_STATUSES.includes(status as PublishStatus)) {
    conditions.push(`w.status = ?`);
    params.push(status);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const items = queryWorksWithJoins(whereClause, params, CUSTOM_WORK_ORDER_SQL);
  res.json({ items });
});

app.get('/api/admin/works/:id', requireAnyPermission(['manage_works', 'submit_pending_works']), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const items = queryWorksWithJoins('WHERE w.id = ?', [id], 'w.id DESC', 1);
  if (!items.length) {
    res.status(404).json({ error: 'المحتوى غير موجود.' });
    return;
  }
  const item = items[0];
  if (isAssistantTeacherOnly(req) && item.created_by !== req.adminUsername) {
    res.status(403).json({ error: 'لا يمكنك تعديل محتوى لم تقم برفعه.' });
    return;
  }
  res.json({ item });
});

app.post('/api/admin/inspect-link', requireAnyPermission(['manage_works', 'submit_pending_works']), async (req, res) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const preferredMethod = VALID_SOURCE_METHODS.includes(req.body?.source_method)
    ? (req.body.source_method as SourceMethod)
    : undefined;
  const preferredType = VALID_CONTENT_TYPES.includes(req.body?.content_type)
    ? (req.body.content_type as ContentType)
    : undefined;

  if (!url) {
    res.status(400).json({ error: 'يرجى إدخال الرابط أولاً.' });
    return;
  }
  const result = await inspectExternalMediaUrl(url, preferredMethod, preferredType);
  res.json(result);
});

function sanitizeWorkPayload(body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const primaryMediaTitle =
    typeof body.primary_media_title === 'string' ? body.primary_media_title.trim().slice(0, 160) : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const studentName = typeof body.student_name === 'string' ? body.student_name.trim() : '';
  const rawStudentAvatar = typeof body.student_avatar_url === 'string' ? body.student_avatar_url.trim() : '';
  if (rawStudentAvatar && !isSafeUrl(rawStudentAvatar)) {
    return { error: 'رابط صورة صاحب الموضوع غير صالح (يجب أن يبدأ بـ https:// أو http://).' } as const;
  }
  const normalizedStudentAvatar = rawStudentAvatar ? normalizeImageUrl(rawStudentAvatar) : '';
  const studentAvatarUrl = normalizedStudentAvatar && isSafeUrl(normalizedStudentAvatar) ? normalizedStudentAvatar : '';
  const gradeLevel = typeof body.grade_level === 'string' ? body.grade_level.trim() : '';
  const classSection = typeof body.class_section === 'string' ? body.class_section.trim() : '';
  const clubId = typeof body.club_id === 'string' ? body.club_id.trim().slice(0, 60) : '';
  const publishDate =
    typeof body.publish_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.publish_date.trim())
      ? body.publish_date.trim()
      : new Date().toISOString().slice(0, 10);

  const originalUrl = typeof body.original_url === 'string' ? body.original_url.trim() : '';
  const preferredMethod = VALID_SOURCE_METHODS.includes(body.source_method as SourceMethod)
    ? (body.source_method as SourceMethod)
    : 'direct';
  const preferredType = VALID_CONTENT_TYPES.includes(body.content_type as ContentType)
    ? (body.content_type as ContentType)
    : 'video';

  if (!title) return { error: 'يرجى كتابة عنوان الإنتاج.' } as const;
  if (!originalUrl || !isSafeUrl(originalUrl)) {
    return { error: 'يرجى إدخال رابط محتوى صالح (يبدأ بـ https:// أو http://).' } as const;
  }

  const parsed = parseMediaUrlClient(originalUrl, preferredMethod, preferredType);
  if (!parsed.valid) {
    return { error: parsed.error || 'تعذر معالجة الرابط المدخل.' } as const;
  }

  const contentType: ContentType = VALID_CONTENT_TYPES.includes(body.content_type as ContentType)
    ? (body.content_type as ContentType)
    : parsed.contentType;
  const sourceMethod: SourceMethod = VALID_SOURCE_METHODS.includes(body.source_method as SourceMethod)
    ? (body.source_method as SourceMethod)
    : parsed.sourceMethod;

  const embedUrl =
    typeof body.embed_url === 'string' && isSafeUrl(body.embed_url)
      ? body.embed_url.trim()
      : parsed.embedUrl;

  const introAudioRaw = typeof body.intro_audio_url === 'string' ? body.intro_audio_url.trim() : '';
  if (introAudioRaw && !isSafeUrl(introAudioRaw)) {
    return { error: 'رابط المقدمة الصوتية غير صالح (يجب أن يبدأ بـ https:// أو http://).' } as const;
  }

  const thumbnailUrl =
    typeof body.thumbnail_url === 'string' && isSafeUrl(body.thumbnail_url)
      ? normalizeImageUrl(body.thumbnail_url)
      : parsed.thumbnailUrl;

  const galleryUrlsRaw = Array.isArray(body.gallery_urls) ? body.gallery_urls : [];
  const galleryUrls = galleryUrlsRaw
    .filter((u): u is string => typeof u === 'string' && isSafeUrl(u))
    .map((u) => normalizeImageUrl(u));

  const extraMediaRaw = Array.isArray(body.extra_media) ? body.extra_media : [];
  const extraMedia: ExtraMediaItem[] = [];
  for (const rawEntry of extraMediaRaw) {
    if (!rawEntry || typeof rawEntry !== 'object') continue;
    const entry = rawEntry as Record<string, unknown>;
    const rawUrl = typeof entry.original_url === 'string' ? entry.original_url.trim() : '';
    if (!rawUrl || !isSafeUrl(rawUrl)) continue;
    const eMethod = VALID_SOURCE_METHODS.includes(entry.source_method as SourceMethod)
      ? (entry.source_method as SourceMethod)
      : undefined;
    const eType = VALID_CONTENT_TYPES.includes(entry.content_type as ContentType)
      ? (entry.content_type as ContentType)
      : undefined;
    const eParsed = parseMediaUrlClient(rawUrl, eMethod, eType);
    if (!eParsed.valid) continue;
    extraMedia.push({
      title: typeof entry.title === 'string' ? entry.title.trim().slice(0, 140) : '',
      content_type: eType || eParsed.contentType,
      source_method: eMethod && eMethod !== 'project_bundle' ? eMethod : eParsed.sourceMethod,
      original_url: rawUrl,
      embed_url:
        typeof entry.embed_url === 'string' && isSafeUrl(entry.embed_url)
          ? entry.embed_url.trim()
          : eParsed.embedUrl,
      media_mime: eParsed.mediaMime,
    });
  }

  const categoryId = Number(body.category_id);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: 'يرجى اختيار التصنيف الرئيسي.' } as const;
  }
  const subcategoryId =
    body.subcategory_id !== null && body.subcategory_id !== undefined && body.subcategory_id !== ''
      ? Number(body.subcategory_id)
      : null;

  const validSubId = subcategoryId && Number.isInteger(subcategoryId) ? subcategoryId : null;
  const extraCategoryIdsRaw = Array.isArray(body.extra_category_ids) ? body.extra_category_ids : [];
  const extraCategoryIds = Array.from(
    new Set(
      extraCategoryIdsRaw
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n > 0 && n !== categoryId && n !== validSubId)
    )
  );

  const keywords = typeof body.keywords === 'string' ? body.keywords.trim() : '';
  const status: PublishStatus = VALID_STATUSES.includes(body.status as PublishStatus)
    ? (body.status as PublishStatus)
    : 'draft';

  let publishAt = '';
  const rawPublishAt = typeof body.publish_at === 'string' ? body.publish_at.trim() : '';
  if (rawPublishAt) {
    const dt = new Date(rawPublishAt);
    if (Number.isNaN(dt.getTime())) {
      return { error: 'تاريخ ووقت النشر المجدول غير صالح.' } as const;
    }
    publishAt = dt.toISOString();
  }
  if (status === 'scheduled' && !publishAt) {
    return { error: 'يرجى تحديد تاريخ وساعة مستقبلية عند اختيار النشر المجدول.' } as const;
  }

  const seriesId = typeof body.series_id === 'string' ? body.series_id.trim().slice(0, 60) : '';
  const rawSeriesOrder = Number(body.series_order);
  const seriesOrder =
    Number.isFinite(rawSeriesOrder) && rawSeriesOrder >= 1 ? Math.floor(rawSeriesOrder) : 1;

  const featured = body.featured ? 1 : 0;
  const embedStatus =
    body.embed_status === 'warning' || body.embed_status === 'blocked' ? body.embed_status : 'ok';
  const embedNote = typeof body.embed_note === 'string' ? body.embed_note.trim() : '';
  const rawOrder = Number(body.sort_order);
  const sortOrder =
    body.sort_order !== undefined &&
    body.sort_order !== null &&
    body.sort_order !== '' &&
    Number.isFinite(rawOrder) &&
    rawOrder >= 0
      ? Math.floor(rawOrder)
      : 0;
  const urlSlug = sanitizeCustomUrlSlug(typeof body.url_slug === 'string' ? body.url_slug : '');

  return {
    data: {
      title,
      primary_media_title: primaryMediaTitle,
      description,
      student_name: studentName,
      student_avatar_url: studentAvatarUrl,
      grade_level: gradeLevel,
      class_section: classSection,
      club_id: clubId,
      publish_date: publishDate,
      publish_at: publishAt,
      series_id: seriesId,
      series_order: seriesOrder,
      content_type: contentType,
      source_method: sourceMethod,
      original_url: originalUrl,
      embed_url: embedUrl,
      media_mime: typeof body.media_mime === 'string' ? body.media_mime : parsed.mediaMime,
      intro_audio_url: contentType === 'audio' ? introAudioRaw : '',
      thumbnail_url: thumbnailUrl,
      gallery_urls: JSON.stringify(galleryUrls),
      extra_media: JSON.stringify(extraMedia),
      category_id: categoryId,
      subcategory_id: validSubId,
      extra_category_ids: JSON.stringify(extraCategoryIds),
      keywords,
      status,
      featured,
      embed_status: embedStatus,
      embed_note: embedNote,
      sort_order: sortOrder,
      url_slug: urlSlug,
    },
  } as const;
}

app.put('/api/admin/works/reorder', requirePermission('manage_works'), (req: AdminRequest, res) => {
  const orders = Array.isArray(req.body?.orders) ? req.body.orders : null;
  if (!orders || orders.length === 0) {
    res.status(400).json({ error: 'بيانات الترتيب غير صالحة.' });
    return;
  }

  const validEntries: Array<{ id: number; sort_order: number }> = [];
  for (const entry of orders) {
    const id = Number((entry as { id?: unknown })?.id);
    const sortOrder = Number((entry as { sort_order?: unknown })?.sort_order);
    if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(sortOrder) || sortOrder < 0) {
      res.status(400).json({ error: 'أرقام الترتيب غير صالحة.' });
      return;
    }
    validEntries.push({ id, sort_order: Math.floor(sortOrder) });
  }

  try {
    db.exec('BEGIN IMMEDIATE');
    const upd = db.prepare(`UPDATE work_items SET sort_order = ?, updated_at = datetime('now') WHERE id = ?`);
    for (const item of validEntries) {
      upd.run(item.sort_order, item.id);
    }
    db.exec('COMMIT');
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'تعذر حفظ الترتيب الجديد.' });
    return;
  }

  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'reorder',
    entityType: 'work',
    entityTitle: `إعادة ترتيب ${validEntries.length} مواد`,
  });
  res.json({ ok: true });
});

app.post('/api/admin/works/bulk', requirePermission('manage_works'), (req: AdminRequest, res) => {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : null;
  if (!rawItems || rawItems.length === 0) {
    res.status(400).json({ error: 'يرجى إرسال قائمة مشاريع صالحة للاستيراد.' });
    return;
  }
  if (rawItems.length > 100) {
    res.status(400).json({ error: 'الحد الأقصى للاستيراد في الدفعة الواحدة هو 100 موضوع.' });
    return;
  }

  const prepared: Array<ReturnType<typeof sanitizeWorkPayload> & { data: NonNullable<unknown> }> = [];
  for (let i = 0; i < rawItems.length; i++) {
    const parsed = sanitizeWorkPayload((rawItems[i] || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: `السطر رقم ${i + 1}: ${parsed.error}` });
      return;
    }
    prepared.push(parsed as ReturnType<typeof sanitizeWorkPayload> & { data: NonNullable<unknown> });
  }

  const maxOrderRow = db
    .prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM work_items')
    .get() as { m: number };
  let nextOrder = Number(maxOrderRow?.m || 0) + 1;
  const actor = req.adminUsername || 'admin';

  const insertStmt = db.prepare(`
    INSERT INTO work_items (
      title, primary_media_title, description, student_name, student_avatar_url, grade_level, class_section, club_id, publish_date, publish_at, series_id, series_order,
      content_type, source_method, original_url, embed_url, media_mime, intro_audio_url,
      thumbnail_url, gallery_urls, extra_media, category_id, subcategory_id, extra_category_ids, keywords,
      status, featured, embed_status, embed_note, sort_order, url_slug, created_by, approved_by, is_sample
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  try {
    db.exec('BEGIN IMMEDIATE');
    for (const entry of prepared) {
      if (!('data' in entry)) continue;
      const d = entry.data;
      const effectiveOrder = d.sort_order > 0 ? d.sort_order : nextOrder++;
      const approvedBy = d.status === 'published' || d.status === 'scheduled' ? actor : '';
      insertStmt.run(
        d.title,
        d.primary_media_title,
        d.description,
        d.student_name,
        d.student_avatar_url,
        d.grade_level,
        d.class_section,
        d.club_id,
        d.publish_date,
        d.publish_at,
        d.series_id,
        d.series_order,
        d.content_type,
        d.source_method,
        d.original_url,
        d.embed_url,
        d.media_mime,
        d.intro_audio_url,
        d.thumbnail_url,
        d.gallery_urls,
        d.extra_media,
        d.category_id,
        d.subcategory_id,
        d.extra_category_ids,
        d.keywords,
        d.status,
        d.featured,
        d.embed_status,
        d.embed_note,
        effectiveOrder,
        d.url_slug,
        actor,
        approvedBy
      );
    }
    db.exec('COMMIT');
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'تعذر حفظ الدفعة في قاعدة البيانات. تحقق من التصنيفات المختارة.' });
    return;
  }

  recordAuditLog({
    actorUsername: actor,
    actorDisplayName: req.adminDisplayName,
    actionType: 'bulk_import',
    entityType: 'work',
    entityTitle: `استيراد جماعي (${prepared.length} مادة)`,
  });

  res.status(201).json({ inserted: prepared.length });
});

app.post('/api/admin/works', requireAnyPermission(['manage_works', 'submit_pending_works']), (req: AdminRequest, res) => {
  const parsed = sanitizeWorkPayload((req.body || {}) as Record<string, unknown>);
  if ('error' in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const d = parsed.data;
  if (d.url_slug) {
    const dupSlug = db
      .prepare('SELECT id FROM work_items WHERE url_slug = ? AND content_type = ? LIMIT 1')
      .get(d.url_slug, d.content_type) as { id: number } | undefined;
    if (dupSlug) {
      res.status(400).json({ error: 'مسار الرابط المخصص مستعمل بالفعل في موضوع آخر من نفس النوع. اختر مساراً مختلفاً.' });
      return;
    }
  }
  const assistantOnly = isAssistantTeacherOnly(req);
  const actor = req.adminUsername || 'admin';
  const finalStatus: PublishStatus = assistantOnly ? 'pending_review' : d.status;
  const finalFeatured = assistantOnly ? 0 : d.featured;
  const finalPublishAt = assistantOnly ? '' : d.publish_at;
  const approvedBy = !assistantOnly && (finalStatus === 'published' || finalStatus === 'scheduled') ? actor : '';

  const maxOrderRow = db
    .prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM work_items')
    .get() as { m: number };
  const effectiveOrder = d.sort_order > 0 ? d.sort_order : Number(maxOrderRow?.m || 0) + 1;

  const result = db
    .prepare(`
      INSERT INTO work_items (
        title, primary_media_title, description, student_name, student_avatar_url, grade_level, class_section, club_id, publish_date, publish_at, series_id, series_order,
        content_type, source_method, original_url, embed_url, media_mime, intro_audio_url,
        thumbnail_url, gallery_urls, extra_media, category_id, subcategory_id, extra_category_ids, keywords,
        status, featured, embed_status, embed_note, sort_order, url_slug, created_by, approved_by, is_sample
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `)
    .run(
      d.title,
      d.primary_media_title,
      d.description,
      d.student_name,
      d.student_avatar_url,
      d.grade_level,
      d.class_section,
      d.club_id,
      d.publish_date,
      finalPublishAt,
      d.series_id,
      d.series_order,
      d.content_type,
      d.source_method,
      d.original_url,
      d.embed_url,
      d.media_mime,
      d.intro_audio_url,
      d.thumbnail_url,
      d.gallery_urls,
      d.extra_media,
      d.category_id,
      d.subcategory_id,
      d.extra_category_ids,
      d.keywords,
      finalStatus,
      finalFeatured,
      d.embed_status,
      d.embed_note,
      effectiveOrder,
      d.url_slug,
      actor,
      approvedBy
    );

  const newId = Number(result.lastInsertRowid);
  const created = queryWorksWithJoins('WHERE w.id = ?', [newId], 'w.id DESC', 1)[0];
  recordAuditLog({
    actorUsername: actor,
    actorDisplayName: req.adminDisplayName,
    actionType: 'create',
    entityType: 'work',
    entityId: newId,
    entityTitle: d.title,
    details: assistantOnly ? 'رفع بواسطة أستاذ مساعد (بانتظار المراجعة)' : `الحالة: ${finalStatus}`,
  });
  res.status(201).json({ item: created });
});

app.put('/api/admin/works/:id', requireAnyPermission(['manage_works', 'submit_pending_works']), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const existing = db
    .prepare('SELECT id, created_by, approved_by FROM work_items WHERE id = ?')
    .get(id) as { id: number; created_by: string; approved_by: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'المحتوى غير موجود.' });
    return;
  }

  const assistantOnly = isAssistantTeacherOnly(req);
  const actor = req.adminUsername || 'admin';
  if (assistantOnly && existing.created_by !== actor) {
    res.status(403).json({ error: 'لا يمكنك تعديل محتوى لم تقم برفعه.' });
    return;
  }

  const parsed = sanitizeWorkPayload((req.body || {}) as Record<string, unknown>);
  if ('error' in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const d = parsed.data;
  if (d.url_slug) {
    const dupSlug = db
      .prepare('SELECT id FROM work_items WHERE url_slug = ? AND content_type = ? AND id != ? LIMIT 1')
      .get(d.url_slug, d.content_type, id) as { id: number } | undefined;
    if (dupSlug) {
      res.status(400).json({ error: 'مسار الرابط المخصص مستعمل بالفعل في موضوع آخر من نفس النوع. اختر مساراً مختلفاً.' });
      return;
    }
  }
  const finalStatus: PublishStatus = assistantOnly ? 'pending_review' : d.status;
  const finalFeatured = assistantOnly ? 0 : d.featured;
  const finalPublishAt = assistantOnly ? '' : d.publish_at;
  const nextCreatedBy = existing.created_by || actor;
  const nextApprovedBy =
    !assistantOnly && (finalStatus === 'published' || finalStatus === 'scheduled')
      ? existing.approved_by || actor
      : assistantOnly
        ? ''
        : existing.approved_by;

  db.prepare(`
      UPDATE work_items SET
        title = ?, primary_media_title = ?, description = ?, student_name = ?, student_avatar_url = ?, grade_level = ?, class_section = ?, club_id = ?,
        publish_date = ?, publish_at = ?, series_id = ?, series_order = ?,
        content_type = ?, source_method = ?, original_url = ?,
        embed_url = ?, media_mime = ?, intro_audio_url = ?, thumbnail_url = ?, gallery_urls = ?, extra_media = ?,
        category_id = ?, subcategory_id = ?, extra_category_ids = ?, keywords = ?, status = ?, featured = ?,
        embed_status = ?, embed_note = ?, sort_order = ?, url_slug = ?, created_by = ?, approved_by = ?, updated_at = datetime('now')
      WHERE id = ?
    `)
    .run(
      d.title,
      d.primary_media_title,
      d.description,
      d.student_name,
      d.student_avatar_url,
      d.grade_level,
      d.class_section,
      d.club_id,
      d.publish_date,
      finalPublishAt,
      d.series_id,
      d.series_order,
      d.content_type,
      d.source_method,
      d.original_url,
      d.embed_url,
      d.media_mime,
      d.intro_audio_url,
      d.thumbnail_url,
      d.gallery_urls,
      d.extra_media,
      d.category_id,
      d.subcategory_id,
      d.extra_category_ids,
      d.keywords,
      finalStatus,
      finalFeatured,
      d.embed_status,
      d.embed_note,
      d.sort_order,
      d.url_slug,
      nextCreatedBy,
      nextApprovedBy,
      id
    );

  const updated = queryWorksWithJoins('WHERE w.id = ?', [id], 'w.id DESC', 1)[0];
  recordAuditLog({
    actorUsername: actor,
    actorDisplayName: req.adminDisplayName,
    actionType: 'update',
    entityType: 'work',
    entityId: id,
    entityTitle: d.title,
    details: `الحالة: ${finalStatus}`,
  });
  res.json({ item: updated });
});

app.post('/api/admin/works/:id/approve', requirePermission('manage_works'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const existing = db
    .prepare('SELECT id, title, publish_at FROM work_items WHERE id = ?')
    .get(id) as { id: number; title: string; publish_at: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'المحتوى غير موجود.' });
    return;
  }

  const rawPublishAt = typeof req.body?.publish_at === 'string' ? req.body.publish_at.trim() : '';
  let nextStatus: PublishStatus = 'published';
  let nextPublishAt = '';
  if (rawPublishAt) {
    const dt = new Date(rawPublishAt);
    if (!Number.isNaN(dt.getTime()) && dt.getTime() > Date.now()) {
      nextStatus = 'scheduled';
      nextPublishAt = dt.toISOString();
    }
  }

  const actor = req.adminUsername || 'admin';
  db.prepare(
    `UPDATE work_items SET status = ?, publish_at = ?, approved_by = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextStatus, nextPublishAt, actor, id);

  const updated = queryWorksWithJoins('WHERE w.id = ?', [id], 'w.id DESC', 1)[0];
  recordAuditLog({
    actorUsername: actor,
    actorDisplayName: req.adminDisplayName,
    actionType: 'approve',
    entityType: 'work',
    entityId: id,
    entityTitle: existing.title,
    details: nextStatus === 'scheduled' ? `مجدول للنشر في ${nextPublishAt}` : 'تم الاعتماد والنشر الفوري',
  });
  res.json({ item: updated });
});

app.patch('/api/admin/works/:id/status', requirePermission('manage_works'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!Number.isInteger(id) || id <= 0 || !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: 'بيانات الحالة غير صالحة.' });
    return;
  }
  const existing = db.prepare('SELECT id, title, approved_by FROM work_items WHERE id = ?').get(id) as
    | { id: number; title: string; approved_by: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'المحتوى غير موجود.' });
    return;
  }
  const actor = req.adminUsername || 'admin';
  const nextApprovedBy = status === 'published' || status === 'scheduled' ? actor : existing.approved_by;
  db.prepare(
    `UPDATE work_items SET status = ?, approved_by = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(status, nextApprovedBy, id);

  const updated = queryWorksWithJoins('WHERE w.id = ?', [id], 'w.id DESC', 1)[0];
  recordAuditLog({
    actorUsername: actor,
    actorDisplayName: req.adminDisplayName,
    actionType: 'status_change',
    entityType: 'work',
    entityId: id,
    entityTitle: existing.title,
    details: `الحالة الجديدة: ${status}`,
  });
  res.json({ item: updated });
});

app.delete('/api/admin/works/samples', requirePermission('delete_works'), (req: AdminRequest, res) => {
  const result = db.prepare('DELETE FROM work_items WHERE is_sample = 1').run();
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'delete',
    entityType: 'work',
    entityTitle: `حذف النماذج التجريبية (${Number(result.changes || 0)})`,
  });
  res.json({ deleted: Number(result.changes || 0) });
});

app.delete('/api/admin/works/:id', requirePermission('delete_works'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const existing = db.prepare('SELECT title FROM work_items WHERE id = ?').get(id) as { title: string } | undefined;
  const result = db.prepare('DELETE FROM work_items WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'المحتوى غير موجود.' });
    return;
  }
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'delete',
    entityType: 'work',
    entityId: id,
    entityTitle: existing?.title || `#${id}`,
  });
  res.json({ ok: true });
});

// ---------- Admin Categories ----------
app.get('/api/admin/categories', requireAdmin, (_req, res) => {
  res.json({ categories: getCategoriesWithCounts(false) });
});

app.post('/api/admin/categories', requirePermission('manage_categories'), (req: AdminRequest, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const parentId =
    req.body?.parent_id !== null && req.body?.parent_id !== undefined && req.body?.parent_id !== ''
      ? Number(req.body.parent_id)
      : null;

  if (!name) {
    res.status(400).json({ error: 'يرجى إدخال اسم التصنيف.' });
    return;
  }

  const slug = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM categories').get() as { m: number };
  const result = db
    .prepare('INSERT INTO categories (name, slug, parent_id, description, sort_order) VALUES (?, ?, ?, ?, ?)')
    .run(name, slug, parentId, description, Number(maxOrder.m) + 1);

  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'create',
    entityType: 'category',
    entityId: Number(result.lastInsertRowid),
    entityTitle: name,
  });

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    categories: getCategoriesWithCounts(false),
  });
});

app.put('/api/admin/categories/reorder', requirePermission('manage_categories'), (req: AdminRequest, res) => {
  const orders = Array.isArray(req.body?.orders) ? req.body.orders : null;
  if (!orders || orders.length === 0) {
    res.status(400).json({ error: 'بيانات ترتيب التصنيفات غير صالحة.' });
    return;
  }

  const validEntries: Array<{ id: number; sort_order: number }> = [];
  for (const entry of orders) {
    const id = Number((entry as { id?: unknown })?.id);
    const sortOrder = Number((entry as { sort_order?: unknown })?.sort_order);
    if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(sortOrder) || sortOrder < 0) {
      res.status(400).json({ error: 'أرقام ترتيب التصنيفات غير صالحة.' });
      return;
    }
    validEntries.push({ id, sort_order: Math.floor(sortOrder) });
  }

  try {
    db.exec('BEGIN IMMEDIATE');
    const upd = db.prepare('UPDATE categories SET sort_order = ? WHERE id = ?');
    for (const item of validEntries) {
      upd.run(item.sort_order, item.id);
    }
    db.exec('COMMIT');
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'تعذر حفظ ترتيب التصنيفات.' });
    return;
  }

  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'reorder',
    entityType: 'category',
    entityTitle: `ترتيب ${validEntries.length} تصنيفات`,
  });

  res.json({ categories: getCategoriesWithCounts(false) });
});

app.put('/api/admin/categories/:id', requirePermission('manage_categories'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

  if (!Number.isInteger(id) || id <= 0 || !name) {
    res.status(400).json({ error: 'يرجى إدخال اسم تصنيف صالح.' });
    return;
  }

  const result = db
    .prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?')
    .run(name, description, id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'التصنيف غير موجود.' });
    return;
  }
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'update',
    entityType: 'category',
    entityId: id,
    entityTitle: name,
  });
  res.json({ categories: getCategoriesWithCounts(false) });
});

app.delete('/api/admin/categories/:id', requirePermission('manage_categories'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const usage = db
    .prepare('SELECT COUNT(*) as c FROM work_items WHERE category_id = ?')
    .get(id) as { c: number };
  if (usage.c > 0) {
    res.status(409).json({
      error: 'لا يمكن حذف تصنيف يحتوي على إنتاجات مرتبطة به. يرجى نقل الإنتاجات أولاً.',
    });
    return;
  }
  const existingCat = db.prepare('SELECT name FROM categories WHERE id = ?').get(id) as { name: string } | undefined;
  const removedIds = new Set(getCategoryTreeIds(id));
  const worksWithExtras = db
    .prepare(`SELECT id, extra_category_ids FROM work_items WHERE extra_category_ids != '[]'`)
    .all() as Array<{ id: number; extra_category_ids: string }>;
  const updExtras = db.prepare(`UPDATE work_items SET extra_category_ids = ? WHERE id = ?`);
  for (const w of worksWithExtras) {
    try {
      const parsed = JSON.parse(w.extra_category_ids);
      if (Array.isArray(parsed)) {
        const filtered = parsed.map(Number).filter((n) => Number.isInteger(n) && n > 0 && !removedIds.has(n));
        if (filtered.length !== parsed.length) {
          updExtras.run(JSON.stringify(filtered), w.id);
        }
      }
    } catch {
      // ignore
    }
  }
  db.prepare('UPDATE work_items SET subcategory_id = NULL WHERE subcategory_id = ?').run(id);
  db.prepare('DELETE FROM categories WHERE parent_id = ?').run(id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'delete',
    entityType: 'category',
    entityId: id,
    entityTitle: existingCat?.name || `#${id}`,
  });
  res.json({ categories: getCategoriesWithCounts(false) });
});

// ---------- Admin Competitions (for results minutes & certificates) ----------
app.get('/api/admin/competitions', requirePermission('manage_settings'), (_req, res) => {
  const settings = getSettings();
  const competitions = parseCompetitionsJson(settings.competitions_json);
  const allWorks = queryWorksWithJoins('', [], CUSTOM_WORK_ORDER_SQL);
  const workById = new Map<number, WorkItem>(allWorks.map((w) => [w.id, w]));

  const voteCountsRows = db
    .prepare(`SELECT competition_id, work_id, COUNT(*) AS cnt FROM competition_votes GROUP BY competition_id, work_id`)
    .all() as Array<{ competition_id: string; work_id: number; cnt: number }>;

  const votesMap = new Map<string, Map<number, number>>();
  for (const r of voteCountsRows) {
    let compMap = votesMap.get(r.competition_id);
    if (!compMap) {
      compMap = new Map<number, number>();
      votesMap.set(r.competition_id, compMap);
    }
    compMap.set(Number(r.work_id), Number(r.cnt));
  }

  const items: CompetitionPublicView[] = competitions.map((comp) => {
    const compVotes = votesMap.get(comp.id);
    const nominees = comp.work_ids
      .map((wid) => workById.get(wid))
      .filter((w): w is WorkItem => Boolean(w))
      .map((work) => ({
        work,
        votes: compVotes?.get(work.id) || 0,
      }))
      .sort((a, b) => b.votes - a.votes || a.work.id - b.work.id);

    return {
      ...comp,
      effective_status: resolveEffectiveCompetitionStatus(comp),
      total_votes: nominees.reduce((sum, n) => sum + n.votes, 0),
      user_voted_work_id: null,
      nominees,
    };
  });

  res.json({ items });
});

// ---------- Admin Settings ----------
app.get('/api/admin/settings', requirePermission('manage_settings'), (_req, res) => {
  res.json({ settings: getSettings() });
});

app.put('/api/admin/settings', requirePermission('manage_settings'), (req, res) => {
  const upsert = db.prepare(
    'INSERT INTO platform_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );

  for (const key of SETTING_KEYS) {
    const val = req.body?.[key];
    if (typeof val === 'string') {
      let trimmed = val.trim();
      if (
        (key === 'hero_cover_url' ||
          key === 'logo_url' ||
          key === 'radio_logo_url' ||
          key === 'radio_on_air_image_url' ||
          key === 'whatsapp_preview_fallback_image' ||
          key === 'cert_logo_url' ||
          key === 'cert_stamp_url' ||
          key === 'cert_signature_url') &&
        trimmed
      ) {
        if (!isSafeUrl(trimmed)) {
          res.status(400).json({ error: `الرابط المدخل للحقل ${key} غير صالح.` });
          return;
        }
        trimmed = normalizeImageUrl(trimmed);
      }
      if (key === 'hero_secondary_btn_target' && trimmed) {
        if (!trimmed.startsWith('/') && !isSafeUrl(trimmed)) {
          res.status(400).json({
            error: 'وجهة زر الدعوة الثاني غير صالحة (يجب أن تكون مساراً داخلياً يبدأ بـ / أو رابط https://).',
          });
          return;
        }
      }
      if (key === 'hero_extra_buttons_json') {
        try {
          const parsed = JSON.parse(trimmed || '[]');
          if (!Array.isArray(parsed)) {
            res.status(400).json({ error: 'قائمة أزرار الواجهة الإضافية غير صالحة.' });
            return;
          }
          const cleanButtons: Array<{
            id: string;
            label: string;
            target_type: 'category' | 'route' | 'url';
            target_value: string;
            enabled: boolean;
          }> = [];
          for (let idx = 0; idx < parsed.length; idx++) {
            const entry = parsed[idx] as Record<string, unknown>;
            if (!entry || typeof entry !== 'object') continue;
            const label = typeof entry.label === 'string' ? entry.label.trim().slice(0, 60) : '';
            const targetValue = typeof entry.target_value === 'string' ? entry.target_value.trim() : '';
            const targetType: 'category' | 'route' | 'url' =
              entry.target_type === 'category' || entry.target_type === 'url'
                ? entry.target_type
                : 'route';
            if (!label || !targetValue) continue;
            if (targetType === 'url' && !isSafeUrl(targetValue)) {
              res.status(400).json({
                error: 'أحد الروابط الخارجية في أزرار الواجهة الإضافية غير صالح.',
              });
              return;
            }
            if (targetType === 'route' && !targetValue.startsWith('/')) {
              res.status(400).json({
                error: 'أحد المسارات الداخلية في أزرار الواجهة الإضافية غير صالح.',
              });
              return;
            }
            cleanButtons.push({
              id: typeof entry.id === 'string' && entry.id ? entry.id.slice(0, 50) : `hero-btn-${idx + 1}`,
              label,
              target_type: targetType,
              target_value: targetValue,
              enabled: entry.enabled !== false,
            });
          }
          trimmed = JSON.stringify(cleanButtons);
        } catch {
          res.status(400).json({ error: 'صيغة بيانات أزرار الواجهة الإضافية غير صالحة.' });
          return;
        }
      }
      if (key.startsWith('bg_') && trimmed) {
        if (!isSafeBackgroundValue(trimmed)) {
          res.status(400).json({ error: `قيمة الخلفية للحقل ${key} غير صالحة.` });
          return;
        }
        trimmed = normalizeBackgroundValue(trimmed);
      }
      if (
        (key === 'primary_color' || key === 'announcement_bg_color') &&
        trimmed &&
        !/^#[0-9a-fA-F]{6}$/.test(trimmed)
      ) {
        res.status(400).json({ error: `صيغة اللون المدخل للحقل ${key} غير صالحة.` });
        return;
      }
      if (key === 'hero_extra_covers_json') {
        try {
          const parsed = JSON.parse(trimmed || '[]');
          if (!Array.isArray(parsed)) {
            res.status(400).json({ error: 'قائمة صور الغلاف الإضافية غير صالحة.' });
            return;
          }
          const cleanList: string[] = [];
          for (const rawItem of parsed) {
            if (typeof rawItem !== 'string') continue;
            const norm = normalizeImageUrl(rawItem);
            if (!norm) continue;
            if (!isSafeUrl(norm)) {
              res.status(400).json({ error: 'أحد روابط صور الغلاف الإضافية غير صالح.' });
              return;
            }
            if (!cleanList.includes(norm)) cleanList.push(norm);
          }
          trimmed = JSON.stringify(cleanList);
        } catch {
          res.status(400).json({ error: 'صيغة قائمة صور الغلاف الإضافية غير صالحة.' });
          return;
        }
      }
      if (key === 'ui_sound_preset') {
        if (!VALID_UI_SOUND_PRESETS.includes(trimmed as (typeof VALID_UI_SOUND_PRESETS)[number])) {
          trimmed = 'classic';
        }
      }
      if (key === 'social_links_json') {
        try {
          const parsed = JSON.parse(trimmed || '[]');
          if (!Array.isArray(parsed)) {
            res.status(400).json({ error: 'قائمة روابط التواصل الاجتماعي غير صالحة.' });
            return;
          }
          const cleanSocial: Array<{
            id: string;
            label: string;
            url: string;
            icon: string;
            enabled: boolean;
          }> = [];
          for (let idx = 0; idx < parsed.length; idx++) {
            const entry = parsed[idx] as Record<string, unknown>;
            if (!entry || typeof entry !== 'object') continue;
            const rawUrl = typeof entry.url === 'string' ? entry.url.trim() : '';
            if (!rawUrl || !isSafeSocialUrl(rawUrl)) {
              res.status(400).json({ error: 'أحد روابط التواصل الاجتماعي غير صالح (يجب أن يبدأ بـ https:// أو http://).' });
              return;
            }
            const iconRaw = String(entry.icon || 'website');
            const icon = VALID_SOCIAL_ICONS.includes(iconRaw as (typeof VALID_SOCIAL_ICONS)[number])
              ? iconRaw
              : 'website';
            cleanSocial.push({
              id: typeof entry.id === 'string' && entry.id ? entry.id.slice(0, 50) : `social-${idx + 1}`,
              label:
                typeof entry.label === 'string' && entry.label.trim()
                  ? entry.label.trim().slice(0, 60)
                  : 'رابط خارجي',
              url: rawUrl,
              icon,
              enabled: entry.enabled !== false,
            });
          }
          trimmed = JSON.stringify(cleanSocial);
        } catch {
          res.status(400).json({ error: 'صيغة بيانات روابط التواصل الاجتماعي غير صالحة.' });
          return;
        }
      }
      if (key === 'radio_live_stream_url' && trimmed) {
        if (!isSafeUrl(trimmed)) {
          res.status(400).json({
            error: 'رابط البث الإذاعي المباشر غير صالح (يجب أن يبدأ بـ https:// أو http://).',
          });
          return;
        }
      }
      if (
        (key === 'radio_jingle_url' ||
          key === 'radio_gdrive_audio_url' ||
          key === 'global_audio_intro_url') &&
        trimmed
      ) {
        if (!isValidMultiUrlInput(trimmed)) {
          res.status(400).json({
            error: `أحد الروابط المدخلة للحقل ${key} غير صالح (يجب أن تبدأ الروابط بـ https:// أو http://).`,
          });
          return;
        }
      }
      if (key === 'radio_category_ids_json') {
        try {
          const parsed = JSON.parse(trimmed || '[]');
          if (!Array.isArray(parsed)) {
            res.status(400).json({ error: 'قائمة محاور البث الإذاعي غير صالحة.' });
            return;
          }
          const cleanIds = Array.from(
            new Set(
              parsed.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)
            )
          );
          trimmed = JSON.stringify(cleanIds);
        } catch {
          res.status(400).json({ error: 'صيغة محاور البث الإذاعي غير صالحة.' });
          return;
        }
      }
      if (key === 'radio_theme') {
        if (!VALID_RADIO_THEMES.includes(trimmed as (typeof VALID_RADIO_THEMES)[number])) {
          trimmed = 'studio-classic';
        }
      }
      if (key === 'gallery_layout_mode') {
        if (
          !VALID_GALLERY_LAYOUT_MODES.includes(
            trimmed as (typeof VALID_GALLERY_LAYOUT_MODES)[number]
          )
        ) {
          trimmed = 'grid';
        }
      }
      if (key === 'announcement_speed') {
        if (!VALID_ANNOUNCEMENT_SPEEDS.includes(trimmed as (typeof VALID_ANNOUNCEMENT_SPEEDS)[number])) {
          trimmed = 'normal';
        }
      }
      if (key === 'home_section_limit') {
        if (!VALID_HOME_SECTION_LIMITS.includes(trimmed as (typeof VALID_HOME_SECTION_LIMITS)[number])) {
          trimmed = '4';
        }
      }
      if (key === 'radio_jingle_frequency') {
        if (!VALID_JINGLE_FREQUENCIES.includes(trimmed as (typeof VALID_JINGLE_FREQUENCIES)[number])) {
          trimmed = '1';
        }
      }
      if (key === 'honor_roll_style') {
        if (!VALID_HONOR_ROLL_STYLES.includes(trimmed as (typeof VALID_HONOR_ROLL_STYLES)[number])) {
          trimmed = 'podium';
        }
      }
      if (key === 'honor_roll_placement') {
        if (!VALID_HONOR_ROLL_PLACEMENTS.includes(trimmed as (typeof VALID_HONOR_ROLL_PLACEMENTS)[number])) {
          trimmed = 'home_bottom';
        }
      }
      if (key === 'events_style') {
        if (!VALID_EVENTS_STYLES.includes(trimmed as (typeof VALID_EVENTS_STYLES)[number])) {
          trimmed = 'banner';
        }
      }
      if (key === 'events_placement') {
        if (!VALID_EVENTS_PLACEMENTS.includes(trimmed as (typeof VALID_EVENTS_PLACEMENTS)[number])) {
          trimmed = 'home_top';
        }
      }
      if (key === 'events_font_size') {
        if (!VALID_EVENTS_FONT_SIZES.includes(trimmed as (typeof VALID_EVENTS_FONT_SIZES)[number])) {
          trimmed = 'normal';
        }
      }
      if (key === 'events_card_theme') {
        if (!VALID_EVENTS_CARD_THEMES.includes(trimmed as (typeof VALID_EVENTS_CARD_THEMES)[number])) {
          trimmed = 'royal-blue';
        }
      }
      if (key === 'events_card_radius') {
        if (!VALID_EVENTS_CARD_RADII.includes(trimmed as (typeof VALID_EVENTS_CARD_RADII)[number])) {
          trimmed = 'soft';
        }
      }
      if (key === 'events_card_shadow') {
        if (!VALID_EVENTS_CARD_SHADOWS.includes(trimmed as (typeof VALID_EVENTS_CARD_SHADOWS)[number])) {
          trimmed = 'soft';
        }
      }
      if (key === 'radio_requests_placement') {
        if (
          !VALID_RADIO_REQUESTS_PLACEMENTS.includes(
            trimmed as (typeof VALID_RADIO_REQUESTS_PLACEMENTS)[number]
          )
        ) {
          trimmed = 'radio_bottom';
        }
      }
      if (key === 'radio_requests_style') {
        if (!VALID_RADIO_REQUESTS_STYLES.includes(trimmed as (typeof VALID_RADIO_REQUESTS_STYLES)[number])) {
          trimmed = 'card';
        }
      }
      if (key === 'radio_schedule_placement') {
        if (
          !VALID_RADIO_SCHEDULE_PLACEMENTS.includes(
            trimmed as (typeof VALID_RADIO_SCHEDULE_PLACEMENTS)[number]
          )
        ) {
          trimmed = 'below_player';
        }
      }
      if (key === 'radio_schedule_style') {
        if (!VALID_RADIO_SCHEDULE_STYLES.includes(trimmed as (typeof VALID_RADIO_SCHEDULE_STYLES)[number])) {
          trimmed = 'grid';
        }
      }
      if (key === 'events_calendar_json') {
        trimmed = JSON.stringify(parseEventsCalendarJson(trimmed || '[]'));
      }
      if (key === 'radio_schedule_json') {
        trimmed = JSON.stringify(parseRadioScheduleJson(trimmed || '[]'));
      }
      if (key === 'comments_placement') {
        if (!VALID_COMMENTS_PLACEMENTS.includes(trimmed as (typeof VALID_COMMENTS_PLACEMENTS)[number])) {
          trimmed = 'below_details';
        }
      }
      if (key === 'comments_style') {
        if (!VALID_COMMENTS_STYLES.includes(trimmed as (typeof VALID_COMMENTS_STYLES)[number])) {
          trimmed = 'cards';
        }
      }
      if (key === 'comments_limit') {
        const lim = Number(trimmed);
        trimmed = Number.isFinite(lim) ? String(Math.max(3, Math.min(50, Math.floor(lim)))) : '20';
      }
      if (key === 'series_nav_position') {
        if (!VALID_SERIES_NAV_POSITIONS.includes(trimmed as (typeof VALID_SERIES_NAV_POSITIONS)[number])) {
          trimmed = 'after_audio';
        }
      }
      if (key === 'series_placement') {
        if (!VALID_SERIES_PLACEMENTS.includes(trimmed as (typeof VALID_SERIES_PLACEMENTS)[number])) {
          trimmed = 'home_bottom';
        }
      }
      if (key === 'series_style') {
        if (!VALID_SERIES_STYLES.includes(trimmed as (typeof VALID_SERIES_STYLES)[number])) {
          trimmed = 'cards';
        }
      }
      if (key === 'series_items_json') {
        trimmed = JSON.stringify(parseSeriesItemsJson(trimmed || '[]'));
      }
      if (key === 'clubs_placement') {
        if (!VALID_CLUBS_PLACEMENTS.includes(trimmed as (typeof VALID_CLUBS_PLACEMENTS)[number])) {
          trimmed = 'home_bottom';
        }
      }
      if (key === 'clubs_style') {
        if (!VALID_CLUBS_STYLES.includes(trimmed as (typeof VALID_CLUBS_STYLES)[number])) {
          trimmed = 'cards';
        }
      }
      if (key === 'clubs_list_json') {
        trimmed = JSON.stringify(parseClubsListJson(trimmed || '[]'));
      }
      if (key === 'competitions_placement') {
        if (!VALID_COMPETITIONS_PLACEMENTS.includes(trimmed as (typeof VALID_COMPETITIONS_PLACEMENTS)[number])) {
          trimmed = 'both';
        }
      }
      if (key === 'competitions_style') {
        if (!VALID_COMPETITIONS_STYLES.includes(trimmed as (typeof VALID_COMPETITIONS_STYLES)[number])) {
          trimmed = 'podium';
        }
      }
      if (key === 'competitions_json') {
        trimmed = JSON.stringify(parseCompetitionsJson(trimmed || '[]'));
      }
      if (key === 'font_family') {
        if (!VALID_FONT_FAMILIES.includes(trimmed as (typeof VALID_FONT_FAMILIES)[number])) {
          trimmed = 'ibm';
        }
      }
      if (key === 'heading_font_family') {
        if (!VALID_HEADING_FONT_FAMILIES.includes(trimmed as (typeof VALID_HEADING_FONT_FAMILIES)[number])) {
          trimmed = 'inherit';
        }
      }
      if (key === 'font_size_scale') {
        if (!VALID_FONT_SIZE_SCALES.includes(trimmed as (typeof VALID_FONT_SIZE_SCALES)[number])) {
          trimmed = 'normal';
        }
      }
      if (key === 'heading_weight') {
        if (!VALID_HEADING_WEIGHTS.includes(trimmed as (typeof VALID_HEADING_WEIGHTS)[number])) {
          trimmed = '700';
        }
      }
      if ((key === 'text_color' || key === 'muted_text_color' || key === 'heading_color') && trimmed) {
        if (!isValidHexColor(trimmed)) {
          res.status(400).json({ error: 'صيغة اللون المدخل غير صالحة (استخدم صيغة HEX مثل #0F172A).' });
          return;
        }
      }
      if (key === 'home_promo_video_enabled') {
        trimmed = trimmed === '1' ? '1' : '0';
      }
      if (key === 'home_promo_video_url' && trimmed) {
        if (!isSafeUrl(trimmed)) {
          res.status(400).json({ error: 'رابط الفيديو الإشهاري غير صالح (يجب أن يبدأ بـ https:// أو http://).' });
          return;
        }
      }
      if (key === 'home_promo_video_placement') {
        if (
          !VALID_HOME_PROMO_VIDEO_PLACEMENTS.includes(
            trimmed as (typeof VALID_HOME_PROMO_VIDEO_PLACEMENTS)[number]
          )
        ) {
          trimmed = 'below_hero';
        }
      }
      if (key === 'home_promo_video_title') {
        trimmed = trimmed.slice(0, 140);
      }
      if (key === 'home_promo_video_subtitle') {
        trimmed = trimmed.slice(0, 300);
      }
      if (key === 'radio_font_scale' || key === 'radio_requests_font_scale') {
        if (!VALID_RADIO_FONT_SCALES.includes(trimmed as (typeof VALID_RADIO_FONT_SCALES)[number])) {
          trimmed = 'normal';
        }
      }
      if (key === 'radio_ticker_speed') {
        if (!VALID_ANNOUNCEMENT_SPEEDS.includes(trimmed as (typeof VALID_ANNOUNCEMENT_SPEEDS)[number])) {
          trimmed = 'normal';
        }
      }
      if (
        key === 'radio_ticker_marquee' ||
        key === 'radio_requests_auto_approve' ||
        key === 'comments_auto_approve' ||
        key === 'student_badges_enabled' ||
        key === 'whatsapp_preview_enabled' ||
        key === 'whatsapp_preview_include_student' ||
        key === 'whatsapp_preview_include_category'
      ) {
        trimmed = trimmed === '0' ? '0' : '1';
      }
      if (key === 'student_badges_config_json') {
        trimmed = JSON.stringify(parseStudentBadgesJson(trimmed || '[]'));
      }
      if (key === 'cert_theme') {
        if (!VALID_CERT_THEMES.includes(trimmed as (typeof VALID_CERT_THEMES)[number])) {
          trimmed = 'royal-gold';
        }
      }
      if (key === 'cert_accent_color' && trimmed) {
        if (!isValidHexColor(trimmed)) {
          res.status(400).json({ error: 'صيغة لون الشهادة المدخل غير صالحة (استخدم HEX).' });
          return;
        }
      }
      if (key === 'audit_log_limit') {
        const lim = Number(trimmed);
        trimmed = Number.isFinite(lim) ? String(Math.max(10, Math.min(100, Math.floor(lim)))) : '25';
      }
      upsert.run(key, trimmed);
    }
  }

  recordAuditLog({
    actorUsername: (req as AdminRequest).adminUsername || 'admin',
    actorDisplayName: (req as AdminRequest).adminDisplayName,
    actionType: 'update',
    entityType: 'settings',
    entityTitle: 'تحديث إعدادات المنصة',
  });

  res.json({ settings: getSettings() });
});

// ---------- Admin Radio Requests (Dedications & Suggestions) ----------
app.get('/api/admin/radio-requests', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, sender_name, sender_role, request_type, target_person, message, status, admin_note, created_at
       FROM radio_requests ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, id DESC LIMIT 120`
    )
    .all() as unknown as RadioRequestItem[];
  res.json({ items: rows });
});

app.patch('/api/admin/radio-requests/:id', requirePermission('manage_settings'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  const adminNote = typeof req.body?.admin_note === 'string' ? req.body.admin_note.trim().slice(0, 200) : '';
  if (!Number.isInteger(id) || id <= 0 || !['pending', 'approved', 'rejected'].includes(status)) {
    res.status(400).json({ error: 'بيانات الحالة غير صالحة.' });
    return;
  }
  const result = db
    .prepare(`UPDATE radio_requests SET status = ?, admin_note = ? WHERE id = ?`)
    .run(status, adminNote, id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'الرسالة غير موجودة.' });
    return;
  }
  const updated = db.prepare(`SELECT * FROM radio_requests WHERE id = ?`).get(id) as unknown as RadioRequestItem;
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'moderate',
    entityType: 'radio_request',
    entityId: id,
    entityTitle: updated.sender_name,
    details: `الحالة: ${status}`,
  });
  res.json({ item: updated });
});

app.delete('/api/admin/radio-requests/:id', requirePermission('manage_settings'), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const result = db.prepare('DELETE FROM radio_requests WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'الرسالة غير موجودة.' });
    return;
  }
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'delete',
    entityType: 'radio_request',
    entityId: id,
    entityTitle: `إهداء/اقتراح إذاعي #${id}`,
  });
  res.json({ ok: true });
});

// ---------- Admin Moderated Encouraging Comments ----------
app.get('/api/admin/comments', requireAnyPermission(['manage_works', 'manage_settings']), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT wc.id, wc.work_id, w.title AS work_title, wc.author_name, wc.author_role, wc.message, wc.status, wc.admin_note, wc.created_at
       FROM work_comments wc
       LEFT JOIN work_items w ON w.id = wc.work_id
       ORDER BY CASE wc.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, wc.id DESC
       LIMIT 160`
    )
    .all() as unknown as WorkCommentItem[];
  res.json({ items: rows });
});

app.patch('/api/admin/comments/:id', requireAnyPermission(['manage_works', 'manage_settings']), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  const adminNote = typeof req.body?.admin_note === 'string' ? req.body.admin_note.trim().slice(0, 200) : '';
  if (!Number.isInteger(id) || id <= 0 || !['pending', 'approved', 'rejected'].includes(status)) {
    res.status(400).json({ error: 'بيانات حالة التعليق غير صالحة.' });
    return;
  }
  const result = db
    .prepare(`UPDATE work_comments SET status = ?, admin_note = ? WHERE id = ?`)
    .run(status, adminNote, id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'التعليق غير موجود.' });
    return;
  }
  const updated = db
    .prepare(
      `SELECT wc.*, w.title AS work_title FROM work_comments wc LEFT JOIN work_items w ON w.id = wc.work_id WHERE wc.id = ?`
    )
    .get(id) as unknown as WorkCommentItem;
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'moderate',
    entityType: 'comment',
    entityId: id,
    entityTitle: updated.author_name,
    details: `${updated.work_title || ''} — الحالة: ${status}`,
  });
  res.json({ item: updated });
});

app.delete('/api/admin/comments/:id', requireAnyPermission(['manage_works', 'manage_settings']), (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'معرف التعليق غير صالح.' });
    return;
  }
  const existing = db.prepare('SELECT author_name FROM work_comments WHERE id = ?').get(id) as
    | { author_name: string }
    | undefined;
  const result = db.prepare('DELETE FROM work_comments WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'التعليق غير موجود.' });
    return;
  }
  recordAuditLog({
    actorUsername: req.adminUsername || 'admin',
    actorDisplayName: req.adminDisplayName,
    actionType: 'delete',
    entityType: 'comment',
    entityId: id,
    entityTitle: existing?.author_name || `تعليق #${id}`,
  });
  res.json({ ok: true });
});

// ---------- Admin Audit Logs ----------
app.get(
  '/api/admin/audit-logs',
  requireAnyPermission(['manage_works', 'manage_settings', 'manage_users']),
  (req, res) => {
    const settings = getSettings();
    const defaultLim = Number(settings.audit_log_limit) || 25;
    const reqLim = req.query.limit ? Number(req.query.limit) : defaultLim;
    const limit = Math.max(5, Math.min(200, Number.isFinite(reqLim) ? Math.floor(reqLim) : 25));
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType.trim() : '';

    const conditions: string[] = [];
    const params: Array<string | number> = [];
    if (q) {
      conditions.push(
        `(actor_username LIKE ? OR actor_display_name LIKE ? OR entity_title LIKE ? OR details LIKE ?)`
      );
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (entityType) {
      conditions.push(`entity_type = ?`);
      params.push(entityType);
    }
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const items = db
      .prepare(`SELECT * FROM audit_logs ${whereClause} ORDER BY id DESC LIMIT ?`)
      .all(...params, limit) as unknown as AuditLogItem[];
    res.json({ items });
  }
);

// ---------- Admin Term Report Data Endpoint ----------
app.get('/api/admin/reports/term', requireAnyPermission(['manage_works', 'manage_settings']), (_req, res) => {
  const settings = getSettings();
  const siteStats = getPublicSiteStats();
  const allWorks = queryWorksWithJoins('', [], 'w.publish_date DESC, w.id DESC');

  const gradeMap = new Map<string, { grade_level: string; works_count: number; total_views: number; total_likes: number }>();
  const catMap = new Map<string, { category_name: string; works_count: number; total_views: number; total_likes: number }>();
  const studentMap = new Map<
    string,
    {
      student_name: string;
      grade_level: string;
      class_section: string;
      works_count: number;
      total_views: number;
      total_likes: number;
      latest_thumbnail: string;
      latest_title: string;
      categories: Set<string>;
    }
  >();

  let publishedWorks = 0;
  let pendingReviewWorks = 0;
  let scheduledWorks = 0;
  let draftWorks = 0;
  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;

  for (const w of allWorks) {
    if (w.status === 'published') publishedWorks++;
    else if (w.status === 'pending_review') pendingReviewWorks++;
    else if (w.status === 'scheduled') scheduledWorks++;
    else draftWorks++;

    totalViews += Number(w.views_count || 0);
    totalLikes += Number(w.likes_count || 0);
    totalComments += Number(w.comments_count || 0);

    const gKey = (w.grade_level || 'غير محدد').trim() || 'غير محدد';
    const gEntry = gradeMap.get(gKey) || { grade_level: gKey, works_count: 0, total_views: 0, total_likes: 0 };
    gEntry.works_count += 1;
    gEntry.total_views += Number(w.views_count || 0);
    gEntry.total_likes += Number(w.likes_count || 0);
    gradeMap.set(gKey, gEntry);

    const cKey = (w.category_name || 'عام').trim() || 'عام';
    const cEntry = catMap.get(cKey) || { category_name: cKey, works_count: 0, total_views: 0, total_likes: 0 };
    cEntry.works_count += 1;
    cEntry.total_views += Number(w.views_count || 0);
    cEntry.total_likes += Number(w.likes_count || 0);
    catMap.set(cKey, cEntry);

    const sKey = (w.student_name || '').trim();
    if (sKey && w.status === 'published') {
      const sb = studentMap.get(sKey) || {
        student_name: sKey,
        grade_level: w.grade_level || '',
        class_section: w.class_section || '',
        works_count: 0,
        total_views: 0,
        total_likes: 0,
        latest_thumbnail: w.thumbnail_url || '',
        latest_title: w.title,
        categories: new Set<string>(),
      };
      sb.works_count += 1;
      sb.total_views += Number(w.views_count || 0);
      sb.total_likes += Number(w.likes_count || 0);
      if (w.category_name) sb.categories.add(w.category_name);
      studentMap.set(sKey, sb);
    }
  }

  const clubs = parseClubsListJson(settings.clubs_list_json).filter((c) => c.enabled);
  const byClub = clubs.map((club) => {
    const matched = allWorks.filter((w) => doesWorkMatchClub(w, club));
    return {
      club_name: club.name,
      supervisor: club.supervisor || 'غير محدد',
      members_count: club.members.length,
      works_count: matched.length,
      total_views: matched.reduce((acc, w) => acc + Number(w.views_count || 0), 0),
      total_likes: matched.reduce((acc, w) => acc + Number(w.likes_count || 0), 0),
    };
  });

  const topStudents: HonorRollEntry[] = Array.from(studentMap.values())
    .sort((a, b) => b.works_count - a.works_count || b.total_likes - a.total_likes || b.total_views - a.total_views)
    .slice(0, 20)
    .map((s) => ({
      student_name: s.student_name,
      grade_level: s.grade_level,
      class_section: s.class_section,
      works_count: s.works_count,
      total_views: s.total_views,
      total_likes: s.total_likes,
      latest_thumbnail: s.latest_thumbnail,
      latest_title: s.latest_title,
      categories: Array.from(s.categories),
    }));

  const report: TermReportData = {
    generated_at: new Date().toISOString(),
    school_name: settings.school_name,
    platform_title: settings.platform_title,
    academic_year: settings.academic_year,
    term_label: settings.report_term_label || 'التقرير الفصلي للإنتاجات التربوية',
    director_name: settings.report_director_name || settings.school_name,
    summary: {
      total_works: allWorks.length,
      published_works: publishedWorks,
      pending_review_works: pendingReviewWorks,
      scheduled_works: scheduledWorks,
      draft_works: draftWorks,
      total_views: totalViews,
      total_likes: totalLikes,
      total_comments: totalComments,
      total_site_visits: siteStats.total_site_visits,
      unique_students: studentMap.size,
    },
    by_grade: Array.from(gradeMap.values()).sort((a, b) => b.works_count - a.works_count),
    by_category: Array.from(catMap.values()).sort((a, b) => b.works_count - a.works_count),
    by_club: byClub,
    top_students: topStudents,
    works: allWorks,
  };

  res.json({ report });
});

// ---------- Admin Platform Backup Export & Restore ----------
app.get('/api/admin/backup/export', requireAnyPermission(['manage_settings', 'manage_users']), (_req, res) => {
  const settings = getSettings();
  const categories = db
    .prepare('SELECT id, name, slug, parent_id, description, sort_order, created_at FROM categories ORDER BY id ASC')
    .all();
  const works = queryWorksWithJoins('', [], 'w.id ASC');
  const radioRequests = db
    .prepare('SELECT id, sender_name, sender_role, request_type, target_person, message, status, admin_note, created_at FROM radio_requests ORDER BY id ASC')
    .all();
  const workComments = db
    .prepare('SELECT id, work_id, author_name, author_role, message, status, admin_note, created_at FROM work_comments ORDER BY id ASC')
    .all();
  const competitionVotes = db
    .prepare('SELECT id, competition_id, work_id, voter_hash, created_at FROM competition_votes ORDER BY id ASC')
    .all();

  res.json({
    format: 'alhassan-platform-backup-v1',
    version: 2,
    exported_at: new Date().toISOString(),
    settings,
    categories,
    works,
    radio_requests: radioRequests,
    work_comments: workComments,
    competition_votes: competitionVotes,
  });
});

app.post('/api/admin/backup/restore', requireAnyPermission(['manage_settings', 'manage_users']), (req: AdminRequest, res) => {
  const backup = req.body?.bundle && typeof req.body.bundle === 'object' ? req.body.bundle : req.body;
  if (!backup || typeof backup !== 'object' || backup.format !== 'alhassan-platform-backup-v1') {
    res.status(400).json({ error: 'ملف النسخة الاحتياطية غير صالح أو غير متوافق مع صيغة المنصة.' });
    return;
  }
  const incomingSettings =
    backup.settings && typeof backup.settings === 'object' ? (backup.settings as Record<string, unknown>) : {};
  const incomingCats = Array.isArray(backup.categories) ? backup.categories : [];
  const incomingWorks = Array.isArray(backup.works) ? backup.works : [];
  const incomingRequests = Array.isArray(backup.radio_requests) ? backup.radio_requests : [];
  const incomingComments = Array.isArray(backup.work_comments) ? backup.work_comments : [];

  try {
    db.exec('BEGIN IMMEDIATE');

    const upsertSetting = db.prepare(
      'INSERT INTO platform_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    );
    for (const key of SETTING_KEYS) {
      const val = incomingSettings[key];
      if (typeof val === 'string') {
        upsertSetting.run(key, val);
      }
    }

    const catIdMap = new Map<number, number>();
    if (incomingCats.length > 0) {
      db.prepare('DELETE FROM work_items').run();
      db.prepare('DELETE FROM categories').run();

      const roots = incomingCats.filter((c: Record<string, unknown>) => !c?.parent_id);
      const children = incomingCats.filter((c: Record<string, unknown>) => Boolean(c?.parent_id));
      const insertCat = db.prepare(
        'INSERT INTO categories (name, slug, parent_id, description, sort_order) VALUES (?, ?, ?, ?, ?)'
      );

      for (const rawCat of roots) {
        const c = rawCat as Record<string, unknown>;
        const oldId = Number(c.id);
        const name = typeof c.name === 'string' && c.name.trim() ? c.name.trim() : 'تصنيف';
        const slug =
          typeof c.slug === 'string' && c.slug.trim()
            ? c.slug.trim()
            : `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const desc = typeof c.description === 'string' ? c.description : '';
        const sortOrder = Number(c.sort_order) || 0;
        const r = insertCat.run(name, slug, null, desc, sortOrder);
        if (Number.isInteger(oldId) && oldId > 0) catIdMap.set(oldId, Number(r.lastInsertRowid));
      }

      for (const rawCat of children) {
        const c = rawCat as Record<string, unknown>;
        const oldId = Number(c.id);
        const mappedParent = catIdMap.get(Number(c.parent_id)) ?? null;
        const name = typeof c.name === 'string' && c.name.trim() ? c.name.trim() : 'تصنيف فرعي';
        const slug =
          typeof c.slug === 'string' && c.slug.trim()
            ? c.slug.trim()
            : `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const desc = typeof c.description === 'string' ? c.description : '';
        const sortOrder = Number(c.sort_order) || 0;
        const r = insertCat.run(name, slug, mappedParent, desc, sortOrder);
        if (Number.isInteger(oldId) && oldId > 0) catIdMap.set(oldId, Number(r.lastInsertRowid));
      }
    }

    const fallbackCatRow = db.prepare('SELECT id FROM categories ORDER BY id ASC LIMIT 1').get() as
      | { id: number }
      | undefined;
    const fallbackCatId = Number(fallbackCatRow?.id || 1);

    const workIdMap = new Map<number, number>();
    if (incomingWorks.length > 0 && fallbackCatId > 0) {
      db.prepare('DELETE FROM work_items').run();
      const insertWork = db.prepare(`
        INSERT INTO work_items (
          title, primary_media_title, description, student_name, student_avatar_url, grade_level, class_section, club_id, publish_date, publish_at, series_id, series_order,
          content_type, source_method, original_url, embed_url, media_mime, intro_audio_url,
          thumbnail_url, gallery_urls, extra_media, category_id, subcategory_id, extra_category_ids,
          keywords, status, featured, embed_status, embed_note, views_count, likes_count, sort_order, url_slug, created_by, approved_by, is_sample
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const rawWork of incomingWorks) {
        const w = rawWork as Record<string, unknown>;
        const oldWorkId = Number(w.id);
        const mappedCatId = catIdMap.get(Number(w.category_id)) || Number(w.category_id) || fallbackCatId;
        const mappedSubId =
          w.subcategory_id !== null && w.subcategory_id !== undefined
            ? catIdMap.get(Number(w.subcategory_id)) || null
            : null;
        const extraCatIds = Array.isArray(w.extra_category_ids)
          ? w.extra_category_ids.map((n) => catIdMap.get(Number(n)) || Number(n)).filter((n) => Number.isInteger(n) && n > 0)
          : [];
        const sanitized = sanitizeWorkPayload({
          ...w,
          category_id: mappedCatId,
          subcategory_id: mappedSubId,
          extra_category_ids: extraCatIds,
        });
        if ('error' in sanitized) continue;
        const d = sanitized.data;
        const wr = insertWork.run(
          d.title,
          d.primary_media_title,
          d.description,
          d.student_name,
          d.student_avatar_url,
          d.grade_level,
          d.class_section,
          d.club_id,
          d.publish_date,
          d.publish_at,
          d.series_id,
          d.series_order,
          d.content_type,
          d.source_method,
          d.original_url,
          d.embed_url,
          d.media_mime,
          d.intro_audio_url,
          d.thumbnail_url,
          d.gallery_urls,
          d.extra_media,
          d.category_id,
          d.subcategory_id,
          d.extra_category_ids,
          d.keywords,
          d.status,
          d.featured,
          d.embed_status,
          d.embed_note,
          Math.max(0, Number(w.views_count) || 0),
          Math.max(0, Number(w.likes_count) || 0),
          d.sort_order,
          d.url_slug,
          typeof w.created_by === 'string' ? w.created_by.slice(0, 80) : '',
          typeof w.approved_by === 'string' ? w.approved_by.slice(0, 80) : '',
          w.is_sample ? 1 : 0
        );
        if (Number.isInteger(oldWorkId) && oldWorkId > 0) {
          workIdMap.set(oldWorkId, Number(wr.lastInsertRowid));
        }
      }
    }

    if (incomingRequests.length > 0) {
      db.prepare('DELETE FROM radio_requests').run();
      const insertReq = db.prepare(
        `INSERT INTO radio_requests (sender_name, sender_role, request_type, target_person, message, status, admin_note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      for (const rawReq of incomingRequests) {
        const rr = rawReq as Record<string, unknown>;
        const sName = typeof rr.sender_name === 'string' ? rr.sender_name.trim().slice(0, 80) : '';
        const msg = typeof rr.message === 'string' ? rr.message.trim().slice(0, 400) : '';
        if (!sName || !msg) continue;
        const status = ['pending', 'approved', 'rejected'].includes(String(rr.status))
          ? String(rr.status)
          : 'pending';
        insertReq.run(
          sName,
          typeof rr.sender_role === 'string' ? rr.sender_role.trim().slice(0, 60) : '',
          rr.request_type === 'suggestion' ? 'suggestion' : 'dedication',
          typeof rr.target_person === 'string' ? rr.target_person.trim().slice(0, 80) : '',
          msg,
          status,
          typeof rr.admin_note === 'string' ? rr.admin_note.trim().slice(0, 200) : ''
        );
      }
    }

    if (incomingComments.length > 0) {
      db.prepare('DELETE FROM work_comments').run();
      const insertCom = db.prepare(
        `INSERT INTO work_comments (work_id, author_name, author_role, message, status, admin_note)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const rawCom of incomingComments) {
        const rc = rawCom as Record<string, unknown>;
        const mappedWorkId = workIdMap.get(Number(rc.work_id)) || Number(rc.work_id);
        const aName = typeof rc.author_name === 'string' ? rc.author_name.trim().slice(0, 80) : '';
        const msg = typeof rc.message === 'string' ? rc.message.trim().slice(0, 450) : '';
        if (!mappedWorkId || !aName || !msg) continue;
        const cStatus = ['pending', 'approved', 'rejected'].includes(String(rc.status))
          ? String(rc.status)
          : 'pending';
        insertCom.run(
          mappedWorkId,
          aName,
          typeof rc.author_role === 'string' ? rc.author_role.trim().slice(0, 60) : '',
          msg,
          cStatus,
          typeof rc.admin_note === 'string' ? rc.admin_note.trim().slice(0, 200) : ''
        );
      }
    }

    db.exec('COMMIT');
    recordAuditLog({
      actorUsername: req.adminUsername || 'admin',
      actorDisplayName: req.adminDisplayName,
      actionType: 'restore_backup',
      entityType: 'system',
      entityTitle: `استعادة نسخة احتياطية (${incomingWorks.length} مادة)`,
    });
    res.json({
      ok: true,
      restored: {
        settings: true,
        categories: incomingCats.length,
        works: incomingWorks.length,
        radio_requests: incomingRequests.length,
        comments: incomingComments.length,
      },
      restored_categories: incomingCats.length,
      restored_works: incomingWorks.length,
      restored_requests: incomingRequests.length,
      settings: getSettings(),
    });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({
      error: 'حدث خطأ أثناء استعادة النسخة الاحتياطية.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

function injectDynamicOgMeta(req: express.Request, rawHtml: string): string {
  try {
    const settings = getSettings();
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const host = req.get('host') || 'localhost:3000';
    const origin = `${proto}://${host}`;
    const pathname = req.path || '/';
    const search = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';

    let matchedWork: WorkItem | null = null;
    const typeWorkMatch = pathname.match(/^\/(audio|video|image|pdf|presentation|project)\/(.+)$/);
    const legacyWorkMatch = pathname.match(/^\/work\/([^/]+)$/);
    if (typeWorkMatch) {
      matchedWork = resolvePublicWorkMatch({
        typeParam: typeWorkMatch[1],
        pathParam: decodeURIComponent(typeWorkMatch[2]),
      });
    } else if (legacyWorkMatch) {
      matchedWork = resolvePublicWorkMatch({ idParam: decodeURIComponent(legacyWorkMatch[1]) });
    }

    let matchedClub = null;
    const clubMatch = pathname.match(/^\/clubs\/([^/]+)$/);
    if (clubMatch) {
      const targetSlug = decodeURIComponent(clubMatch[1] || '').trim().toLowerCase();
      const clubs = parseClubsListJson(settings.clubs_list_json).filter((c) => c.enabled);
      matchedClub = clubs.find((c) => c.slug.toLowerCase() === targetSlug || c.id.toLowerCase() === targetSlug) || null;
    }

    let matchedCompetition = null;
    if (pathname === '/competition' || pathname === '/competitions') {
      const comps = parseCompetitionsJson(settings.competitions_json).filter((c) => c.enabled);
      matchedCompetition = comps[0] || null;
    }

    let studentName = '';
    let studentAvatarUrl = '';
    if (pathname === '/student' && typeof req.query.name === 'string' && req.query.name.trim()) {
      studentName = req.query.name.trim();
      const vis = buildPublicWorkVisibilitySql('w.');
      const studentWorks = queryWorksWithJoins(
        `WHERE ${vis.sql} AND w.embed_status != 'blocked' AND w.student_name = ?`,
        [...vis.params, studentName],
        'w.id DESC',
        3
      );
      studentAvatarUrl = studentWorks.find((w) => w.student_avatar_url)?.student_avatar_url || '';
    }

    const meta = resolveOgMetadataForRoute({
      pathname,
      search,
      origin,
      settings,
      work: matchedWork,
      club: matchedClub,
      competition: matchedCompetition,
      studentName,
      studentAvatarUrl,
    });
    return applyOgMetadataToHtml(rawHtml, meta);
  } catch {
    return rawHtml;
  }
}

// ---------- Vite / Production Static Setup ----------
async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.get('*', async (req, res, next) => {
      const reqPath = req.path || '/';
      if (
        reqPath.startsWith('/api/') ||
        reqPath.startsWith('/@') ||
        reqPath.startsWith('/src/') ||
        reqPath.startsWith('/node_modules/') ||
        reqPath.startsWith('/assets/') ||
        /\.[a-zA-Z0-9]+$/.test(reqPath) ||
        !req.accepts('html')
      ) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const withOg = injectDynamicOgMeta(req, transformed);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(withOg);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (req, res) => {
        const indexPath = path.join(distDir, 'index.html');
        if (!fs.existsSync(indexPath)) {
          res.status(404).end('Not found');
          return;
        }
        const html = fs.readFileSync(indexPath, 'utf-8');
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(injectDynamicOgMeta(req, html));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
