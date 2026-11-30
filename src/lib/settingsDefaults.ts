import type {
  CustomNavItem,
  FaqItem,
  GalleryLayoutMode,
  PlatformSettings,
  RadioThemeId,
  SocialIconKey,
  SocialLinkItem,
  UiSoundPreset,
} from '../types.ts';
import { isSafeUrl, normalizeImageUrl } from './mediaUtils.ts';

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'ما هي المنصة التعليمية لمدرسة الحسن الداخل؟',
    answer:
      'هي فضاء رقمي تربوي وإعلامي دائم يُعنى بعرض وتوثيق إنتاجات التلاميذ وإبداعات الأندية المدرسية في مختلف المجالات العلمية، الثقافية، الفنية، والإذاعية.',
  },
  {
    question: 'كيف يمكن للتلميذ نشر إنتاجه على المنصة؟',
    answer:
      'يسلّم التلميذ عمله (فيديو، تسجيل صوتي، لوحة فنية، بحث أو مشروع) إلى منسق النادي أو الأستاذ المشرف، حيث تتم مراجعته تربوياً ونشره عبر لوحة الإدارة الرسمية للمنصة.',
  },
  {
    question: 'هل تعمل الفيديوهات والتسجيلات الإذاعية مباشرة داخل الموقع؟',
    answer:
      'نعم، توفر المنصة مشغلات مدمجة للفيديو، الإذاعة المدرسية، معرض الصور التفاعلي، وقارئ ملفات PDF والعروض التقديمية دون الحاجة لمغادرة الصفحة.',
  },
  {
    question: 'كيف أبحث عن عمل تلميذ معين أو مستوى دراسي محدد؟',
    answer:
      'يمكنكم التوجه إلى صفحة «إنتاجات» من القائمة الرئيسية، واستخدام شريط البحث الفوري أو خيارات التصفية حسب التصنيف، نوع المحتوى، والمستوى الدراسي.',
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'social-clubmedia',
    label: 'موقع النادي الإعلامي',
    url: 'https://elhassanedakhil.wixsite.com/clubmedia',
    icon: 'website',
    enabled: true,
  },
  {
    id: 'social-classenumerique',
    label: 'يوتيوب القسم الرقمي',
    url: 'https://www.youtube.com/@classenumerique-bweb',
    icon: 'youtube',
    enabled: true,
  },
  {
    id: 'social-interactmath',
    label: 'صفحة InteractMath',
    url: 'https://www.facebook.com/interactmath',
    icon: 'facebook',
    enabled: true,
  },
  {
    id: 'social-badrweb',
    label: 'قناة بدر ويب',
    url: 'https://www.youtube.com/@badrweb',
    icon: 'youtube',
    enabled: true,
  },
];

export const VALID_UI_SOUND_PRESETS: UiSoundPreset[] = [
  'classic',
  'soft',
  'chime',
  'playful',
  'crisp',
];

export const UI_SOUND_PRESET_OPTIONS: Array<{
  id: UiSoundPreset;
  label: string;
  description: string;
}> = [
  { id: 'classic', label: 'كلاسيكي أكاديمي (الافتراضي)', description: 'نغمة نقر وتنقل واضحة ومتوازنة' },
  { id: 'soft', label: 'هادئ وناعم', description: 'لمسة صوتية خفيفة ومريحة للسمع' },
  { id: 'chime', label: 'رنين مدرسي بلوري', description: 'رنين موسيقي مشرق عند التنقل' },
  { id: 'playful', label: 'طفولي مبهج', description: 'نغمات مرحة مناسبة لأنشطة التلاميذ' },
  { id: 'crisp', label: 'نقرة حديثة سريعة', description: 'استجابة إيقاعية خفيفة وحادة' },
];

export const VALID_SOCIAL_ICONS: SocialIconKey[] = [
  'website',
  'youtube',
  'facebook',
  'instagram',
  'x',
  'tiktok',
  'telegram',
  'whatsapp',
  'mail',
];

export const SOCIAL_ICON_OPTIONS: Array<{ value: SocialIconKey; label: string }> = [
  { value: 'website', label: 'موقع إلكتروني (Globe)' },
  { value: 'youtube', label: 'يوتيوب (YouTube)' },
  { value: 'facebook', label: 'فيسبوك (Facebook)' },
  { value: 'instagram', label: 'إنستغرام (Instagram)' },
  { value: 'x', label: 'إكس / تويتر (X)' },
  { value: 'tiktok', label: 'تيك توك (TikTok)' },
  { value: 'telegram', label: 'تيليغرام (Telegram)' },
  { value: 'whatsapp', label: 'واتساب (WhatsApp)' },
  { value: 'mail', label: 'بريد إلكتروني (Email)' },
];

export const VALID_RADIO_THEMES: RadioThemeId[] = [
  'studio-classic',
  'emerald-educational',
  'kids-bara3im',
  'retro-wood',
  'glass-modern',
];

export const RADIO_THEME_OPTIONS: Array<{
  id: RadioThemeId;
  label: string;
  description: string;
  swatch: [string, string];
}> = [
  {
    id: 'studio-classic',
    label: 'استوديو الإذاعة الكلاسيكي',
    description: 'تصميم احترافي داكن بأضواء مؤشر البث الأزرق',
    swatch: ['#0F172A', '#3B82F6'],
  },
  {
    id: 'emerald-educational',
    label: 'الموجة الخضراء التربوية',
    description: 'مظهر مدرسي هادئ بدرجات الأخضر الزمردي',
    swatch: ['#064E3B', '#10B981'],
  },
  {
    id: 'kids-bara3im',
    label: 'براعم الجنوب المبهج (طفولي)',
    description: 'ألوان دافئة ومشرقة مناسبة لتلاميذ المدرسة',
    swatch: ['#EA580C', '#FACC15'],
  },
  {
    id: 'retro-wood',
    label: 'مذياع خشبي تراثي (Retro FM)',
    description: 'طابع المذياع الكلاسيكي الدافئ بدرجات العنبر والخشب',
    swatch: ['#451A03', '#F59E0B'],
  },
  {
    id: 'glass-modern',
    label: 'بطاقة عصرية فاتحة',
    description: 'تصميم أبيض ناصع ومتكامل مع خلفيات المنصة',
    swatch: ['#FFFFFF', '#1E40AF'],
  },
];

export const VALID_GALLERY_LAYOUT_MODES: GalleryLayoutMode[] = [
  'grid',
  'showcase',
  'masonry',
  'carousel',
  'magazine',
];

export const GALLERY_LAYOUT_OPTIONS: Array<{
  id: GalleryLayoutMode;
  label: string;
  description: string;
}> = [
  {
    id: 'grid',
    label: 'شبكة بطاقات متناسقة',
    description: 'عرض جميع الصور في شبكة منظمة ومتوازنة مع إمكانية النقر للتكبير',
  },
  {
    id: 'showcase',
    label: 'صورة رئيسية كبرى + شريط مصغرات',
    description: 'صورة كبيرة بارزة مع شريط صور مصغرة بالأسفل وتكبير مباشر عند النقر',
  },
  {
    id: 'masonry',
    label: 'معرض فني متدرج (Masonry)',
    description: 'أعمدة فنية متجاوبة تحافظ على الأبعاد الطبيعية لكل صورة',
  },
  {
    id: 'carousel',
    label: 'شريط عرض أفقي متتابع (Slider)',
    description: 'تمرير أفقي سلس بين الصور مع أزرار تنقل وتكبير عند النقر',
  },
  {
    id: 'magazine',
    label: 'عرض مجلة بانورامي',
    description: 'إبراز الصورة الأولى بحجم كبير وبجانبها باقي الصور الإضافية',
  },
];

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  school_name: 'مدرسة الحسن الداخل',
  platform_title: 'المنصة التعليمية لمدرسة الحسن الداخل',
  platform_tagline:
    'معرض رقمي ومكتبة مدرسية تفاعلية لعرض وحفظ وتوثيق إنتاجات وإبداعات التلاميذ في العلوم والفنون والإذاعة والمشاريع التربوية.',
  hero_cover_url: '/src/assets/images/hero_school_cover_1795563098821.jpg',
  logo_url: '/assets/aistudio/LOGO_e619da1e.png',
  academic_year: '2026 / 2027',
  footer_note: 'جميع الحقوق محفوظة لمدرسة الحسن الداخل — معرض الإبداع الطلابي الرقمي',
  hero_badge_text: 'المعرض الرقمي الدائم',
  hero_primary_btn_text: 'تصفح جميع الإنتاجات',
  hero_secondary_btn_text: 'المشاريع والابتكارات',
  hero_secondary_btn_enabled: '1',
  hero_secondary_btn_target: '/projects',
  hero_extra_buttons_json: '[]',
  hero_random_btn_enabled: '0',
  hero_random_btn_text: 'إنتاج عشوائي',
  footer_publish_note:
    'تُراجع جميع الإنتاجات الطلابية وتُنشر بإشراف إدارة المؤسسة والنادي الإعلامي لضمان جودة المحتوى التربوي.',
  primary_color: '#1E40AF',
  nav_home_label: 'الرئيسية',
  nav_videos_label: 'الفيديوهات',
  nav_audio_label: 'الإذاعة المدرسية',
  nav_innovations_label: 'ابتكارات',
  nav_projects_label: 'مشاريع',
  nav_activities_label: 'أنشطة',
  nav_works_label: 'إنتاجات',
  nav_presentations_label: 'عروض',
  nav_competitions_label: 'مسابقات',
  nav_designs_label: 'إبداعات',
  show_stats_bar: '1',
  show_categories_section: '1',
  categories_section_title: 'استكشف الإنتاجات حسب المجال',
  show_latest_section: '1',
  latest_section_title: 'أحدث الإنتاجات المنشورة',
  show_featured_section: '1',
  featured_section_title: 'المشاريع المدرسية المتميزة',
  show_most_viewed_section: '1',
  most_viewed_section_title: 'الإنتاجات الأكثر مشاهدة',
  show_radio_corner: '1',
  radio_corner_title: 'ركن الإذاعة المدرسية والبودكاست',
  show_art_corner: '1',
  art_corner_title: 'معرض الصور والإبداعات الفنية',
  show_video_corner: '1',
  video_corner_title: 'ركن الفيديوهات التعليمية والإبداعية',
  show_project_corner: '1',
  project_corner_title: 'ركن المشاريع والبحوث والمجلة الرقمية',
  show_view_counts: '1',
  show_share_button: '1',
  about_button_label: 'حول المنصة',
  about_title: 'حول المنصة التعليمية لمدرسة الحسن الداخل',
  about_definition:
    'المنصة التعليمية لمدرسة الحسن الداخل هي مكتبة رقمية ومعرض تفاعلي دائم يهدف إلى تثمين مواهب المتعلمات والمتعلمين، وتوثيق مشاريعهم التربوية والعلمية والفنية والإذاعية في بيئة رقمية آمنة وسهلة التصفح للتلاميذ والأطر التربوية والأسر.',
  about_contents: [
    'ركن الفيديوهات التعليمية والتجارب العلمية المصورة وتغطيات الأنشطة.',
    'ركن الإذاعة المدرسية الصباحية والبودكاست والقراءات الصوتية للتلاميذ.',
    'قسم الابتكارات ونوادي الروبوتيك والبرمجة والطاقات المتجددة.',
    'ركن المشاريع المدرسية، المجلات الرقمية (PDF)، والعروض التقديمية والبحوث.',
    'ركن الأنشطة الثقافية والتربوية، المعرض الفني، والمسابقات المدرسية.',
  ].join('\n'),
  about_objectives: [
    'تشجيع التلاميذ على الإبداع والبحث العلمي والتعبير الإعلامي والشفهي.',
    'حفظ الذاكرة الرقمية لأنشطة المدرسة وإنتاجات الأندية التربوية عبر المواسم الدراسية.',
    'تنمية المهارات الرقمية والعمل الجماعي وروح المبادرة والابتكار لدى المتعلمين.',
    'مد جسور التواصل التربوي بين المؤسسة التعليمية والأسرة والمحيط الثقافي.',
  ].join('\n'),
  supervisor_name: 'الأستاذ بدر الريمش',
  supervisor_title: 'المشرف العام على المنصة ومنسق النادي الإعلامي والرقمي',
  supervisor_bio:
    'يتولى الإشراف التربوي والتقني على المنصة، ومواكبة التلاميذ في إعداد ومراجعة الإنتاجات الإعلامية والعلمية والفنية قبل نشرها في المعرض الرقمي.',
  about_faq_json: JSON.stringify(DEFAULT_FAQ_ITEMS),
  active_theme_id: 'classic-academic',
  bg_site: '#F8FAFC',
  bg_home: '',
  bg_pages: '',
  bg_cards: '#FFFFFF',
  bg_work_detail: '',
  font_family: 'ibm',
  card_radius: 'rounded',
  enable_ui_sounds: '1',
  hero_zoom_enabled: '1',
  announcement_enabled: '0',
  announcement_text: '',
  announcement_bg_color: '',
  default_catalog_sort: 'custom',
  font_size_scale: 'normal',
  cards_per_row: '3',
  enable_animations: '1',
  show_back_to_top: '1',
  hidden_nav_keys_json: '[]',
  custom_nav_items_json: '[]',
  hero_extra_covers_json: '[]',
  ui_sound_preset: 'classic',
  social_links_json: JSON.stringify(DEFAULT_SOCIAL_LINKS),
  radio_enabled: '1',
  radio_station_name: 'إذاعة براعم الجنوب',
  radio_station_subtitle: 'الإذاعة التربوية المستمرة — مدرسة الحسن الداخل',
  radio_ticker_text:
    'مرحباً بكم على موجات إذاعة براعم الجنوب — بث متواصل لإبداعات الإذاعة المدرسية ومقاطع النادي الإعلامي Club Media',
  radio_theme: 'studio-classic',
  radio_category_ids_json: '[]',
  radio_live_stream_url: '',
  radio_live_active: '0',
  radio_jingle_url: '',
  radio_gdrive_audio_url: '',
  radio_pinned_below_announcement: '0',
  radio_logo_url: '',
  radio_effects_enabled: '1',
  radio_shuffle_enabled: '1',
  radio_show_visualizer: '1',
  radio_include_video_as_audio: '1',
  radio_default_collapsed: '0',
  gallery_layout_mode: 'grid',
  gallery_click_zoom: '1',
  gallery_show_captions: '1',
};

export const ALL_ADMIN_PERMISSIONS = [
  'manage_works',
  'delete_works',
  'manage_categories',
  'manage_settings',
  'manage_users',
] as const;

export const ADMIN_PERMISSION_LABELS: Record<(typeof ALL_ADMIN_PERMISSIONS)[number], string> = {
  manage_works: 'إضافة وتعديل ونشر المحتويات والاستيراد الجماعي',
  delete_works: 'حذف المحتويات والمشاريع',
  manage_categories: 'إدارة التصنيفات الرئيسية والفرعية',
  manage_settings: 'تعديل إعدادات المنصة والهوية والقوائم',
  manage_users: 'إدارة حسابات المستخدمين وتحديد مهامهم',
};

export const BUILTIN_NAV_ITEMS: Array<{
  key: keyof PlatformSettings;
  defaultLabel: string;
  path: string;
}> = [
  { key: 'nav_home_label', defaultLabel: 'الرئيسية', path: '/' },
  { key: 'nav_videos_label', defaultLabel: 'الفيديوهات', path: '/videos' },
  { key: 'nav_audio_label', defaultLabel: 'الإذاعة المدرسية', path: '/audio' },
  { key: 'nav_innovations_label', defaultLabel: 'ابتكارات', path: '/innovations' },
  { key: 'nav_projects_label', defaultLabel: 'مشاريع', path: '/projects' },
  { key: 'nav_activities_label', defaultLabel: 'أنشطة', path: '/activities' },
  { key: 'nav_works_label', defaultLabel: 'إنتاجات', path: '/creations' },
  { key: 'nav_presentations_label', defaultLabel: 'عروض', path: '/presentations' },
  { key: 'nav_competitions_label', defaultLabel: 'مسابقات', path: '/competitions' },
  { key: 'nav_designs_label', defaultLabel: 'إبداعات', path: '/designs' },
];

export const SETTING_KEYS = Object.keys(DEFAULT_PLATFORM_SETTINGS) as Array<keyof PlatformSettings>;

const EXPLICIT_EMPTY_ALLOWED_PREFIXES = [
  'show_',
  'enable_',
  'bg_',
  'announcement_',
  'hero_zoom_',
  'hero_extra_',
  'hero_secondary_btn_',
  'hero_random_btn_',
  'hidden_nav_',
  'custom_nav_',
  'social_',
  'radio_',
  'gallery_',
];

export function mergePlatformSettings(rawMap: Record<string, string | undefined>): PlatformSettings {
  const out: Record<string, string> = {};
  for (const key of SETTING_KEYS) {
    const val = rawMap[key];
    out[key] = typeof val === 'string' && val !== '' ? val : DEFAULT_PLATFORM_SETTINGS[key];
    if (
      typeof val === 'string' &&
      EXPLICIT_EMPTY_ALLOWED_PREFIXES.some((prefix) => key.startsWith(prefix))
    ) {
      out[key] = val;
    }
  }
  return out as unknown as PlatformSettings;
}

export function parseFaqJson(raw: string): FaqItem[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_FAQ_ITEMS;
    const valid = parsed.filter(
      (item): item is FaqItem =>
        Boolean(item) &&
        typeof item.question === 'string' &&
        typeof item.answer === 'string' &&
        (item.question.trim().length > 0 || item.answer.trim().length > 0)
    );
    return valid.length > 0 ? valid : DEFAULT_FAQ_ITEMS;
  } catch {
    return DEFAULT_FAQ_ITEMS;
  }
}

export function parseCustomNavItems(raw: string): CustomNavItem[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.label === 'string' &&
          item.label.trim().length > 0 &&
          typeof item.target_value === 'string' &&
          item.target_value.trim().length > 0
      )
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id ? item.id : `nav-${idx + 1}`,
        label: String(item.label).trim(),
        target_type:
          item.target_type === 'category' || item.target_type === 'url' ? item.target_type : 'route',
        target_value: String(item.target_value).trim(),
        enabled: item.enabled !== false,
      }));
  } catch {
    return [];
  }
}

export function parseHeroExtraButtonsJson(raw: string | undefined): CustomNavItem[] {
  return parseCustomNavItems(raw || '[]');
}

export function parseHiddenNavKeys(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((k): k is string => typeof k === 'string' && k.trim().length > 0);
  } catch {
    return [];
  }
}

export function isSafeSocialUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) return true;
  return isSafeUrl(trimmed);
}

export function parseHeroExtraCoversJson(raw: string | undefined): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const norm = normalizeImageUrl(item);
      if (!norm || !isSafeUrl(norm) || seen.has(norm)) continue;
      seen.add(norm);
      out.push(norm);
    }
    return out;
  } catch {
    return [];
  }
}

export function parseSocialLinksJson(raw: string | undefined): SocialLinkItem[] {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_SOCIAL_LINKS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_SOCIAL_LINKS;
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { url?: unknown }).url === 'string' &&
          isSafeSocialUrl(String((item as { url?: unknown }).url))
      )
      .map((item, idx) => {
        const iconRaw = String(item.icon || 'website') as SocialIconKey;
        const icon = VALID_SOCIAL_ICONS.includes(iconRaw) ? iconRaw : 'website';
        return {
          id: typeof item.id === 'string' && item.id ? item.id : `social-${idx + 1}`,
          label:
            typeof item.label === 'string' && item.label.trim()
              ? item.label.trim().slice(0, 60)
              : 'رابط خارجي',
          url: String(item.url).trim(),
          icon,
          enabled: item.enabled !== false,
        };
      });
  } catch {
    return DEFAULT_SOCIAL_LINKS;
  }
}

export function parseMultilineList(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseRadioCategoryIdsJson(raw: string | undefined): number[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n > 0)
      )
    );
  } catch {
    return [];
  }
}

export function isSettingEnabled(val: string | undefined): boolean {
  return val !== '0' && val !== 'false';
}
