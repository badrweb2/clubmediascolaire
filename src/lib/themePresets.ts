import type React from 'react';
import { isSafeUrl, normalizeImageUrl } from './mediaUtils.ts';
import type { PlatformSettings } from '../types.ts';

export interface BackgroundBankItem {
  id: string;
  label: string;
  category: 'photo' | 'gradient' | 'solid';
  value: string;
  previewImage?: string;
}

export const BACKGROUND_BANK: BackgroundBankItem[] = [
  {
    id: 'photo-library',
    label: 'فضاء المكتبة المدرسية',
    category: 'photo',
    value: '/src/assets/images/hero_school_cover_1795563098821.jpg',
    previewImage: '/src/assets/images/hero_school_cover_1795563098821.jpg',
  },
  {
    id: 'photo-solar',
    label: 'مختبر العلوم والطاقة المتجددة',
    category: 'photo',
    value: '/src/assets/images/thumb_science_solar_1795563099401.jpg',
    previewImage: '/src/assets/images/thumb_science_solar_1795563099401.jpg',
  },
  {
    id: 'photo-robotics',
    label: 'نادي الروبوتيك والابتكار',
    category: 'photo',
    value: '/src/assets/images/thumb_robotics_club_1795563100911.jpg',
    previewImage: '/src/assets/images/thumb_robotics_club_1795563100911.jpg',
  },
  {
    id: 'photo-radio',
    label: 'استوديو الإذاعة المدرسية',
    category: 'photo',
    value: '/src/assets/images/thumb_school_radio_1795563100335.jpg',
    previewImage: '/src/assets/images/thumb_school_radio_1795563100335.jpg',
  },
  {
    id: 'photo-arts',
    label: 'ورشة الفنون والزخرفة المغربية',
    category: 'photo',
    value: '/src/assets/images/thumb_art_calligraphy_1795563100612.jpg',
    previewImage: '/src/assets/images/thumb_art_calligraphy_1795563100612.jpg',
  },
  {
    id: 'photo-magazine',
    label: 'ركن المجلة والبحوث المدرسية',
    category: 'photo',
    value: '/src/assets/images/thumb_school_magazine_1795563101388.jpg',
    previewImage: '/src/assets/images/thumb_school_magazine_1795563101388.jpg',
  },
  {
    id: 'grad-sky-paper',
    label: 'تدرج سماوي هادئ (مناسب للصفحات)',
    category: 'gradient',
    value: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 52%, #f0f9ff 100%)',
  },
  {
    id: 'grad-warm-sand',
    label: 'تدرج دافئ بلمسة ورقية',
    category: 'gradient',
    value: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 45%, #fff7ed 100%)',
  },
  {
    id: 'grad-emerald-breeze',
    label: 'تدرج زمردي تربوي ناعم',
    category: 'gradient',
    value: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 55%, #f8fafc 100%)',
  },
  {
    id: 'grad-royal-cards',
    label: 'خلفية بطاقات لؤلؤية ناعمة',
    category: 'gradient',
    value: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
  },
  {
    id: 'solid-slate',
    label: 'أبيض رمادي أكاديمي (#F8FAFC)',
    category: 'solid',
    value: '#F8FAFC',
  },
  {
    id: 'solid-white',
    label: 'أبيض نقي للبطاقات (#FFFFFF)',
    category: 'solid',
    value: '#FFFFFF',
  },
];

export interface SiteThemePreset {
  id: string;
  name: string;
  category: 'classic' | 'kids' | 'educational';
  description: string;
  swatch: [string, string, string];
  values: Partial<PlatformSettings>;
}

export const THEME_BANK: SiteThemePreset[] = [
  {
    id: 'classic-academic',
    name: 'الأكاديمي الكلاسيكي',
    category: 'classic',
    description: 'أزرق تربوي رصين مع خلفيات ناصعة وتباين مريح للقراءة.',
    swatch: ['#1E40AF', '#F8FAFC', '#FFFFFF'],
    values: {
      active_theme_id: 'classic-academic',
      primary_color: '#1E40AF',
      bg_site: '#F8FAFC',
      bg_home: '',
      bg_pages: '',
      bg_cards: '#FFFFFF',
      bg_work_detail: '',
      font_family: 'ibm',
      card_radius: 'rounded',
    },
  },
  {
    id: 'emerald-oasis',
    name: 'الواحة التربوية الخضراء',
    category: 'educational',
    description: 'أخضر زمردي مشرق يناسب مشاريع البيئة والنادي العلمي.',
    swatch: ['#047857', '#ECFDF5', '#FFFFFF'],
    values: {
      active_theme_id: 'emerald-oasis',
      primary_color: '#047857',
      bg_site: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 55%, #f8fafc 100%)',
      bg_home: 'linear-gradient(180deg, #ecfdf5 0%, #f8fafc 100%)',
      bg_pages: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 100%)',
      bg_cards: '#FFFFFF',
      bg_work_detail: 'linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)',
      font_family: 'cairo',
      card_radius: 'soft',
    },
  },
  {
    id: 'warm-parchment',
    name: 'دفء المعرفة والكتاب',
    category: 'educational',
    description: 'ألوان دافئة مستوحاة من المكتبات والمجلات الأدبية.',
    swatch: ['#B45309', '#FFFBEB', '#FFFDF7'],
    values: {
      active_theme_id: 'warm-parchment',
      primary_color: '#B45309',
      bg_site: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 45%, #fff7ed 100%)',
      bg_home: 'linear-gradient(180deg, #fffbeb 0%, #fff7ed 100%)',
      bg_pages: '#FFFBEB',
      bg_cards: '#FFFDF8',
      bg_work_detail: 'linear-gradient(180deg, #fffbeb 0%, #ffffff 100%)',
      font_family: 'tajawal',
      card_radius: 'soft',
    },
  },
  {
    id: 'azure-horizon',
    name: 'الأفق الرقمي الفاتح',
    category: 'educational',
    description: 'طابع تكنولوجي ناعم يناسب الروبوتيك والمشاريع الرقمية.',
    swatch: ['#0369A1', '#EFF6FF', '#FFFFFF'],
    values: {
      active_theme_id: 'azure-horizon',
      primary_color: '#0369A1',
      bg_site: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 52%, #f0f9ff 100%)',
      bg_home: 'linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%)',
      bg_pages: 'linear-gradient(135deg, #f0f9ff 0%, #f8fafc 100%)',
      bg_cards: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
      bg_work_detail: '#F0F9FF',
      font_family: 'cairo',
      card_radius: 'rounded',
    },
  },
  {
    id: 'heritage-crimson',
    name: 'الأصالة والزخرفة المغربية',
    category: 'classic',
    description: 'عنابي وقور يعكس الهوية الثقافية والتراثية والفنية للمدرسة.',
    swatch: ['#9F1239', '#FFF1F2', '#FFFFFF'],
    values: {
      active_theme_id: 'heritage-crimson',
      primary_color: '#9F1239',
      bg_site: 'linear-gradient(135deg, #fff1f2 0%, #fff7ed 60%, #f8fafc 100%)',
      bg_home: '#FFF5F6',
      bg_pages: '#FFF8F8',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#FFF5F6',
      font_family: 'ibm',
      card_radius: 'rounded',
    },
  },
  {
    id: 'midnight-slate',
    name: 'الكحلي المؤسسي الوقور',
    category: 'classic',
    description: 'تباين رسمي أنيق بإحساس المنصات الجامعية والمعارض الكبرى.',
    swatch: ['#0F172A', '#F1F5F9', '#FFFFFF'],
    values: {
      active_theme_id: 'midnight-slate',
      primary_color: '#0F172A',
      bg_site: '#F1F5F9',
      bg_home: '#F8FAFC',
      bg_pages: '#F1F5F9',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#F8FAFC',
      font_family: 'tajawal',
      card_radius: 'sharp',
    },
  },
  {
    id: 'sunny-kindergarten',
    name: 'حديقة الطفولة المشرقة',
    category: 'kids',
    description: 'ألوان شمسية دافئة ومبهجة تناسب أنشطة الطفولة المبكرة والمسرح الصغير.',
    swatch: ['#EA580C', '#FFF7ED', '#FEF3C7'],
    values: {
      active_theme_id: 'sunny-kindergarten',
      primary_color: '#EA580C',
      bg_site: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 55%, #fffbeb 100%)',
      bg_home: 'linear-gradient(180deg, #ffedd5 0%, #fffbeb 100%)',
      bg_pages: '#FFF7ED',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#FFFBEB',
      font_family: 'cairo',
      card_radius: 'soft',
    },
  },
  {
    id: 'rainbow-classroom',
    name: 'فصل الإبداع والمرح',
    category: 'kids',
    description: 'طابع طفولي مبهج بدرجات البنفسجي والسماوي اللطيف لتحفيز الخيال والفنون.',
    swatch: ['#7C3AED', '#F5F3FF', '#FDF2F8'],
    values: {
      active_theme_id: 'rainbow-classroom',
      primary_color: '#7C3AED',
      bg_site: 'linear-gradient(135deg, #f5f3ff 0%, #fdf2f8 50%, #eff6ff 100%)',
      bg_home: 'linear-gradient(180deg, #ede9fe 0%, #fdf2f8 100%)',
      bg_pages: 'linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%)',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#FAF5FF',
      font_family: 'changa',
      card_radius: 'soft',
    },
  },
  {
    id: 'science-explorer',
    name: 'المستكشف العلمي الصغير',
    category: 'educational',
    description: 'سماوي مشرق مستوحى من التجارب المخبرية ونوادي العلوم والابتكار.',
    swatch: ['#0284C7', '#E0F2FE', '#ECFEFF'],
    values: {
      active_theme_id: 'science-explorer',
      primary_color: '#0284C7',
      bg_site: 'linear-gradient(135deg, #e0f2fe 0%, #ecfeff 50%, #f8fafc 100%)',
      bg_home: 'linear-gradient(180deg, #e0f2fe 0%, #f0f9ff 100%)',
      bg_pages: '#F0F9FF',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#F0F9FF',
      font_family: 'almarai',
      card_radius: 'soft',
    },
  },
  {
    id: 'reading-garden',
    name: 'حديقة القصص والمطالعة',
    category: 'kids',
    description: 'أخضر طبيعي ناعم ومريح لبصر التلاميذ في ركن القصص والبودكاست.',
    swatch: ['#16A34A', '#DCFCE7', '#F0FDF4'],
    values: {
      active_theme_id: 'reading-garden',
      primary_color: '#16A34A',
      bg_site: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 45%, #fefce8 100%)',
      bg_home: 'linear-gradient(180deg, #dcfce7 0%, #f0fdf4 100%)',
      bg_pages: '#F0FDF4',
      bg_cards: '#FFFDF9',
      bg_work_detail: '#F7FEE7',
      font_family: 'tajawal',
      card_radius: 'soft',
    },
  },
  {
    id: 'space-kids',
    name: 'نادي الفضاء والبرمجة للصغار',
    category: 'kids',
    description: 'نيلي سماوي حيوي يجمع بين متعة الأطفال وشغف الروبوتيك والبرمجة.',
    swatch: ['#4F46E5', '#E0E7FF', '#F0F9FF'],
    values: {
      active_theme_id: 'space-kids',
      primary_color: '#4F46E5',
      bg_site: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 50%, #f0f9ff 100%)',
      bg_home: 'linear-gradient(180deg, #e0e7ff 0%, #eef2ff 100%)',
      bg_pages: '#EEF2FF',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#EEF2FF',
      font_family: 'kufi',
      card_radius: 'soft',
    },
  },
  {
    id: 'crayon-studio',
    name: 'مرسم الألوان والمواهب',
    category: 'kids',
    description: 'وردي مرجاني دافئ ولطيف لإبراز اللوحات الفنية وإبداعات الصغار.',
    swatch: ['#DB2777', '#FCE7F3', '#FFF1F2'],
    values: {
      active_theme_id: 'crayon-studio',
      primary_color: '#DB2777',
      bg_site: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 45%, #fff7ed 100%)',
      bg_home: 'linear-gradient(180deg, #fce7f3 0%, #fff1f2 100%)',
      bg_pages: '#FDF2F8',
      bg_cards: '#FFFFFF',
      bg_work_detail: '#FFF1F2',
      font_family: 'cairo',
      card_radius: 'soft',
    },
  },
];

export interface BackgroundPatternPreset {
  id: string;
  name: string;
  category: 'moroccan' | 'academic' | 'kids' | 'modern';
  description: string;
  defaultBg: string;
  defaultAccent: string;
}

export const PATTERN_BANK: BackgroundPatternPreset[] = [
  {
    id: 'zellige-star',
    name: 'زليج مغربي هندسي',
    category: 'moroccan',
    description: 'نجمة ثمانية مغربية ناعمة تضفي طابعاً أصيلاً ومريحاً للعين.',
    defaultBg: '#FFFDF8',
    defaultAccent: '#B45309',
  },
  {
    id: 'arabesque-arch',
    name: 'أقواس وأرابيسك تراثي',
    category: 'moroccan',
    description: 'زخرفة أقواس تقليدية متداخلة تناسب الصفحات والبطاقات التربوية.',
    defaultBg: '#FFF5F6',
    defaultAccent: '#9F1239',
  },
  {
    id: 'dots-academy',
    name: 'نقاط أكاديمية ناعمة',
    category: 'academic',
    description: 'شبكة نقطية هادئة تبرز النصوص والوسائط بأناقة حديثة.',
    defaultBg: '#F8FAFC',
    defaultAccent: '#1E40AF',
  },
  {
    id: 'grid-notebook',
    name: 'مربعات دفتر التلميذ',
    category: 'academic',
    description: 'سطور ومربعات مدرسية رقيقة تلائم المشاريع والبحوث والعلوم.',
    defaultBg: '#F8FAFC',
    defaultAccent: '#0284C7',
  },
  {
    id: 'diagonal-waves',
    name: 'خطوط هندسية مائلة',
    category: 'modern',
    description: 'خطوط مائلة خفيفة بتباين ناعم للعروض والترويسة والبطاقات.',
    defaultBg: '#F0FDF4',
    defaultAccent: '#047857',
  },
  {
    id: 'confetti-kids',
    name: 'أشكال إبداعية للأطفال',
    category: 'kids',
    description: 'نجوم ودوائر ومثلثات رقيقة تحفّز الإبداع في أنشطة الصغار.',
    defaultBg: '#FFF7ED',
    defaultAccent: '#EA580C',
  },
  {
    id: 'diamond-mosaic',
    name: 'فسيفساء معينات لؤلؤية',
    category: 'moroccan',
    description: 'شبكة معينات متناسقة تمنح الصفحات والبطاقات فخامة هادئة.',
    defaultBg: '#F5F3FF',
    defaultAccent: '#7C3AED',
  },
  {
    id: 'rings-radio',
    name: 'موجات دوائر متداخلة',
    category: 'modern',
    description: 'أقواس وموجات دائرية مستوحاة من البث الصوتي والإذاعي.',
    defaultBg: '#EFF6FF',
    defaultAccent: '#0369A1',
  },
];

export interface ColorSchemeBankItem {
  id: string;
  name: string;
  category: 'solid' | 'gradient';
  value: string;
  swatch: [string, string];
}

export const COLOR_SCHEME_BANK: ColorSchemeBankItem[] = [
  {
    id: 'scheme-ivory-white',
    name: 'أبيض لؤلؤي ناصع',
    category: 'solid',
    value: '#FFFFFF',
    swatch: ['#FFFFFF', '#E2E8F0'],
  },
  {
    id: 'scheme-academic-slate',
    name: 'رمادي أكاديمي هادئ',
    category: 'solid',
    value: '#F8FAFC',
    swatch: ['#F8FAFC', '#1E40AF'],
  },
  {
    id: 'scheme-azure-tint',
    name: 'أزرق سماوي لطيف',
    category: 'solid',
    value: '#EFF6FF',
    swatch: ['#EFF6FF', '#1D4ED8'],
  },
  {
    id: 'scheme-emerald-mint',
    name: 'أخضر تربوي منعش',
    category: 'solid',
    value: '#ECFDF5',
    swatch: ['#ECFDF5', '#047857'],
  },
  {
    id: 'scheme-warm-cream',
    name: 'ورقي دافئ مريح',
    category: 'solid',
    value: '#FFFBEB',
    swatch: ['#FFFBEB', '#B45309'],
  },
  {
    id: 'scheme-heritage-rose',
    name: 'وردي تراثي ناعم',
    category: 'solid',
    value: '#FFF1F2',
    swatch: ['#FFF1F2', '#9F1239'],
  },
  {
    id: 'scheme-violet-mist',
    name: 'بنفسجي إبداعي هادئ',
    category: 'solid',
    value: '#F5F3FF',
    swatch: ['#F5F3FF', '#7C3AED'],
  },
  {
    id: 'scheme-grad-ocean',
    name: 'تدرج المحيط والأفق',
    category: 'gradient',
    value: 'linear-gradient(135deg, #eff6ff 0%, #e0f2fe 50%, #f8fafc 100%)',
    swatch: ['#EFF6FF', '#0284C7'],
  },
  {
    id: 'scheme-grad-oasis',
    name: 'تدرج واحة النخيل',
    category: 'gradient',
    value: 'linear-gradient(135deg, #ecfdf5 0%, #dcfce7 48%, #f0fdfa 100%)',
    swatch: ['#ECFDF5', '#059669'],
  },
  {
    id: 'scheme-grad-golden',
    name: 'تدرج ذهبي دافئ',
    category: 'gradient',
    value: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 52%, #fff7ed 100%)',
    swatch: ['#FFFBEB', '#D97706'],
  },
  {
    id: 'scheme-grad-sunset',
    name: 'تدرج شفق الإبداع',
    category: 'gradient',
    value: 'linear-gradient(135deg, #fdf2f8 0%, #f5f3ff 50%, #eff6ff 100%)',
    swatch: ['#FDF2F8', '#7C3AED'],
  },
  {
    id: 'scheme-grad-pearl-card',
    name: 'تدرج لؤلؤي للبطاقات',
    category: 'gradient',
    value: 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)',
    swatch: ['#FFFFFF', '#CBD5E1'],
  },
];

const PATTERN_BY_ID = new Map(PATTERN_BANK.map((p) => [p.id, p]));

export interface ParsedPatternBackground {
  patternId: string;
  bgColor: string;
  accentColor: string;
}

export function parsePatternBackgroundValue(raw: string): ParsedPatternBackground | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('pattern:')) return null;
  const parts = trimmed.split(':');
  const patternId = (parts[1] || '').trim();
  const preset = PATTERN_BY_ID.get(patternId);
  if (!preset) return null;

  const rawBg = (parts[2] || '').trim();
  const rawAccent = (parts[3] || '').trim();
  if (rawBg && !/^#[0-9a-fA-F]{6}$/.test(rawBg)) return null;
  if (rawAccent && !/^#[0-9a-fA-F]{6}$/.test(rawAccent)) return null;

  return {
    patternId,
    bgColor: (rawBg || preset.defaultBg).toUpperCase(),
    accentColor: (rawAccent || preset.defaultAccent).toUpperCase(),
  };
}

export function buildPatternBackgroundToken(
  patternId: string,
  bgColor?: string,
  accentColor?: string
): string {
  const preset = PATTERN_BY_ID.get(patternId) || PATTERN_BANK[0];
  const safeBg = bgColor && /^#[0-9a-fA-F]{6}$/.test(bgColor.trim()) ? bgColor.trim().toUpperCase() : preset.defaultBg;
  const safeAccent =
    accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor.trim())
      ? accentColor.trim().toUpperCase()
      : preset.defaultAccent;
  return `pattern:${preset.id}:${safeBg}:${safeAccent}`;
}

function buildPatternSvgTile(
  parsed: ParsedPatternBackground,
  isCard?: boolean
): { svg: string; size: string } {
  const strokeOpacity = isCard ? '0.09' : '0.12';
  const fillOpacity = isCard ? '0.06' : '0.09';
  const c = parsed.accentColor;

  switch (parsed.patternId) {
    case 'zellige-star':
      return {
        size: '64px 64px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><g fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1.2"><polygon points="32,4 39,25 60,32 39,39 32,60 25,39 4,32 25,25"/><rect x="14" y="14" width="36" height="36" transform="rotate(45 32 32)"/><circle cx="32" cy="32" r="5" fill="${c}" fill-opacity="${fillOpacity}"/></g></svg>`,
      };
    case 'arabesque-arch':
      return {
        size: '56px 56px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><g fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1.25"><path d="M0 28 C14 6, 42 6, 56 28"/><path d="M0 56 C14 34, 42 34, 56 56"/><path d="M28 0 C14 14, 14 42, 28 56"/><circle cx="28" cy="28" r="3" fill="${c}" fill-opacity="${fillOpacity}"/></g></svg>`,
      };
    case 'dots-academy':
      return {
        size: '24px 24px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="6" cy="6" r="1.4" fill="${c}" fill-opacity="${strokeOpacity}"/><circle cx="18" cy="18" r="1.4" fill="${c}" fill-opacity="${strokeOpacity}"/></svg>`,
      };
    case 'grid-notebook':
      return {
        size: '32px 32px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M32 0H0V32" fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1"/></svg>`,
      };
    case 'diagonal-waves':
      return {
        size: '28px 28px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><path d="M-7 21L21 -7M0 28L28 0M7 35L35 7" fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1.2"/></svg>`,
      };
    case 'confetti-kids':
      return {
        size: '72px 72px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><g fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1.4"><circle cx="16" cy="18" r="4.5"/><polygon points="52,12 58,22 46,22"/><rect x="14" y="48" width="8" height="8" rx="1.5" transform="rotate(20 18 52)"/><path d="M52 46 L54 51 L59 53 L54 55 L52 60 L50 55 L45 53 L50 51 Z" fill="${c}" fill-opacity="${fillOpacity}"/></g></svg>`,
      };
    case 'diamond-mosaic':
      return {
        size: '40px 40px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M20 2 L38 20 L20 38 L2 20 Z" fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1.15"/><circle cx="20" cy="20" r="2.2" fill="${c}" fill-opacity="${fillOpacity}"/></svg>`,
      };
    case 'rings-radio':
    default:
      return {
        size: '48px 48px',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><g fill="none" stroke="${c}" stroke-opacity="${strokeOpacity}" stroke-width="1.15"><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="19"/><circle cx="0" cy="0" r="10"/><circle cx="48" cy="48" r="10"/></g></svg>`,
      };
  }
}

export function isSafeBackgroundValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) return true;
  if (/^(linear|radial)-gradient\([^;{}<>]*\)$/i.test(trimmed) && !/url\s*\(/i.test(trimmed)) {
    return true;
  }
  if (parsePatternBackgroundValue(trimmed) !== null) {
    return true;
  }
  return isSafeUrl(trimmed);
}

export function normalizeBackgroundValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#') || /^(linear|radial)-gradient\(/i.test(trimmed)) {
    return trimmed;
  }
  const parsedPattern = parsePatternBackgroundValue(trimmed);
  if (parsedPattern) {
    return buildPatternBackgroundToken(
      parsedPattern.patternId,
      parsedPattern.bgColor,
      parsedPattern.accentColor
    );
  }
  return normalizeImageUrl(trimmed);
}

export function resolveBackgroundStyle(
  rawValue: string | undefined,
  options?: { isCard?: boolean }
): React.CSSProperties | undefined {
  const trimmed = (rawValue || '').trim();
  if (!trimmed || !isSafeBackgroundValue(trimmed)) return undefined;

  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return { backgroundColor: trimmed };
  }
  if (/^(linear|radial)-gradient\(/i.test(trimmed)) {
    return { backgroundImage: trimmed };
  }
  const parsedPattern = parsePatternBackgroundValue(trimmed);
  if (parsedPattern) {
    const tile = buildPatternSvgTile(parsedPattern, options?.isCard);
    return {
      backgroundColor: parsedPattern.bgColor,
      backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(tile.svg)}")`,
      backgroundRepeat: 'repeat',
      backgroundSize: tile.size,
    };
  }

  const normalizedUrl = normalizeImageUrl(trimmed);
  if (!isSafeUrl(normalizedUrl)) return undefined;

  const overlay = options?.isCard
    ? 'linear-gradient(rgba(255,255,255,0.88), rgba(255,255,255,0.92))'
    : 'linear-gradient(rgba(248,250,252,0.84), rgba(248,250,252,0.88))';

  return {
    backgroundImage: `${overlay}, url("${normalizedUrl.replace(/"/g, '%22')}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: options?.isCard ? undefined : 'fixed',
  };
}

export function resolveFontFamilyStack(fontKey: string | undefined): {
  sans: string;
  display: string;
} {
  switch (fontKey) {
    case 'cairo':
      return {
        sans: "'Cairo', system-ui, sans-serif",
        display: "'Cairo', system-ui, sans-serif",
      };
    case 'tajawal':
      return {
        sans: "'Tajawal', system-ui, sans-serif",
        display: "'Tajawal', system-ui, sans-serif",
      };
    case 'almarai':
      return {
        sans: "'Almarai', system-ui, sans-serif",
        display: "'Almarai', system-ui, sans-serif",
      };
    case 'kufi':
      return {
        sans: "'Noto Kufi Arabic', system-ui, sans-serif",
        display: "'Noto Kufi Arabic', system-ui, sans-serif",
      };
    case 'changa':
      return {
        sans: "'Changa', system-ui, sans-serif",
        display: "'Changa', system-ui, sans-serif",
      };
    case 'amiri':
      return {
        sans: "'Amiri', Georgia, serif",
        display: "'Amiri', Georgia, serif",
      };
    case 'readex':
      return {
        sans: "'Readex Pro', 'IBM Plex Sans Arabic', system-ui, sans-serif",
        display: "'Readex Pro', 'IBM Plex Sans Arabic', system-ui, sans-serif",
      };
    default:
      return {
        sans: "'IBM Plex Sans Arabic', system-ui, -apple-system, sans-serif",
        display: "'Readex Pro', 'IBM Plex Sans Arabic', system-ui, sans-serif",
      };
  }
}

export function resolveCardRadiusClass(radiusSetting: string | undefined): string {
  switch (radiusSetting) {
    case 'sharp':
      return 'rounded-md';
    case 'soft':
      return 'rounded-2xl';
    default:
      return 'rounded-xl';
  }
}
