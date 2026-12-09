import { sanitizeCustomUrlSlug } from '../src/lib/mediaUtils.ts';
import { applyOgMetadataToHtml, resolveOgMetadataForRoute } from '../src/lib/ogMeta.ts';
import {
  mergePlatformSettings,
  parseClubsListJson,
  parseCompetitionsJson,
} from '../src/lib/settingsDefaults.ts';
import type { ContentType, PlatformSettings, WorkItem } from '../src/types.ts';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface MiddlewareEnv {
  DB?: D1Database;
}

interface MiddlewareContext {
  request: Request;
  env: MiddlewareEnv;
  next: () => Promise<Response>;
}

const VALID_WORK_TYPES: ContentType[] = ['audio', 'video', 'image', 'pdf', 'presentation', 'project'];

function buildVisibilitySql(nowIso: string): { sql: string; params: [string, string] } {
  return {
    sql: `((w.status = 'published' AND (w.publish_at = '' OR w.publish_at <= ?)) OR (w.status = 'scheduled' AND w.publish_at != '' AND w.publish_at <= ?))`,
    params: [nowIso, nowIso],
  };
}

function parseJsonArray<T>(raw: unknown): T[] {
  try {
    const parsed = JSON.parse(String(raw || '[]'));
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function rowToPartialWork(row: Record<string, unknown>): WorkItem {
  return {
    id: Number(row.id),
    title: String(row.title || ''),
    primary_media_title: String(row.primary_media_title || ''),
    description: String(row.description || ''),
    student_name: String(row.student_name || ''),
    student_avatar_url: String(row.student_avatar_url || ''),
    grade_level: String(row.grade_level || ''),
    class_section: String(row.class_section || ''),
    club_id: String(row.club_id || ''),
    publish_date: String(row.publish_date || ''),
    content_type: row.content_type as ContentType,
    source_method: (row.source_method as WorkItem['source_method']) || 'direct',
    original_url: String(row.original_url || ''),
    embed_url: String(row.embed_url || ''),
    media_mime: String(row.media_mime || ''),
    thumbnail_url: String(row.thumbnail_url || ''),
    gallery_urls: parseJsonArray<string>(row.gallery_urls),
    extra_media: [],
    category_id: Number(row.category_id || 0),
    subcategory_id: row.subcategory_id ? Number(row.subcategory_id) : null,
    extra_category_ids: [],
    category_name: row.category_name ? String(row.category_name) : undefined,
    subcategory_name: row.subcategory_name ? String(row.subcategory_name) : null,
    keywords: String(row.keywords || ''),
    status: 'published',
    featured: Boolean(row.featured),
    embed_status: 'ok',
    embed_note: '',
    views_count: Number(row.views_count || 0),
    likes_count: Number(row.likes_count || 0),
    sort_order: Number(row.sort_order || 0),
    url_slug: String(row.url_slug || ''),
    is_sample: Boolean(row.is_sample),
    created_at: String(row.created_at || ''),
    updated_at: String(row.updated_at || ''),
  };
}

async function resolveWorkD1(
  db: D1Database,
  typeParam: string,
  pathOrIdParam: string
): Promise<WorkItem | null> {
  const vis = buildVisibilitySql(new Date().toISOString());
  const validType = VALID_WORK_TYPES.includes(typeParam as ContentType) ? typeParam : '';
  const cleanSlug = sanitizeCustomUrlSlug(pathOrIdParam);

  const selectCols = `
    SELECT w.*, c.name AS category_name, sc.name AS subcategory_name
    FROM work_items w
    LEFT JOIN categories c ON c.id = w.category_id
    LEFT JOIN categories sc ON sc.id = w.subcategory_id
  `;

  if (cleanSlug) {
    const orderSql = validType
      ? `CASE WHEN w.content_type = '${validType}' THEN 0 ELSE 1 END, w.id DESC`
      : 'w.id DESC';
    const bySlug = await db
      .prepare(`${selectCols} WHERE w.url_slug = ? AND ${vis.sql} AND w.embed_status != 'blocked' ORDER BY ${orderSql} LIMIT 1`)
      .bind(cleanSlug, ...vis.params)
      .first<Record<string, unknown>>();
    if (bySlug) return rowToPartialWork(bySlug);
  }

  const firstSeg = cleanSlug ? cleanSlug.split('/')[0] : pathOrIdParam;
  const numericId = Number(firstSeg);
  if (Number.isInteger(numericId) && numericId > 0) {
    const byId = await db
      .prepare(`${selectCols} WHERE w.id = ? AND ${vis.sql} AND w.embed_status != 'blocked' LIMIT 1`)
      .bind(numericId, ...vis.params)
      .first<Record<string, unknown>>();
    if (byId) return rowToPartialWork(byId);
  }

  return null;
}

export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const { request, env, next } = context;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (
    method !== 'GET' ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/admin') ||
    /\.[a-zA-Z0-9]+$/.test(pathname) ||
    !env.DB
  ) {
    return next();
  }

  const response = await next();
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.toLowerCase().includes('text/html')) {
    return response;
  }

  try {
    const rawHtml = await response.text();
    const { results: settingRows = [] } = await env.DB
      .prepare(`SELECT key, value FROM platform_settings WHERE key NOT LIKE '_internal_%'`)
      .all<{ key: string; value: string }>();
    const settingsMap: Record<string, string> = {};
    for (const r of settingRows) settingsMap[r.key] = r.value;
    const settings: PlatformSettings = mergePlatformSettings(settingsMap);

    let matchedWork: WorkItem | null = null;
    const typeWorkMatch = pathname.match(/^\/(audio|video|image|pdf|presentation|project)\/(.+)$/);
    const legacyWorkMatch = pathname.match(/^\/work\/([^/]+)$/);
    if (typeWorkMatch) {
      matchedWork = await resolveWorkD1(
        env.DB,
        typeWorkMatch[1],
        decodeURIComponent(typeWorkMatch[2])
      );
    } else if (legacyWorkMatch) {
      matchedWork = await resolveWorkD1(env.DB, '', decodeURIComponent(legacyWorkMatch[1]));
    }

    let matchedClub = null;
    const clubMatch = pathname.match(/^\/clubs\/([^/]+)$/);
    if (clubMatch) {
      const targetSlug = decodeURIComponent(clubMatch[1] || '').trim().toLowerCase();
      const clubs = parseClubsListJson(settings.clubs_list_json).filter((c) => c.enabled);
      matchedClub =
        clubs.find((c) => c.slug.toLowerCase() === targetSlug || c.id.toLowerCase() === targetSlug) || null;
    }

    let matchedCompetition = null;
    if (pathname === '/competition' || pathname === '/competitions') {
      const comps = parseCompetitionsJson(settings.competitions_json).filter((c) => c.enabled);
      matchedCompetition = comps[0] || null;
    }

    let studentName = '';
    let studentAvatarUrl = '';
    if (pathname === '/student') {
      const rawName = (url.searchParams.get('name') || '').trim();
      if (rawName) {
        studentName = rawName;
        const vis = buildVisibilitySql(new Date().toISOString());
        const row = await env.DB
          .prepare(
            `SELECT w.student_avatar_url FROM work_items w WHERE ${vis.sql} AND w.embed_status != 'blocked' AND w.student_name = ? AND w.student_avatar_url != '' ORDER BY w.id DESC LIMIT 1`
          )
          .bind(...vis.params, studentName)
          .first<{ student_avatar_url: string }>();
        studentAvatarUrl = row?.student_avatar_url || '';
      }
    }

    const meta = resolveOgMetadataForRoute({
      pathname,
      search: url.search,
      origin: url.origin,
      settings,
      work: matchedWork,
      club: matchedClub,
      competition: matchedCompetition,
      studentName,
      studentAvatarUrl,
    });
    const updatedHtml = applyOgMetadataToHtml(rawHtml, meta);

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.set('content-type', 'text/html; charset=utf-8');
    return new Response(updatedHtml, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    return response;
  }
}
