import type { PlatformSettings, SchoolClubItem, CompetitionItem, WorkItem } from '../types.ts';
import { isSafeUrl, normalizeImageUrl } from './mediaUtils.ts';

export interface ResolvedOgMetadata {
  title: string;
  description: string;
  image: string;
  url: string;
  type: 'website' | 'article';
  siteName: string;
}

export function escapeHtmlText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtmlAttr(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function toAbsoluteSafeImageUrl(raw: string | undefined, origin: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return `${origin.replace(/\/$/, '')}${trimmed}`;
  }
  const normalized = normalizeImageUrl(trimmed);
  if (isSafeUrl(normalized)) return normalized;
  return '';
}

export function resolveOgMetadataForRoute(params: {
  pathname: string;
  search?: string;
  origin: string;
  settings: PlatformSettings;
  work?: WorkItem | null;
  club?: SchoolClubItem | null;
  competition?: CompetitionItem | null;
  studentName?: string;
  studentAvatarUrl?: string;
}): ResolvedOgMetadata {
  const { pathname, search = '', origin, settings, work, club, competition, studentName, studentAvatarUrl } = params;
  const siteName = settings.platform_title || settings.school_name || 'المنصة التعليمية';
  const cleanOrigin = origin.replace(/\/$/, '');
  const fullUrl = `${cleanOrigin}${pathname}${search}`;
  const fallbackImage =
    toAbsoluteSafeImageUrl(settings.whatsapp_preview_fallback_image, cleanOrigin) ||
    toAbsoluteSafeImageUrl(settings.hero_cover_url, cleanOrigin) ||
    toAbsoluteSafeImageUrl(settings.logo_url, cleanOrigin);

  const previewEnabled = settings.whatsapp_preview_enabled !== '0';

  if (previewEnabled && work) {
    const includeStudent = settings.whatsapp_preview_include_student !== '0';
    const includeCat = settings.whatsapp_preview_include_category !== '0';
    const prefix = (settings.whatsapp_preview_description_prefix || '').trim();

    const parts: string[] = [];
    if (prefix) parts.push(prefix);
    if (includeStudent && work.student_name && settings.privacy_show_student_name !== '0') {
      parts.push(`إعداد: ${work.student_name}`);
    }
    if (includeCat && work.category_name) {
      parts.push(work.category_name);
    }
    if (work.description) {
      parts.push(work.description.replace(/\s+/g, ' ').trim());
    }

    const workTitle = work.title || siteName;
    const descText = (parts.join(' • ') || settings.platform_tagline || siteName).slice(0, 260);
    const workImg =
      toAbsoluteSafeImageUrl(work.thumbnail_url, cleanOrigin) ||
      (work.gallery_urls?.[0] ? toAbsoluteSafeImageUrl(work.gallery_urls[0], cleanOrigin) : '') ||
      toAbsoluteSafeImageUrl(work.student_avatar_url, cleanOrigin) ||
      fallbackImage;

    return {
      title: `${workTitle} — ${siteName}`,
      description: descText,
      image: workImg,
      url: fullUrl,
      type: 'article',
      siteName,
    };
  }

  if (previewEnabled && club) {
    return {
      title: `${club.name} — ${siteName}`,
      description: (club.tagline || club.goals || settings.platform_tagline || siteName).slice(0, 260),
      image: toAbsoluteSafeImageUrl(club.cover_url, cleanOrigin) || fallbackImage,
      url: fullUrl,
      type: 'article',
      siteName,
    };
  }

  if (previewEnabled && competition) {
    return {
      title: `${competition.title} — ${siteName}`,
      description: (competition.description || settings.platform_tagline || siteName).slice(0, 260),
      image: fallbackImage,
      url: fullUrl,
      type: 'article',
      siteName,
    };
  }

  if (previewEnabled && studentName) {
    return {
      title: `ملف التلميذ: ${studentName} — ${siteName}`,
      description: `مشاركات وإبداعات وأوسمة التلميذ ${studentName} على ${siteName}`,
      image: toAbsoluteSafeImageUrl(studentAvatarUrl, cleanOrigin) || fallbackImage,
      url: fullUrl,
      type: 'article',
      siteName,
    };
  }

  if (pathname.startsWith('/audio') || pathname === '/radio') {
    return {
      title: `${settings.radio_station_name || 'الإذاعة المدرسية'} — ${siteName}`,
      description: (settings.radio_station_subtitle || settings.platform_tagline || siteName).slice(0, 260),
      image:
        toAbsoluteSafeImageUrl(settings.radio_on_air_image_url, cleanOrigin) ||
        toAbsoluteSafeImageUrl(settings.radio_logo_url, cleanOrigin) ||
        fallbackImage,
      url: fullUrl,
      type: 'website',
      siteName,
    };
  }

  return {
    title: siteName,
    description: (settings.platform_tagline || siteName).slice(0, 260),
    image: fallbackImage,
    url: fullUrl,
    type: 'website',
    siteName,
  };
}

export function applyOgMetadataToHtml(html: string, meta: ResolvedOgMetadata): string {
  const safeTitle = escapeHtmlText(meta.title);
  const safeTitleAttr = escapeHtmlAttr(meta.title);
  const safeDescAttr = escapeHtmlAttr(meta.description);
  const safeImgAttr = escapeHtmlAttr(meta.image);
  const safeUrlAttr = escapeHtmlAttr(meta.url);
  const safeSiteAttr = escapeHtmlAttr(meta.siteName);

  let next = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  const upsertMetaTag = (attrName: 'name' | 'property', key: string, content: string) => {
    if (!content) return;
    const regex = new RegExp(
      `<meta\\s+[^>]*${attrName}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
      'i'
    );
    const tag = `<meta ${attrName}="${key}" content="${content}" />`;
    if (regex.test(next)) {
      next = next.replace(regex, tag);
    } else {
      next = next.replace(/<\/head>/i, `    ${tag}\n  </head>`);
    }
  };

  upsertMetaTag('name', 'description', safeDescAttr);
  upsertMetaTag('property', 'og:type', meta.type);
  upsertMetaTag('property', 'og:site_name', safeSiteAttr);
  upsertMetaTag('property', 'og:title', safeTitleAttr);
  upsertMetaTag('property', 'og:description', safeDescAttr);
  upsertMetaTag('property', 'og:url', safeUrlAttr);
  if (safeImgAttr) {
    upsertMetaTag('property', 'og:image', safeImgAttr);
    upsertMetaTag('name', 'twitter:image', safeImgAttr);
  }
  upsertMetaTag('name', 'twitter:card', safeImgAttr ? 'summary_large_image' : 'summary');
  upsertMetaTag('name', 'twitter:title', safeTitleAttr);
  upsertMetaTag('name', 'twitter:description', safeDescAttr);

  return next;
}
