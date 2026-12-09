import type {
  AnnouncementSpeed,
  CertThemeId,
  ClubsPlacement,
  ClubsStyle,
  CommentsPlacement,
  CommentsStyle,
  CompetitionCardStyle,
  CompetitionItem,
  CompetitionsPlacement,
  CompetitionsStyle,
  CustomNavItem,
  EventsCardRadius,
  EventsCardShadow,
  EventsCardThemeId,
  EventsFontSize,
  EventsPlacement,
  EventsStyle,
  FaqItem,
  GalleryLayoutMode,
  HomePromoVideoPlacement,
  HonorRollPlacement,
  HonorRollStyle,
  PlatformEventItem,
  PlatformSettings,
  RadioFontScale,
  RadioRequestsPlacement,
  RadioRequestsStyle,
  RadioScheduleItem,
  RadioSchedulePlacement,
  RadioScheduleStyle,
  RadioThemeId,
  SchoolClubItem,
  SchoolClubMemberItem,
  SeriesNavPosition,
  SeriesPlacement,
  SeriesStyle,
  SocialIconKey,
  SocialLinkItem,
  StudentBadgeMetricKey,
  StudentBadgeRule,
  StudentBadgeStats,
  StudentComputedBadge,
  UiSoundPreset,
  WorkItem,
  WorkSeriesItem,
} from '../types.ts';
import { isSafeUrl, normalizeImageUrl } from './mediaUtils.ts';
import { isSafeBackgroundValue, normalizeBackgroundValue } from './themePresets.ts';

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

export const VALID_ANNOUNCEMENT_SPEEDS: AnnouncementSpeed[] = ['slow', 'normal', 'fast'];
export const VALID_FONT_FAMILIES = ['ibm', 'cairo', 'tajawal', 'almarai', 'kufi', 'changa', 'amiri'] as const;
export const VALID_HEADING_FONT_FAMILIES = [
  'inherit',
  'readex',
  'ibm',
  'cairo',
  'tajawal',
  'almarai',
  'kufi',
  'changa',
  'amiri',
] as const;
export const VALID_FONT_SIZE_SCALES = ['compact', 'normal', 'large', 'xlarge'] as const;
export const VALID_HEADING_WEIGHTS = ['600', '700', '800'] as const;
export const VALID_HOME_PROMO_VIDEO_PLACEMENTS: HomePromoVideoPlacement[] = [
  'below_hero',
  'above_hero_media',
  'home_bottom',
];
export function isValidHexColor(raw: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw.trim());
}
export const VALID_HOME_SECTION_LIMITS = ['3', '4', '6', '8'] as const;
export const VALID_JINGLE_FREQUENCIES = ['1', '2', '3'] as const;
export const VALID_HONOR_ROLL_STYLES: HonorRollStyle[] = ['cards', 'podium', 'table'];
export const VALID_HONOR_ROLL_PLACEMENTS: HonorRollPlacement[] = ['both', 'home_top', 'home_bottom', 'page_only'];
export const VALID_EVENTS_STYLES: EventsStyle[] = ['banner', 'cards', 'timeline'];
export const VALID_EVENTS_PLACEMENTS: EventsPlacement[] = ['both', 'home_top', 'home_bottom', 'page_only'];
export const VALID_EVENTS_FONT_SIZES: EventsFontSize[] = ['small', 'normal', 'large', 'xlarge'];
export const VALID_EVENTS_CARD_THEMES: EventsCardThemeId[] = [
  'royal-blue',
  'emerald-campus',
  'amber-gold',
  'violet-creative',
  'rose-festival',
  'slate-minimal',
  'light-clean',
];
export const VALID_EVENTS_CARD_RADII: EventsCardRadius[] = ['sharp', 'rounded', 'soft'];
export const VALID_EVENTS_CARD_SHADOWS: EventsCardShadow[] = ['flat', 'soft', 'elevated'];
export const VALID_SERIES_NAV_POSITIONS: SeriesNavPosition[] = [
  'start',
  'after_audio',
  'middle',
  'before_about',
  'end',
];
export const VALID_COMPETITION_CARD_STYLES: CompetitionCardStyle[] = [
  'inherit',
  'podium',
  'cards',
  'compact',
  'royal-gold',
  'glass-modern',
];
export const VALID_RADIO_FONT_SCALES: RadioFontScale[] = ['compact', 'normal', 'large', 'xlarge'];
export const VALID_CERT_THEMES: CertThemeId[] = [
  'royal-gold',
  'academic-blue',
  'emerald-honor',
  'classic-border',
];
export const CERT_THEME_OPTIONS: Array<{
  id: CertThemeId;
  label: string;
  description: string;
  swatch: [string, string, string];
}> = [
  {
    id: 'royal-gold',
    label: 'الشهادة الذهبية الملكية (الافتراضي)',
    description: 'إطار مزخرف بدرجات الذهبي والكحلي مناسب لحفلات التكريم',
    swatch: ['#FFFDF7', '#B45309', '#1E3A8A'],
  },
  {
    id: 'academic-blue',
    label: 'الأكاديمي الأزرق الرسمي',
    description: 'طابع تربوي رصين بدرجات الأزرق الملكي والفضي',
    swatch: ['#F8FAFC', '#1E40AF', '#0F172A'],
  },
  {
    id: 'emerald-honor',
    label: 'الوسام الزمردي التربوي',
    description: 'تصميم أنيق بدرجات الأخضر التربوي والذهبي الدافئ',
    swatch: ['#F0FDF4', '#047857', '#B45309'],
  },
  {
    id: 'classic-border',
    label: 'الكلاسيكي الأبيض الفاخر',
    description: 'ترويسة واضحة وإطار كلاسيكي محايد ومناسب للطباعة السريعة',
    swatch: ['#FFFFFF', '#334155', '#991B1B'],
  },
];
export const VALID_BADGE_METRIC_KEYS: StudentBadgeMetricKey[] = [
  'audio_works',
  'project_works',
  'club_active',
  'comp_podium_or_votes',
  'comp_winner',
  'total_works',
  'featured_or_views',
];

export const EVENTS_CARD_THEME_OPTIONS: Array<{
  id: EventsCardThemeId;
  label: string;
  description: string;
  swatch: [string, string, string];
}> = [
  {
    id: 'royal-blue',
    label: 'الأزرق الملكي (الافتراضي)',
    description: 'تدرج أزرق داكن متباين مع لمسات ذهبية بارزة',
    swatch: ['#0F172A', '#1D4ED8', '#F59E0B'],
  },
  {
    id: 'emerald-campus',
    label: 'الواحة الزمردية التربوية',
    description: 'أخضر تربوي مشرق يعكس حيوية الأندية البيئية والعلمية',
    swatch: ['#064E3B', '#059669', '#FDE68A'],
  },
  {
    id: 'amber-gold',
    label: 'العنبر والذهب المشرق',
    description: 'ألوان دافئة جاذبة تبرز مواعيد المسابقات والاحتفالات',
    swatch: ['#78350F', '#D97706', '#FEF3C7'],
  },
  {
    id: 'violet-creative',
    label: 'البنفسجي الإبداعي',
    description: 'طابع فني عصري يناسب التظاهرات الثقافية والفنية',
    swatch: ['#3B0764', '#7C3AED', '#DDD6FE'],
  },
  {
    id: 'rose-festival',
    label: 'الوردي الاحتفالي',
    description: 'ألوان احتفالية حيوية للأيام المفتوحة والمسرح المدرسي',
    swatch: ['#881337', '#E11D48', '#FFE4E6'],
  },
  {
    id: 'slate-minimal',
    label: 'الرصاصي الأكاديمي الوقور',
    description: 'تصميم هادئ ورصين بإحساس المؤسسات التعليمية الكبرى',
    swatch: ['#0F172A', '#334155', '#E2E8F0'],
  },
  {
    id: 'light-clean',
    label: 'الأبيض النقي المشرق',
    description: 'بطاقات بيضاء خفيفة ومتناسقة مع أي خلفية للمنصة',
    swatch: ['#FFFFFF', '#EFF6FF', '#1E40AF'],
  },
];

export const VALID_RADIO_REQUESTS_PLACEMENTS: RadioRequestsPlacement[] = [
  'radio_bottom',
  'radio_side',
  'floating_btn',
  'both',
];
export const VALID_RADIO_REQUESTS_STYLES: RadioRequestsStyle[] = ['card', 'compact', 'glass'];
export const VALID_RADIO_SCHEDULE_PLACEMENTS: RadioSchedulePlacement[] = [
  'below_player',
  'side_panel',
  'collapsible',
];
export const VALID_RADIO_SCHEDULE_STYLES: RadioScheduleStyle[] = ['grid', 'list', 'compact'];

export const VALID_COMMENTS_PLACEMENTS: CommentsPlacement[] = ['below_player', 'below_details'];
export const VALID_COMMENTS_STYLES: CommentsStyle[] = ['cards', 'compact', 'timeline'];
export const VALID_SERIES_PLACEMENTS: SeriesPlacement[] = ['home_top', 'home_bottom', 'page_only', 'both'];
export const VALID_SERIES_STYLES: SeriesStyle[] = ['cards', 'list', 'compact'];
export const VALID_CLUBS_PLACEMENTS: ClubsPlacement[] = ['home_top', 'home_bottom', 'page_only', 'both'];
export const VALID_CLUBS_STYLES: ClubsStyle[] = ['cards', 'compact', 'spotlight'];
export const VALID_COMPETITIONS_PLACEMENTS: CompetitionsPlacement[] = [
  'home_top',
  'home_bottom',
  'competitions_page',
  'both',
];
export const VALID_COMPETITIONS_STYLES: CompetitionsStyle[] = ['podium', 'cards', 'compact'];

export const DEFAULT_SERIES_ITEMS: WorkSeriesItem[] = [
  {
    id: 'series-radio-stories',
    title: 'سلسلة حلقات الإذاعة والمطالعة',
    description: 'حلقات صوتية مترابطة من إعداد تلاميذ الإذاعة المدرسية ونادي القراءة.',
    cover_url: '/src/assets/images/thumb_school_radio_1795563100335.jpg',
    accent_color: '#1E40AF',
    enabled: true,
  },
  {
    id: 'series-science-lab',
    title: 'سلسلة تجارب العلوم والابتكار',
    description: 'مشاريع وتجارب تطبيقية في الطاقة الشمسية والروبوتيك والهندسة.',
    cover_url: '/src/assets/images/thumb_science_solar_1795563099401.jpg',
    accent_color: '#047857',
    enabled: true,
  },
];

export const DEFAULT_SCHOOL_CLUBS: SchoolClubItem[] = [
  {
    id: 'club-reading',
    name: 'نادي القراءة',
    slug: 'reading-club',
    tagline: 'رحلة بين الكتب وبناء جيل قارئ مبدع',
    goals:
      'تنمية حب المطالعة الحرة لدى التلاميذ، تلخيص القصص والكتب، تنظيم مسابقات تحدي القراءة والخطابة، وإعداد حلقات البودكاست الأدبي.',
    founded_at: '2024-10-01',
    components: 'لجنة المكتبة • فريق القراءة المعبرة • ورشة التلخيص والإلقاء',
    supervisor: 'الأستاذة منسقة نادي القراءة',
    members: [
      { name: 'كنزة الحمزاوي', avatar_url: '' },
      { name: 'مريم الإدريسي', avatar_url: '' },
      { name: 'سارة الفاسي', avatar_url: '' },
    ],
    category_ids: [],
    accent_color: '#B45309',
    emblem: 'book',
    cover_url: '/src/assets/images/thumb_school_magazine_1795563101388.jpg',
    enabled: true,
  },
  {
    id: 'club-robotics',
    name: 'نادي الروبوتيك',
    slug: 'robotics-club',
    tagline: 'مختبر البرمجة والذكاء الهندسي للمبتكرين الصغار',
    goals:
      'تمكين التلاميذ من أساسيات تركيب وبرمجة الروبوتات، التعامل مع الحساسات والمتحكمات الدقيقة، والمشاركة في المسابقات التكنولوجية.',
    founded_at: '2024-10-15',
    components: 'ورشة الميكانيك • فريق البرمجة • مختبر الحساسات والنماذج',
    supervisor: 'الأستاذ مشرف نادي الروبوتيك',
    members: [
      { name: 'يوسف بنعلي', avatar_url: '' },
      { name: 'آدم التازي', avatar_url: '' },
      { name: 'نادي الروبوتيك والابتكار', avatar_url: '' },
    ],
    category_ids: [],
    accent_color: '#0F766E',
    emblem: 'cpu',
    cover_url: '/src/assets/images/thumb_robotics_club_1795563100911.jpg',
    enabled: true,
  },
  {
    id: 'club-media',
    name: 'نادي الإعلام المدرسي',
    slug: 'media-club',
    tagline: 'صوت التلميذ وعدسة المدرسة وإذاعة براعم الجنوب',
    goals:
      'تنمية مهارات التقديم الإذاعي، التحرير الصحفي الرقمي، التصوير التربوي، وإنتاج فقرات إذاعة براعم الجنوب والمجلة المدرسية.',
    founded_at: '2023-09-20',
    components: 'فريق الإذاعة الصباحية • وحدة التصوير والمونتاج • هيئة التحرير والمجلة',
    supervisor: 'الأستاذ بدر الريمش',
    members: [
      { name: 'مريم الإدريسي', avatar_url: '' },
      { name: 'طارق العلمي', avatar_url: '' },
      { name: 'لجنة الصحافة المدرسية', avatar_url: '' },
    ],
    category_ids: [],
    accent_color: '#1E40AF',
    emblem: 'mic',
    cover_url: '/src/assets/images/thumb_school_radio_1795563100335.jpg',
    enabled: true,
  },
  {
    id: 'club-science',
    name: 'النادي العلمي والتكنولوجي',
    slug: 'science-tech-club',
    tagline: 'تجارب علمية، طاقة متجددة، واستكشاف بيئي مستدام',
    goals:
      'تحفيز الفضول العلمي والبحث التجريبي عبر مشاريع الطاقة الشمسية، الري الذكي، الحفاظ على البيئة، والتجارب المختبرية المبسطة.',
    founded_at: '2024-10-05',
    components: 'وحدة الطاقة والبيئة • مختبر التجارب الفيزيائية • خلية الابتكار الأخضر',
    supervisor: 'الأستاذ منسق النادي العلمي',
    members: [
      { name: 'سلمى المنصوري', avatar_url: '' },
      { name: 'يوسف بنعلي', avatar_url: '' },
      { name: 'أمين الودغيري', avatar_url: '' },
    ],
    category_ids: [],
    accent_color: '#047857',
    emblem: 'leaf',
    cover_url: '/src/assets/images/thumb_science_solar_1795563099401.jpg',
    enabled: true,
  },
  {
    id: 'club-art-literary',
    name: 'النادي الفني والأدبي',
    slug: 'art-literary-club',
    tagline: 'إبداع الريشة، الخط العربي، والمسرح والكتابة الأدبية',
    goals:
      'صقل المواهب الفنية في الرسم التشكيلي والزخرفة المغربية والخط العربي إلى جانب الكتابة الأدبية والإلقاء المسرحي.',
    founded_at: '2024-11-01',
    components: 'محترف الفنون التشكيلية • ورشة الخط والزخرفة • خلية الإبداع الأدبي والمسرح',
    supervisor: 'الأستاذة منسقة النادي الفني والأدبي',
    members: [
      { name: 'هبة السلاوي', avatar_url: '' },
      { name: 'سارة الفاسي', avatar_url: '' },
      { name: 'أمين الودغيري', avatar_url: '' },
    ],
    category_ids: [],
    accent_color: '#7C3AED',
    emblem: 'palette',
    cover_url: '/src/assets/images/thumb_art_calligraphy_1795563100612.jpg',
    enabled: true,
  },
];

export const DEFAULT_STUDENT_BADGES: StudentBadgeRule[] = [
  {
    id: 'badge-radio-voice',
    label: 'صوت الإذاعة',
    description: 'يُمنح للتلميذ الذي قدّم إنتاجاً صوتياً أو فقرة إذاعية منشورة.',
    icon: 'mic',
    accent_color: '#0284C7',
    metric_key: 'audio_works',
    threshold: 1,
    enabled: true,
  },
  {
    id: 'badge-experiments-pioneer',
    label: 'رائد التجارب',
    description: 'يُمنح للتلميذ الذي أنجز مشروعاً علمياً أو تجربة تطبيقية أو عرضاً تقنياً.',
    icon: 'flask',
    accent_color: '#059669',
    metric_key: 'project_works',
    threshold: 1,
    enabled: true,
  },
  {
    id: 'badge-club-member',
    label: 'عضو نشط بالنادي',
    description: 'يُمنح للتلميذ المسجل أو المشارك بإنتاجات مرتبطة بالأندية المدرسية.',
    icon: 'users',
    accent_color: '#4F46E5',
    metric_key: 'club_active',
    threshold: 1,
    enabled: true,
  },
  {
    id: 'badge-comp-star',
    label: 'نجم المسابقة',
    description: 'يُمنح للتلميذ المرشح أو الحائز على أصوات وتفاعل في المسابقات المدرسية.',
    icon: 'star',
    accent_color: '#D97706',
    metric_key: 'comp_podium_or_votes',
    threshold: 1,
    enabled: true,
  },
  {
    id: 'badge-challenge-champ',
    label: 'بطل التحدي',
    description: 'يُمنح للمتوج بالمركز الأول في إحدى المسابقات المدرسية المعتمدة.',
    icon: 'trophy',
    accent_color: '#E11D48',
    metric_key: 'comp_winner',
    threshold: 1,
    enabled: true,
  },
  {
    id: 'badge-excellence',
    label: 'شارة التفوق',
    description: 'يُمنح عند نشر عدد مميز من الإنتاجات الطلابية المتنوعة على المنصة.',
    icon: 'award',
    accent_color: '#1E40AF',
    metric_key: 'total_works',
    threshold: 2,
    enabled: true,
  },
  {
    id: 'badge-distinction',
    label: 'شارة التميز',
    description: 'يُمنح للأعمال المختارة في قائمة التميز أو التي حصدت تفاعلاً ومشاهدات لافتة.',
    icon: 'sparkles',
    accent_color: '#7C3AED',
    metric_key: 'featured_or_views',
    threshold: 1,
    enabled: true,
  },
];

export const DEFAULT_COMPETITIONS: CompetitionItem[] = [
  {
    id: 'comp-creativity-2026',
    title: 'مسابقة أفضل مشروع وإبداع طلابي للموسم الدراسي',
    description:
      'ساهم في تشجيع المواهب الشابة بالتصويت لإنتاجك المفضل من بين المشاريع والأعمال المرشحة في المعرض.',
    badge_label: 'تصويت مفتوح',
    end_date_iso: '2027-06-25T18:00',
    status: 'active',
    work_ids: [1, 2, 4],
    show_countdown: true,
    enabled: true,
  },
];

export const DEFAULT_EVENTS_CALENDAR: PlatformEventItem[] = [
  {
    id: 'evt-reading',
    title: 'مسابقة تحدي القراءة والخطابة',
    date_iso: '2027-01-20T09:30',
    category: 'ثقافة وقراءة',
    location: 'المكتبة المدرسية — مدرسة الحسن الداخل',
    description: 'تصفيات القراءة المعبرة والإلقاء الشعري بمشاركة تلاميذ جميع المستويات.',
    link_url: '',
    enabled: true,
  },
  {
    id: 'evt-science',
    title: 'اليوم العلمي للابتكار والروبوتيك',
    date_iso: '2027-02-18T10:00',
    category: 'علوم وابتكار',
    location: 'قاعة الأنشطة العلمية',
    description: 'عرض المشاريع العلمية والنماذج البيئية وتجارب النادي الرقمي أمام الأسر.',
    link_url: '',
    enabled: true,
  },
  {
    id: 'evt-opendoor',
    title: 'الأبواب المفتوحة ومعرض الإبداع الطلابي',
    date_iso: '2027-04-10T09:00',
    category: 'نشاط عام',
    location: 'فضاء المؤسسة الرئيسي',
    description: 'يوم احتفائي لعرض اللوحات الفنية والبث المباشر لإذاعة براعم الجنوب.',
    link_url: '',
    enabled: true,
  },
];

export const DEFAULT_RADIO_SCHEDULE: RadioScheduleItem[] = [
  {
    id: 'sch-mon',
    day: 'الإثنين',
    time_slot: '08:15 - 08:30',
    program_name: 'إشراقة الصباح والنشيد التربوي',
    host_name: 'فريق الإذاعة الصباحية',
    description: 'افتتاحية الأسبوع، حكمة اليوم، وأخبار الأنشطة المدرسية.',
    enabled: true,
  },
  {
    id: 'sch-tue',
    day: 'الثلاثاء',
    time_slot: '12:30 - 13:00',
    program_name: 'بودكاست واحة العلوم',
    host_name: 'نادي العلوم والابتكار',
    description: 'حلقات مبسطة في الفضاء والبيئة والتجارب العلمية المسلية.',
    enabled: true,
  },
  {
    id: 'sch-wed',
    day: 'الأربعاء',
    time_slot: '10:15 - 10:30',
    program_name: 'ركن القراءة والإلقاء',
    host_name: 'براعم المطالعة',
    description: 'قراءات قصصية، تلخيص كتب، وإبداعات شعرية للتلاميذ.',
    enabled: true,
  },
  {
    id: 'sch-thu',
    day: 'الخميس',
    time_slot: '16:00 - 16:30',
    program_name: 'مجلة النادي الإعلامي Club Media',
    host_name: 'أعضاء النادي الإعلامي',
    description: 'تغطيات ميدانية ولقاءات مع التلاميذ المبدعين والمؤطرين.',
    enabled: true,
  },
  {
    id: 'sch-fri',
    day: 'الجمعة',
    time_slot: '10:00 - 10:30',
    program_name: 'تهاني وإهداءات الأسرة المدرسية',
    host_name: 'استوديو براعم الجنوب',
    description: 'قراءة التحيات والتشجيعات المعتمدة من التلاميذ والأسر.',
    enabled: true,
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
  home_section_limit: '4',
  privacy_show_student_name: '1',
  privacy_show_grade_section: '1',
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
  bg_header: '',
  bg_footer: '',
  font_family: 'ibm',
  heading_font_family: 'inherit',
  text_color: '',
  muted_text_color: '',
  heading_color: '',
  heading_weight: '700',
  card_radius: 'rounded',
  enable_ui_sounds: '1',
  hero_zoom_enabled: '1',
  announcement_enabled: '0',
  announcement_text: '',
  announcement_bg_color: '',
  announcement_speed: 'normal',
  default_catalog_sort: 'custom',
  font_size_scale: 'normal',
  cards_per_row: '3',
  enable_animations: '1',
  show_back_to_top: '1',
  hidden_nav_keys_json: '[]',
  custom_nav_items_json: '[]',
  hero_extra_covers_json: '[]',
  home_promo_video_enabled: '0',
  home_promo_video_url: '',
  home_promo_video_title: 'فيديو إشهاري تعريفي بالمنصة',
  home_promo_video_subtitle:
    'شاهد جولة مرئية سريعة للتعرف على فضاءات الإبداع وأنشطة تلاميذ مدرسة الحسن الداخل.',
  home_promo_video_placement: 'below_hero',
  ui_sound_preset: 'classic',
  social_links_json: JSON.stringify(DEFAULT_SOCIAL_LINKS),
  honor_roll_enabled: '1',
  honor_roll_clickable_names: '1',
  honor_roll_show_in_nav: '1',
  honor_roll_title: 'لوحة الشرف — أنشط التلاميذ المبدعين',
  honor_roll_placement: 'home_bottom',
  honor_roll_style: 'podium',
  honor_roll_limit: '6',
  honor_roll_show_stats: '1',
  events_enabled: '1',
  events_show_in_nav: '1',
  events_title: 'تقويم الأنشطة والفعاليات القادمة',
  events_placement: 'home_top',
  events_style: 'banner',
  events_font_size: 'normal',
  events_card_theme: 'royal-blue',
  events_card_radius: 'soft',
  events_card_shadow: 'soft',
  events_calendar_json: JSON.stringify(DEFAULT_EVENTS_CALENDAR),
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
  radio_jingle_frequency: '1',
  radio_badge_visible: '1',
  radio_badge_text: '98.4 FM • ON AIR',
  radio_gdrive_audio_url: '',
  radio_pinned_below_announcement: '0',
  radio_logo_url: '',
  radio_on_air_image_url: '',
  radio_effects_enabled: '1',
  radio_shuffle_enabled: '1',
  radio_show_visualizer: '1',
  radio_include_video_as_audio: '1',
  radio_default_collapsed: '0',
  radio_requests_enabled: '1',
  radio_requests_title: 'صندوق الإهداءات والاقتراحات الإذاعية',
  radio_requests_placement: 'radio_bottom',
  radio_requests_style: 'card',
  radio_requests_show_approved: '1',
  radio_ticker_include_requests: '1',
  radio_ticker_include_comments: '1',
  radio_font_scale: 'normal',
  radio_requests_font_scale: 'normal',
  radio_ticker_speed: 'normal',
  radio_ticker_marquee: '1',
  radio_requests_auto_approve: '0',
  radio_schedule_enabled: '1',
  radio_schedule_title: 'جدول البرامج الإذاعية الأسبوعي',
  radio_schedule_placement: 'below_player',
  radio_schedule_style: 'grid',
  radio_schedule_json: JSON.stringify(DEFAULT_RADIO_SCHEDULE),
  radio_sleep_timer_enabled: '1',
  radio_speed_control_enabled: '1',
  gallery_layout_mode: 'grid',
  gallery_click_zoom: '1',
  gallery_show_captions: '1',
  global_audio_intro_url: '',
  comments_enabled: '1',
  comments_title: 'كلمات تشجيعية من الأسر والأساتذة',
  comments_placement: 'below_details',
  comments_style: 'cards',
  comments_show_role: '1',
  comments_limit: '20',
  comments_auto_approve: '0',
  student_badges_enabled: '1',
  student_badges_config_json: JSON.stringify(DEFAULT_STUDENT_BADGES),
  whatsapp_preview_enabled: '1',
  whatsapp_preview_include_student: '1',
  whatsapp_preview_include_category: '1',
  whatsapp_preview_description_prefix: 'شاهد إبداعاً طلابياً جديداً على منصة المؤسسة:',
  whatsapp_preview_fallback_image: '/src/assets/images/hero_school_cover_1795563098821.jpg',
  series_enabled: '1',
  series_show_in_nav: '1',
  series_nav_position: 'after_audio',
  series_title: 'السلاسل وقوائم التشغيل التربوية',
  series_placement: 'home_bottom',
  series_style: 'cards',
  series_show_count: '1',
  series_show_description: '1',
  series_items_json: JSON.stringify(DEFAULT_SERIES_ITEMS),
  clubs_enabled: '1',
  clubs_show_in_nav: '1',
  clubs_title: 'الأندية المدرسية النشيطة',
  clubs_placement: 'home_bottom',
  clubs_style: 'cards',
  clubs_show_supervisor: '1',
  clubs_show_members: '1',
  clubs_show_goals: '1',
  clubs_show_works_count: '1',
  clubs_list_json: JSON.stringify(DEFAULT_SCHOOL_CLUBS),
  competitions_enabled: '1',
  competitions_title: 'المسابقات المدرسية والتصويت التفاعلي',
  competitions_placement: 'both',
  competitions_style: 'podium',
  competitions_allow_voting: '1',
  competitions_show_results: '1',
  competitions_show_countdown: '1',
  competitions_json: JSON.stringify(DEFAULT_COMPETITIONS),
  comp_minutes_directorate: 'الأكاديمية الجهوية للتربية والتكوين • المديرية الإقليمية',
  comp_minutes_committee_note: 'تم التحقق من سلامة التصويت التفاعلي والنتائج المسجلة إلكترونياً واعتمادها من طرف لجنة الأنشطة المدرسية.',
  comp_minutes_signature_label: 'توقيع رئيس اللجنة ومدير المؤسسة',
  cert_school_name: 'مدرسة الحسن الداخل',
  cert_directorate: 'وزارة التربية الوطنية والتعليم الأولي والرياضة',
  cert_title: 'شهادة تفوق وإبداع مدرسي',
  cert_subtitle: 'تقديراً للمشاركة المتميزة في الأنشطة والمسابقات التربوية',
  cert_body_template: 'تشهد إدارة {school} ولجنة التحكيم التربوية بتفوق وتميز التلميذ(ة) {student} عن العمل الإبداعي «{work}» ضمن {competition}، وتتمنى له(ا) دوام التوفيق والعطاء.',
  cert_logo_url: '/assets/aistudio/LOGO_e619da1e.png',
  cert_stamp_url: '',
  cert_stamp_text: 'ختم المؤسسة التربوية',
  cert_signature_url: '',
  cert_signature_label: 'مدير المؤسسة والمنسق التربوي',
  cert_director_name: 'الأستاذ بدر الريمش',
  cert_theme: 'royal-gold',
  cert_accent_color: '#B45309',
  cert_footer_note: 'حُررت هذه الشهادة رقمياً لتوثيق الإنجاز التربوي للتلميذ(ة).',
  scheduled_publishing_enabled: '1',
  audit_log_enabled: '1',
  dashboard_show_audit_log: '1',
  audit_log_limit: '25',
  report_term_label: 'التقرير الفصلي للإنتاجات التربوية — الموسم الدراسي',
  report_director_name: 'إدارة مدرسة الحسن الداخل',
  report_include_stats: '1',
  report_include_students: '1',
  report_include_works: '1',
};

export const ALL_ADMIN_PERMISSIONS = [
  'manage_works',
  'submit_pending_works',
  'delete_works',
  'manage_categories',
  'manage_settings',
  'manage_users',
] as const;

export const ADMIN_PERMISSION_LABELS: Record<(typeof ALL_ADMIN_PERMISSIONS)[number], string> = {
  manage_works: 'إضافة وتعديل ونشر واعتماد المحتويات والاستيراد الجماعي',
  submit_pending_works: 'أستاذ مساعد — رفع وإعداد محتويات بانتظار المراجعة فقط (دون نشر مباشر)',
  delete_works: 'حذف المحتويات والمشاريع',
  manage_categories: 'إدارة التصنيفات الرئيسية والفرعية',
  manage_settings: 'تعديل إعدادات المنصة والهوية والقوائم ومراجعة التعليقات',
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
  'honor_roll_',
  'events_',
  'privacy_',
  'home_section_',
  'global_audio_',
  'comments_',
  'series_',
  'clubs_',
  'competitions_',
  'scheduled_',
  'audit_',
  'dashboard_',
  'report_',
  'heading_',
  'text_color',
  'muted_text_',
  'home_promo_',
  'student_badges_',
  'whatsapp_',
  'comp_minutes_',
  'cert_',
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

export function parseAnnouncementMessages(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n|\s*\|\s*/g)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function resolveAnnouncementDurationSec(
  text: string | undefined,
  speed: string | undefined
): number {
  const len = Math.max(40, (text || '').trim().length);
  const baseSec = Math.min(72, Math.max(18, Math.round(len * 0.28)));
  if (speed === 'slow') return Math.round(baseSec * 1.55);
  if (speed === 'fast') return Math.max(10, Math.round(baseSec * 0.58));
  return baseSec;
}

export function parseEventsCalendarJson(raw: string | undefined): PlatformEventItem[] {
  if (raw === undefined || raw === null || raw === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { title?: unknown }).title === 'string' &&
          String((item as { title?: unknown }).title).trim().length > 0 &&
          typeof (item as { date_iso?: unknown }).date_iso === 'string' &&
          String((item as { date_iso?: unknown }).date_iso).trim().length > 0
      )
      .map((item, idx) => {
        const linkRaw = typeof item.link_url === 'string' ? item.link_url.trim() : '';
        return {
          id: typeof item.id === 'string' && item.id ? item.id : `evt-${idx + 1}`,
          title: String(item.title).trim().slice(0, 120),
          date_iso: String(item.date_iso).trim().slice(0, 40),
          category:
            typeof item.category === 'string' && item.category.trim()
              ? item.category.trim().slice(0, 50)
              : 'فعالية مدرسية',
          location:
            typeof item.location === 'string' ? item.location.trim().slice(0, 100) : '',
          description:
            typeof item.description === 'string' ? item.description.trim().slice(0, 260) : '',
          link_url: linkRaw && isSafeUrl(linkRaw) ? linkRaw : '',
          enabled: item.enabled !== false,
        };
      });
  } catch {
    return [];
  }
}

export function parseRadioScheduleJson(raw: string | undefined): RadioScheduleItem[] {
  if (raw === undefined || raw === null || raw === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { program_name?: unknown }).program_name === 'string' &&
          String((item as { program_name?: unknown }).program_name).trim().length > 0
      )
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id ? item.id : `sch-${idx + 1}`,
        day: typeof item.day === 'string' && item.day.trim() ? item.day.trim().slice(0, 30) : 'الإثنين',
        time_slot:
          typeof item.time_slot === 'string' && item.time_slot.trim()
            ? item.time_slot.trim().slice(0, 40)
            : '08:15 - 08:30',
        program_name: String(item.program_name).trim().slice(0, 100),
        host_name:
          typeof item.host_name === 'string' ? item.host_name.trim().slice(0, 80) : '',
        description:
          typeof item.description === 'string' ? item.description.trim().slice(0, 220) : '',
        enabled: item.enabled !== false,
      }));
  } catch {
    return [];
  }
}

export function parseSeriesItemsJson(raw: string | undefined): WorkSeriesItem[] {
  if (raw === undefined || raw === null || raw === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { title?: unknown }).title === 'string' &&
          String((item as { title?: unknown }).title).trim().length > 0
      )
      .map((item, idx) => {
        const coverRaw = typeof item.cover_url === 'string' ? normalizeImageUrl(item.cover_url.trim()) : '';
        const colorRaw = typeof item.accent_color === 'string' ? item.accent_color.trim() : '';
        const mediaLines =
          typeof item.media_url === 'string'
            ? item.media_url
                .split(/[\r\n;]+/g)
                .map((u) => u.trim())
                .filter((u) => isSafeUrl(u))
                .join('\n')
                .slice(0, 1000)
            : '';
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 60)
              : `series-${idx + 1}`,
          title: String(item.title).trim().slice(0, 120),
          description:
            typeof item.description === 'string' ? item.description.trim().slice(0, 320) : '',
          cover_url: coverRaw && isSafeUrl(coverRaw) ? coverRaw : '',
          media_url: mediaLines,
          accent_color: /^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw : '#1E40AF',
          enabled: item.enabled !== false,
        };
      });
  } catch {
    return [];
  }
}

export function getClubMemberNames(club: Pick<SchoolClubItem, 'members'>): string[] {
  if (!Array.isArray(club.members)) return [];
  return (club.members as unknown[])
    .map((m) =>
      typeof m === 'string'
        ? m.trim()
        : m && typeof m === 'object' && typeof (m as { name?: unknown }).name === 'string'
          ? String((m as { name: string }).name).trim()
          : ''
    )
    .filter(Boolean);
}

export function parseClubsListJson(raw: string | undefined): SchoolClubItem[] {
  if (raw === undefined || raw === null || raw === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { name?: unknown }).name === 'string' &&
          String((item as { name?: unknown }).name).trim().length > 0
      )
      .map((item, idx) => {
        const coverRaw = typeof item.cover_url === 'string' ? normalizeImageUrl(item.cover_url.trim()) : '';
        const colorRaw = typeof item.accent_color === 'string' ? item.accent_color.trim() : '';
        const rawMembers = Array.isArray(item.members)
          ? item.members
          : typeof item.members === 'string'
            ? item.members.split(/[,،\n]/g)
            : [];
        const members: SchoolClubMemberItem[] = rawMembers
          .map((m): SchoolClubMemberItem | null => {
            if (typeof m === 'string') {
              const name = m.trim().slice(0, 80);
              return name ? { name, avatar_url: '' } : null;
            }
            if (m && typeof m === 'object') {
              const mo = m as { name?: unknown; avatar_url?: unknown };
              const name = typeof mo.name === 'string' ? mo.name.trim().slice(0, 80) : '';
              if (!name) return null;
              const rawAv = typeof mo.avatar_url === 'string' ? normalizeImageUrl(mo.avatar_url.trim()) : '';
              return { name, avatar_url: rawAv && isSafeUrl(rawAv) ? rawAv : '' };
            }
            return null;
          })
          .filter((m): m is SchoolClubMemberItem => Boolean(m));
        const category_ids = Array.isArray(item.category_ids)
          ? Array.from(
              new Set(
                item.category_ids
                  .map((n) => Number(n))
                  .filter((n) => Number.isInteger(n) && n > 0)
              )
            )
          : [];
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 60)
              : `club-${idx + 1}`,
          name: String(item.name).trim().slice(0, 120),
          slug:
            typeof item.slug === 'string' && item.slug.trim()
              ? item.slug.trim().slice(0, 60)
              : `club-${idx + 1}`,
          tagline: typeof item.tagline === 'string' ? item.tagline.trim().slice(0, 160) : '',
          goals: typeof item.goals === 'string' ? item.goals.trim().slice(0, 500) : '',
          founded_at: typeof item.founded_at === 'string' ? item.founded_at.trim().slice(0, 40) : '',
          components: typeof item.components === 'string' ? item.components.trim().slice(0, 320) : '',
          supervisor:
            typeof item.supervisor === 'string' ? item.supervisor.trim().slice(0, 100) : '',
          members,
          category_ids,
          accent_color: /^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw : '#1E40AF',
          emblem: typeof item.emblem === 'string' && item.emblem.trim() ? item.emblem.trim().slice(0, 30) : 'users',
          cover_url: coverRaw && isSafeUrl(coverRaw) ? coverRaw : '',
          enabled: item.enabled !== false,
        };
      });
  } catch {
    return [];
  }
}

export function parseStudentBadgesJson(raw: string | undefined): StudentBadgeRule[] {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_STUDENT_BADGES;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_STUDENT_BADGES;
    const valid = parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { label?: unknown }).label === 'string' &&
          String((item as { label?: unknown }).label).trim().length > 0
      )
      .map((item, idx) => {
        const metricRaw = String(item.metric_key || 'total_works') as StudentBadgeMetricKey;
        const metric_key: StudentBadgeMetricKey = VALID_BADGE_METRIC_KEYS.includes(metricRaw)
          ? metricRaw
          : 'total_works';
        const colorRaw = typeof item.accent_color === 'string' ? item.accent_color.trim() : '';
        const rawThresh = Number(item.threshold);
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 60)
              : `badge-${idx + 1}`,
          label: String(item.label).trim().slice(0, 60),
          description:
            typeof item.description === 'string' ? item.description.trim().slice(0, 220) : '',
          icon: typeof item.icon === 'string' && item.icon.trim() ? item.icon.trim().slice(0, 30) : 'award',
          accent_color: /^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw : '#1E40AF',
          metric_key,
          threshold: Number.isFinite(rawThresh) && rawThresh >= 1 ? Math.floor(rawThresh) : 1,
          enabled: item.enabled !== false,
        };
      });
    return valid.length > 0 ? valid : DEFAULT_STUDENT_BADGES;
  } catch {
    return DEFAULT_STUDENT_BADGES;
  }
}

export function computeStudentBadgeStats(params: {
  studentName: string;
  works: WorkItem[];
  clubs: SchoolClubItem[];
  compAwards?: { nominatedCount?: number; podiumCount?: number; winnerCount?: number; totalVotes?: number };
}): StudentBadgeStats {
  const { studentName, works, clubs, compAwards } = params;
  const cleanName = studentName.trim().toLowerCase();
  const audioWorks = works.filter((w) => w.content_type === 'audio').length;
  const projectWorks = works.filter((w) => w.content_type === 'project' || w.content_type === 'presentation').length;
  const featuredOrViews =
    works.filter((w) => w.featured).length +
    works.filter((w) => Number(w.views_count || 0) >= 20 || Number(w.likes_count || 0) >= 5).length;

  let clubHits = works.filter((w) => Boolean(w.club_id)).length;
  if (cleanName) {
    for (const club of clubs) {
      if (!club.enabled) continue;
      if (getClubMemberNames(club).some((m) => m.toLowerCase() === cleanName)) {
        clubHits += 1;
      } else if (works.some((w) => doesWorkMatchClub(w, club))) {
        clubHits += 1;
      }
    }
  }

  return {
    audio_works: audioWorks,
    project_works: projectWorks,
    club_active: clubHits,
    comp_podium_or_votes: Number(compAwards?.nominatedCount || 0) + Number(compAwards?.podiumCount || 0) + (Number(compAwards?.totalVotes || 0) > 0 ? 1 : 0),
    comp_winner: Number(compAwards?.winnerCount || 0),
    total_works: works.length,
    featured_or_views: featuredOrViews,
  };
}

export function computeStudentBadges(
  rules: StudentBadgeRule[],
  stats?: StudentBadgeStats
): StudentComputedBadge[] {
  const s: StudentBadgeStats = stats || {
    audio_works: 0,
    project_works: 0,
    club_active: 0,
    comp_podium_or_votes: 0,
    comp_winner: 0,
    total_works: 0,
    featured_or_views: 0,
  };
  return rules
    .filter((r) => r.enabled)
    .map((rule) => {
      const current = Number(s[rule.metric_key] || 0);
      return {
        ...rule,
        current_value: current,
        earned: current >= Math.max(1, rule.threshold || 1),
      };
    });
}

export function resolveEffectiveCompetitionStatus(
  comp: Pick<CompetitionItem, 'status' | 'start_date_iso' | 'end_date_iso'>,
  nowMs = Date.now()
): 'active' | 'upcoming' | 'ended' {
  if (comp.status === 'ended') return 'ended';
  if (comp.start_date_iso) {
    const startMs = new Date(comp.start_date_iso).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) return 'upcoming';
  }
  if (comp.end_date_iso) {
    const endMs = new Date(comp.end_date_iso).getTime();
    if (!Number.isNaN(endMs) && nowMs >= endMs) return 'ended';
  }
  return comp.status === 'upcoming' && !comp.start_date_iso ? 'upcoming' : 'active';
}

export function parseCompetitionsJson(raw: string | undefined): CompetitionItem[] {
  if (raw === undefined || raw === null || raw === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { title?: unknown }).title === 'string' &&
          String((item as { title?: unknown }).title).trim().length > 0
      )
      .map((item, idx) => {
        const statusRaw = String(item.status || 'active');
        const status: 'active' | 'upcoming' | 'ended' =
          statusRaw === 'upcoming' || statusRaw === 'ended' ? statusRaw : 'active';
        const work_ids = Array.isArray(item.work_ids)
          ? Array.from(
              new Set(
                item.work_ids
                  .map((n) => Number(n))
                  .filter((n) => Number.isInteger(n) && n > 0)
              )
            )
          : [];
        const rawBg = typeof item.card_bg === 'string' ? item.card_bg.trim() : '';
        const card_bg = rawBg && isSafeBackgroundValue(rawBg) ? normalizeBackgroundValue(rawBg) : '';
        const rawStyle = String(item.card_style || 'inherit') as CompetitionCardStyle;
        const card_style: CompetitionCardStyle = VALID_COMPETITION_CARD_STYLES.includes(rawStyle)
          ? rawStyle
          : 'inherit';
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 60)
              : `comp-${idx + 1}`,
          title: String(item.title).trim().slice(0, 140),
          description:
            typeof item.description === 'string' ? item.description.trim().slice(0, 360) : '',
          badge_label:
            typeof item.badge_label === 'string' && item.badge_label.trim()
              ? item.badge_label.trim().slice(0, 50)
              : 'مسابقة تفاعلية',
          start_date_iso:
            typeof item.start_date_iso === 'string' ? item.start_date_iso.trim().slice(0, 40) : '',
          end_date_iso:
            typeof item.end_date_iso === 'string' ? item.end_date_iso.trim().slice(0, 40) : '',
          status,
          work_ids,
          card_bg,
          card_style,
          show_countdown: item.show_countdown !== false,
          enabled: item.enabled !== false,
        };
      });
  } catch {
    return [];
  }
}

export function doesWorkMatchClub(work: WorkItem, club: SchoolClubItem): boolean {
  if (work.club_id && club.id && work.club_id.trim() === club.id.trim()) {
    return true;
  }
  if (club.category_ids.length > 0) {
    const cats = new Set([
      work.category_id,
      ...(work.subcategory_id ? [work.subcategory_id] : []),
      ...(work.extra_category_ids || []),
    ]);
    if (club.category_ids.some((cid) => cats.has(cid))) return true;
  }
  const haystack = `${work.title} ${work.description} ${work.student_name} ${work.class_section} ${work.keywords} ${work.category_name || ''} ${work.subcategory_name || ''}`.toLowerCase();
  const shortTokens = club.name
    .replace(/نادي|النادي|مدرسة|المدرسية|وال/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^ال/, '').trim().toLowerCase())
    .filter((t) => t.length >= 3);
  if (shortTokens.some((tok) => haystack.includes(tok))) return true;
  const memberNames = getClubMemberNames(club);
  if (
    memberNames.some(
      (m) => m.trim().length >= 3 && haystack.includes(m.trim().toLowerCase())
    )
  ) {
    return true;
  }
  return false;
}
