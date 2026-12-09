import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Images,
  Info,
  KeyRound,
  Layers,
  LayoutTemplate,
  Link2,
  ListOrdered,
  Megaphone,
  MessageSquare,
  MessageSquareHeart,
  Palette,
  Play,
  Plus,
  Printer,
  Radio,
  RotateCcw,
  Save,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  Type,
  Upload,
  UserPlus,
  Users,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { AdminLayout } from './AdminLayout.tsx';
import { ConfirmDeleteDropdown } from '../../components/ConfirmDeleteDropdown.tsx';
import { ConfirmActionDropdown } from '../../components/ConfirmActionDropdown.tsx';
import { SocialBrandIcon, getSocialBrandColor } from '../../components/SocialBrandIcon.tsx';
import {
  CertificateDocumentView,
  CertificatePrintModal,
  CompetitionMinutesModal,
} from '../../components/CompetitionPrintModals.tsx';
import {
  CONTENT_TYPE_LABELS,
  isSafeUrl,
  normalizeImageUrl,
  parseMediaUrlClient,
} from '../../lib/mediaUtils.ts';
import {
  ADMIN_PERMISSION_LABELS,
  ALL_ADMIN_PERMISSIONS,
  BUILTIN_NAV_ITEMS,
  DEFAULT_COMPETITIONS,
  DEFAULT_EVENTS_CALENDAR,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_RADIO_SCHEDULE,
  DEFAULT_SCHOOL_CLUBS,
  DEFAULT_SERIES_ITEMS,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_STUDENT_BADGES,
  EVENTS_CARD_THEME_OPTIONS,
  GALLERY_LAYOUT_OPTIONS,
  RADIO_THEME_OPTIONS,
  SOCIAL_ICON_OPTIONS,
  UI_SOUND_PRESET_OPTIONS,
  isSafeSocialUrl,
  isSettingEnabled,
  parseAnnouncementMessages,
  parseClubsListJson,
  parseCompetitionsJson,
  parseCustomNavItems,
  parseEventsCalendarJson,
  parseFaqJson,
  parseHeroExtraButtonsJson,
  parseHeroExtraCoversJson,
  parseHiddenNavKeys,
  parseRadioCategoryIdsJson,
  parseRadioScheduleJson,
  parseSeriesItemsJson,
  parseSocialLinksJson,
  parseStudentBadgesJson,
  resolveAnnouncementDurationSec,
  resolveEffectiveCompetitionStatus,
} from '../../lib/settingsDefaults.ts';
import {
  BACKGROUND_BANK,
  buildPatternBackgroundToken,
  COLOR_SCHEME_BANK,
  normalizeBackgroundValue,
  PATTERN_BANK,
  resolveBackgroundStyle,
  resolveFontFamilyStack,
  THEME_BANK,
  type SiteThemePreset,
} from '../../lib/themePresets.ts';
import {
  playSoundPreview,
  setUiSoundPreset,
  setUiSoundsEnabled,
} from '../../lib/uiSounds.ts';
import { playRadioTransitionStinger } from '../../lib/radioEffects.ts';
import { resolveRadioTheme } from '../../lib/radioThemes.ts';
import { resolveEventsThemeStyles } from '../../components/EventsCountdownSection.tsx';
import type {
  AdminPermission,
  AdminUserSummary,
  CompetitionItem,
  CompetitionPublicView,
  CustomNavItem,
  EventsCardRadius,
  EventsCardShadow,
  EventsCardThemeId,
  EventsFontSize,
  EventsStyle,
  FaqItem,
  HomePromoVideoPlacement,
  PlatformEventItem,
  PlatformSettings,
  RadioRequestItem,
  RadioScheduleItem,
  SchoolClubItem,
  SchoolClubMemberItem,
  SocialIconKey,
  SocialLinkItem,
  StudentBadgeMetricKey,
  StudentBadgeRule,
  UiSoundPreset,
  WorkCommentItem,
  WorkItem,
  WorkSeriesItem,
} from '../../types.ts';

const HERO_PRESETS = [
  {
    label: 'قاعة المكتبة والمعرض (الافتراضي)',
    url: '/src/assets/images/hero_school_cover_1795563098821.jpg',
  },
  {
    label: 'معرض الفنون التشكيلية',
    url: '/src/assets/images/thumb_art_calligraphy_1795563100612.jpg',
  },
  {
    label: 'مختبر الروبوتيك والعلوم',
    url: '/src/assets/images/thumb_robotics_club_1795563100911.jpg',
  },
];

const COLOR_PRESETS = [
  { label: 'الأزرق الأكاديمي (الافتراضي)', hex: '#1E40AF' },
  { label: 'الأخضر التربوي', hex: '#047857' },
  { label: 'الكحلي الكلاسيكي', hex: '#0F172A' },
  { label: 'العنابي الوقور', hex: '#9F1239' },
];

const INTERNAL_ROUTE_OPTIONS = [
  { value: '/', label: 'الصفحة الرئيسية' },
  { value: '/videos', label: 'قسم الفيديوهات' },
  { value: '/audio', label: 'قسم الإذاعة المدرسية' },
  { value: '/innovations', label: 'قسم الابتكارات' },
  { value: '/projects', label: 'قسم المشاريع' },
  { value: '/activities', label: 'قسم الأنشطة' },
  { value: '/creations', label: 'قسم إبداعات التلاميذ' },
  { value: '/presentations', label: 'قسم العروض والبحوث' },
  { value: '/competitions', label: 'قسم المسابقات' },
  { value: '/competition', label: 'صفحة المسابقة المستقلة (/competition)' },
  { value: '/designs', label: 'قسم التصاميم والإبداعات' },
  { value: '/works', label: 'المعرض الكامل' },
  { value: '/series', label: 'السلاسل وقوائم التشغيل' },
  { value: '/clubs', label: 'الأندية المدرسية المستقلة' },
  { value: '/students', label: 'ركن التلميذ المبدع ولوحة الشرف' },
  { value: '/events', label: 'تقويم الأنشطة والعد التنازلي' },
  { value: '/radio-bara3im-aljanoub', label: 'إذاعة براعم الجنوب (صفحة مستقلة)' },
  { value: '/about', label: 'حول المنصة' },
];

type BackgroundFieldKey =
  | 'bg_site'
  | 'bg_home'
  | 'bg_pages'
  | 'bg_cards'
  | 'bg_work_detail'
  | 'bg_header'
  | 'bg_footer';

const BACKGROUND_FIELDS: Array<{
  key: BackgroundFieldKey;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  {
    key: 'bg_site',
    label: 'الخلفية العامة للموقع',
    shortLabel: 'الموقع',
    hint: 'تُطبق كخلفية افتراضية لكافة واجهات المنصة.',
  },
  {
    key: 'bg_home',
    label: 'خلفية الصفحة الرئيسية',
    shortLabel: 'الرئيسية',
    hint: 'تُخصص للصفحة الرئيسية فوق الخلفية العامة.',
  },
  {
    key: 'bg_pages',
    label: 'خلفية الصفحات والأقسام',
    shortLabel: 'الصفحات',
    hint: 'تُطبق على صفحات الأقسام والفيديوهات والإذاعة وحول المنصة.',
  },
  {
    key: 'bg_cards',
    label: 'خلفية البطاقات',
    shortLabel: 'البطاقات',
    hint: 'خلفية بطاقات الإنتاجات والمشاريع في المعرض والرئيسية ولوحة الشرف.',
  },
  {
    key: 'bg_work_detail',
    label: 'خلفية صفحة عرض الموضوع',
    shortLabel: 'المواضيع',
    hint: 'تُطبق على صفحة عرض المشغل وتفاصيل كل موضوع.',
  },
  {
    key: 'bg_header',
    label: 'خلفية الترويسة والقائمة العلوية',
    shortLabel: 'الترويسة',
    hint: 'تُطبق على الشريط العلوي وشريط التنقل الرئيسي للمنصة.',
  },
  {
    key: 'bg_footer',
    label: 'خلفية التذييل السفلي',
    shortLabel: 'التذييل',
    hint: 'تُطبق على تذييل المنصة وروابط الأقسام والتواصل بالأسفل.',
  },
];

type SettingsTab =
  | 'identity'
  | 'sections'
  | 'community'
  | 'clubs'
  | 'competitions'
  | 'radio'
  | 'about'
  | 'security';

const VALID_SETTINGS_TABS: SettingsTab[] = [
  'identity',
  'sections',
  'community',
  'clubs',
  'competitions',
  'radio',
  'about',
  'security',
];

const BADGE_METRIC_LABELS: Record<StudentBadgeMetricKey, string> = {
  audio_works: 'عدد الإنتاجات الصوتية والإذاعية المنشورة',
  project_works: 'عدد المشاريع العلمية والتجارب والعروض',
  club_active: 'عدد المشاركات أو العضوية في الأندية المدرسية',
  comp_podium_or_votes: 'عدد الترشيحات أو الأصوات بالمسابقات المدرسية',
  comp_winner: 'التتويج بالمركز الأول في مسابقة مدرسية',
  total_works: 'إجمالي الإنتاجات المنشورة للتلميذ',
  featured_or_views: 'عدد الأعمال المميزة أو تخطي عتبة المشاهدات',
};

export function AdminSettingsPage() {
  const {
    apiFetch,
    refreshPublicBootstrap,
    auth,
    setSession,
    token,
    categories,
    hasPermission,
    navigate,
  } = useApp();

  const canManageSettings = hasPermission('manage_settings');
  const canManageUsers = hasPermission('manage_users');

  const [activeTab, setActiveTab] = useState<SettingsTab>(() => {
    if (!canManageSettings) return 'security';
    if (typeof window !== 'undefined') {
      const qTab = new URLSearchParams(window.location.search).get('tab') as SettingsTab | null;
      if (qTab && VALID_SETTINGS_TABS.includes(qTab)) return qTab;
    }
    return 'identity';
  });
  const [form, setForm] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [faqItems, setFaqItems] = useState<FaqItem[]>(() =>
    parseFaqJson(DEFAULT_PLATFORM_SETTINGS.about_faq_json)
  );
  const [customNavItems, setCustomNavItems] = useState<CustomNavItem[]>([]);
  const [hiddenNavKeys, setHiddenNavKeys] = useState<string[]>([]);
  const [heroExtraCovers, setHeroExtraCovers] = useState<string[]>([]);
  const [newHeroExtraUrl, setNewHeroExtraUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(DEFAULT_SOCIAL_LINKS);
  const [radioCategoryIds, setRadioCategoryIds] = useState<number[]>([]);
  const [eventsList, setEventsList] = useState<PlatformEventItem[]>(DEFAULT_EVENTS_CALENDAR);
  const [scheduleList, setScheduleList] = useState<RadioScheduleItem[]>(DEFAULT_RADIO_SCHEDULE);
  const [seriesList, setSeriesList] = useState<WorkSeriesItem[]>(DEFAULT_SERIES_ITEMS);
  const [clubsList, setClubsList] = useState<SchoolClubItem[]>(DEFAULT_SCHOOL_CLUBS);
  const [badgeRulesList, setBadgeRulesList] = useState<StudentBadgeRule[]>(DEFAULT_STUDENT_BADGES);
  const [competitionsList, setCompetitionsList] = useState<CompetitionItem[]>(DEFAULT_COMPETITIONS);
  const [adminCompetitionsMap, setAdminCompetitionsMap] = useState<
    Record<string, CompetitionPublicView>
  >({});
  const [selectedPrintCompId, setSelectedPrintCompId] = useState<string>('');
  const [minutesCompModal, setMinutesCompModal] = useState<CompetitionPublicView | null>(null);
  const [certPrintModal, setCertPrintModal] = useState<{
    comp: CompetitionPublicView;
    workId?: number | null;
  } | null>(null);
  const [nomineeWorks, setNomineeWorks] = useState<WorkItem[]>([]);
  const [nomineeSearch, setNomineeSearch] = useState('');
  const [nomineeCornerFilter, setNomineeCornerFilter] = useState('all');
  const [nomineeTypeFilter, setNomineeTypeFilter] = useState('all');
  const [commentsList, setCommentsList] = useState<WorkCommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsFilter, setCommentsFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [commentActionId, setCommentActionId] = useState<number | null>(null);
  const [radioRequestsList, setRadioRequestsList] = useState<RadioRequestItem[]>([]);
  const [radioRequestsLoading, setRadioRequestsLoading] = useState(false);
  const [radioRequestsFilter, setRadioRequestsFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [radioRequestActionId, setRadioRequestActionId] = useState<number | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupImportFile, setBackupImportFile] = useState<File | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [copiedRadioKey, setCopiedRadioKey] = useState<string | null>(null);
  const [newSocialLabel, setNewSocialLabel] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  const [newSocialIcon, setNewSocialIcon] = useState<SocialIconKey>('website');
  const [loading, setLoading] = useState(canManageSettings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  // Copy feedback for background bank, studio & theme filter
  const [copiedBgId, setCopiedBgId] = useState<string | null>(null);
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<'all' | 'kids' | 'educational' | 'classic'>('all');
  const [bgStudioTab, setBgStudioTab] = useState<'url' | 'colors' | 'patterns'>('patterns');
  const [bgStudioTarget, setBgStudioTarget] = useState<BackgroundFieldKey | 'cards_and_pages'>('bg_cards');
  const [customBgUrlInput, setCustomBgUrlInput] = useState('');
  const [patternSelectedId, setPatternSelectedId] = useState<string>(PATTERN_BANK[0].id);
  const [patternBgHex, setPatternBgHex] = useState<string>(PATTERN_BANK[0].defaultBg);
  const [patternAccentHex, setPatternAccentHex] = useState<string>(PATTERN_BANK[0].defaultAccent);
  const [gradStartHex, setGradStartHex] = useState('#EFF6FF');
  const [gradEndHex, setGradEndHex] = useState('#FFFBEB');
  const [gradAngle, setGradAngle] = useState<'135deg' | '180deg' | '90deg'>('135deg');

  // New custom nav button builder
  const [newNavLabel, setNewNavLabel] = useState('');
  const [newNavType, setNewNavType] = useState<'category' | 'route' | 'url'>('category');
  const [newNavTarget, setNewNavTarget] = useState('');

  // Hero extra buttons builder & secondary custom target
  const [heroExtraButtons, setHeroExtraButtons] = useState<CustomNavItem[]>([]);
  const [newHeroBtnLabel, setNewHeroBtnLabel] = useState('');
  const [newHeroBtnType, setNewHeroBtnType] = useState<'category' | 'route' | 'url'>('route');
  const [newHeroBtnTarget, setNewHeroBtnTarget] = useState('/innovations');
  const [customSecondaryTargetMode, setCustomSecondaryTargetMode] = useState(false);

  // Self password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passFeedback, setPassFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Multi-user RBAC management state
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFeedback, setUserFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const [createUserUsername, setCreateUserUsername] = useState('');
  const [createUserDisplay, setCreateUserDisplay] = useState('');
  const [createUserPassword, setCreateUserPassword] = useState('');
  const [createUserActive, setCreateUserActive] = useState(true);
  const [createUserPerms, setCreateUserPerms] = useState<AdminPermission[]>(['manage_works']);
  const [creatingUser, setCreatingUser] = useState(false);

  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editUserDisplay, setEditUserDisplay] = useState('');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserActive, setEditUserActive] = useState(true);
  const [editUserPerms, setEditUserPerms] = useState<AdminPermission[]>([]);
  const [savingUserId, setSavingUserId] = useState<number | null>(null);

  const loadSettings = useCallback(() => {
    if (!canManageSettings) {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiFetch<{ settings: PlatformSettings }>('/api/admin/settings')
      .then((res) => {
        setForm(res.settings);
        setFaqItems(parseFaqJson(res.settings.about_faq_json));
        setCustomNavItems(parseCustomNavItems(res.settings.custom_nav_items_json));
        setHiddenNavKeys(parseHiddenNavKeys(res.settings.hidden_nav_keys_json));
        setHeroExtraCovers(parseHeroExtraCoversJson(res.settings.hero_extra_covers_json));
        setHeroExtraButtons(parseHeroExtraButtonsJson(res.settings.hero_extra_buttons_json));
        setSocialLinks(parseSocialLinksJson(res.settings.social_links_json));
        setRadioCategoryIds(parseRadioCategoryIdsJson(res.settings.radio_category_ids_json));
        setEventsList(parseEventsCalendarJson(res.settings.events_calendar_json));
        setScheduleList(parseRadioScheduleJson(res.settings.radio_schedule_json));
        setSeriesList(parseSeriesItemsJson(res.settings.series_items_json));
        setClubsList(parseClubsListJson(res.settings.clubs_list_json));
        setBadgeRulesList(parseStudentBadgesJson(res.settings.student_badges_config_json));
        setCompetitionsList(parseCompetitionsJson(res.settings.competitions_json));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch, canManageSettings]);

  const loadRadioRequests = useCallback(() => {
    if (!canManageSettings) return;
    setRadioRequestsLoading(true);
    apiFetch<{ items: RadioRequestItem[] }>('/api/admin/radio-requests')
      .then((res) => setRadioRequestsList(res.items || []))
      .catch(() => {})
      .finally(() => setRadioRequestsLoading(false));
  }, [apiFetch, canManageSettings]);

  const loadComments = useCallback(() => {
    if (!canManageSettings) return;
    setCommentsLoading(true);
    apiFetch<{ items: WorkCommentItem[] }>('/api/admin/comments')
      .then((res) => setCommentsList(res.items || []))
      .catch(() => {})
      .finally(() => setCommentsLoading(false));
  }, [apiFetch, canManageSettings]);

  const loadNomineeWorks = useCallback(() => {
    if (!canManageSettings) return;
    apiFetch<{ items: WorkItem[] }>('/api/public/works?limit=200')
      .then((res) => setNomineeWorks(res.items || []))
      .catch(() => {});
  }, [apiFetch, canManageSettings]);

  const loadAdminCompetitions = useCallback(() => {
    if (!canManageSettings) return;
    apiFetch<{ items: CompetitionPublicView[] }>('/api/admin/competitions')
      .then((res) => {
        const map: Record<string, CompetitionPublicView> = {};
        for (const item of res.items || []) {
          map[item.id] = item;
        }
        setAdminCompetitionsMap(map);
        setSelectedPrintCompId((prev) => prev || res.items?.[0]?.id || '');
      })
      .catch(() => {});
  }, [apiFetch, canManageSettings]);

  const loadUsers = useCallback(() => {
    if (!canManageUsers || auth.envManaged) return;
    setUsersLoading(true);
    apiFetch<{ users: AdminUserSummary[] }>('/api/admin/users')
      .then((res) => setUsers(res.users))
      .catch(() => {})
      .finally(() => setUsersLoading(false));
  }, [apiFetch, canManageUsers, auth.envManaged]);

  useEffect(() => {
    loadSettings();
    loadRadioRequests();
    loadComments();
    loadNomineeWorks();
    loadAdminCompetitions();
  }, [loadSettings, loadRadioRequests, loadComments, loadNomineeWorks, loadAdminCompetitions]);

  const buildCompetitionPrintView = (comp: CompetitionItem): CompetitionPublicView => {
    const serverComp = adminCompetitionsMap[comp.id];
    const workLookup = new Map<number, WorkItem>();
    for (const w of nomineeWorks) workLookup.set(w.id, w);
    const liveVotesMap = new Map<number, number>();
    for (const nom of serverComp?.nominees || []) {
      workLookup.set(nom.work.id, nom.work);
      liveVotesMap.set(nom.work.id, nom.votes);
    }
    const nominees = comp.work_ids
      .map((wid) => workLookup.get(wid))
      .filter((w): w is WorkItem => Boolean(w))
      .map((work) => ({
        work,
        votes: liveVotesMap.get(work.id) ?? 0,
      }))
      .sort((a, b) => b.votes - a.votes || a.work.id - b.work.id);

    return {
      ...comp,
      effective_status: resolveEffectiveCompetitionStatus(comp),
      total_votes: nominees.reduce((sum, n) => sum + n.votes, 0),
      user_voted_work_id: null,
      nominees,
    };
  };

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (newNavType === 'category' && !newNavTarget && categories.length > 0) {
      setNewNavTarget(String(categories[0].id));
    } else if (newNavType === 'route' && !newNavTarget) {
      setNewNavTarget('/');
    }
  }, [newNavType, newNavTarget, categories]);

  const persistSettings = async (override?: Partial<PlatformSettings>, successMsg?: string) => {
    setFeedback(null);
    setSaving(true);
    try {
      const merged: PlatformSettings = { ...form, ...(override || {}) };
      const cleanedFaq = faqItems
        .map((item) => ({
          question: item.question.trim(),
          answer: item.answer.trim(),
        }))
        .filter((item) => item.question || item.answer);

      const cleanedHeroExtras = heroExtraCovers
        .map((u) => normalizeImageUrl(u))
        .filter((u, idx, arr) => Boolean(u) && isSafeUrl(u) && arr.indexOf(u) === idx);

      const cleanedSocialLinks = socialLinks
        .map((item, idx) => ({
          id: item.id || `social-${idx + 1}`,
          label: item.label.trim() || 'رابط خارجي',
          url: item.url.trim(),
          icon: item.icon || 'website',
          enabled: item.enabled !== false,
        }))
        .filter((item) => isSafeSocialUrl(item.url));

      if (cleanedSocialLinks.length !== socialLinks.length) {
        setFeedback({
          type: 'error',
          text: 'أحد روابط التواصل الاجتماعي غير صالح. يرجى التأكد من أن جميع الروابط تبدأ بـ https:// أو http://.',
        });
        setSaving(false);
        return;
      }

      const cleanedEvents = eventsList
        .map((evt, idx) => ({
          id: evt.id || `evt-${idx + 1}`,
          title: evt.title.trim(),
          date_iso: evt.date_iso.trim(),
          category: evt.category.trim() || 'نشاط مدرسي',
          location: evt.location.trim(),
          description: evt.description.trim(),
          link_url: (evt.link_url || '').trim(),
          enabled: evt.enabled !== false,
        }))
        .filter((evt) => evt.title);

      const cleanedSchedule = scheduleList
        .map((slot, idx) => ({
          id: slot.id || `sch-${idx + 1}`,
          day: slot.day.trim() || 'الإثنين',
          time_slot: slot.time_slot.trim() || '10:00 - 10:30',
          program_name: slot.program_name.trim(),
          host_name: slot.host_name.trim(),
          description: slot.description.trim(),
          enabled: slot.enabled !== false,
        }))
        .filter((slot) => slot.program_name);

      const cleanedSeries = seriesList
        .map((s, idx) => ({
          id: s.id?.trim() || `series-${idx + 1}`,
          title: s.title.trim(),
          description: s.description.trim(),
          cover_url: normalizeImageUrl(s.cover_url || ''),
          media_url: (s.media_url || '').trim(),
          accent_color: /^#[0-9a-fA-F]{6}$/.test(s.accent_color || '') ? s.accent_color : '#1E40AF',
          enabled: s.enabled !== false,
        }))
        .filter((s) => s.title);

      const cleanedClubs: SchoolClubItem[] = clubsList
        .map((c, idx) => {
          const cleanMembers: SchoolClubMemberItem[] = Array.isArray(c.members)
            ? (c.members as unknown[])
                .map((m) => {
                  if (typeof m === 'string') {
                    return { name: m.trim(), avatar_url: '' };
                  }
                  const obj = (m && typeof m === 'object' ? m : {}) as Partial<SchoolClubMemberItem>;
                  const av = normalizeImageUrl((obj.avatar_url || '').trim());
                  return {
                    name: (obj.name || '').trim(),
                    avatar_url: av && isSafeUrl(av) ? av : '',
                  };
                })
                .filter((m) => Boolean(m.name))
            : [];
          return {
            id: c.id?.trim() || `club-${idx + 1}`,
            name: c.name.trim(),
            slug: c.slug?.trim() || `club-${idx + 1}`,
            tagline: c.tagline.trim(),
            goals: c.goals.trim(),
            founded_at: (c.founded_at || '').trim(),
            components: (c.components || '').trim(),
            supervisor: c.supervisor.trim(),
            members: cleanMembers,
            category_ids: Array.isArray(c.category_ids) ? c.category_ids : [],
            accent_color: /^#[0-9a-fA-F]{6}$/.test(c.accent_color || '') ? c.accent_color : '#1E40AF',
            emblem: c.emblem?.trim() || 'users',
            cover_url: normalizeImageUrl(c.cover_url || ''),
            enabled: c.enabled !== false,
          };
        })
        .filter((c) => c.name);

      const cleanedBadges: StudentBadgeRule[] = badgeRulesList
        .map((b, idx) => ({
          id: b.id?.trim() || `badge-${idx + 1}`,
          label: b.label.trim(),
          description: (b.description || '').trim(),
          icon: b.icon?.trim() || 'award',
          accent_color: /^#[0-9a-fA-F]{6}$/.test(b.accent_color || '') ? b.accent_color : '#1E40AF',
          metric_key: b.metric_key || 'total_works',
          threshold: Math.max(1, Math.floor(Number(b.threshold) || 1)),
          enabled: b.enabled !== false,
        }))
        .filter((b) => b.label);

      const cleanedCompetitions = competitionsList
        .map((comp, idx) => ({
          id: comp.id?.trim() || `comp-${idx + 1}`,
          title: comp.title.trim(),
          description: comp.description.trim(),
          badge_label: comp.badge_label.trim() || 'مسابقة تفاعلية',
          start_date_iso: (comp.start_date_iso || '').trim(),
          end_date_iso: comp.end_date_iso.trim(),
          status: comp.status || 'active',
          work_ids: Array.isArray(comp.work_ids) ? comp.work_ids : [],
          card_bg: (comp.card_bg || '').trim(),
          card_style: comp.card_style || 'inherit',
          show_countdown: comp.show_countdown !== false,
          enabled: comp.enabled !== false,
        }))
        .filter((comp) => comp.title);

      const normalizedForm: PlatformSettings = {
        ...merged,
        hero_cover_url: normalizeImageUrl(merged.hero_cover_url),
        logo_url: normalizeImageUrl(merged.logo_url),
        radio_logo_url: normalizeImageUrl(merged.radio_logo_url),
        radio_on_air_image_url: normalizeImageUrl(merged.radio_on_air_image_url || ''),
        whatsapp_preview_fallback_image: normalizeImageUrl(
          merged.whatsapp_preview_fallback_image || ''
        ),
        cert_logo_url: normalizeImageUrl(merged.cert_logo_url || ''),
        cert_stamp_url: normalizeImageUrl(merged.cert_stamp_url || ''),
        cert_signature_url: normalizeImageUrl(merged.cert_signature_url || ''),
        bg_site: normalizeBackgroundValue(merged.bg_site),
        bg_home: normalizeBackgroundValue(merged.bg_home),
        bg_pages: normalizeBackgroundValue(merged.bg_pages),
        bg_cards: normalizeBackgroundValue(merged.bg_cards),
        bg_work_detail: normalizeBackgroundValue(merged.bg_work_detail),
        bg_header: normalizeBackgroundValue(merged.bg_header || ''),
        bg_footer: normalizeBackgroundValue(merged.bg_footer || ''),
        about_faq_json: JSON.stringify(cleanedFaq),
        hidden_nav_keys_json: JSON.stringify(hiddenNavKeys),
        custom_nav_items_json: JSON.stringify(customNavItems),
        hero_extra_covers_json: JSON.stringify(cleanedHeroExtras),
        hero_extra_buttons_json: JSON.stringify(heroExtraButtons),
        ui_sound_preset: merged.ui_sound_preset || 'classic',
        social_links_json: JSON.stringify(cleanedSocialLinks),
        radio_category_ids_json: JSON.stringify(radioCategoryIds),
        events_calendar_json: JSON.stringify(cleanedEvents),
        radio_schedule_json: JSON.stringify(cleanedSchedule),
        series_items_json: JSON.stringify(cleanedSeries),
        clubs_list_json: JSON.stringify(cleanedClubs),
        student_badges_config_json: JSON.stringify(cleanedBadges),
        competitions_json: JSON.stringify(cleanedCompetitions),
      };

      const res = await apiFetch<{ settings: PlatformSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(normalizedForm),
      });
      setForm(res.settings);
      setFaqItems(parseFaqJson(res.settings.about_faq_json));
      setCustomNavItems(parseCustomNavItems(res.settings.custom_nav_items_json));
      setHiddenNavKeys(parseHiddenNavKeys(res.settings.hidden_nav_keys_json));
      setHeroExtraCovers(parseHeroExtraCoversJson(res.settings.hero_extra_covers_json));
      setHeroExtraButtons(parseHeroExtraButtonsJson(res.settings.hero_extra_buttons_json));
      setSocialLinks(parseSocialLinksJson(res.settings.social_links_json));
      setRadioCategoryIds(parseRadioCategoryIdsJson(res.settings.radio_category_ids_json));
      setEventsList(parseEventsCalendarJson(res.settings.events_calendar_json));
      setScheduleList(parseRadioScheduleJson(res.settings.radio_schedule_json));
      setSeriesList(parseSeriesItemsJson(res.settings.series_items_json));
      setClubsList(parseClubsListJson(res.settings.clubs_list_json));
      setBadgeRulesList(parseStudentBadgesJson(res.settings.student_badges_config_json));
      setCompetitionsList(parseCompetitionsJson(res.settings.competitions_json));
      setUiSoundPreset(res.settings.ui_sound_preset);
      await refreshPublicBootstrap();
      setFeedback({
        type: 'success',
        text: successMsg || 'تم حفظ جميع إعدادات المنصة وتحديث الواجهة بنجاح.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApplyThemePreset = async (preset: SiteThemePreset) => {
    setForm((prev) => ({ ...prev, ...preset.values }));
    await persistSettings(
      preset.values,
      `تم تطبيق ثيم «${preset.name}» وحفظه في واجهة المنصة بنجاح.`
    );
  };

  const handleCopyBgLink = async (id: string, value: string) => {
    const clean = (value || '').trim();
    if (!clean) return;
    const fullValue =
      clean.startsWith('/') && typeof window !== 'undefined'
        ? `${window.location.origin}${clean}`
        : clean;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(fullValue);
      } else {
        const ta = document.createElement('textarea');
        ta.value = fullValue;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedBgId(id);
      setTimeout(() => setCopiedBgId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedBgId(null);
    }
  };

  const handleApplyBackgroundTarget = (
    field: BackgroundFieldKey | 'cards_and_pages',
    value: string,
    label: string
  ) => {
    const normalized = normalizeBackgroundValue(value);
    if (field === 'cards_and_pages') {
      setForm((prev) => ({ ...prev, bg_cards: normalized, bg_pages: normalized }));
    } else {
      setForm((prev) => ({ ...prev, [field]: normalized }));
    }
    setFeedback({
      type: 'success',
      text: `تم اختيار «${label}» في خانة الخلفية. اضغط «حفظ جميع الإعدادات» بالأسفل لتطبيقه نهائياً للزوار.`,
    });
  };

  const toggleBuiltinNavVisible = (key: string) => {
    setHiddenNavKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddCustomNavItem = () => {
    const label = newNavLabel.trim();
    const target = newNavTarget.trim();
    if (!label || !target) {
      setFeedback({ type: 'error', text: 'يرجى إدخال اسم الزر والوجهة قبل إضافته.' });
      return;
    }
    if (newNavType === 'url' && !isSafeUrl(target)) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رابط يبدأ بـ https:// أو http://.' });
      return;
    }

    const nextItem: CustomNavItem = {
      id: `custom-${Date.now()}`,
      label,
      target_type: newNavType,
      target_value: target,
      enabled: true,
    };
    setCustomNavItems((prev) => [...prev, nextItem]);
    setNewNavLabel('');
    if (newNavType === 'url') setNewNavTarget('');
    setFeedback({
      type: 'success',
      text: `تمت إضافة الزر «${label}» إلى القائمة. اضغط «حفظ جميع الإعدادات» لاعتماده في المنصة.`,
    });
  };

  const moveCustomNavItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= customNavItems.length) return;
    setCustomNavItems((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleAddHeroExtraButton = () => {
    const label = newHeroBtnLabel.trim();
    const target = newHeroBtnTarget.trim();
    if (!label || !target) {
      setFeedback({ type: 'error', text: 'يرجى إدخال اسم الزر والوجهة قبل إضافته.' });
      return;
    }
    if (newHeroBtnType === 'url' && !isSafeUrl(target)) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رابط خارجي صالح يبدأ بـ https:// أو http://.' });
      return;
    }
    if (newHeroBtnType === 'route' && !target.startsWith('/')) {
      setFeedback({ type: 'error', text: 'المسار الداخلي يجب أن يبدأ بـ /.' });
      return;
    }

    const nextBtn: CustomNavItem = {
      id: `hero-btn-${Date.now()}`,
      label,
      target_type: newHeroBtnType,
      target_value: target,
      enabled: true,
    };
    setHeroExtraButtons((prev) => [...prev, nextBtn]);
    setNewHeroBtnLabel('');
    if (newHeroBtnType === 'url') setNewHeroBtnTarget('');
    setFeedback({
      type: 'success',
      text: `تمت إضافة الزر «${label}» لأزرار الواجهة الرئيسية. اضغط «حفظ جميع الإعدادات» لاعتماده.`,
    });
  };

  const moveHeroExtraButton = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= heroExtraButtons.length) return;
    setHeroExtraButtons((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleAddHeroExtraCover = (rawUrl?: string) => {
    const candidate = normalizeImageUrl((rawUrl ?? newHeroExtraUrl).trim());
    if (!candidate || !isSafeUrl(candidate)) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رابط صورة صالح يبدأ بـ https:// أو http://.' });
      return;
    }
    if (candidate === normalizeImageUrl(form.hero_cover_url) || heroExtraCovers.includes(candidate)) {
      setFeedback({ type: 'error', text: 'هذه الصورة مضافة مسبقاً ضمن صور الواجهة الرئيسية.' });
      return;
    }
    setHeroExtraCovers((prev) => [...prev, candidate]);
    if (!rawUrl) setNewHeroExtraUrl('');
    setFeedback({
      type: 'success',
      text: 'تمت إضافة الصورة للعرض المتحرك في الرئيسية. اضغط «حفظ جميع الإعدادات» لتطبيق التغيير.',
    });
  };

  const moveHeroExtraCover = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= heroExtraCovers.length) return;
    setHeroExtraCovers((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleAddSocialLink = () => {
    const label = newSocialLabel.trim();
    const url = newSocialUrl.trim();
    if (!label) {
      setFeedback({ type: 'error', text: 'يرجى كتابة اسم القناة أو الموقع قبل الإضافة.' });
      return;
    }
    if (!isSafeSocialUrl(url)) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رابط صالح يبدأ بـ https:// أو http://.' });
      return;
    }
    setSocialLinks((prev) => [
      ...prev,
      {
        id: `social-${Date.now()}`,
        label,
        url,
        icon: newSocialIcon,
        enabled: true,
      },
    ]);
    setNewSocialLabel('');
    setNewSocialUrl('');
    setFeedback({
      type: 'success',
      text: `تمت إضافة رابط «${label}» لأزرار التواصل الاجتماعي. اضغط «حفظ جميع الإعدادات» لتثبيته في التذييل.`,
    });
  };

  const moveSocialLink = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= socialLinks.length) return;
    setSocialLinks((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handlePasswordChange = async () => {
    setPassFeedback(null);
    if (!currentPassword) {
      setPassFeedback({ type: 'error', text: 'يرجى إدخال كلمة المرور الحالية.' });
      return;
    }
    try {
      const res = await apiFetch<{
        ok: boolean;
        username: string;
        displayName?: string;
        permissions?: AdminPermission[];
        isPrimary?: boolean;
      }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim(),
          newPassword,
        }),
      });
      if (token && res.username) {
        setSession(token, res.username, auth.envManaged, {
          displayName: res.displayName ?? auth.displayName,
          permissions: res.permissions ?? auth.permissions,
          isPrimary: res.isPrimary ?? auth.isPrimary,
        });
      }
      setCurrentPassword('');
      setNewUsername('');
      setNewPassword('');
      setPassFeedback({ type: 'success', text: 'تم تحديث بيانات الدخول بنجاح.' });
      loadUsers();
    } catch (err) {
      setPassFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تحديث كلمة المرور.',
      });
    }
  };

  const handleCreateUser = async () => {
    setUserFeedback(null);
    if (createUserUsername.trim().length < 3) {
      setUserFeedback({ type: 'error', text: 'اسم المستخدم يجب أن يتكون من 3 أحرف على الأقل.' });
      return;
    }
    if (createUserPassword.length < 6) {
      setUserFeedback({ type: 'error', text: 'كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.' });
      return;
    }
    setCreatingUser(true);
    try {
      const res = await apiFetch<{ users: AdminUserSummary[] }>('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          username: createUserUsername.trim(),
          display_name: createUserDisplay.trim() || createUserUsername.trim(),
          password: createUserPassword,
          permissions: createUserPerms,
          is_active: createUserActive,
        }),
      });
      setUsers(res.users);
      setCreateUserUsername('');
      setCreateUserDisplay('');
      setCreateUserPassword('');
      setCreateUserPerms(['manage_works']);
      setCreateUserActive(true);
      setUserFeedback({ type: 'success', text: 'تمت إضافة حساب المستخدم وصلاحياته بنجاح.' });
    } catch (err) {
      setUserFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر إنشاء المستخدم.',
      });
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdateUser = async (userId: number) => {
    setUserFeedback(null);
    setSavingUserId(userId);
    try {
      const res = await apiFetch<{ users: AdminUserSummary[] }>(`/api/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({
          display_name: editUserDisplay.trim(),
          permissions: editUserPerms,
          is_active: editUserActive,
          password: editUserPassword || undefined,
        }),
      });
      setUsers(res.users);
      setEditingUserId(null);
      setEditUserPassword('');
      setUserFeedback({ type: 'success', text: 'تم تحديث بيانات وصلاحيات المستخدم بنجاح.' });
    } catch (err) {
      setUserFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تعديل بيانات المستخدم.',
      });
    } finally {
      setSavingUserId(null);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    setUserFeedback(null);
    setSavingUserId(userId);
    try {
      const res = await apiFetch<{ users: AdminUserSummary[] }>(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });
      setUsers(res.users);
      setUserFeedback({ type: 'success', text: 'تم حذف حساب المستخدم.' });
    } catch (err) {
      setUserFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حذف المستخدم.',
      });
    } finally {
      setSavingUserId(null);
    }
  };

  const toggleFlag = (key: keyof PlatformSettings) => {
    setForm((prev) => ({
      ...prev,
      [key]: isSettingEnabled(prev[key]) ? '0' : '1',
    }));
  };

  const togglePermissionInList = (
    list: AdminPermission[],
    setter: React.Dispatch<React.SetStateAction<AdminPermission[]>>,
    perm: AdminPermission
  ) => {
    setter(list.includes(perm) ? list.filter((p) => p !== perm) : [...list, perm]);
  };

  const toggleRadioCategoryId = (catId: number) => {
    setRadioCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleCopyRadioLink = async (key: string, pathOrUrl: string) => {
    try {
      const full =
        pathOrUrl.startsWith('/') && typeof window !== 'undefined'
          ? `${window.location.origin}${pathOrUrl}`
          : pathOrUrl;
      await navigator.clipboard.writeText(full);
      setCopiedRadioKey(key);
      setTimeout(() => setCopiedRadioKey((p) => (p === key ? null : p)), 2000);
    } catch {
      setCopiedRadioKey(null);
    }
  };

  const handleUpdateRadioRequestStatus = async (
    requestId: number,
    status: 'approved' | 'rejected' | 'pending'
  ) => {
    setRadioRequestActionId(requestId);
    try {
      const res = await apiFetch<{ item: RadioRequestItem }>(
        `/api/admin/radio-requests/${requestId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      setRadioRequestsList((prev) =>
        prev.map((r) => (r.id === requestId ? res.item : r))
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة الرسالة.',
      });
    } finally {
      setRadioRequestActionId(null);
    }
  };

  const handleDeleteRadioRequest = async (requestId: number) => {
    setRadioRequestActionId(requestId);
    try {
      await apiFetch(`/api/admin/radio-requests/${requestId}`, { method: 'DELETE' });
      setRadioRequestsList((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حذف الرسالة.',
      });
    } finally {
      setRadioRequestActionId(null);
    }
  };

  const handleUpdateCommentStatus = async (
    commentId: number,
    status: 'approved' | 'rejected' | 'pending'
  ) => {
    setCommentActionId(commentId);
    try {
      const res = await apiFetch<{ item: WorkCommentItem }>(
        `/api/admin/comments/${commentId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      setCommentsList((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, ...res.item } : c))
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة التعليق.',
      });
    } finally {
      setCommentActionId(null);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    setCommentActionId(commentId);
    try {
      await apiFetch(`/api/admin/comments/${commentId}`, { method: 'DELETE' });
      setCommentsList((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حذف التعليق.',
      });
    } finally {
      setCommentActionId(null);
    }
  };

  const handleExportBackup = async () => {
    setBackupFeedback(null);
    setBackupBusy(true);
    try {
      const bundle = await apiFetch<Record<string, unknown>>('/api/admin/backup/export');
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hassan-platform-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupFeedback({
        type: 'success',
        text: 'تم تنزيل ملف النسخة الاحتياطية الكاملة بنجاح.',
      });
    } catch (err) {
      setBackupFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تصدير النسخة الاحتياطية.',
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!backupImportFile) {
      setBackupFeedback({ type: 'error', text: 'يرجى اختيار ملف النسخة الاحتياطية (.json) أولاً.' });
      return;
    }
    setBackupFeedback(null);
    setBackupBusy(true);
    try {
      const text = await backupImportFile.text();
      const parsed = JSON.parse(text) as unknown;
      const res = await apiFetch<{
        ok: boolean;
        restored: { settings: number; categories: number; works: number; radio_requests: number };
      }>('/api/admin/backup/restore', {
        method: 'POST',
        body: JSON.stringify({ bundle: parsed }),
      });
      setBackupImportFile(null);
      loadSettings();
      loadRadioRequests();
      loadComments();
      await refreshPublicBootstrap();
      setBackupFeedback({
        type: 'success',
        text: `تم استرجاع النسخة الاحتياطية بنجاح (${res.restored.works} إنتاج، ${res.restored.categories} تصنيف، ${res.restored.settings} إعداد).`,
      });
    } catch (err) {
      setBackupFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر قراءة أو استرجاع ملف النسخة الاحتياطية.',
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const allTabs: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'identity', label: 'الهوية والخلفيات والثيمات', icon: Palette, visible: canManageSettings },
    { id: 'sections', label: 'القائمة والأقسام وإعدادات أخرى', icon: LayoutTemplate, visible: canManageSettings },
    { id: 'community', label: 'التعليقات والإهداءات والأوسمة والروابط', icon: MessageSquareHeart, visible: canManageSettings },
    { id: 'clubs', label: 'ملفات الأندية المدرسية', icon: Users, visible: canManageSettings },
    { id: 'competitions', label: 'المسابقات والشواهد', icon: Trophy, visible: canManageSettings },
    { id: 'radio', label: 'لوحة تحكم الراديو المباشر', icon: Radio, visible: canManageSettings },
    { id: 'about', label: 'حول المنصة والإشراف والأسئلة', icon: Info, visible: canManageSettings },
    {
      id: 'security',
      label: canManageUsers ? 'بيانات الدخول والمستخدمين' : 'بيانات دخول الحساب',
      icon: KeyRound,
      visible: true,
    },
  ];
  const tabs = allTabs.filter((t) => t.visible);

  return (
    <AdminLayout title="إعدادات المنصة الكاملة">
      <div className="space-y-6 max-w-5xl">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            إعدادات المنصة والهوية البصرية الشاملة
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            تحكم متكامل في الثيمات، الخلفيات، القوائم والأزرار المخصصة، الأصوات التفاعلية، محتوى «حول المنصة»، وإدارة المستخدمين ومهامهم.
          </p>
        </div>

        {/* Settings Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-xl border text-sm flex items-center gap-2.5 ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <XCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {loading ? (
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ) : activeTab !== 'security' && canManageSettings ? (
          <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
            {/* TAB 1: Identity, Theme Bank, Background System & Bank, Colors, Footer */}
            {activeTab === 'identity' && (
              <div className="space-y-6">
                {/* Site Theme Bank */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Palette className="w-5 h-5 text-[#1E40AF]" />
                        <span>بنك الثيمات العام للموقع (Theme Bank)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        اختر ثيماً متناسقاً (أكاديمي، تعليمي، أو طفولي مبهج) لتطبيق الألوان والخلفيات والخطوط وحواف البطاقات تلقائياً.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {(
                        [
                          { id: 'all', label: `الكل (${THEME_BANK.length})` },
                          {
                            id: 'kids',
                            label: `طفولية مبهجة (${THEME_BANK.filter((t) => t.category === 'kids').length})`,
                          },
                          {
                            id: 'educational',
                            label: `تعليمية (${THEME_BANK.filter((t) => t.category === 'educational').length})`,
                          },
                          {
                            id: 'classic',
                            label: `كلاسيكية (${THEME_BANK.filter((t) => t.category === 'classic').length})`,
                          },
                        ] as const
                      ).map((tabItem) => (
                        <button
                          key={tabItem.id}
                          type="button"
                          onClick={() => setThemeCategoryFilter(tabItem.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            themeCategoryFilter === tabItem.id
                              ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {tabItem.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {THEME_BANK.filter(
                      (preset) =>
                        themeCategoryFilter === 'all' || preset.category === themeCategoryFilter
                    ).map((preset) => {
                      const isActive = form.active_theme_id === preset.id;
                      const catLabel =
                        preset.category === 'kids'
                          ? 'ثيم طفولي مبهج'
                          : preset.category === 'educational'
                            ? 'ثيم تعليمي'
                            : 'ثيم كلاسيكي';
                      const catTone =
                        preset.category === 'kids'
                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                          : preset.category === 'educational'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200';
                      return (
                        <div
                          key={preset.id}
                          className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                            isActive
                              ? 'border-[#1E40AF] bg-blue-50/40 ring-1 ring-[#1E40AF]/20'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1">
                                <span
                                  className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded border ${catTone}`}
                                >
                                  {catLabel}
                                </span>
                                <div className="font-display text-sm font-bold text-slate-900">
                                  {preset.name}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                {preset.swatch.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-4 h-4 rounded-full border border-slate-300"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {preset.description}
                            </p>
                          </div>

                          <ConfirmActionDropdown
                            variant="primary"
                            title="تأكيد تطبيق الثيم"
                            message={`هل تريد تطبيق ثيم «${preset.name}» وحفظ ألوانه وخلفياته على المنصة فوراً؟`}
                            confirmLabel="نعم، تطبيق الثيم"
                            busy={saving}
                            onConfirm={() => handleApplyThemePreset(preset)}
                            renderTrigger={({ onClick }) => (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={onClick}
                                className={`w-full py-2 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-[#1E40AF] text-white'
                                    : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                                }`}
                              >
                                {isActive ? 'الثيم المفعّل حالياً' : 'تطبيق هذا الثيم'}
                              </button>
                            )}
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Granular Backgrounds Control + Integrated Pattern / Color / URL Studio */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-[#1E40AF]" />
                      <span>أنظمة التحكم في الخلفيات والألوان والزخارف</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      تعديل مستقل لخلفية الموقع العام، الصفحة الرئيسية، الصفحات، البطاقات، صفحات المواضيع، الترويسة والتذييل — مع إمكانية نسخ ولصق رابط خلفية صورة، وتطبيق أنظمة ألوان وتدرجات وزخارف مغربية وتعليمية.
                    </p>
                  </div>

                  {/* Individual Target Slots with Copy & Quick Color */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {BACKGROUND_FIELDS.map((field) => {
                      const currentVal = form[field.key] || '';
                      const previewCss = resolveBackgroundStyle(currentVal, {
                        isCard: field.key === 'bg_cards' || field.key === 'bg_header' || field.key === 'bg_footer',
                      });
                      const isHexColor = /^#[0-9a-fA-F]{6}$/.test(currentVal.trim());
                      const isSlotCopied = copiedBgId === `slot-${field.key}`;
                      return (
                        <div
                          key={field.key}
                          className={`p-4 rounded-xl border space-y-2.5 transition-colors ${
                            bgStudioTarget === field.key
                              ? 'border-blue-400 bg-blue-50/35'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-bold text-slate-800">{field.label}</label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setBgStudioTarget(field.key)}
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                                  bgStudioTarget === field.key
                                    ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                                    : 'bg-white text-[#1E40AF] border-blue-200 hover:bg-blue-50'
                                }`}
                              >
                                تخصيص بالاستوديو
                              </button>
                              {currentVal && (
                                <button
                                  type="button"
                                  onClick={() => setForm((f) => ({ ...f, [field.key]: '' }))}
                                  className="text-[11px] text-rose-700 hover:underline cursor-pointer"
                                >
                                  إعادة للافتراضي
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500">{field.hint}</p>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-11 h-10 rounded-lg border border-slate-300 bg-white shrink-0"
                              style={previewCss}
                            />
                            <input
                              type="color"
                              value={isHexColor ? currentVal.trim() : '#F8FAFC'}
                              onChange={(e) =>
                                setForm((f) => ({ ...f, [field.key]: e.target.value.toUpperCase() }))
                              }
                              title="اختيار لون سريع"
                              className="w-9 h-10 p-0.5 rounded-lg border border-slate-300 bg-white cursor-pointer shrink-0"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={currentVal}
                              onChange={(e) =>
                                setForm((f) => ({ ...f, [field.key]: e.target.value }))
                              }
                              placeholder="#F8FAFC أو pattern:... أو رابط صورة..."
                              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                            />
                            {currentVal && (
                              <button
                                type="button"
                                onClick={() => handleCopyBgLink(`slot-${field.key}`, currentVal)}
                                title="نسخ رابط أو قيمة هذه الخلفية"
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                              >
                                {isSlotCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="text-emerald-700">تم</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Integrated Studio: External URL / Color Schemes & Gradients / Patterns */}
                  <div className="rounded-2xl border border-blue-200 bg-gradient-to-b from-blue-50/40 to-white p-4 sm:p-5 space-y-5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#1E40AF]" />
                          <span>استوديو الخلفيات: رابط صورة، أنظمة ألوان، وزخارف للبطاقات والصفحات</span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          اختر المنطقة المستهدفة ثم صمّم أو انسخ رابط الخلفية أو نظام الألوان أو الزخرفة وطبّقها بنقرة واحدة.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-600 ml-1">الوجهة:</span>
                        <select
                          value={bgStudioTarget}
                          onChange={(e) =>
                            setBgStudioTarget(e.target.value as BackgroundFieldKey | 'cards_and_pages')
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                        >
                          <option value="bg_cards">البطاقات فقط</option>
                          <option value="bg_pages">الصفحات والأقسام فقط</option>
                          <option value="cards_and_pages">البطاقات والصفحات معاً</option>
                          <option value="bg_home">الصفحة الرئيسية</option>
                          <option value="bg_work_detail">صفحة عرض الموضوع</option>
                          <option value="bg_header">الترويسة والقائمة العلوية</option>
                          <option value="bg_footer">التذييل السفلي</option>
                          <option value="bg_site">الموقع العام بالكامل</option>
                        </select>
                      </div>
                    </div>

                    {/* Studio Sub-tabs */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setBgStudioTab('patterns')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          bgStudioTab === 'patterns'
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>الزخارف والنقوش الفنية</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgStudioTab('colors')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          bgStudioTab === 'colors'
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>أنظمة الألوان والتدرجات</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgStudioTab('url')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          bgStudioTab === 'url'
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>نسخ / لصق رابط خلفية (صورة أو Google Drive)</span>
                      </button>
                    </div>

                    {/* Studio Tab 1: Decorative Patterns */}
                    {bgStudioTab === 'patterns' && (() => {
                      const activePatternToken = buildPatternBackgroundToken(
                        patternSelectedId,
                        patternBgHex,
                        patternAccentHex
                      );
                      const activePatternPreset =
                        PATTERN_BANK.find((p) => p.id === patternSelectedId) || PATTERN_BANK[0];
                      const patternPagePreview = resolveBackgroundStyle(activePatternToken);
                      const patternCardPreview = resolveBackgroundStyle(activePatternToken, { isCard: true });

                      return (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {PATTERN_BANK.map((pat) => {
                              const sampleToken = buildPatternBackgroundToken(
                                pat.id,
                                pat.defaultBg,
                                pat.defaultAccent
                              );
                              const sampleStyle = resolveBackgroundStyle(sampleToken);
                              const selected = patternSelectedId === pat.id;
                              return (
                                <button
                                  key={pat.id}
                                  type="button"
                                  onClick={() => {
                                    setPatternSelectedId(pat.id);
                                    setPatternBgHex(pat.defaultBg);
                                    setPatternAccentHex(pat.defaultAccent);
                                  }}
                                  className={`text-right rounded-xl border p-2.5 transition-all cursor-pointer ${
                                    selected
                                      ? 'border-[#1E40AF] ring-2 ring-[#1E40AF]/20 bg-blue-50/40'
                                      : 'border-slate-200 bg-white hover:border-slate-300'
                                  }`}
                                >
                                  <div
                                    className="h-16 w-full rounded-lg border border-slate-200 mb-2"
                                    style={sampleStyle}
                                  />
                                  <div className="text-xs font-bold text-slate-900 truncate">
                                    {pat.name}
                                  </div>
                                  <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                    {pat.description}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Pattern Color Customizer + Live Card/Page Preview */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch bg-white border border-slate-200 rounded-xl p-4">
                            <div className="lg:col-span-7 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                  <label className="block text-xs font-semibold text-slate-700">
                                    لون أرضية الخلفية
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="color"
                                      value={patternBgHex}
                                      onChange={(e) => setPatternBgHex(e.target.value.toUpperCase())}
                                      className="w-10 h-9 p-0.5 rounded-lg border border-slate-300 cursor-pointer"
                                    />
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={patternBgHex}
                                      onChange={(e) => setPatternBgHex(e.target.value)}
                                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-left"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-1.5">
                                  <label className="block text-xs font-semibold text-slate-700">
                                    لون الزخرفة والنقش
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="color"
                                      value={patternAccentHex}
                                      onChange={(e) => setPatternAccentHex(e.target.value.toUpperCase())}
                                      className="w-10 h-9 p-0.5 rounded-lg border border-slate-300 cursor-pointer"
                                    />
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={patternAccentHex}
                                      onChange={(e) => setPatternAccentHex(e.target.value)}
                                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-left"
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  readOnly
                                  dir="ltr"
                                  value={activePatternToken}
                                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-600 text-left"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleCopyBgLink('studio-pattern-code', activePatternToken)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  {copiedBgId === 'studio-pattern-code' ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      <span className="text-emerald-700">تم نسخ الكود</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>نسخ كود الزخرفة</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyBackgroundTarget(
                                      bgStudioTarget,
                                      activePatternToken,
                                      `زخرفة: ${activePatternPreset.name}`
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-bold hover:bg-[#1E3A8A] cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>تطبيق على الوجهة المحددة</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyBackgroundTarget(
                                      'cards_and_pages',
                                      activePatternToken,
                                      `زخرفة للبطاقات والصفحات: ${activePatternPreset.name}`
                                    )
                                  }
                                  className="px-2.5 py-2 rounded-lg bg-blue-50 text-[#1E40AF] border border-blue-200 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                                >
                                  تطبيق على البطاقات والصفحات
                                </button>
                                {BACKGROUND_FIELDS.map((target) => (
                                  <button
                                    key={target.key}
                                    type="button"
                                    onClick={() =>
                                      handleApplyBackgroundTarget(
                                        target.key,
                                        activePatternToken,
                                        `زخرفة: ${activePatternPreset.name}`
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] text-slate-700 cursor-pointer"
                                  >
                                    {target.shortLabel}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="lg:col-span-5 rounded-xl border border-slate-200 p-4 flex flex-col justify-center gap-2.5" style={patternPagePreview}>
                              <span className="text-[11px] font-bold text-slate-700">معاينة الصفحة والبطاقة:</span>
                              <div
                                style={patternCardPreview}
                                className="rounded-xl border border-slate-300/80 p-3 shadow-xs space-y-1"
                              >
                                <div className="text-xs font-bold text-slate-900">
                                  بطاقة مثال — {activePatternPreset.name}
                                </div>
                                <p className="text-[11px] text-slate-600">
                                  هكذا تبدو البطاقة والنصوص فوق هذه الزخرفة التربوية.
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Studio Tab 2: Color Schemes & Gradients */}
                    {bgStudioTab === 'colors' && (() => {
                      const customGradient = `linear-gradient(${gradAngle}, ${gradStartHex} 0%, ${gradEndHex} 100%)`;
                      return (
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {COLOR_SCHEME_BANK.map((scheme) => {
                              const isCopied = copiedBgId === `scheme-${scheme.id}`;
                              return (
                                <div
                                  key={scheme.id}
                                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className="w-12 h-10 rounded-lg border border-slate-300 shrink-0"
                                      style={resolveBackgroundStyle(scheme.value)}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-bold text-slate-900 truncate">
                                        {scheme.name}
                                      </div>
                                      <div className="text-[10px] font-mono text-slate-500 truncate" dir="ltr">
                                        {scheme.value}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyBgLink(`scheme-${scheme.id}`, scheme.value)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer"
                                    >
                                      {isCopied ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span className="text-emerald-700">تم النسخ</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          <span>نسخ القيمة</span>
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleApplyBackgroundTarget(bgStudioTarget, scheme.value, scheme.name)
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-[#1E40AF] text-white text-[11px] font-semibold hover:bg-[#1E3A8A] cursor-pointer"
                                    >
                                      تطبيق على الوجهة
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Custom 2-color Gradient Builder */}
                          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                            <div className="text-xs font-bold text-slate-800">
                              منشئ تدرج لوني مخصص (Custom Gradient)
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-600 shrink-0">اللون 1:</span>
                                <input
                                  type="color"
                                  value={gradStartHex}
                                  onChange={(e) => setGradStartHex(e.target.value.toUpperCase())}
                                  className="w-9 h-9 p-0.5 rounded border border-slate-300 cursor-pointer"
                                />
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={gradStartHex}
                                  onChange={(e) => setGradStartHex(e.target.value)}
                                  className="flex-1 px-2 py-1.5 rounded border border-slate-300 text-xs font-mono text-left"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-600 shrink-0">اللون 2:</span>
                                <input
                                  type="color"
                                  value={gradEndHex}
                                  onChange={(e) => setGradEndHex(e.target.value.toUpperCase())}
                                  className="w-9 h-9 p-0.5 rounded border border-slate-300 cursor-pointer"
                                />
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={gradEndHex}
                                  onChange={(e) => setGradEndHex(e.target.value)}
                                  className="flex-1 px-2 py-1.5 rounded border border-slate-300 text-xs font-mono text-left"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-600 shrink-0">الاتجاه:</span>
                                <select
                                  value={gradAngle}
                                  onChange={(e) =>
                                    setGradAngle(e.target.value as '135deg' | '180deg' | '90deg')
                                  }
                                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                                >
                                  <option value="135deg">قطري مائل (135°)</option>
                                  <option value="180deg">عمودي (أعلى إلى أسفل)</option>
                                  <option value="90deg">أفقي (يمين إلى يسار)</option>
                                </select>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                              <div
                                className="w-16 h-9 rounded-lg border border-slate-300 shrink-0"
                                style={{ backgroundImage: customGradient }}
                              />
                              <input
                                type="text"
                                readOnly
                                dir="ltr"
                                value={customGradient}
                                className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-600 text-left"
                              />
                              <button
                                type="button"
                                onClick={() => handleCopyBgLink('studio-custom-grad', customGradient)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                {copiedBgId === 'studio-custom-grad' ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="text-emerald-700">تم النسخ</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>نسخ التدرج</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleApplyBackgroundTarget(
                                    bgStudioTarget,
                                    customGradient,
                                    'تدرج لوني مخصص'
                                  )
                                }
                                className="px-3.5 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-bold hover:bg-[#1E3A8A] cursor-pointer"
                              >
                                تطبيق التدرج
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Studio Tab 3: Custom Image URL Copy / Paste & Apply */}
                    {bgStudioTab === 'url' && (() => {
                      const trimmedBgUrl = customBgUrlInput.trim();
                      const normalizedBgUrl = trimmedBgUrl ? normalizeBackgroundValue(trimmedBgUrl) : '';
                      const isValidBgUrl = Boolean(normalizedBgUrl && isSafeUrl(normalizedBgUrl));
                      const urlPreviewStyle = isValidBgUrl
                        ? resolveBackgroundStyle(normalizedBgUrl, {
                            isCard: bgStudioTarget === 'bg_cards',
                          })
                        : undefined;

                      return (
                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                            <div className="lg:col-span-8 space-y-2.5">
                              <label className="block text-xs font-bold text-slate-800">
                                أدخل أو الصق رابط صورة الخلفية (Google Drive أو رابط مباشر .jpg / .png / .webp)
                              </label>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="url"
                                  dir="ltr"
                                  value={customBgUrlInput}
                                  onChange={(e) => setCustomBgUrlInput(e.target.value)}
                                  placeholder="https://drive.google.com/file/d/... أو https://example.com/bg.jpg"
                                  className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                                />
                                {trimmedBgUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyBgLink('studio-custom-url', normalizedBgUrl || trimmedBgUrl)
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    {copiedBgId === 'studio-custom-url' ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                        <span className="text-emerald-700">تم النسخ</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>نسخ الرابط</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <button
                                  type="button"
                                  disabled={!isValidBgUrl}
                                  onClick={() =>
                                    handleApplyBackgroundTarget(
                                      bgStudioTarget,
                                      normalizedBgUrl,
                                      'رابط صورة مخصص'
                                    )
                                  }
                                  className="px-3.5 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-bold hover:bg-[#1E3A8A] disabled:opacity-40 cursor-pointer"
                                >
                                  تطبيق على الوجهة المحددة
                                </button>
                                {BACKGROUND_FIELDS.map((target) => (
                                  <button
                                    key={target.key}
                                    type="button"
                                    disabled={!isValidBgUrl}
                                    onClick={() =>
                                      handleApplyBackgroundTarget(
                                        target.key,
                                        normalizedBgUrl,
                                        'رابط صورة مخصص'
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[11px] text-slate-700 cursor-pointer"
                                  >
                                    {target.shortLabel}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="lg:col-span-4">
                              <div
                                style={urlPreviewStyle}
                                className="h-28 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center p-3 text-center"
                              >
                                <span className="text-[11px] font-semibold text-slate-700 bg-white/80 px-2.5 py-1 rounded-md border border-slate-200/80">
                                  {isValidBgUrl ? 'معاينة فورية للخلفية' : 'ألصق رابط صورة صالحاً للمعاينة'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </section>

                {/* Background Bank with Copy Link */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      بنك الخلفيات (صور تربوية وتدرجات جاهزة مع نسخ الرابط)
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      انسخ رابط أي خلفية لاستخدامها في أي مكان أو طبقها مباشرة على الموقع أو البطاقات أو الصفحات.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {BACKGROUND_BANK.map((bg) => {
                      const previewCss = resolveBackgroundStyle(bg.value);
                      const isCopied = copiedBgId === bg.id;
                      return (
                        <div
                          key={bg.id}
                          className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                        >
                          <div
                            className="h-24 w-full border-b border-slate-200 bg-slate-100 relative"
                            style={!bg.previewImage ? previewCss : undefined}
                          >
                            {bg.previewImage && (
                              <img
                                src={bg.previewImage}
                                alt={bg.label}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="text-xs font-bold text-slate-800">{bg.label}</div>
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  readOnly
                                  dir="ltr"
                                  value={bg.value}
                                  className="flex-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] text-slate-600 text-left"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleCopyBgLink(bg.id, bg.value)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span className="text-emerald-700">تم النسخ</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>نسخ الرابط</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                              {BACKGROUND_FIELDS.map((target) => (
                                <button
                                  key={target.key}
                                  type="button"
                                  onClick={() =>
                                    handleApplyBackgroundTarget(target.key, bg.value, bg.label)
                                  }
                                  className="px-2 py-1 rounded bg-slate-100 hover:bg-[#1E40AF] hover:text-white text-[11px] text-slate-700 transition-colors cursor-pointer"
                                >
                                  {target.shortLabel}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Text & Visual Identity */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    الهوية البصرية ونصوص الواجهة والتذييل
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        اسم المؤسسة التعليمية
                      </label>
                      <input
                        type="text"
                        value={form.school_name}
                        onChange={(e) => setForm((f) => ({ ...f, school_name: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        الموسم الدراسي
                      </label>
                      <input
                        type="text"
                        value={form.academic_year}
                        onChange={(e) => setForm((f) => ({ ...f, academic_year: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        العنوان الرئيسي في الواجهة
                      </label>
                      <input
                        type="text"
                        value={form.platform_title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, platform_title: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        النص التعريفي الصغير أعلى العنوان
                      </label>
                      <input
                        type="text"
                        value={form.hero_badge_text}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, hero_badge_text: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      العبارة التعريفية بالمنصة
                    </label>
                    <textarea
                      rows={3}
                      value={form.platform_tagline}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, platform_tagline: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="space-y-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        نص زر الدعوة الأول بالواجهة (يتجه إلى جميع الإنتاجات)
                      </label>
                      <input
                        type="text"
                        value={form.hero_primary_btn_text}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, hero_primary_btn_text: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>

                    {/* Customizable Secondary Hero CTA Button */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            زر الدعوة الثاني بالواجهة (بجانب «{form.hero_primary_btn_text || 'تصفح جميع الإنتاجات'}»)
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            يمكنك تغيير نصه أو استبدال وجهته بأي قسم أو تصنيف أو رابط خارجي، أو إخفاؤه.
                          </p>
                        </div>
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSettingEnabled(form.hero_secondary_btn_enabled)}
                            onChange={(e) =>
                              setForm((f) => ({
                                ...f,
                                hero_secondary_btn_enabled: e.target.checked ? '1' : '0',
                              }))
                            }
                            className="w-4 h-4 accent-[#1E40AF]"
                          />
                          <span>إظهار الزر</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            نص الزر الثاني
                          </label>
                          <input
                            type="text"
                            value={form.hero_secondary_btn_text}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, hero_secondary_btn_text: e.target.value }))
                            }
                            placeholder="المشاريع والابتكارات"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            وجهة الزر (قسم، تصنيف أو رابط مخصص)
                          </label>
                          <select
                            value={
                              !customSecondaryTargetMode &&
                              (INTERNAL_ROUTE_OPTIONS.some(
                                (r) => r.value === (form.hero_secondary_btn_target || '/projects')
                              ) ||
                                categories.some(
                                  (c) =>
                                    `/works?categoryId=${c.id}` ===
                                    (form.hero_secondary_btn_target || '/projects')
                                ))
                                ? form.hero_secondary_btn_target || '/projects'
                                : '__custom__'
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setCustomSecondaryTargetMode(true);
                              } else {
                                setCustomSecondaryTargetMode(false);
                                setForm((f) => ({ ...f, hero_secondary_btn_target: val }));
                              }
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          >
                            <optgroup label="صفحات وأقسام المنصة">
                              {INTERNAL_ROUTE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </optgroup>
                            {categories.length > 0 && (
                              <optgroup label="التصنيفات والمحاور">
                                {categories.map((c) => (
                                  <option key={c.id} value={`/works?categoryId=${c.id}`}>
                                    {c.parent_id ? `↳ ${c.name}` : c.name}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            <option value="__custom__">مسار أو رابط خارجي مخصص...</option>
                          </select>
                        </div>
                      </div>

                      {(customSecondaryTargetMode ||
                        (!INTERNAL_ROUTE_OPTIONS.some(
                          (r) => r.value === (form.hero_secondary_btn_target || '/projects')
                        ) &&
                          !categories.some(
                            (c) =>
                              `/works?categoryId=${c.id}` ===
                              (form.hero_secondary_btn_target || '/projects')
                          ))) && (
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            المسار الداخلي (/...) أو الرابط الخارجي (https://...)
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={form.hero_secondary_btn_target}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, hero_secondary_btn_target: e.target.value }))
                            }
                            placeholder="/projects أو https://..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-left"
                          />
                        </div>
                      )}
                    </div>

                    {/* Random Discovery Button Option */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-amber-50/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Shuffle className="w-4 h-4 text-[#1E40AF]" />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              زر «إنتاج عشوائي» بالواجهة الرئيسية
                            </div>
                            <p className="text-[11px] text-slate-500">
                              عند تفعيله يظهر زر قرب أزرار الرئيسية يفتح للزائر عملاً أو مشروعاً مختاراً عشوائياً.
                            </p>
                          </div>
                        </div>
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.hero_random_btn_enabled === '1'}
                            onChange={(e) =>
                              setForm((f) => ({
                                ...f,
                                hero_random_btn_enabled: e.target.checked ? '1' : '0',
                              }))
                            }
                            className="w-4 h-4 accent-[#1E40AF]"
                          />
                          <span>إظهار الزر العشوائي</span>
                        </label>
                      </div>

                      {form.hero_random_btn_enabled === '1' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            نص الزر العشوائي
                          </label>
                          <input
                            type="text"
                            value={form.hero_random_btn_text}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, hero_random_btn_text: e.target.value }))
                            }
                            placeholder="إنتاج عشوائي"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Extra Hero CTA Buttons Builder */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          أزرار إضافية أخرى بالواجهة الرئيسية (اختياري)
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          أضف أزراراً إضافية قرب «تصفح جميع الإنتاجات» لتوجيه الزوار مباشرة نحو أي ركن أو رابط.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={newHeroBtnLabel}
                          onChange={(e) => setNewHeroBtnLabel(e.target.value)}
                          placeholder="اسم الزر (مثال: إذاعة المدرسة)"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        />
                        <select
                          value={newHeroBtnType}
                          onChange={(e) => {
                            const nextType = e.target.value as 'category' | 'route' | 'url';
                            setNewHeroBtnType(nextType);
                            if (nextType === 'category') {
                              setNewHeroBtnTarget(categories[0] ? String(categories[0].id) : '');
                            } else if (nextType === 'route') {
                              setNewHeroBtnTarget('/innovations');
                            } else {
                              setNewHeroBtnTarget('');
                            }
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        >
                          <option value="route">صفحة داخلية بالمنصة</option>
                          <option value="category">تصنيف رئيسي أو فرعي</option>
                          <option value="url">رابط خارجي</option>
                        </select>
                        {newHeroBtnType === 'category' ? (
                          <select
                            value={newHeroBtnTarget}
                            onChange={(e) => setNewHeroBtnTarget(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.parent_id ? `↳ ${c.name}` : c.name}
                              </option>
                            ))}
                          </select>
                        ) : newHeroBtnType === 'route' ? (
                          <select
                            value={newHeroBtnTarget}
                            onChange={(e) => setNewHeroBtnTarget(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          >
                            {INTERNAL_ROUTE_OPTIONS.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            dir="ltr"
                            value={newHeroBtnTarget}
                            onChange={(e) => setNewHeroBtnTarget(e.target.value)}
                            placeholder="https://..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-left"
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleAddHeroExtraButton}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة زر للواجهة الرئيسية</span>
                      </button>

                      {heroExtraButtons.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {heroExtraButtons.map((btn, idx) => (
                            <div
                              key={btn.id}
                              className="p-2.5 rounded-lg border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={btn.enabled}
                                  onChange={() =>
                                    setHeroExtraButtons((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, enabled: !item.enabled } : item
                                      )
                                    )
                                  }
                                  className="w-4 h-4 accent-[#1E40AF] cursor-pointer"
                                />
                                <span className="text-xs font-semibold text-slate-900">
                                  {btn.label}
                                </span>
                                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                  {btn.target_type === 'category'
                                    ? categories.find((c) => String(c.id) === btn.target_value)
                                        ?.name || btn.target_value
                                    : btn.target_type === 'url'
                                      ? btn.target_value
                                      : INTERNAL_ROUTE_OPTIONS.find(
                                          (r) => r.value === btn.target_value
                                        )?.label || btn.target_value}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveHeroExtraButton(idx, -1)}
                                  className="p-1 rounded border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                                  aria-label="تحريك للأعلى"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === heroExtraButtons.length - 1}
                                  onClick={() => moveHeroExtraButton(idx, 1)}
                                  className="p-1 rounded border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                                  aria-label="تحريك للأسفل"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <ConfirmDeleteDropdown
                                  message={`هل تريد حذف زر «${btn.label}» من الواجهة؟`}
                                  onConfirm={() =>
                                    setHeroExtraButtons((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  renderTrigger={({ onClick }) => (
                                    <button
                                      type="button"
                                      onClick={onClick}
                                      className="p-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                      aria-label="حذف الزر"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Primary Theme Color */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <label className="block text-sm font-medium text-slate-700">
                      اللون الأساسي لهوية المنصة
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(form.primary_color)
                            ? form.primary_color
                            : '#1E40AF'
                        }
                        onChange={(e) => setForm((f) => ({ ...f, primary_color: e.target.value }))}
                        className="w-10 h-10 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
                      />
                      {COLOR_PRESETS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, primary_color: c.hex }))}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                            form.primary_color.toUpperCase() === c.hex
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-white/50"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hero Cover Image */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <label className="block text-sm font-medium text-slate-700">
                      رابط صورة الغلاف الرئيسية (يدعم روابط الصور المباشرة أو Google Drive)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={form.hero_cover_url}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          hero_cover_url: normalizeImageUrl(e.target.value),
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-left"
                    />
                    <div className="flex flex-wrap gap-2">
                      {HERO_PRESETS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, hero_cover_url: preset.url }))}
                          className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                            form.hero_cover_url === preset.url
                              ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    {isSafeUrl(normalizeImageUrl(form.hero_cover_url)) && (
                      <div className="rounded-xl overflow-hidden border border-slate-200 h-48 bg-slate-100">
                        <img
                          src={normalizeImageUrl(form.hero_cover_url)}
                          alt="معاينة الغلاف"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Multi-Image Hero Slideshow Manager */}
                    <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-xs sm:text-sm font-bold text-slate-900">
                            صور إضافية لواجهة العرض المتحرك في الصفحة الرئيسية ({heroExtraCovers.length})
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            أضف أكثر من صورة لتشتغل تلقائياً كعرض شرائح أنيق في الصورة الرئيسية للمنصة (مع أزرار تنقل ونقاط عرض).
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={newHeroExtraUrl}
                          onChange={(e) => setNewHeroExtraUrl(e.target.value)}
                          placeholder="https://... أو رابط صورة Google Drive"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-left"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddHeroExtraCover()}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة صورة للعرض</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-slate-500 ml-1">إضافة سريعة من الجاهزة:</span>
                        {HERO_PRESETS.map((preset) => (
                          <button
                            key={`extra-${preset.url}`}
                            type="button"
                            onClick={() => handleAddHeroExtraCover(preset.url)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-[11px] text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            + {preset.label}
                          </button>
                        ))}
                      </div>

                      {heroExtraCovers.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {heroExtraCovers.map((imgUrl, idx) => (
                            <div
                              key={`${imgUrl}-${idx}`}
                              className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center gap-3"
                            >
                              <img
                                src={imgUrl}
                                alt={`صورة رئيسية ${idx + 2}`}
                                referrerPolicy="no-referrer"
                                className="w-20 h-14 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="text-[11px] font-semibold text-slate-800">
                                  الصورة الإضافية #{idx + 1}
                                </div>
                                <div
                                  dir="ltr"
                                  className="text-[10px] text-slate-500 truncate text-left"
                                  title={imgUrl}
                                >
                                  {imgUrl}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveHeroExtraCover(idx, -1)}
                                  className="p-1.5 rounded border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                                  title="تقديم"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === heroExtraCovers.length - 1}
                                  onClick={() => moveHeroExtraCover(idx, 1)}
                                  className="p-1.5 rounded border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                                  title="تأخير"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <ConfirmDeleteDropdown
                                  message="هل تريد إزالة هذه الصورة من العرض المتحرك بالرئيسية؟"
                                  onConfirm={() =>
                                    setHeroExtraCovers((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  renderTrigger={({ onClick }) => (
                                    <button
                                      type="button"
                                      onClick={onClick}
                                      className="p-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                      title="حذف الصورة"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Logo & Footer Texts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        رابط شعار المؤسسة
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={form.logo_url}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, logo_url: normalizeImageUrl(e.target.value) }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-left"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        نص حقوق التذييل (Footer)
                      </label>
                      <input
                        type="text"
                        value={form.footer_note}
                        onChange={(e) => setForm((f) => ({ ...f, footer_note: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      نص فقرة التوثيق والنشر في التذييل
                    </label>
                    <textarea
                      rows={2}
                      value={form.footer_publish_note}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, footer_publish_note: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                {/* Complete Platform Typography & Colors Panel */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Type className="w-5 h-5 text-[#1E40AF]" />
                        <span>إعدادات خط المنصة الكامل والألوان (النوع، الحجم، الألوان، العناوين)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تحكم دقيق في نوع خط النصوص والعناوين، حجم القراءة العام، سماكة العناوين، وألوان النصوص والكتابات عبر كامل صفحات المنصة.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          font_family: 'ibm',
                          heading_font_family: 'inherit',
                          font_size_scale: 'normal',
                          heading_weight: '700',
                          heading_color: '',
                          text_color: '',
                          muted_text_color: '',
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>استعادة الخطوط والألوان الافتراضية</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        نوع خط النصوص الأساسي
                      </label>
                      <select
                        value={form.font_family}
                        onChange={(e) => setForm((f) => ({ ...f, font_family: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="ibm">IBM Plex Sans Arabic (الافتراضي)</option>
                        <option value="cairo">Cairo — خط القاهرة العصري</option>
                        <option value="tajawal">Tajawal — خط تجوّل الواضح</option>
                        <option value="almarai">Almarai — خط المراعي المدرسي</option>
                        <option value="kufi">Noto Kufi Arabic — خط كوفي أنيق</option>
                        <option value="changa">Changa — خط طفولي وحيوي</option>
                        <option value="amiri">Amiri — خط أميري الأدبي التراثي</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        نوع خط العناوين الرئيسية والفرعية
                      </label>
                      <select
                        value={form.heading_font_family || 'inherit'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, heading_font_family: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="inherit">نفس خط النصوص الأساسي</option>
                        <option value="readex">Readex Pro — خط العناوين الهندسي</option>
                        <option value="ibm">IBM Plex Sans Arabic</option>
                        <option value="cairo">Cairo — خط القاهرة</option>
                        <option value="tajawal">Tajawal — خط تجوّل</option>
                        <option value="almarai">Almarai — خط المراعي</option>
                        <option value="kufi">Noto Kufi Arabic — كوفي</option>
                        <option value="changa">Changa — حيوي</option>
                        <option value="amiri">Amiri — أدبي تراثي</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        حجم الخط العام للمنصة
                      </label>
                      <select
                        value={form.font_size_scale}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, font_size_scale: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="compact">مدمج ومريح (15px)</option>
                        <option value="normal">عادي متوازن (الافتراضي 16px)</option>
                        <option value="large">كبير وواضح (17.5px)</option>
                        <option value="xlarge">كبير جداً وواضح جداً (19px)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        سماكة خط العناوين
                      </label>
                      <select
                        value={form.heading_weight || '700'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, heading_weight: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="600">متوسط أنيق (SemiBold)</option>
                        <option value="700">عريض قياسي (Bold — الافتراضي)</option>
                        <option value="800">سميك جداً بارز (ExtraBold)</option>
                      </select>
                    </div>
                  </div>

                  {/* Text, Heading, and Muted Text Color Pickers */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-800">
                          لون العناوين الرئيسية والفرعية
                        </label>
                        {form.heading_color && (
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, heading_color: '' }))}
                            className="text-[11px] text-slate-500 hover:text-rose-700 cursor-pointer"
                          >
                            افتراضي
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(form.heading_color || '')
                              ? form.heading_color
                              : '#0F172A'
                          }
                          onChange={(e) =>
                            setForm((f) => ({ ...f, heading_color: e.target.value }))
                          }
                          className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white shrink-0"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={form.heading_color || ''}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, heading_color: e.target.value }))
                          }
                          placeholder="#0F172A (تلقائي)"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-left"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-800">
                          لون النصوص والكتابات العامة
                        </label>
                        {form.text_color && (
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, text_color: '' }))}
                            className="text-[11px] text-slate-500 hover:text-rose-700 cursor-pointer"
                          >
                            افتراضي
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(form.text_color || '')
                              ? form.text_color
                              : '#1E293B'
                          }
                          onChange={(e) =>
                            setForm((f) => ({ ...f, text_color: e.target.value }))
                          }
                          className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white shrink-0"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={form.text_color || ''}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, text_color: e.target.value }))
                          }
                          placeholder="#1E293B (تلقائي)"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-left"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-800">
                          لون الوصف والنصوص الثانوية
                        </label>
                        {form.muted_text_color && (
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, muted_text_color: '' }))}
                            className="text-[11px] text-slate-500 hover:text-rose-700 cursor-pointer"
                          >
                            افتراضي
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(form.muted_text_color || '')
                              ? form.muted_text_color
                              : '#475569'
                          }
                          onChange={(e) =>
                            setForm((f) => ({ ...f, muted_text_color: e.target.value }))
                          }
                          className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white shrink-0"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={form.muted_text_color || ''}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, muted_text_color: e.target.value }))
                          }
                          placeholder="#475569 (تلقائي)"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-left"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quick Typography Color Palettes */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-slate-500">توليفات ألوان سريعة للنصوص والعناوين:</span>
                    {[
                      { label: 'كلاسيكي كحلي', heading: '#0F172A', text: '#1E293B', muted: '#475569' },
                      { label: 'أزرق ملكي تربوي', heading: '#1E3A8A', text: '#1E293B', muted: '#475569' },
                      { label: 'زمردي هادئ', heading: '#065F46', text: '#1F2937', muted: '#4B5563' },
                      { label: 'تراثي دافئ', heading: '#78350F', text: '#292524', muted: '#57534E' },
                    ].map((pal) => (
                      <button
                        key={pal.label}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            heading_color: pal.heading,
                            text_color: pal.text,
                            muted_text_color: pal.muted,
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#1E40AF] cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: pal.heading }}
                        />
                        <span>{pal.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Live Typography & Colors Preview */}
                  <div
                    style={{
                      fontFamily: resolveFontFamilyStack(form.font_family).sans,
                      fontSize:
                        form.font_size_scale === 'compact'
                          ? '15px'
                          : form.font_size_scale === 'large'
                            ? '17.5px'
                            : form.font_size_scale === 'xlarge'
                              ? '19px'
                              : '16px',
                    }}
                    className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-1.5"
                  >
                    <div className="text-[11px] font-medium text-[#1E40AF]">
                      معاينة فورية لخط وألوان المنصة قبل الحفظ:
                    </div>
                    <div
                      style={{
                        fontFamily: resolveFontFamilyStack(
                          form.heading_font_family && form.heading_font_family !== 'inherit'
                            ? form.heading_font_family
                            : form.font_family
                        ).display,
                        fontWeight: Number(form.heading_weight || '700'),
                        color: form.heading_color || '#0F172A',
                      }}
                      className="text-lg"
                    >
                      {form.platform_title || 'المنصة التعليمية لمدرسة الحسن الداخل'}
                    </div>
                    <p
                      style={{ color: form.text_color || '#1E293B' }}
                      className="text-sm leading-relaxed"
                    >
                      نموذج للنص الأساسي الذي يعرض تفاصيل الأنشطة والمشاريع والإبداعات الطلابية في المنصة.
                    </p>
                    <p
                      style={{ color: form.muted_text_color || '#475569' }}
                      className="text-xs"
                    >
                      نموذج للوصف الثانوي والبيانات التوضيحية المرافقة للمحتويات.
                    </p>
                  </div>
                </section>

                {/* Homepage Promotional Video Settings */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Play className="w-5 h-5 text-[#1E40AF]" />
                        <span>فيديو إشهاري تعريفي للمنصة في الصفحة الرئيسية</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        أضف فيديو ترحيبي أو إشهاري للمنصة في الصفحة الرئيسية (يدعم روابط YouTube أو Google Drive أو MP4 المباشر)، أو أوقفه لإخفائه.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.home_promo_video_enabled === '1'}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            home_promo_video_enabled: e.target.checked ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>إظهار الفيديو الإشهاري بالرئيسية</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="block text-xs font-medium text-slate-600">
                        رابط الفيديو الإشهاري (YouTube أو Google Drive أو رابط MP4 مباشر)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={form.home_promo_video_url || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, home_promo_video_url: e.target.value }))
                        }
                        placeholder="https://www.youtube.com/watch?v=... أو https://drive.google.com/file/d/... أو https://.../promo.mp4"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-left"
                      />
                      {form.home_promo_video_url?.trim() && (() => {
                        const raw = form.home_promo_video_url.trim();
                        if (!isSafeUrl(raw)) {
                          return (
                            <p className="text-[11px] text-rose-700">
                              الرابط غير صالح؛ يجب أن يبدأ بـ https:// أو http://
                            </p>
                          );
                        }
                        const parsed = parseMediaUrlClient(raw, 'direct', 'video');
                        return (
                          <p className="text-[11px] text-emerald-700">
                            تم التعرف على الفيديو ({parsed.sourceMethod === 'youtube' ? 'YouTube' : parsed.sourceMethod === 'gdrive' ? 'Google Drive' : 'فيديو مباشر'}) وجاهز للعرض في الرئيسية.
                          </p>
                        );
                      })()}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        عنوان قسم الفيديو الإشهاري
                      </label>
                      <input
                        type="text"
                        value={form.home_promo_video_title || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, home_promo_video_title: e.target.value }))
                        }
                        placeholder="فيديو إشهاري تعريفي بالمنصة"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        موضع ظهور الفيديو بالصفحة الرئيسية
                      </label>
                      <select
                        value={form.home_promo_video_placement || 'below_hero'}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            home_promo_video_placement: e.target.value as HomePromoVideoPlacement,
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="below_hero">أسفل الواجهة الترحيبية مباشرة (الافتراضي)</option>
                        <option value="above_hero_media">داخل إطار الواجهة الرئيسية</option>
                        <option value="home_bottom">في أسفل الصفحة الرئيسية</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        وصف مختصر يظهر مع الفيديو (اختياري)
                      </label>
                      <input
                        type="text"
                        value={form.home_promo_video_subtitle || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, home_promo_video_subtitle: e.target.value }))
                        }
                        placeholder="شاهد جولة مرئية سريعة للتعرف على فضاءات الإبداع وأنشطة التلاميذ..."
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>
                </section>

                {/* Footer Social Media Links Manager */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Link2 className="w-5 h-5 text-[#1E40AF]" />
                        <span>أزرار التواصل الاجتماعي والروابط في أسفل المنصة</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تحكم كامل في الأيقونات، الأسماء، الروابط، الترتيب، أو إضافة وإلغاء أي زر في تذييل المنصة.
                      </p>
                    </div>

                    <ConfirmActionDropdown
                      variant="primary"
                      title="استعادة الروابط الافتراضية"
                      message="هل تريد استعادة قائمة روابط المدرسة والقنوات الافتراضية الأربع؟"
                      confirmLabel="نعم، استعادة الروابط"
                      onConfirm={() => {
                        setSocialLinks(DEFAULT_SOCIAL_LINKS);
                        setFeedback({
                          type: 'success',
                          text: 'تمت استعادة روابط التواصل الافتراضية. اضغط «حفظ جميع الإعدادات» للاعتماد.',
                        });
                      }}
                      renderTrigger={({ onClick }) => (
                        <button
                          type="button"
                          onClick={onClick}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>استعادة الروابط الافتراضية</span>
                        </button>
                      )}
                    />
                  </div>

                  {/* Existing Social Links */}
                  <div className="space-y-3">
                    {socialLinks.map((item, idx) => {
                      const brandColor = getSocialBrandColor(item.icon);
                      return (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                        >
                          <div className="lg:col-span-3 flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={item.enabled}
                              onChange={() =>
                                setSocialLinks((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, enabled: !s.enabled } : s
                                  )
                                )
                              }
                              title="إظهار أو إخفاء الزر"
                              className="w-4 h-4 accent-[#1E40AF] shrink-0"
                            />
                            <span
                              style={{ backgroundColor: `${brandColor}16`, color: brandColor }}
                              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-slate-200/70"
                            >
                              <SocialBrandIcon icon={item.icon} className="w-4 h-4" />
                            </span>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) =>
                                setSocialLinks((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, label: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="تسمية الزر"
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                          </div>

                          <div className="lg:col-span-3">
                            <select
                              value={item.icon}
                              onChange={(e) =>
                                setSocialLinks((prev) =>
                                  prev.map((s, i) =>
                                    i === idx
                                      ? { ...s, icon: e.target.value as SocialIconKey }
                                      : s
                                  )
                                )
                              }
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            >
                              {SOCIAL_ICON_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="lg:col-span-4">
                            <input
                              type="text"
                              dir="ltr"
                              value={item.url}
                              onChange={(e) =>
                                setSocialLinks((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, url: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="https://..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                            />
                          </div>

                          <div className="lg:col-span-2 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSocialLink(idx, -1)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                              title="تحريك للأعلى"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === socialLinks.length - 1}
                              onClick={() => moveSocialLink(idx, 1)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                              title="تحريك للأسفل"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <ConfirmDeleteDropdown
                              message={`هل تريد حذف رابط «${item.label}» من التذييل؟`}
                              onConfirm={() =>
                                setSocialLinks((prev) => prev.filter((_, i) => i !== idx))
                              }
                              renderTrigger={({ onClick }) => (
                                <button
                                  type="button"
                                  onClick={onClick}
                                  className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="حذف الرابط"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add New Social Link */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="text-xs font-bold text-slate-800">إضافة رابط وأيقونة جديدة:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={newSocialLabel}
                        onChange={(e) => setNewSocialLabel(e.target.value)}
                        placeholder="الاسم (مثال: قناة المؤسسة)"
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                      <select
                        value={newSocialIcon}
                        onChange={(e) => setNewSocialIcon(e.target.value as SocialIconKey)}
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        {SOCIAL_ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        dir="ltr"
                        value={newSocialUrl}
                        onChange={(e) => setNewSocialUrl(e.target.value)}
                        placeholder="https://..."
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-left"
                      />
                    </div>
                    <ConfirmActionDropdown
                      variant="primary"
                      title="تأكيد إضافة رابط تواصل"
                      message={
                        newSocialLabel.trim()
                          ? `هل تريد إضافة «${newSocialLabel.trim()}» إلى أزرار التواصل الاجتماعي؟`
                          : 'سيتم التحقق من الرابط وإضافته.'
                      }
                      confirmLabel="إضافة الرابط"
                      onConfirm={handleAddSocialLink}
                      renderTrigger={({ onClick }) => (
                        <button
                          type="button"
                          onClick={onClick}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة زر تواصل اجتماعي</span>
                        </button>
                      )}
                    />
                  </div>
                </section>

                {/* Events Calendar Visual Appearance (Font Size, Card Themes, Radius, Shadow) */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#1E40AF]" />
                      <span>تنسيق ومظهر جدول الأنشطة والفعاليات (حجم الخط وتيمات البطاقات)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      تحكم في حجم الخط، تيمات الألوان، استدارة الزوايا، وظلال بطاقات جدول الأنشطة في الصفحة الرئيسية وفي صفحة التقويم المستقلة.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        حجم الخط في جدول الأنشطة
                      </label>
                      <select
                        value={form.events_font_size || 'normal'}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            events_font_size: e.target.value as EventsFontSize,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="small">صغير ومضغوط</option>
                        <option value="normal">متوازن (الافتراضي)</option>
                        <option value="large">كبير وواضح</option>
                        <option value="xlarge">كبير جداً للعناوين البارزة</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        استدارة حواف البطاقات
                      </label>
                      <select
                        value={form.events_card_radius || 'soft'}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            events_card_radius: e.target.value as EventsCardRadius,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="soft">ناعمة ومستديرة (الافتراضي)</option>
                        <option value="rounded">زوايا متوسطة</option>
                        <option value="sharp">حواف رسمية حادة</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        ظلال وعمق البطاقات
                      </label>
                      <select
                        value={form.events_card_shadow || 'soft'}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            events_card_shadow: e.target.value as EventsCardShadow,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="flat">مسطح بدون ظل</option>
                        <option value="soft">ظل ناعم متوازن (الافتراضي)</option>
                        <option value="elevated">ظل بارز ومجسم</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        نمط عرض جدول الأنشطة
                      </label>
                      <select
                        value={form.events_style || 'banner'}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            events_style: e.target.value as EventsStyle,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="banner">بانر رئيسي مع عد تنازلي + بطاقات</option>
                        <option value="cards">شبكة بطاقات متساوية</option>
                        <option value="timeline">خط زمني متسلسل</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-800">
                      تيمات بطاقات جدول الأنشطة:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {EVENTS_CARD_THEME_OPTIONS.map((tOpt) => {
                        const selected = (form.events_card_theme || 'royal-blue') === tOpt.id;
                        return (
                          <button
                            key={tOpt.id}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                events_card_theme: tOpt.id as EventsCardThemeId,
                              }))
                            }
                            className={`text-right p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                              selected
                                ? 'border-[#1E40AF] bg-blue-50/50 ring-2 ring-[#1E40AF]/20'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                {tOpt.label}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {tOpt.swatch.map((hex, i) => (
                                  <span
                                    key={`${tOpt.id}-${i}`}
                                    style={{ backgroundColor: hex }}
                                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              {tOpt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Events Appearance Mini Preview */}
                  {(() => {
                    const previewTheme = resolveEventsThemeStyles(form.events_card_theme);
                    const previewRadius =
                      form.events_card_radius === 'sharp'
                        ? 'rounded-xl'
                        : form.events_card_radius === 'rounded'
                          ? 'rounded-2xl'
                          : 'rounded-3xl';
                    const previewShadow =
                      form.events_card_shadow === 'flat'
                        ? 'shadow-none'
                        : form.events_card_shadow === 'elevated'
                          ? 'shadow-xl'
                          : 'shadow-md';
                    const previewTitleSize =
                      form.events_font_size === 'small'
                        ? 'text-sm'
                        : form.events_font_size === 'large'
                          ? 'text-lg'
                          : form.events_font_size === 'xlarge'
                            ? 'text-xl'
                            : 'text-base';
                    return (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium text-slate-500">
                          معاينة فورية لتنسيق بطاقة الفعاليات المختار:
                        </div>
                        <div
                          className={`${previewRadius} ${previewShadow} ${previewTheme.heroBox} border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                        >
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border mb-1.5 ${previewTheme.heroBadge}`}
                            >
                              الفعالية القادمة · مسابقة ثقافية
                            </span>
                            <div className={`${previewTitleSize} font-bold ${previewTheme.heroTitle}`}>
                              {form.events_title || 'تقويم الأنشطة والفعاليات القادمة'}
                            </div>
                            <div className={`text-xs mt-1 ${previewTheme.heroDesc}`}>
                              نموذج معاينة لتيم البطاقة وحجم الخط واستدارة الزوايا المختارة.
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0" dir="ltr">
                            {[
                              { val: '12', lbl: 'يوم' },
                              { val: '05', lbl: 'ساعة' },
                              { val: '30', lbl: 'دقيقة' },
                            ].map((u) => (
                              <div
                                key={u.lbl}
                                className={`rounded-xl px-2.5 py-1.5 text-center border ${previewTheme.countdownDarkTile}`}
                              >
                                <div className="text-sm font-extrabold tabular-nums">{u.val}</div>
                                <div className={`text-[10px] ${previewTheme.countdownDarkSub}`}>
                                  {u.lbl}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </section>
              </div>
            )}

            {/* TAB 2: Navigation Labels, Custom Nav Buttons, Homepage Sections, Extra Settings */}
            {activeTab === 'sections' && (
              <div className="space-y-6">
                {/* Built-in Nav Labels + Visibility */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      أزرار القائمة الرئيسية (تخصيص الأسماء والإظهار)
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      عدّل تسميات الأزرار الرئيسية وتحكم في إظهار أو إخفاء أي زر في الشريط العلوي.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {BUILTIN_NAV_ITEMS.map((item) => {
                      const isHidden = hiddenNavKeys.includes(item.key);
                      return (
                        <div
                          key={item.key}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-slate-600">
                              {item.defaultLabel}
                            </span>
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={!isHidden}
                                onChange={() => toggleBuiltinNavVisible(item.key)}
                                className="w-3.5 h-3.5 accent-[#1E40AF]"
                              />
                              <span>إظهار</span>
                            </label>
                          </div>
                          <input
                            type="text"
                            value={form[item.key]}
                            onChange={(e) => setForm((f) => ({ ...f, [item.key]: e.target.value }))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Custom Main Menu Buttons Builder */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Plus className="w-5 h-5 text-[#1E40AF]" />
                      <span>إضافة خانات وأزرار جديدة في القائمة الرئيسية</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      أضف أزراراً إضافية في شريط التصفح العلوي توجه الزائر إلى تصنيف محدد أو صفحة داخلية أو رابط خارجي.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          اسم الزر في القائمة *
                        </label>
                        <input
                          type="text"
                          value={newNavLabel}
                          onChange={(e) => setNewNavLabel(e.target.value)}
                          placeholder="مثال: النادي البيئي / المجلة"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          نوع الوجهة
                        </label>
                        <select
                          value={newNavType}
                          onChange={(e) => {
                            const nextType = e.target.value as 'category' | 'route' | 'url';
                            setNewNavType(nextType);
                            if (nextType === 'category') {
                              setNewNavTarget(categories[0] ? String(categories[0].id) : '');
                            } else if (nextType === 'route') {
                              setNewNavTarget('/');
                            } else {
                              setNewNavTarget('');
                            }
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        >
                          <option value="category">تصنيف رئيسي أو فرعي</option>
                          <option value="route">صفحة داخلية بالمنصة</option>
                          <option value="url">رابط خارجي</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          الوجهة المختارة *
                        </label>
                        {newNavType === 'category' ? (
                          <select
                            value={newNavTarget}
                            onChange={(e) => setNewNavTarget(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.parent_id ? `↳ ${c.name}` : c.name}
                              </option>
                            ))}
                          </select>
                        ) : newNavType === 'route' ? (
                          <select
                            value={newNavTarget}
                            onChange={(e) => setNewNavTarget(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          >
                            {INTERNAL_ROUTE_OPTIONS.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            dir="ltr"
                            value={newNavTarget}
                            onChange={(e) => setNewNavTarget(e.target.value)}
                            placeholder="https://..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-left"
                          />
                        )}
                      </div>
                    </div>

                    <ConfirmActionDropdown
                      variant="primary"
                      title="تأكيد إضافة زر للقائمة"
                      message={
                        newNavLabel.trim()
                          ? `هل تريد إضافة الزر «${newNavLabel.trim()}» إلى أزرار القائمة الرئيسية؟`
                          : 'سيتم التحقق من بيانات الزر وإضافته.'
                      }
                      confirmLabel="إضافة الزر"
                      onConfirm={handleAddCustomNavItem}
                      renderTrigger={({ onClick }) => (
                        <button
                          type="button"
                          onClick={onClick}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة زر للقائمة</span>
                        </button>
                      )}
                    />
                  </div>

                  {customNavItems.length > 0 && (
                    <div className="space-y-2">
                      {customNavItems.map((btn, idx) => (
                        <div
                          key={btn.id}
                          className="p-3 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={btn.enabled}
                                onChange={() =>
                                  setCustomNavItems((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, enabled: !item.enabled } : item
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-[#1E40AF]"
                              />
                              <span className="text-sm font-semibold text-slate-900">
                                {btn.label}
                              </span>
                            </label>
                            <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                              {btn.target_type === 'category'
                                ? `تصنيف (${
                                    categories.find((c) => String(c.id) === btn.target_value)
                                      ?.name || btn.target_value
                                  })`
                                : btn.target_type === 'url'
                                  ? btn.target_value
                                  : INTERNAL_ROUTE_OPTIONS.find((r) => r.value === btn.target_value)
                                      ?.label || btn.target_value}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveCustomNavItem(idx, -1)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === customNavItems.length - 1}
                              onClick={() => moveCustomNavItem(idx, 1)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <ConfirmDeleteDropdown
                              message={`هل تريد حذف زر «${btn.label}» من القائمة؟`}
                              onConfirm={() =>
                                setCustomNavItems((prev) => prev.filter((_, i) => i !== idx))
                              }
                              renderTrigger={({ onClick }) => (
                                <button
                                  type="button"
                                  onClick={onClick}
                                  className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Homepage Sections */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      التحكم في أقسام الصفحة الرئيسية وخيارات العرض
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      إظهار أو إخفاء أي قسم في الواجهة الرئيسية وتعديل عنوانه.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {(
                      [
                        ['show_categories_section', 'categories_section_title', 'قسم استكشاف التصنيفات'],
                        ['show_latest_section', 'latest_section_title', 'قسم أحدث الإنتاجات المنشورة'],
                        ['show_featured_section', 'featured_section_title', 'قسم المشاريع المتميزة'],
                        ['show_most_viewed_section', 'most_viewed_section_title', 'قسم الأكثر مشاهدة'],
                        ['show_radio_corner', 'radio_corner_title', 'ركن الإذاعة المدرسية والبودكاست'],
                        ['show_art_corner', 'art_corner_title', 'ركن معرض الصور والفنون'],
                        ['show_video_corner', 'video_corner_title', 'ركن الفيديوهات التعليمية'],
                        ['show_project_corner', 'project_corner_title', 'ركن المشاريع والبحوث والمجلة'],
                      ] as Array<[keyof PlatformSettings, keyof PlatformSettings, string]>
                    ).map(([toggleKey, titleKey, label]) => (
                      <div
                        key={toggleKey}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                      >
                        <label className="md:col-span-5 flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                          <input
                            type="checkbox"
                            checked={isSettingEnabled(form[toggleKey])}
                            onChange={() => toggleFlag(toggleKey)}
                            className="w-4 h-4 accent-[#1E40AF] rounded"
                          />
                          <span>{label}</span>
                        </label>
                        <div className="md:col-span-7">
                          <input
                            type="text"
                            value={form[titleKey]}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, [titleKey]: e.target.value }))
                            }
                            placeholder="عنوان القسم في الرئيسية"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.show_stats_bar)}
                        onChange={() => toggleFlag('show_stats_bar')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>إظهار شريط الإحصائيات بالرئيسية</span>
                    </label>
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.show_view_counts)}
                        onChange={() => toggleFlag('show_view_counts')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>إظهار عداد المشاهدات للزوار</span>
                    </label>
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.show_share_button)}
                        onChange={() => toggleFlag('show_share_button')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>إظهار زر مشاركة رابط الإنتاج</span>
                    </label>
                  </div>

                  {/* Section Cards Count & Privacy Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        عدد الأعمال في كل ركن بالصفحة الرئيسية
                      </label>
                      <select
                        value={form.home_section_limit || '4'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, home_section_limit: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="3">3 أعمال في كل قسم</option>
                        <option value="4">4 أعمال في كل قسم (الافتراضي)</option>
                        <option value="6">6 أعمال في كل قسم</option>
                        <option value="8">8 أعمال في كل قسم</option>
                      </select>
                    </div>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer text-xs sm:text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.privacy_show_student_name !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            privacy_show_student_name:
                              f.privacy_show_student_name === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF] rounded shrink-0"
                      />
                      <span className="inline-flex items-center gap-1.5">
                        <EyeOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>إظهار الاسم الكامل للتلميذ في البطاقات</span>
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer text-xs sm:text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.privacy_show_grade_section !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            privacy_show_grade_section:
                              f.privacy_show_grade_section === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF] rounded shrink-0"
                      />
                      <span>إظهار المستوى الدراسي والقسم للزوار</span>
                    </label>
                  </div>
                </section>

                {/* Extra Platform Settings (Sounds, Fonts, Radius, Zoom, Sorting, Announcement) */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-[#1E40AF]" />
                      <span>إعدادات أخرى متقدمة (الأصوات، الخطوط، الترتيب، التنبيهات)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      خيارات إضافية للتحكم في تجربة التصفح التفاعلية، الخط العربي، حجم العرض، عدد البطاقات، والشريط الإعلاني.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Interactive Click & Navigation Sounds + Presets */}
                    <div className="md:col-span-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                          <input
                            type="checkbox"
                            checked={isSettingEnabled(form.enable_ui_sounds)}
                            onChange={() => {
                              const nextEnabled = !isSettingEnabled(form.enable_ui_sounds);
                              setUiSoundsEnabled(nextEnabled);
                              setForm((f) => ({ ...f, enable_ui_sounds: nextEnabled ? '1' : '0' }));
                              if (nextEnabled) {
                                playSoundPreview((form.ui_sound_preset || 'classic') as UiSoundPreset);
                              }
                            }}
                            className="w-4 h-4 accent-[#1E40AF] rounded"
                          />
                          <span>أصوات التفاعل عند النقر على الأزرار والتصفح</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            playSoundPreview((form.ui_sound_preset || 'classic') as UiSoundPreset)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#1E40AF]" />
                          <span>تجربة النغمة المختارة</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                        {UI_SOUND_PRESET_OPTIONS.map((preset) => {
                          const selected = (form.ui_sound_preset || 'classic') === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setForm((f) => ({ ...f, ui_sound_preset: preset.id }));
                                setUiSoundPreset(preset.id);
                                playSoundPreview(preset.id);
                              }}
                              className={`text-right p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#1E40AF] bg-blue-50/70 text-[#1E40AF]'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <div className="text-xs font-bold">{preset.label}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                                {preset.description}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Hero Auto Zoom Toggle */}
                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.hero_zoom_enabled)}
                        onChange={() => toggleFlag('hero_zoom_enabled')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>تفعيل حركة الزوم التلقائي في صورة الواجهة الرئيسية</span>
                    </label>

                    {/* Animations Toggle */}
                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.enable_animations)}
                        onChange={() => toggleFlag('enable_animations')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>تفعيل التأثيرات والحركات التفاعلية على الأزرار والبطاقات</span>
                    </label>

                    {/* Back to Top Toggle */}
                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.show_back_to_top)}
                        onChange={() => toggleFlag('show_back_to_top')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>إظهار زر «العودة للأعلى» العائم للزوار</span>
                    </label>
                  </div>

                  {/* Fonts, Radius, Sort, Font Size, Cards per row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        الخط العربي المعتمد بالمنصة
                      </label>
                      <select
                        value={form.font_family}
                        onChange={(e) => setForm((f) => ({ ...f, font_family: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="ibm">IBM Plex Sans Arabic (الافتراضي)</option>
                        <option value="cairo">Cairo — خط القاهرة العصري</option>
                        <option value="tajawal">Tajawal — خط تجوّل الواضح</option>
                        <option value="almarai">Almarai — خط المراعي المدرسي</option>
                        <option value="kufi">Noto Kufi Arabic — خط كوفي أنيق</option>
                        <option value="changa">Changa — خط طفولي وحيوي</option>
                        <option value="amiri">Amiri — خط أميري الأدبي التراثي</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        حجم الخط العام للقراءة
                      </label>
                      <select
                        value={form.font_size_scale}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, font_size_scale: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="compact">مدمج ومريح (15px)</option>
                        <option value="normal">عادي متوازن (الافتراضي 16px)</option>
                        <option value="large">كبير وواضح للتلاميذ (17.5px)</option>
                        <option value="xlarge">كبير جداً وواضح جداً (19px)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        عدد البطاقات في الصف الواحد
                      </label>
                      <select
                        value={form.cards_per_row}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cards_per_row: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="3">3 بطاقات في الصف (الافتراضي)</option>
                        <option value="4">4 بطاقات في الصف (عرض مكثف)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        نمط زوايا البطاقات
                      </label>
                      <select
                        value={form.card_radius}
                        onChange={(e) => setForm((f) => ({ ...f, card_radius: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="rounded">متوسطة الانحناء (الافتراضي)</option>
                        <option value="soft">ناعمة ومستديرة (مناسب للطفولة)</option>
                        <option value="sharp">رسمية بحواف حادة</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        الترتيب الافتراضي في صفحات المعرض والأقسام
                      </label>
                      <select
                        value={form.default_catalog_sort}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, default_catalog_sort: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="custom">الترتيب المخصص من الإدارة (الأرقام الترتيبية)</option>
                        <option value="newest">الأحدث نشراً أولاً</option>
                        <option value="views">الأكثر مشاهدة</option>
                        <option value="oldest">الأقدم أولاً</option>
                      </select>
                    </div>
                  </div>

                  {/* Live Font Preview Box */}
                  <div
                    style={{ fontFamily: resolveFontFamilyStack(form.font_family).sans }}
                    className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-1"
                  >
                    <div className="text-[11px] font-medium text-[#1E40AF]">
                      معاينة فورية للخط المختار قبل الحفظ:
                    </div>
                    <div className="text-base font-bold text-slate-900">
                      المنصة التعليمية لمدرسة الحسن الداخل — معرض الإبداع الطلابي
                    </div>
                    <p className="text-xs text-slate-600">
                      نموذج لعرض العناوين والفقرات التربوية بالخط العربي المختار عند حفظ الإعدادات.
                    </p>
                  </div>

                  {/* Global Audio Intro URL (Direct or Google Drive File/Folder, randomized if multiple) */}
                  <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Volume2 className="w-4 h-4 text-[#1E40AF]" />
                      <span>رابط المقدمة الصوتية الافتراضية لصوتيات المنصة (اختياري)</span>
                    </div>
                    <textarea
                      dir="ltr"
                      rows={3}
                      value={form.global_audio_intro_url || ''}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, global_audio_intro_url: e.target.value }))
                      }
                      placeholder={
                        'https://drive.google.com/drive/folders/...\nأو رابط مباشر لملف MP3/WAV أو عدة روابط في أسطر منفصلة'
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-left leading-relaxed"
                    />
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      يمكنك لصق رابط ملف صوتي مباشر أو رابط ملف أو مجلد Google Drive (يحتوي على مجموعة مقدمات صوتية). يتم اختيار مقدمة صوتية <strong>عشوائياً</strong> وتشغيلها تلقائياً قبل أي ملف صوتي على المنصة (في حال لم يتم تخصيص مقدمة خاصة لذلك الملف بعينه).
                    </p>
                  </div>

                  {/* Announcement Banner */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                        <input
                          type="checkbox"
                          checked={isSettingEnabled(form.announcement_enabled)}
                          onChange={() => toggleFlag('announcement_enabled')}
                          className="w-4 h-4 accent-[#1E40AF] rounded"
                        />
                        <span>
                          إظهار الشريط الإخباري المتحرك (فقط بالصفحة الرئيسية أسفل الصورة الرئيسية)
                        </span>
                      </label>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-600">سرعة الشريط:</span>
                          <select
                            value={form.announcement_speed || 'normal'}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, announcement_speed: e.target.value }))
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                          >
                            <option value="slow">بطيء (قراءة مريحة)</option>
                            <option value="normal">عادي متوازن</option>
                            <option value="fast">سريع</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-600">لون الشريط:</span>
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(form.announcement_bg_color)
                                ? form.announcement_bg_color
                                : /^#[0-9a-fA-F]{6}$/.test(form.primary_color)
                                  ? form.primary_color
                                  : '#1E40AF'
                            }
                            onChange={(e) =>
                              setForm((f) => ({ ...f, announcement_bg_color: e.target.value }))
                            }
                            className="w-8 h-8 rounded border border-slate-300 bg-white cursor-pointer p-0.5"
                          />
                          {form.announcement_bg_color && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((f) => ({ ...f, announcement_bg_color: '' }))
                              }
                              className="text-[11px] text-slate-600 hover:underline cursor-pointer"
                            >
                              لون الثيم
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500">
                      لتقسيم الإعلان إلى عدة رسائل متتابعة، افصل بين كل رسالة وأخرى بسطر جديد أو بالرمز{' '}
                      <code className="px-1 py-0.5 rounded bg-slate-200/80 text-slate-800">|</code>{' '}
                      وسيفصل الشريط بينها بعلامة أنيقة تلقائياً.
                    </p>

                    <textarea
                      rows={3}
                      value={form.announcement_text}
                      onChange={(e) => {
                        const nextText = e.target.value;
                        setForm((f) => ({
                          ...f,
                          announcement_text: nextText,
                          announcement_enabled:
                            !f.announcement_text.trim() && nextText.trim()
                              ? '1'
                              : f.announcement_enabled,
                        }));
                      }}
                      placeholder={'الرسالة الأولى...\nأو افصل بين الرسائل بسطر جديد أو علامة |'}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm leading-relaxed"
                    />

                    {form.announcement_text.trim() && (
                      <div className="space-y-1">
                        <div className="text-[11px] text-slate-500">
                          معاينة حية للشريط الإخباري (
                          {parseAnnouncementMessages(form.announcement_text).length} رسائل ·{' '}
                          {isSettingEnabled(form.announcement_enabled)
                            ? 'مفعّل للظهور أسفل الصورة الرئيسية'
                            : 'مخفي حالياً — فعّل الخيار أعلاه لإظهاره'}
                          ):
                        </div>
                        <div
                          style={{
                            backgroundColor:
                              form.announcement_bg_color || form.primary_color || '#1E40AF',
                          }}
                          className="rounded-xl text-white text-xs sm:text-sm font-medium overflow-hidden flex items-stretch"
                        >
                          <div className="bg-black/20 px-3 py-2 flex items-center gap-1.5 shrink-0 border-l border-white/15">
                            <Megaphone className="w-4 h-4 shrink-0" />
                            <span className="text-xs font-bold whitespace-nowrap">
                              {/[\u0600-\u06FF]/.test(form.announcement_text)
                                ? 'إعلان هام'
                                : 'Annonce'}
                            </span>
                          </div>
                          <div className="ticker-viewport flex-1 py-2 flex items-center min-w-0">
                            <div
                              dir={/[\u0600-\u06FF]/.test(form.announcement_text) ? 'rtl' : 'ltr'}
                              style={
                                {
                                  '--ticker-duration': `${resolveAnnouncementDurationSec(
                                    form.announcement_text,
                                    form.announcement_speed
                                  )}s`,
                                } as React.CSSProperties
                              }
                              className={`ticker-track px-3 inline-flex items-center gap-6 ${
                                /[\u0600-\u06FF]/.test(form.announcement_text)
                                  ? 'animate-ticker-ltr'
                                  : 'animate-ticker-rtl'
                              }`}
                            >
                              {parseAnnouncementMessages(form.announcement_text).map((msg, idx) => (
                                <React.Fragment key={idx}>
                                  {idx > 0 && (
                                    <span className="opacity-65 text-xs select-none" aria-hidden="true">
                                      ✦
                                    </span>
                                  )}
                                  <span className="whitespace-nowrap">{msg}</span>
                                </React.Fragment>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Gallery & Project Extra Images Display Modes */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Images className="w-5 h-5 text-[#1E40AF]" />
                      <span>إعدادات عرض الصور الإضافية للمعارض والمشاريع</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      اختر الشكل الذي تُعرض به الصور الإضافية والصور المرفقة داخل صفحات المعارض والمشاريع ومختلف الإنتاجات (سواء المباشرة أو من Google Drive)، مع التحكم في نافذة التكبير.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {GALLERY_LAYOUT_OPTIONS.map((opt) => {
                      const selected = (form.gallery_layout_mode || 'grid') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({ ...f, gallery_layout_mode: opt.id }))
                          }
                          className={`text-right p-4 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                            selected
                              ? 'border-[#1E40AF] bg-blue-50/50 ring-2 ring-[#1E40AF]/20'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs sm:text-sm font-bold text-slate-900">
                            {opt.label}
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.gallery_click_zoom)}
                        onChange={() => toggleFlag('gallery_click_zoom')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>تفعيل فتح أي صورة مكبرة في نافذة تفاعلية عند النقر عليها</span>
                    </label>

                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.gallery_show_captions)}
                        onChange={() => toggleFlag('gallery_show_captions')}
                        className="w-4 h-4 accent-[#1E40AF] rounded"
                      />
                      <span>إظهار ترقيم الصور وزر التكبير أسفل كل بطاقة صورة</span>
                    </label>
                  </div>
                </section>

                {/* Honor Roll & Creative Student Portfolio Settings */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-600" />
                        <span>ملف التلميذ المبدع ولوحة الشرف</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تفعيل صفحة لكل تلميذ تجمع جميع إنتاجاته عند النقر على اسمه، والتحكم في موضع وشكل لوحة الشرف بالمنصة.
                      </p>
                    </div>
                    <a
                      href="/students"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة صفحة لوحة الشرف</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.honor_roll_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            honor_roll_enabled: f.honor_roll_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل لوحة الشرف</span>
                    </label>
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.honor_roll_clickable_names !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            honor_roll_clickable_names:
                              f.honor_roll_clickable_names === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>جعل أسماء التلاميذ قابلة للنقر</span>
                    </label>
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.honor_roll_show_in_nav === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            honor_roll_show_in_nav: f.honor_roll_show_in_nav === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار رابط لوحة الشرف بالقائمة العلوية</span>
                    </label>
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.honor_roll_show_stats !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            honor_roll_show_stats: f.honor_roll_show_stats === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>عرض الإحصائيات (الأعمال والتشجيع)</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        عنوان ركن لوحة الشرف
                      </label>
                      <input
                        type="text"
                        value={form.honor_roll_title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, honor_roll_title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        مكان الظهور بالمنصة
                      </label>
                      <select
                        value={form.honor_roll_placement || 'both'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, honor_roll_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="both">الصفحة الرئيسية + صفحة التلاميذ</option>
                        <option value="home_top">أعلى الصفحة الرئيسية</option>
                        <option value="home_bottom">أسفل الصفحة الرئيسية</option>
                        <option value="page_only">في صفحة التلاميذ المستقلة فقط</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        شكل العرض والتصميم
                      </label>
                      <select
                        value={form.honor_roll_style || 'cards'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, honor_roll_style: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="cards">بطاقات تفاعلية أنيقة</option>
                        <option value="podium">منصة التتويج (المراتب الأولى)</option>
                        <option value="table">جدول لوحة الشرف المرتب</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        عدد التلاميذ الظاهرين بالرئيسية
                      </label>
                      <select
                        value={form.honor_roll_limit || '6'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, honor_roll_limit: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="3">أفضل 3 تلاميذ</option>
                        <option value="6">أفضل 6 تلاميذ</option>
                        <option value="9">أفضل 9 تلاميذ</option>
                        <option value="12">أفضل 12 تلميذاً</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Events Calendar & Countdown Settings */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-[#1E40AF]" />
                        <span>تقويم الأنشطة والعد التنازلي للفعاليات القادمة</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        بطاقة تفاعلية تعرض عدّاداً تنازلياً للحدث المدرسي القادم مع جدول الفعاليات والمناسبات التربوية.
                      </p>
                    </div>
                    <a
                      href="/events"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة صفحة التقويم</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.events_enabled === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            events_enabled: f.events_enabled === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل تقويم الأنشطة</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.events_show_in_nav === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            events_show_in_nav: f.events_show_in_nav === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار التقويم بالقائمة العلوية</span>
                    </label>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        مكان الظهور بالرئيسية
                      </label>
                      <select
                        value={form.events_placement || 'home_top'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, events_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="home_top">أعلى الصفحة الرئيسية</option>
                        <option value="home_bottom">أسفل الصفحة الرئيسية</option>
                        <option value="both">أعلى وأسفل الصفحة الرئيسية</option>
                        <option value="page_only">في صفحة التقويم المستقلة فقط</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        شكل العرض
                      </label>
                      <select
                        value={form.events_style || 'banner'}
                        onChange={(e) => setForm((f) => ({ ...f, events_style: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="banner">شريط عداد بارز + أبرز الفعاليات</option>
                        <option value="cards">بطاقات الفعاليات الشبكية</option>
                        <option value="timeline">خط زمني متسلسل (Timeline)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      عنوان ركن تقويم الأنشطة
                    </label>
                    <input
                      type="text"
                      value={form.events_title}
                      onChange={(e) => setForm((f) => ({ ...f, events_title: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        قائمة الفعاليات والمناسبات ({eventsList.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEventsList(DEFAULT_EVENTS_CALENDAR)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>استعادة الافتراضية</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEventsList((prev) => [
                              ...prev,
                              {
                                id: `evt-${Date.now()}`,
                                title: '',
                                date_iso: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
                                category: 'نشاط مدرسي',
                                location: 'فضاء المؤسسة',
                                description: '',
                                link_url: '',
                                enabled: true,
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة فعالية جديدة</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {eventsList.map((evt, idx) => (
                        <div
                          key={evt.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={evt.enabled !== false}
                                onChange={() =>
                                  setEventsList((prev) =>
                                    prev.map((e, i) =>
                                      i === idx ? { ...e, enabled: !(e.enabled !== false) } : e
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-[#1E40AF]"
                              />
                              <span>فعالية #{idx + 1}</span>
                            </label>
                            <ConfirmDeleteDropdown
                              message={`هل تريد حذف الفعالية «${evt.title || idx + 1}»؟`}
                              onConfirm={() =>
                                setEventsList((prev) => prev.filter((_, i) => i !== idx))
                              }
                              renderTrigger={({ onClick }) => (
                                <button
                                  type="button"
                                  onClick={onClick}
                                  className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="حذف الفعالية"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <input
                              type="text"
                              value={evt.title}
                              onChange={(e) =>
                                setEventsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, title: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="اسم الفعالية *"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="datetime-local"
                              dir="ltr"
                              value={evt.date_iso.slice(0, 16)}
                              onChange={(e) =>
                                setEventsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, date_iso: e.target.value } : x
                                  )
                                )
                              }
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-left"
                            />
                            <input
                              type="text"
                              value={evt.category}
                              onChange={(e) =>
                                setEventsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, category: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="المجال (علوم، قراءة...)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="text"
                              value={evt.location}
                              onChange={(e) =>
                                setEventsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, location: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="المكان (المكتبة، القاعة...)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                          </div>

                          <input
                            type="text"
                            value={evt.description}
                            onChange={(e) =>
                              setEventsList((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, description: e.target.value } : x
                                )
                              )
                            }
                            placeholder="وصف مختصر للنشاط والهدف منه..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: Radio Station Control Panel & Gallery Layout Settings */}
            {activeTab === 'radio' && (
              <div className="space-y-6">
                {/* Floating & Standalone Radio Control Panel */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Radio className="w-5 h-5 text-[#1E40AF]" />
                        <span>لوحة تحكم مشغل الراديو المستمر (إذاعة براعم الجنوب)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تحكم كامل في إظهار أو إخفاء المشغل العائم أسفل المنصة، بث مقاطع الإذاعة المدرسية و Club Media عشوائياً كصوت مع مؤثرات وفواصل إذاعية، وربط رابط البث المباشر.
                      </p>
                    </div>
                    <a
                      href="/radio-bara3im-aljanoub"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة صفحة الإذاعة المستقلة</span>
                    </a>
                  </div>

                  {/* Enable / Collapse / Pin Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={isSettingEnabled(form.radio_enabled)}
                        onChange={() => toggleFlag('radio_enabled')}
                        className="w-4 h-4 accent-[#1E40AF] rounded shrink-0"
                      />
                      <span>إظهار مشغّل الراديو المستمر للزوار</span>
                    </label>

                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.radio_pinned_below_announcement === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            radio_pinned_below_announcement:
                              f.radio_pinned_below_announcement === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF] rounded shrink-0"
                      />
                      <span>تثبيت شريط الراديو أسفل شريط «إعلان هام» في الصفحة الرئيسية</span>
                    </label>

                    <label className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.radio_default_collapsed === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            radio_default_collapsed:
                              f.radio_default_collapsed === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF] rounded shrink-0"
                      />
                      <span>بدء تشغيل المشغّل العائم في الوضع المصغّر عند دخول الزائر</span>
                    </label>
                  </div>

                  {/* Shareable Radio & Audio Feed Links Box */}
                  <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
                    <div className="text-xs font-bold text-[#1E40AF] flex items-center gap-1.5">
                      <Link2 className="w-4 h-4" />
                      <span>روابط مشاركة الإذاعة وروابط البث الصوتي الجاهزة للنسخ</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-slate-700">
                          رابط صفحة الإذاعة المستقلة (للمشاركة والتضمين المنفرد):
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            readOnly
                            dir="ltr"
                            value={
                              typeof window !== 'undefined'
                                ? `${window.location.origin}/radio-bara3im-aljanoub`
                                : '/radio-bara3im-aljanoub'
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-left"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRadioLink('standalone', '/radio-bara3im-aljanoub')
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                          >
                            {copiedRadioKey === 'standalone' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ الرابط</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-slate-700">
                          رابط قائمة الصوتيات المباشر لتشغيلها كراديو (M3U Stream):
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            readOnly
                            dir="ltr"
                            value={
                              typeof window !== 'undefined'
                                ? `${window.location.origin}/api/public/radio.m3u`
                                : '/api/public/radio.m3u'
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-left"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRadioLink('m3u', '/api/public/radio.m3u')
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                          >
                            {copiedRadioKey === 'm3u' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ رابط الصوتيات</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <div className="text-[11px] font-medium text-slate-700">
                          رابط تغذية الصوتيات بصيغة JSON أو وضع التضمين الخفيف (?embed=1):
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRadioLink('json', '/api/public/radio')
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedRadioKey === 'json' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>نسخ رابط JSON للصوتيات (/api/public/radio)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRadioLink('embed', '/radio-bara3im-aljanoub?embed=1')
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedRadioKey === 'embed' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>نسخ رابط التضمين الصافي (?embed=1)</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Station Identity & Live Broadcast URL */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        اسم المحطة الإذاعية
                      </label>
                      <input
                        type="text"
                        value={form.radio_station_name}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_station_name: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        الوصف المختصر للإذاعة
                      </label>
                      <input
                        type="text"
                        value={form.radio_station_subtitle}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_station_subtitle: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        رابط شعار الإذاعة (يظهر في الصفحة المستقلة للإذاعة)
                      </label>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <input
                          type="text"
                          dir="ltr"
                          value={form.radio_logo_url}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              radio_logo_url: normalizeImageUrl(e.target.value),
                            }))
                          }
                          placeholder="https://... أو رابط صورة Google Drive للشعار"
                          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-left"
                        />
                        {isSafeUrl(normalizeImageUrl(form.radio_logo_url)) && (
                          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                            <img
                              src={normalizeImageUrl(form.radio_logo_url)}
                              alt="معاينة شعار الإذاعة"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain p-0.5"
                            />
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        اتركه فارغاً لاستخدام أيقونة المذياع الافتراضية، أو الصق رابط صورة مباشرة أو رابط مشاركة Google Drive.
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        رابط صورة مربع «يُبث الآن على الأثير» (اختياري — تظهر بجانب عنوان المقطع)
                      </label>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <input
                          type="text"
                          dir="ltr"
                          value={form.radio_on_air_image_url || ''}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              radio_on_air_image_url: normalizeImageUrl(e.target.value),
                            }))
                          }
                          placeholder="https://... أو رابط صورة Google Drive لمربع البث الآن"
                          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-left"
                        />
                        {isSafeUrl(normalizeImageUrl(form.radio_on_air_image_url || '')) && (
                          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                            <img
                              src={normalizeImageUrl(form.radio_on_air_image_url || '')}
                              alt="معاينة صورة البث الآن"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        تظهر هذه الصورة في صندوق «يُبث الآن على الأثير:» بصفحة الإذاعة المستقلة؛ وعند تركه فارغاً تظهر صورة الغلاف الخاصة بالمقطع أو أيقونة القرص الدوار.
                      </p>
                    </div>
                    <div className="sm:col-span-2 space-y-3">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        نص الشريط الإخباري أسفل مشغل الراديو
                      </label>
                      <input
                        type="text"
                        value={form.radio_ticker_text}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_ticker_text: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        <label className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.radio_ticker_marquee !== '0'}
                            onChange={() =>
                              setForm((f) => ({
                                ...f,
                                radio_ticker_marquee:
                                  f.radio_ticker_marquee === '0' ? '1' : '0',
                              }))
                            }
                            className="w-4 h-4 accent-[#1E40AF]"
                          />
                          <span>تفعيل الشريط المتحرك المتواصل للإهداءات والتعليقات</span>
                        </label>
                        <label className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.radio_ticker_include_requests !== '0'}
                            onChange={() =>
                              setForm((f) => ({
                                ...f,
                                radio_ticker_include_requests:
                                  f.radio_ticker_include_requests === '0' ? '1' : '0',
                              }))
                            }
                            className="w-4 h-4 accent-[#1E40AF]"
                          />
                          <span>دمج الإهداءات والاقتراحات المعتمدة تلقائياً بالتناوب داخل شريط الراديو</span>
                        </label>
                        <label className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.radio_ticker_include_comments !== '0'}
                            onChange={() =>
                              setForm((f) => ({
                                ...f,
                                radio_ticker_include_comments:
                                  f.radio_ticker_include_comments === '0' ? '1' : '0',
                              }))
                            }
                            className="w-4 h-4 accent-[#1E40AF]"
                          />
                          <span>دمج العبارات التشجيعية المعتمدة تلقائياً بالتناوب داخل شريط الراديو</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-blue-200/80 bg-blue-50/40">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            حجم خط صفحة الإذاعة المستقلة
                          </label>
                          <select
                            value={form.radio_font_scale || 'normal'}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, radio_font_scale: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                          >
                            <option value="compact">صغير ومدمج</option>
                            <option value="normal">عادي (الافتراضي)</option>
                            <option value="large">كبير ومريح للقراءة</option>
                            <option value="xlarge">كبير جداً وواضح</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            تكبير خط صندوق الإهداءات والاقتراحات
                          </label>
                          <select
                            value={form.radio_requests_font_scale || 'normal'}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, radio_requests_font_scale: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                          >
                            <option value="compact">صغير ومدمج</option>
                            <option value="normal">عادي (الافتراضي)</option>
                            <option value="large">كبير (+25%)</option>
                            <option value="xlarge">كبير جداً (+45%)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            سرعة الشريط المتحرك للإذاعة
                          </label>
                          <select
                            value={form.radio_ticker_speed || 'normal'}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, radio_ticker_speed: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                          >
                            <option value="slow">بطيء وهادئ</option>
                            <option value="normal">متوسط (الافتراضي)</option>
                            <option value="fast">سريع</option>
                          </select>
                        </div>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        رابط البث الإذاعي المباشر الحي (Zeno.fm / Icecast / MP3 Stream)
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={form.radio_live_stream_url}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_live_stream_url: e.target.value }))
                        }
                        placeholder="https://stream.zeno.fm/..."
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-left"
                      />
                      <label className="inline-flex items-center gap-2 mt-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.radio_live_active === '1'}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              radio_live_active: f.radio_live_active === '1' ? '0' : '1',
                            }))
                          }
                          className="w-3.5 h-3.5 accent-rose-600 rounded"
                        />
                        <span>تفعيل شارة «البث المباشر نشط الآن 🔴» للزوار</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        رابط مجلد أو ملفات Google Drive لصوتيات الإذاعة (تُشغَّل عشوائياً)
                      </label>
                      <textarea
                        rows={3}
                        dir="ltr"
                        value={form.radio_gdrive_audio_url}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_gdrive_audio_url: e.target.value }))
                        }
                        placeholder={'https://drive.google.com/drive/folders/...\nأو روابط ملفات صوتية (رابط في كل سطر)'}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs text-left leading-relaxed"
                      />
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        انسخ رابط مجلد Google Drive عام (Anyone with the link) يحتوي على ملفات أو مجلدات فرعية لصوتيات الإذاعة؛ سيتم قراءة جميع الملفات والمجلدات الفرعية حصرياً وتشغيلها عشوائياً بالتناوب مع الفواصل.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        رابط فاصل إذاعي / فواصل إعلانية (MP3/WAV أو مجلد Google Drive — عشوائي بين المقاطع)
                      </label>
                      <textarea
                        rows={3}
                        dir="ltr"
                        value={form.radio_jingle_url}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_jingle_url: e.target.value }))
                        }
                        placeholder={'https://drive.google.com/drive/folders/...\nأو رابط ملف MP3/WAV (رابط في كل سطر)'}
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs text-left leading-relaxed"
                      />
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        يدعم رابط مجلد Google Drive (مع مجلداته الفرعية) أو روابط مباشرة. يتم تشغيل ملف عشوائي من هذا المجلد كفاصل بين كل ملف وآخر من صوتيات الإذاعة.
                      </p>
                    </div>
                  </div>

                  {/* Radio Visual Themes Picker */}
                  <div className="space-y-3">
                    <div className="text-sm font-bold text-slate-900">
                      أشكال وثيمات مشغّل الراديو ({RADIO_THEME_OPTIONS.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {RADIO_THEME_OPTIONS.map((opt) => {
                        const selected = (form.radio_theme || 'studio-classic') === opt.id;
                        const previewTheme = resolveRadioTheme(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, radio_theme: opt.id }))}
                            className={`text-right p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                              selected
                                ? 'border-[#1E40AF] ring-2 ring-[#1E40AF]/20 bg-blue-50/40'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div
                              className={`h-9 rounded-lg px-3 flex items-center justify-between border ${previewTheme.barContainer} ${previewTheme.barBorder}`}
                            >
                              <span className="text-[11px] font-bold truncate">
                                إذاعة براعم الجنوب
                              </span>
                              <div className="flex items-center gap-1">
                                <span
                                  className="w-3 h-3 rounded-full border border-white/40"
                                  style={{ backgroundColor: opt.swatch[0] }}
                                />
                                <span
                                  className="w-3 h-3 rounded-full border border-white/40"
                                  style={{ backgroundColor: opt.swatch[1] }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {opt.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Radio Categories & Subcategories Selector */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          تحديد المحاور الرئيسية والفرعية التي يعرضها الراديو
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          إذا تركت كل الخانات غير محددة، سيبث الراديو تلقائياً مقاطع «الإذاعة المدرسية» و«Club Media».
                        </p>
                      </div>
                      {radioCategoryIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setRadioCategoryIds([])}
                          className="text-xs text-rose-700 hover:underline cursor-pointer"
                        >
                          إعادة للاختيار التلقائي (الإذاعة + Club Media)
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {categories
                        .filter((c) => c.parent_id === null)
                        .map((mainCat) => {
                          const subs = categories.filter((s) => s.parent_id === mainCat.id);
                          const mainChecked = radioCategoryIds.includes(mainCat.id);
                          return (
                            <div
                              key={mainCat.id}
                              className="p-3 rounded-xl border border-slate-200 bg-white space-y-2"
                            >
                              <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={mainChecked}
                                  onChange={() => toggleRadioCategoryId(mainCat.id)}
                                  className="w-4 h-4 accent-[#1E40AF] rounded"
                                />
                                <span>{mainCat.name}</span>
                              </label>
                              {subs.length > 0 && (
                                <div className="pr-6 space-y-1 border-r-2 border-slate-100">
                                  {subs.map((sub) => (
                                    <label
                                      key={sub.id}
                                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={mainChecked || radioCategoryIds.includes(sub.id)}
                                        disabled={mainChecked}
                                        onChange={() => toggleRadioCategoryId(sub.id)}
                                        className="w-3.5 h-3.5 accent-[#1E40AF] rounded"
                                      />
                                      <span>{sub.name}</span>
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Extra Broadcast Options */}
                  <div className="space-y-3">
                    <div className="text-sm font-bold text-slate-900">
                      إضافات وخصائص البث الإذاعي
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSettingEnabled(form.radio_effects_enabled)}
                            onChange={() => toggleFlag('radio_effects_enabled')}
                            className="w-4 h-4 accent-[#1E40AF] rounded"
                          />
                          <span>تفعيل الفواصل والمؤثرات الإذاعية بين المقاطع</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => playRadioTransitionStinger()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                        >
                          <Sparkles className="w-3 h-3 text-[#1E40AF]" />
                          <span>تجربة الفاصل</span>
                        </button>
                      </div>

                      <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSettingEnabled(form.radio_shuffle_enabled)}
                          onChange={() => toggleFlag('radio_shuffle_enabled')}
                          className="w-4 h-4 accent-[#1E40AF] rounded"
                        />
                        <span>عرض وبث المقاطع الصوتية عشوائياً تلقائياً</span>
                      </label>

                      <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSettingEnabled(form.radio_show_visualizer)}
                          onChange={() => toggleFlag('radio_show_visualizer')}
                          className="w-4 h-4 accent-[#1E40AF] rounded"
                        />
                        <span>إظهار مؤشر الموجات الصوتية المتحرك (Visualizer)</span>
                      </label>

                      <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSettingEnabled(form.radio_include_video_as_audio)}
                          onChange={() => toggleFlag('radio_include_video_as_audio')}
                          className="w-4 h-4 accent-[#1E40AF] rounded"
                        />
                        <span>تشغيل الفيديوهات في المحاور المحددة على شكل صوت بالراديو</span>
                      </label>

                      <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.radio_sleep_timer_enabled !== '0'}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              radio_sleep_timer_enabled:
                                f.radio_sleep_timer_enabled === '0' ? '1' : '0',
                            }))
                          }
                          className="w-4 h-4 accent-[#1E40AF] rounded"
                        />
                        <span>تفعيل مؤقت الإيقاف التلقائي (Sleep Timer) بصفحة الإذاعة</span>
                      </label>

                      <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.radio_speed_control_enabled !== '0'}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              radio_speed_control_enabled:
                                f.radio_speed_control_enabled === '0' ? '1' : '0',
                            }))
                          }
                          className="w-4 h-4 accent-[#1E40AF] rounded"
                        />
                        <span>تفعيل التحكم في سرعة التشغيل (0.75x — 2x) بصفحة الإذاعة</span>
                      </label>
                    </div>

                    {/* Jingle Frequency & Station Frequency Badge */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          وتيرة تشغيل الفواصل الإذاعية بين المقاطع
                        </label>
                        <select
                          value={form.radio_jingle_frequency || '1'}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, radio_jingle_frequency: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        >
                          <option value="1">بعد كل مقطع صوتي (كل 1 مقطع)</option>
                          <option value="2">بعد كل مقطعين صوتيين (كل 2 مقطع)</option>
                          <option value="3">بعد كل 3 مقاطع صوتية (كل 3 مقاطع)</option>
                        </select>
                      </div>

                      <div className="md:col-span-2 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.radio_badge_visible !== '0'}
                              onChange={() =>
                                setForm((f) => ({
                                  ...f,
                                  radio_badge_visible:
                                    f.radio_badge_visible === '0' ? '1' : '0',
                                }))
                              }
                              className="w-4 h-4 accent-[#1E40AF] rounded"
                            />
                            <span>إظهار شارة التردد أعلى صفحة الإذاعة المستقلة</span>
                          </label>
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          value={form.radio_badge_text}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, radio_badge_text: e.target.value }))
                          }
                          placeholder="98.4 FM • ON AIR"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-left"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Weekly Radio Schedule Editor */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-[#1E40AF]" />
                      <span>جدول البرامج الإذاعية الأسبوعي (الصفحة المستقلة)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      اعرض للزوار مواعيد الفقرات والبودكاست الأسبوعي لإذاعة براعم الجنوب، مع اختيار موضع الجدول وشكله.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.radio_schedule_enabled === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            radio_schedule_enabled: f.radio_schedule_enabled === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار جدول البرامج الأسبوعي</span>
                    </label>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان الجدول
                      </label>
                      <input
                        type="text"
                        value={form.radio_schedule_title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_schedule_title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        موضع الجدول في صفحة الإذاعة
                      </label>
                      <select
                        value={form.radio_schedule_placement || 'below_player'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_schedule_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="below_player">أسفل المشغل</option>
                        <option value="side_panel">عمود جانبي بجانب المشغل</option>
                        <option value="collapsible">قسم قابل للفتح والطي</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        شكل العرض
                      </label>
                      <select
                        value={form.radio_schedule_style || 'grid'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_schedule_style: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="grid">شبكة بطاقات</option>
                        <option value="list">قائمة تفصيلية</option>
                        <option value="compact">جدول مدمج</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        حلقات وبرامج الأسبوع ({scheduleList.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setScheduleList(DEFAULT_RADIO_SCHEDULE)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>استعادة الافتراضي</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setScheduleList((prev) => [
                              ...prev,
                              {
                                id: `sch-${Date.now()}`,
                                day: 'السبت',
                                time_slot: '10:00 - 10:30',
                                program_name: '',
                                host_name: '',
                                description: '',
                                enabled: true,
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة موعد برنامج</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {scheduleList.map((slot, idx) => (
                        <div
                          key={slot.id}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={slot.enabled !== false}
                                onChange={() =>
                                  setScheduleList((prev) =>
                                    prev.map((s, i) =>
                                      i === idx ? { ...s, enabled: !(s.enabled !== false) } : s
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-[#1E40AF]"
                              />
                              <span>البرنامج #{idx + 1}</span>
                            </label>
                            <ConfirmDeleteDropdown
                              message={`هل تريد حذف البرنامج «${slot.program_name || idx + 1}»؟`}
                              onConfirm={() =>
                                setScheduleList((prev) => prev.filter((_, i) => i !== idx))
                              }
                              renderTrigger={({ onClick }) => (
                                <button
                                  type="button"
                                  onClick={onClick}
                                  className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="حذف البرنامج"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            <input
                              type="text"
                              value={slot.day}
                              onChange={(e) =>
                                setScheduleList((prev) =>
                                  prev.map((s, i) => (i === idx ? { ...s, day: e.target.value } : s))
                                )
                              }
                              placeholder="اليوم (مثال: الإثنين)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="text"
                              value={slot.time_slot}
                              onChange={(e) =>
                                setScheduleList((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, time_slot: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="التوقيت (08:15 - 08:30)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="text"
                              value={slot.program_name}
                              onChange={(e) =>
                                setScheduleList((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, program_name: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="اسم البرنامج الإذاعي *"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="text"
                              value={slot.host_name}
                              onChange={(e) =>
                                setScheduleList((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, host_name: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="المقدّم / النادي"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                          </div>

                          <input
                            type="text"
                            value={slot.description}
                            onChange={(e) =>
                              setScheduleList((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, description: e.target.value } : s
                                )
                              )
                            }
                            placeholder="نبذة مختصرة عن فقرات البرنامج..."
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Shortcut Banner to Dedicated Community Moderation Tab */}
                <section className="bg-blue-50/60 border border-blue-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquareHeart className="w-5 h-5 text-rose-600" />
                      <span>مراجعة صندوق الإهداءات والاقتراحات الإذاعية</span>
                    </h2>
                    <p className="text-xs text-slate-600">
                      تُدار جميع إعدادات صندوق الإهداءات والاقتراحات والموافقة عليها الآن ضمن تبويب «التعليقات والإهداءات والأوسمة والروابط» (يوجد حالياً {radioRequestsList.filter((r) => r.status === 'pending').length} رسالة بانتظار المراجعة).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('community')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E3A8A] cursor-pointer shrink-0"
                  >
                    <MessageSquareHeart className="w-4 h-4" />
                    <span>الانتقال إلى التحكم في الإهداءات والتعليقات</span>
                  </button>
                </section>
              </div>
            )}

            {/* TAB 4: About Platform, Supervisor & FAQ */}
            {activeTab === 'about' && (
              <div className="space-y-6">
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    محتوى صفحة «حول المنصة» والتعريف والأهداف
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        تسمية زر «حول المنصة» في الأسفل
                      </label>
                      <input
                        type="text"
                        value={form.about_button_label}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, about_button_label: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        عنوان صفحة حول المنصة
                      </label>
                      <input
                        type="text"
                        value={form.about_title}
                        onChange={(e) => setForm((f) => ({ ...f, about_title: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      تعريف المنصة
                    </label>
                    <textarea
                      rows={4}
                      value={form.about_definition}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, about_definition: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        محتويات المنصة (عنصر واحد في كل سطر)
                      </label>
                      <textarea
                        rows={6}
                        value={form.about_contents}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, about_contents: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        أهداف المنصة التربوية (هدف واحد في كل سطر)
                      </label>
                      <textarea
                        rows={6}
                        value={form.about_objectives}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, about_objectives: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm leading-relaxed"
                      />
                    </div>
                  </div>
                </section>

                {/* Supervisor Section */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    المشرف على المنصة
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        اسم المشرف على المنصة
                      </label>
                      <input
                        type="text"
                        value={form.supervisor_name}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, supervisor_name: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        الصفة / المهمة التربوية
                      </label>
                      <input
                        type="text"
                        value={form.supervisor_title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, supervisor_title: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      نبذة عن مهام الإشراف
                    </label>
                    <textarea
                      rows={2}
                      value={form.supervisor_bio}
                      onChange={(e) => setForm((f) => ({ ...f, supervisor_bio: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </section>

                {/* Dynamic FAQ Editor */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        الأسئلة والأجوبة الشائعة (FAQ)
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        يمكنك تعديل الأسئلة الحالية أو إضافة أسئلة جديدة لصفحة «حول المنصة».
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFaqItems((prev) => [...prev, { question: '', answer: '' }])
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة سؤال جديد</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {faqItems.map((faq, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-600">
                            السؤال {idx + 1}
                          </span>
                          <ConfirmDeleteDropdown
                            message={`هل تريد مسح السؤال رقم ${idx + 1}؟`}
                            onConfirm={() =>
                              setFaqItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            renderTrigger={({ onClick }) => (
                              <button
                                type="button"
                                onClick={onClick}
                                className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            )}
                          />
                        </div>
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) =>
                            setFaqItems((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, question: e.target.value } : item
                              )
                            )
                          }
                          placeholder="اكتب نص السؤال..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            setFaqItems((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, answer: e.target.value } : item
                              )
                            )
                          }
                          placeholder="اكتب الإجابة التوضيحية..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 6: Community, Series, Clubs, Competitions, Moderation & Governance */}
            {activeTab === 'community' && (
              <div className="space-y-6">
                {/* 1. Encouraging Comments Settings & Moderation Queue */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-[#1E40AF]" />
                      <span>العبارات التشجيعية الخاضعة للمراجعة ومراقبة التعليقات</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      يتيح للأسر والأساتذة كتابة عبارات تشجيعية أسفل الإنتاجات، ولا تظهر للزوار إلا بعد اعتمادها من هنا.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.comments_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            comments_enabled: f.comments_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل صندوق الكلمات التشجيعية</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.comments_show_role !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            comments_show_role: f.comments_show_role === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار صفة الكاتب (ولي أمر / أستاذ)</span>
                    </label>
                    <label className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.comments_auto_approve === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            comments_auto_approve: f.comments_auto_approve === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-amber-600"
                      />
                      <span>نشر فوري دون انتظار المراجعة</span>
                    </label>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان قسم التشجيعات
                      </label>
                      <input
                        type="text"
                        value={form.comments_title}
                        onChange={(e) => setForm((f) => ({ ...f, comments_title: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        مكان الظهور في صفحة العمل
                      </label>
                      <select
                        value={form.comments_placement || 'below_details'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, comments_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="below_details">أسفل بطاقة تفاصيل العمل (الافتراضي)</option>
                        <option value="below_player">مباشرة أسفل المشغل</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        شكل عرض التعليقات
                      </label>
                      <select
                        value={form.comments_style || 'cards'}
                        onChange={(e) => setForm((f) => ({ ...f, comments_style: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="cards">بطاقات واضحة ومنفصلة</option>
                        <option value="compact">قائمة مدمجة</option>
                        <option value="timeline">خط زمني أنيق</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        الحد الأقصى للتعليقات الظاهرة
                      </label>
                      <select
                        value={form.comments_limit || '20'}
                        onChange={(e) => setForm((f) => ({ ...f, comments_limit: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="10">10 تعليقات</option>
                        <option value="20">20 تعليقاً</option>
                        <option value="40">40 تعليقاً</option>
                        <option value="100">100 تعليق</option>
                      </select>
                    </div>
                  </div>

                  {/* Comments Moderation Queue */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'all', label: `الكل (${commentsList.length})` },
                            {
                              id: 'pending',
                              label: `قيد المراجعة (${commentsList.filter((c) => c.status === 'pending').length})`,
                            },
                            {
                              id: 'approved',
                              label: `معتمد (${commentsList.filter((c) => c.status === 'approved').length})`,
                            },
                            {
                              id: 'rejected',
                              label: `مرفوض (${commentsList.filter((c) => c.status === 'rejected').length})`,
                            },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setCommentsFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                              commentsFilter === tab.id
                                ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={loadComments}
                        disabled={commentsLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{commentsLoading ? 'جاري التحديث...' : 'تحديث التعليقات'}</span>
                      </button>
                    </div>

                    {commentsList.filter(
                      (c) => commentsFilter === 'all' || c.status === commentsFilter
                    ).length === 0 ? (
                      <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                        لا توجد عبارات تشجيعية في هذه القائمة حالياً.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                        {commentsList
                          .filter(
                            (c) => commentsFilter === 'all' || c.status === commentsFilter
                          )
                          .map((c) => {
                            const badge =
                              c.status === 'approved'
                                ? { label: 'معتمد ومنشور', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                                : c.status === 'rejected'
                                  ? { label: 'مرفوض', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                                  : { label: 'قيد المراجعة', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
                            const busy = commentActionId === c.id;
                            return (
                              <div
                                key={c.id}
                                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                                      {c.author_name}
                                    </span>
                                    {c.author_role && (
                                      <span className="text-[11px] text-slate-500">
                                        ({c.author_role})
                                      </span>
                                    )}
                                    <span className={`text-[11px] px-2 py-0.5 rounded border ${badge.cls}`}>
                                      {badge.label}
                                    </span>
                                    {c.work_title && (
                                      <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-[#1E40AF] border border-blue-100">
                                        على: {c.work_title}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-slate-400 font-mono" dir="ltr">
                                    {c.created_at.slice(0, 16).replace('T', ' ')}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200/80">
                                  {c.message}
                                </p>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                  {c.status !== 'approved' && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleUpdateCommentStatus(c.id, 'approved')}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>اعتماد ونشر</span>
                                    </button>
                                  )}
                                  {c.status !== 'rejected' && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleUpdateCommentStatus(c.id, 'rejected')}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-medium hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>رفض</span>
                                    </button>
                                  )}
                                  <ConfirmDeleteDropdown
                                    message="هل تريد حذف هذه العبارة التشجيعية نهائياً؟"
                                    onConfirm={() => handleDeleteComment(c.id)}
                                    renderTrigger={({ onClick }) => (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={onClick}
                                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>حذف</span>
                                      </button>
                                    )}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </section>

                {/* 2. Series & Playlists System */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <ListOrdered className="w-5 h-5 text-[#1E40AF]" />
                        <span>نظام السلاسل وقوائم التشغيل التعليمية (/series)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تجميع الأعمال المترابطة في سلاسل مرتبة مع أزرار «الحلقة التالية» و«الحلقة السابقة» داخل مشغل كل عمل.
                      </p>
                    </div>
                    <a
                      href="/series"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة صفحة السلاسل</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.series_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            series_enabled: f.series_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل نظام السلاسل</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.series_show_in_nav !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            series_show_in_nav: f.series_show_in_nav === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار رابط السلاسل بالقائمة</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.series_show_count !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            series_show_count: f.series_show_count === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>عرض عدد الحلقات</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.series_show_description !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            series_show_description:
                              f.series_show_description === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>عرض وصف السلسلة</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان قسم السلاسل
                      </label>
                      <input
                        type="text"
                        value={form.series_title}
                        onChange={(e) => setForm((f) => ({ ...f, series_title: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        مكان الظهور بالرئيسية
                      </label>
                      <select
                        value={form.series_placement || 'home_bottom'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, series_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="home_top">أعلى الصفحة الرئيسية</option>
                        <option value="home_bottom">أسفل الصفحة الرئيسية</option>
                        <option value="both">أعلى وأسفل الصفحة الرئيسية</option>
                        <option value="page_only">في صفحة السلاسل المستقلة فقط</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        موقعها في القائمة العلوية
                      </label>
                      <select
                        value={form.series_nav_position || 'after_audio'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, series_nav_position: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="start">في بداية القائمة (بعد الرئيسية)</option>
                        <option value="after_audio">بعد قسم الإذاعة المدرسية</option>
                        <option value="middle">في منتصف القائمة العلوية</option>
                        <option value="before_about">قبل رابط «حول المنصة»</option>
                        <option value="end">في نهاية القائمة العلوية</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        شكل العرض
                      </label>
                      <select
                        value={form.series_style || 'cards'}
                        onChange={(e) => setForm((f) => ({ ...f, series_style: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="cards">بطاقات مرئية مع غلاف</option>
                        <option value="list">قائمة تفصيلية</option>
                        <option value="compact">شبكة مدمجة</option>
                      </select>
                    </div>
                  </div>

                  {/* Series CRUD List */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        قائمة السلاسل التربوية ({seriesList.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSeriesList(DEFAULT_SERIES_ITEMS)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>استعادة الافتراضية</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSeriesList((prev) => [
                              ...prev,
                              {
                                id: `series-${Date.now()}`,
                                title: '',
                                description: '',
                                cover_url: '',
                                media_url: '',
                                accent_color: '#1E40AF',
                                enabled: true,
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة سلسلة جديدة</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {seriesList.map((sr, idx) => (
                        <div
                          key={sr.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sr.enabled !== false}
                                onChange={() =>
                                  setSeriesList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, enabled: !(x.enabled !== false) } : x
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-[#1E40AF]"
                              />
                              <span>سلسلة #{idx + 1}</span>
                              <span dir="ltr" className="text-[11px] font-mono text-slate-400">
                                ({sr.id})
                              </span>
                            </label>
                            <ConfirmDeleteDropdown
                              message={`هل تريد حذف السلسلة «${sr.title || idx + 1}»؟`}
                              onConfirm={() =>
                                setSeriesList((prev) => prev.filter((_, i) => i !== idx))
                              }
                              renderTrigger={({ onClick }) => (
                                <button
                                  type="button"
                                  onClick={onClick}
                                  className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              value={sr.title}
                              onChange={(e) =>
                                setSeriesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, title: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="اسم السلسلة *"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={sr.cover_url}
                              onChange={(e) =>
                                setSeriesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, cover_url: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="رابط صورة الغلاف (اختياري)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                            />
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white">
                              <span className="text-xs text-slate-600">لون الشارة:</span>
                              <input
                                type="color"
                                value={/^#[0-9a-fA-F]{6}$/.test(sr.accent_color || '') ? sr.accent_color : '#1E40AF'}
                                onChange={(e) =>
                                  setSeriesList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, accent_color: e.target.value } : x
                                    )
                                  )
                                }
                                className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                              />
                            </div>
                          </div>
                          <input
                            type="text"
                            value={sr.description}
                            onChange={(e) =>
                              setSeriesList((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, description: e.target.value } : x
                                )
                              )
                            }
                            placeholder="وصف موجز لمحور السلسلة وحلقاتها..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-slate-600">
                              رابط Google Drive أو الروابط المباشرة لمواد السلسلة (رابط في كل سطر — اختياري)
                            </label>
                            <textarea
                              rows={2}
                              dir="ltr"
                              value={sr.media_url || ''}
                              onChange={(e) =>
                                setSeriesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, media_url: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="https://drive.google.com/drive/folders/... أو رابط ملف صوتي/فيديو/YouTube"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left font-mono"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 2B. Radio Dedications & Suggestions Moderation + Settings */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquareHeart className="w-5 h-5 text-rose-600" />
                      <span>صندوق الإهداءات والاقتراحات الإذاعية ومراجعة الرسائل</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      التحكم الكامل في استقبال إهداءات واقتراحات الإذاعة المدرسية، تكبير الخط، دمجها بالشريط المتحرك، واعتمادها قبل النشر.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.radio_requests_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            radio_requests_enabled: f.radio_requests_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل صندوق الإهداءات والاقتراحات</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.radio_requests_show_approved !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            radio_requests_show_approved:
                              f.radio_requests_show_approved === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>عرض الرسائل المعتمدة للزوار</span>
                    </label>
                    <label className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.radio_requests_auto_approve === '1'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            radio_requests_auto_approve:
                              f.radio_requests_auto_approve === '1' ? '0' : '1',
                          }))
                        }
                        className="w-4 h-4 accent-amber-600"
                      />
                      <span>اعتماد ونشر الإهداءات تلقائياً (دون انتظار)</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان صندوق الإهداءات
                      </label>
                      <input
                        type="text"
                        value={form.radio_requests_title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_requests_title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        موضع الصندوق بصفحة الإذاعة
                      </label>
                      <select
                        value={form.radio_requests_placement || 'radio_bottom'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_requests_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="radio_bottom">أسفل مشغل الإذاعة</option>
                        <option value="radio_side">بجانب مشغل الإذاعة</option>
                        <option value="floating_btn">زر عائم بزاوية صفحة الإذاعة</option>
                        <option value="both">بجانب المشغل / أسفل الصفحة مع زر عائم</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        نمط التصميم
                      </label>
                      <select
                        value={form.radio_requests_style || 'glass'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_requests_style: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="glass">زجاجي متكامل مع الإذاعة</option>
                        <option value="card">بطاقة قياسية واضحة</option>
                        <option value="compact">مدمج ومختصر</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        حجم خط صندوق الإهداءات
                      </label>
                      <select
                        value={form.radio_requests_font_scale || 'normal'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, radio_requests_font_scale: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="compact">صغير ومدمج</option>
                        <option value="normal">عادي (الافتراضي)</option>
                        <option value="large">كبير (+25%)</option>
                        <option value="xlarge">كبير جداً (+45%)</option>
                      </select>
                    </div>
                  </div>

                  {/* Radio Moderation Queue */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'all', label: `الكل (${radioRequestsList.length})` },
                            {
                              id: 'pending',
                              label: `قيد المراجعة (${radioRequestsList.filter((r) => r.status === 'pending').length})`,
                            },
                            {
                              id: 'approved',
                              label: `معتمد (${radioRequestsList.filter((r) => r.status === 'approved').length})`,
                            },
                            {
                              id: 'rejected',
                              label: `مرفوض (${radioRequestsList.filter((r) => r.status === 'rejected').length})`,
                            },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setRadioRequestsFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                              radioRequestsFilter === tab.id
                                ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={loadRadioRequests}
                        disabled={radioRequestsLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{radioRequestsLoading ? 'جاري التحديث...' : 'تحديث الرسائل'}</span>
                      </button>
                    </div>

                    {radioRequestsList.filter(
                      (r) => radioRequestsFilter === 'all' || r.status === radioRequestsFilter
                    ).length === 0 ? (
                      <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                        لا توجد رسائل إهداء أو اقتراحات في هذه القائمة حالياً.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                        {radioRequestsList
                          .filter(
                            (r) =>
                              radioRequestsFilter === 'all' || r.status === radioRequestsFilter
                          )
                          .map((req) => {
                            const statusBadge =
                              req.status === 'approved'
                                ? { label: 'معتمد ومنشور', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                                : req.status === 'rejected'
                                  ? { label: 'مرفوض', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                                  : { label: 'بانتظار المراجعة', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
                            const typeLabel =
                              req.request_type === 'dedication'
                                ? 'إهداء وتحية'
                                : 'اقتراح فقرة';
                            const busyRow = radioRequestActionId === req.id;

                            return (
                              <div
                                key={req.id}
                                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                                      {req.sender_name}
                                    </span>
                                    {req.sender_role && (
                                      <span className="text-[11px] text-slate-500">
                                        ({req.sender_role})
                                      </span>
                                    )}
                                    <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-[#1E40AF] border border-blue-200">
                                      {typeLabel}
                                    </span>
                                    <span className={`text-[11px] px-2 py-0.5 rounded border ${statusBadge.cls}`}>
                                      {statusBadge.label}
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-slate-400 font-mono" dir="ltr">
                                    {req.created_at.slice(0, 16).replace('T', ' ')}
                                  </span>
                                </div>

                                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200/80">
                                  {req.message}
                                </p>

                                <div className="flex flex-wrap items-center justify-end gap-2">
                                  {req.status !== 'approved' && (
                                    <button
                                      type="button"
                                      disabled={busyRow}
                                      onClick={() => handleUpdateRadioRequestStatus(req.id, 'approved')}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>اعتماد ونشر</span>
                                    </button>
                                  )}
                                  {req.status !== 'rejected' && (
                                    <button
                                      type="button"
                                      disabled={busyRow}
                                      onClick={() => handleUpdateRadioRequestStatus(req.id, 'rejected')}
                                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-medium hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>رفض</span>
                                    </button>
                                  )}
                                  <ConfirmDeleteDropdown
                                    message="هل تريد حذف هذه الرسالة نهائياً؟"
                                    onConfirm={() => handleDeleteRadioRequest(req.id)}
                                    renderTrigger={({ onClick }) => (
                                      <button
                                        type="button"
                                        disabled={busyRow}
                                        onClick={onClick}
                                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>حذف</span>
                                      </button>
                                    )}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </section>

                {/* 2C. Automatic Student Achievement Badges */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-600" />
                        <span>التحكم في أوسمة وشارات الإنجاز التلقائية للتلاميذ</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تُمنح هذه الأوسمة البصرية تلقائياً في صفحة التلميذ وبجانب اسمه وصورته حسب إنتاجه ومشاركته في الأندية والمسابقات.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBadgeRulesList(DEFAULT_STUDENT_BADGES)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>استعادة الأوسمة السبعة الافتراضية</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setBadgeRulesList((prev) => [
                            ...prev,
                            {
                              id: `badge-${Date.now()}`,
                              label: '',
                              description: '',
                              icon: 'award',
                              accent_color: '#1E40AF',
                              metric_key: 'total_works',
                              threshold: 2,
                              enabled: true,
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة وسام مخصص</span>
                      </button>
                    </div>
                  </div>

                  <label className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={form.student_badges_enabled !== '0'}
                      onChange={() =>
                        setForm((f) => ({
                          ...f,
                          student_badges_enabled:
                            f.student_badges_enabled === '0' ? '1' : '0',
                        }))
                      }
                      className="w-4 h-4 accent-amber-600"
                    />
                    <span>تفعيل عرض أوسمة وشارات الإنجاز التلقائية بجانب أسماء وصور التلاميذ</span>
                  </label>

                  <div className="space-y-3">
                    {badgeRulesList.map((badge, idx) => (
                      <div
                        key={badge.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={badge.enabled !== false}
                              onChange={() =>
                                setBadgeRulesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, enabled: !(x.enabled !== false) } : x
                                  )
                                )
                              }
                              className="w-4 h-4 accent-[#1E40AF]"
                            />
                            <span
                              style={{ backgroundColor: badge.accent_color || '#1E40AF' }}
                              className="w-3 h-3 rounded-full inline-block"
                            />
                            <span>الوسام #{idx + 1}: {badge.label || 'جديد'}</span>
                          </label>
                          <ConfirmDeleteDropdown
                            message={`هل تريد حذف الوسام «${badge.label || idx + 1}»؟`}
                            onConfirm={() =>
                              setBadgeRulesList((prev) => prev.filter((_, i) => i !== idx))
                            }
                            renderTrigger={({ onClick }) => (
                              <button
                                type="button"
                                onClick={onClick}
                                className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              اسم الوسام / الشارة *
                            </label>
                            <input
                              type="text"
                              value={badge.label}
                              onChange={(e) =>
                                setBadgeRulesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, label: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="مثال: صوت الإذاعة"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              المعيار / التفاعل المرتبط
                            </label>
                            <select
                              value={badge.metric_key}
                              onChange={(e) =>
                                setBadgeRulesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx
                                      ? { ...x, metric_key: e.target.value as StudentBadgeMetricKey }
                                      : x
                                  )
                                )
                              }
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                            >
                              {Object.entries(BADGE_METRIC_LABELS).map(([k, lbl]) => (
                                <option key={k} value={k}>
                                  {lbl}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              الحد الأدنى للاستحقاق
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={500}
                              value={badge.threshold}
                              onChange={(e) =>
                                setBadgeRulesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx
                                      ? { ...x, threshold: Math.max(1, Number(e.target.value) || 1) }
                                      : x
                                  )
                                )
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-center tabular-nums"
                            />
                          </div>
                          <div className="flex items-end gap-2">
                            <div className="flex-1">
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                الأيقونة
                              </label>
                              <select
                                value={badge.icon || 'award'}
                                onChange={(e) =>
                                  setBadgeRulesList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, icon: e.target.value } : x
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                              >
                                <option value="mic">ميكروفون (صوت الإذاعة)</option>
                                <option value="flask">مختبر (رائد التجارب)</option>
                                <option value="users">نادي (عضو نشط)</option>
                                <option value="star">نجمة (نجم المسابقة)</option>
                                <option value="trophy">كأس (بطل التحدي)</option>
                                <option value="award">وسام (شارة التفوق)</option>
                                <option value="sparkles">بريق (شارة التميز)</option>
                              </select>
                            </div>
                            <input
                              type="color"
                              value={
                                /^#[0-9a-fA-F]{6}$/.test(badge.accent_color || '')
                                  ? badge.accent_color
                                  : '#1E40AF'
                              }
                              onChange={(e) =>
                                setBadgeRulesList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, accent_color: e.target.value } : x
                                  )
                                )
                              }
                              title="لون الوسام"
                              className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer shrink-0"
                            />
                          </div>
                        </div>

                        <input
                          type="text"
                          value={badge.description}
                          onChange={(e) =>
                            setBadgeRulesList((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, description: e.target.value } : x
                              )
                            )
                          }
                          placeholder="وصف موجز لطريقة نيل هذا الوسام..."
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* 2D. WhatsApp Rich Link Previews (OpenGraph) */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Share2 className="w-5 h-5 text-emerald-600" />
                      <span>معاينة وترويج روابط الواتساب والشبكات (Rich Link Previews)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      توليد بطاقة معاينة تلقائية غنية (OpenGraph + زر مشاركة واتساب) تحتوي على صورة الموضوع وعنوانه واسم التلميذ عند مشاركة روابط مثل /audio/128/nature في مجموعات الآباء والأساتذة.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.whatsapp_preview_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            whatsapp_preview_enabled:
                              f.whatsapp_preview_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <span>تفعيل بطاقات معاينة الواتساب وزر المشاركة</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.whatsapp_preview_include_student !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            whatsapp_preview_include_student:
                              f.whatsapp_preview_include_student === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار اسم التلميذ داخل عنوان المعاينة</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.whatsapp_preview_include_category !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            whatsapp_preview_include_category:
                              f.whatsapp_preview_include_category === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار اسم الركن أو التصنيف في المعاينة</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        بادئة وصف رابط المشاركة على واتساب
                      </label>
                      <input
                        type="text"
                        value={form.whatsapp_preview_description_prefix || ''}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            whatsapp_preview_description_prefix: e.target.value,
                          }))
                        }
                        placeholder="شاهد إبداعاً طلابياً جديداً على منصة المؤسسة:"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        الصورة الاحتياطية عند غياب غلاف الموضوع (رابط مباشر أو Google Drive)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={form.whatsapp_preview_fallback_image || ''}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            whatsapp_preview_fallback_image: e.target.value,
                          }))
                        }
                        placeholder="/src/assets/images/hero_school_cover_1795563098821.jpg"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                      />
                    </div>
                  </div>

                  {/* Interactive WhatsApp Preview Card Simulator */}
                  <div className="p-4 rounded-xl border border-emerald-200 bg-[#efeae2] space-y-2">
                    <div className="text-[11px] font-bold text-emerald-900">
                      معاينة تقريبية لشكل الرابط عند مشاركته في مجموعة واتساب:
                    </div>
                    <div className="max-w-md rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                      <div className="flex items-stretch gap-3 p-2.5 bg-slate-50 border-b border-slate-100">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                          {isSafeUrl(
                            normalizeImageUrl(
                              form.whatsapp_preview_fallback_image || form.hero_cover_url
                            )
                          ) && (
                            <img
                              src={normalizeImageUrl(
                                form.whatsapp_preview_fallback_image || form.hero_cover_url
                              )}
                              alt="معاينة واتساب"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">
                            أصوات الطبيعة في فصل الربيع
                            {form.whatsapp_preview_include_student !== '0'
                              ? ' — التلميذة سلمى العلوي'
                              : ''}
                          </div>
                          <div className="text-[11px] text-slate-600 line-clamp-2">
                            {form.whatsapp_preview_description_prefix ||
                              'شاهد إبداعاً طلابياً جديداً على منصة المؤسسة:'}{' '}
                            {form.whatsapp_preview_include_category !== '0'
                              ? 'الإذاعة المدرسية • '
                              : ''}
                            {form.platform_title}
                          </div>
                          <div dir="ltr" className="text-[10px] text-emerald-700 truncate text-right font-mono">
                            /audio/128/nature
                          </div>
                        </div>
                      </div>
                      <div className="px-3 py-1.5 text-[11px] text-[#075e54] font-medium truncate" dir="ltr">
                        {typeof window !== 'undefined' ? window.location.origin : 'https://school.pages.dev'}
                        /audio/128/nature
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2E. Scheduled Publishing, Audit Log & Administrative Term Reports */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                      <span>جدولة النشر، سجل العمليات، وإعدادات التقرير الفصلي</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      تخصيص صلاحيات وسجل الرقابة وتنسيق التقرير الإداري الفصلي (Excel / PDF) الموجه لمجالس المؤسسة.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.scheduled_publishing_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            scheduled_publishing_enabled:
                              f.scheduled_publishing_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل جدولة النشر التلقائي المستقبلي</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.audit_log_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            audit_log_enabled: f.audit_log_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تسجيل حركات الإضافة والتعديل في سجل العمليات</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.dashboard_show_audit_log !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            dashboard_show_audit_log:
                              f.dashboard_show_audit_log === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>عرض سجل العمليات في الرئيسية الإدارية</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عدد السجلات المعروضة في لوحة التحكم
                      </label>
                      <select
                        value={form.audit_log_limit || '25'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, audit_log_limit: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="10">آخر 10 عمليات</option>
                        <option value="25">آخر 25 عملية</option>
                        <option value="50">آخر 50 عملية</option>
                        <option value="100">آخر 100 عملية</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان/دورة التقرير الفصلي
                      </label>
                      <input
                        type="text"
                        value={form.report_term_label}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, report_term_label: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        توقيع إدارة المؤسسة في التقرير
                      </label>
                      <input
                        type="text"
                        value={form.report_director_name}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, report_director_name: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.report_include_stats !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            report_include_stats: f.report_include_stats === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-emerald-700"
                      />
                      <span>تضمين جداول المستويات والأندية بالتقرير</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.report_include_students !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            report_include_students:
                              f.report_include_students === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-emerald-700"
                      />
                      <span>تضمين قائمة أنشط التلاميذ المبدعين</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.report_include_works !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            report_include_works: f.report_include_works === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-emerald-700"
                      />
                      <span>تضمين جرد الإنتاجات والتشجيعات</span>
                    </label>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 4: Independent School Clubs (/clubs) */}
            {activeTab === 'clubs' && (
              <div className="space-y-6">
                {/* 3. Independent School Clubs (/clubs) */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-5 h-5 text-[#1E40AF]" />
                        <span>ملفات الأندية المدرسية المستقلة (/clubs)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        صفحة مخصصة لكل نادٍ مدرسي تعرض أهدافه، الأستاذ المشرف، التلاميذ الأعضاء، وجميع أعمال النادي.
                      </p>
                    </div>
                    <a
                      href="/clubs"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة صفحة الأندية</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.clubs_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            clubs_enabled: f.clubs_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل قسم الأندية المدرسية</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.clubs_show_in_nav !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            clubs_show_in_nav: f.clubs_show_in_nav === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار رابط الأندية بالقائمة العلوية</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.clubs_show_supervisor !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            clubs_show_supervisor: f.clubs_show_supervisor === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار اسم الأستاذ المشرف</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.clubs_show_members !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            clubs_show_members: f.clubs_show_members === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار قائمة الأعضاء</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.clubs_show_goals !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            clubs_show_goals: f.clubs_show_goals === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار أهداف النادي</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.clubs_show_works_count !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            clubs_show_works_count: f.clubs_show_works_count === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>عرض عداد الإنتاجات</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان قسم الأندية
                      </label>
                      <input
                        type="text"
                        value={form.clubs_title}
                        onChange={(e) => setForm((f) => ({ ...f, clubs_title: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        مكان الظهور بالرئيسية
                      </label>
                      <select
                        value={form.clubs_placement || 'home_bottom'}
                        onChange={(e) => setForm((f) => ({ ...f, clubs_placement: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="home_top">أعلى الصفحة الرئيسية</option>
                        <option value="home_bottom">أسفل الصفحة الرئيسية</option>
                        <option value="both">أعلى وأسفل الصفحة الرئيسية</option>
                        <option value="page_only">في صفحة الأندية المستقلة فقط</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        شكل العرض
                      </label>
                      <select
                        value={form.clubs_style || 'cards'}
                        onChange={(e) => setForm((f) => ({ ...f, clubs_style: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="cards">بطاقات أندية متكاملة</option>
                        <option value="spotlight">عرض بارز (Spotlight)</option>
                        <option value="compact">بطاقات مدمجة سريعة</option>
                      </select>
                    </div>
                  </div>

                  {/* Clubs CRUD List */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        إدارة الأندية المدرسية ({clubsList.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setClubsList(DEFAULT_SCHOOL_CLUBS)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>استعادة الافتراضية</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const id = `club-${Date.now()}`;
                            setClubsList((prev) => [
                              ...prev,
                              {
                                id,
                                name: '',
                                slug: id,
                                tagline: '',
                                goals: '',
                                founded_at: '',
                                components: '',
                                supervisor: '',
                                members: [],
                                category_ids: [],
                                accent_color: '#1E40AF',
                                emblem: 'users',
                                cover_url: '',
                                enabled: true,
                              },
                            ]);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة نادٍ جديد</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {clubsList.map((club, idx) => (
                        <div
                          key={club.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={club.enabled !== false}
                                onChange={() =>
                                  setClubsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, enabled: !(x.enabled !== false) } : x
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-[#1E40AF]"
                              />
                              <span>نادٍ #{idx + 1}: {club.name || 'جديد'}</span>
                            </label>
                            <ConfirmDeleteDropdown
                              message={`هل تريد حذف نادي «${club.name || idx + 1}»؟`}
                              onConfirm={() =>
                                setClubsList((prev) => prev.filter((_, i) => i !== idx))
                              }
                              renderTrigger={({ onClick }) => (
                                <button
                                  type="button"
                                  onClick={onClick}
                                  className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <input
                              type="text"
                              value={club.name}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, name: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="اسم النادي *"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <input
                              type="text"
                              value={club.supervisor}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, supervisor: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="الأستاذ المشرف"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                            <select
                              value={club.emblem || 'users'}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, emblem: e.target.value } : x
                                  )
                                )
                              }
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                            >
                              <option value="mic">أيقونة الإعلام / الميكروفون</option>
                              <option value="cpu">أيقونة الروبوتيك / العلوم</option>
                              <option value="leaf">أيقونة البيئة والطبيعة</option>
                              <option value="palette">أيقونة الفنون والأدب</option>
                              <option value="book">أيقونة القراءة والكتاب</option>
                              <option value="sparkles">أيقونة التميز</option>
                              <option value="users">أيقونة الأعضاء</option>
                            </select>
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white">
                              <span className="text-xs text-slate-600">اللون:</span>
                              <input
                                type="color"
                                value={/^#[0-9a-fA-F]{6}$/.test(club.accent_color || '') ? club.accent_color : '#1E40AF'}
                                onChange={(e) =>
                                  setClubsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, accent_color: e.target.value } : x
                                    )
                                  )
                                }
                                className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                              />
                              <input
                                type="text"
                                dir="ltr"
                                value={club.slug}
                                onChange={(e) =>
                                  setClubsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, slug: e.target.value } : x
                                    )
                                  )
                                }
                                placeholder="slug"
                                className="w-full px-2 py-1 rounded border border-slate-200 text-[11px] font-mono text-left"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              value={club.tagline}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, tagline: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="شعار أو تعريف مختصر للنادي"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              value={club.founded_at || ''}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, founded_at: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="تاريخ التأسيس (مثال: أكتوبر 2024)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={club.cover_url}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, cover_url: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="رابط صورة غلاف النادي (اختياري)"
                              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <textarea
                              rows={2}
                              value={club.goals}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, goals: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="أهداف النادي ومجالات اشتغاله التربوية..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                            />
                            <textarea
                              rows={2}
                              value={club.components || ''}
                              onChange={(e) =>
                                setClubsList((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, components: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="مكونات النادي ولجانه (مثال: لجنة التحرير، لجنة الإلقاء، لجنة التوثيق...)"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                            />
                          </div>

                          {/* Structured Club Members Editor with Photo Support */}
                          <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-700">
                                قائمة التلاميذ الأعضاء في النادي وصورهم ({Array.isArray(club.members) ? club.members.length : 0})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setClubsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            members: [
                                              ...(Array.isArray(x.members) ? x.members : []),
                                              { name: '', avatar_url: '' },
                                            ],
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1E40AF] border border-blue-200 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>إضافة عضو للنادي</span>
                              </button>
                            </div>

                            {(!Array.isArray(club.members) || club.members.length === 0) ? (
                              <p className="text-[11px] text-slate-400">
                                لم تتم إضافة أعضاء بعد. اضغط «إضافة عضو للنادي» لإدراج الاسم والصورة.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {club.members.map((memberItem, mIdx) => {
                                  const memberObj: SchoolClubMemberItem =
                                    typeof memberItem === 'string'
                                      ? { name: memberItem, avatar_url: '' }
                                      : memberItem;
                                  const thumbUrl = normalizeImageUrl(memberObj.avatar_url || '');
                                  const hasThumb = Boolean(thumbUrl && isSafeUrl(thumbUrl));
                                  return (
                                    <div
                                      key={`club-${club.id}-m-${mIdx}`}
                                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                                    >
                                      <div className="sm:col-span-5 flex items-center gap-2">
                                        {hasThumb ? (
                                          <img
                                            src={thumbUrl}
                                            alt={memberObj.name || 'عضو'}
                                            referrerPolicy="no-referrer"
                                            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                                          />
                                        ) : (
                                          <div
                                            style={{ backgroundColor: club.accent_color || '#1E40AF' }}
                                            className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                                          >
                                            {(memberObj.name || 'ت').trim().slice(0, 1)}
                                          </div>
                                        )}
                                        <input
                                          type="text"
                                          value={memberObj.name}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setClubsList((prev) =>
                                              prev.map((x, i) =>
                                                i === idx
                                                  ? {
                                                      ...x,
                                                      members: x.members.map((m, mi) =>
                                                        mi === mIdx
                                                          ? {
                                                              ...(typeof m === 'string'
                                                                ? { name: m, avatar_url: '' }
                                                                : m),
                                                              name: val,
                                                            }
                                                          : m
                                                      ),
                                                    }
                                                  : x
                                              )
                                            );
                                          }}
                                          placeholder="اسم التلميذ العضو *"
                                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                                        />
                                      </div>
                                      <div className="sm:col-span-6">
                                        <input
                                          type="text"
                                          dir="ltr"
                                          value={memberObj.avatar_url || ''}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setClubsList((prev) =>
                                              prev.map((x, i) =>
                                                i === idx
                                                  ? {
                                                      ...x,
                                                      members: x.members.map((m, mi) =>
                                                        mi === mIdx
                                                          ? {
                                                              ...(typeof m === 'string'
                                                                ? { name: m, avatar_url: '' }
                                                                : m),
                                                              avatar_url: val,
                                                            }
                                                          : m
                                                      ),
                                                    }
                                                  : x
                                              )
                                            );
                                          }}
                                          placeholder="رابط صورة العضو (Google Drive أو مباشر — اختياري)"
                                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-left"
                                        />
                                      </div>
                                      <div className="sm:col-span-1 flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setClubsList((prev) =>
                                              prev.map((x, i) =>
                                                i === idx
                                                  ? {
                                                      ...x,
                                                      members: x.members.filter((_, mi) => mi !== mIdx),
                                                    }
                                                  : x
                                              )
                                            )
                                          }
                                          title="إزالة العضو"
                                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {categories.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-[11px] font-medium text-slate-600">
                                التصنيفات المرتبطة تلقائياً بإنتاجات النادي:
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {categories
                                  .filter((c) => c.parent_id === null)
                                  .map((cat) => {
                                    const selected = club.category_ids.includes(cat.id);
                                    return (
                                      <label
                                        key={cat.id}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                                          selected
                                            ? 'bg-blue-50 border-[#1E40AF] text-[#1E40AF] font-semibold'
                                            : 'bg-white border-slate-200 text-slate-600'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={selected}
                                          onChange={() =>
                                            setClubsList((prev) =>
                                              prev.map((x, i) =>
                                                i === idx
                                                  ? {
                                                      ...x,
                                                      category_ids: selected
                                                        ? x.category_ids.filter((id) => id !== cat.id)
                                                        : [...x.category_ids, cat.id],
                                                    }
                                                  : x
                                              )
                                            )
                                          }
                                          className="w-3.5 h-3.5 accent-[#1E40AF]"
                                        />
                                        <span>{cat.name}</span>
                                      </label>
                                    );
                                  })}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 5: Competitions, Official Results Minutes & Excellence Certificates */}
            {activeTab === 'competitions' && (
              <div className="space-y-6">
                {/* 4. Interactive Competitions & Voting */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-600" />
                        <span>المسابقات المدرسية والتصويت التفاعلي (/competitions)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        إطلاق مسابقات مدرسية لاختيار أفضل الأعمال بمعدل صوت واحد آمن لكل متصفح، مع عد تنازلي وترتيب مباشر.
                      </p>
                    </div>
                    <a
                      href="/competition"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح صفحة المسابقة المستقلة (/competition)</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.competitions_enabled !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            competitions_enabled: f.competitions_enabled === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل نظام المسابقات</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.competitions_allow_voting !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            competitions_allow_voting:
                              f.competitions_allow_voting === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>السماح بالتصويت للزوار</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.competitions_show_results !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            competitions_show_results:
                              f.competitions_show_results === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار نسب الأصوات المباشرة</span>
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.competitions_show_countdown !== '0'}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            competitions_show_countdown:
                              f.competitions_show_countdown === '0' ? '1' : '0',
                          }))
                        }
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>إظهار العداد التنازلي للمسابقات</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان ركن المسابقات
                      </label>
                      <input
                        type="text"
                        value={form.competitions_title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, competitions_title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        موضع الظهور
                      </label>
                      <select
                        value={form.competitions_placement || 'both'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, competitions_placement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="both">الصفحة الرئيسية + صفحة المسابقات</option>
                        <option value="home_top">أعلى الصفحة الرئيسية</option>
                        <option value="home_bottom">أسفل الصفحة الرئيسية</option>
                        <option value="competitions_page">في صفحة المسابقات فقط</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        شكل العرض
                      </label>
                      <select
                        value={form.competitions_style || 'podium'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, competitions_style: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="podium">بطاقة منافسة بارزة مع ترتيب المتصدرين</option>
                        <option value="cards">بطاقات مرشحين شبكية</option>
                        <option value="compact">قائمة مدمجة</option>
                        <option value="royal-gold">تصميم ذهبي ملكي للتتويج</option>
                        <option value="glass-modern">بطاقة عصرية شفافة (Glass)</option>
                      </select>
                    </div>
                  </div>

                  {/* Competitions CRUD List */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        المسابقات النشطة والقادمة ({competitionsList.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCompetitionsList(DEFAULT_COMPETITIONS)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>استعادة الافتراضية</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompetitionsList((prev) => [
                              ...prev,
                              {
                                id: `comp-${Date.now()}`,
                                title: '',
                                description: '',
                                badge_label: 'تصويت مفتوح',
                                start_date_iso: new Date().toISOString().slice(0, 16),
                                end_date_iso: new Date(Date.now() + 14 * 86400000)
                                  .toISOString()
                                  .slice(0, 16),
                                status: 'active',
                                card_bg: '',
                                card_style: 'inherit',
                                show_countdown: true,
                                work_ids: [],
                                enabled: true,
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1E3A8A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة مسابقة جديدة</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {competitionsList.map((comp, idx) => (
                        <div
                          key={comp.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-3">
                              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={comp.enabled !== false}
                                  onChange={() =>
                                    setCompetitionsList((prev) =>
                                      prev.map((x, i) =>
                                        i === idx ? { ...x, enabled: !(x.enabled !== false) } : x
                                      )
                                    )
                                  }
                                  className="w-4 h-4 accent-[#1E40AF]"
                                />
                                <span>مسابقة #{idx + 1}</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={comp.show_countdown !== false}
                                  onChange={() =>
                                    setCompetitionsList((prev) =>
                                      prev.map((x, i) =>
                                        i === idx
                                          ? { ...x, show_countdown: !(x.show_countdown !== false) }
                                          : x
                                      )
                                    )
                                  }
                                  className="w-3.5 h-3.5 accent-amber-600"
                                />
                                <span>تفعيل العداد التنازلي</span>
                              </label>
                              <a
                                href={`/competition?id=${encodeURIComponent(comp.id)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E40AF] hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>صفحة مستقلة (/competition?id={comp.id})</span>
                              </a>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setMinutesCompModal(buildCompetitionPrintView(comp))}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[11px] font-bold text-[#1E40AF] hover:bg-blue-100 cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>محضر النتائج</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const view = buildCompetitionPrintView(comp);
                                  setCertPrintModal({
                                    comp: view,
                                    workId: view.nominees[0]?.work.id ?? null,
                                  });
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                              >
                                <Award className="w-3.5 h-3.5 text-amber-700" />
                                <span>طباعة شهادة التفوق</span>
                              </button>
                              <ConfirmDeleteDropdown
                                message={`هل تريد حذف المسابقة «${comp.title || idx + 1}»؟`}
                                onConfirm={() =>
                                  setCompetitionsList((prev) => prev.filter((_, i) => i !== idx))
                                }
                                renderTrigger={({ onClick }) => (
                                  <button
                                    type="button"
                                    onClick={onClick}
                                    className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                عنوان المسابقة *
                              </label>
                              <input
                                type="text"
                                value={comp.title}
                                onChange={(e) =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, title: e.target.value } : x
                                    )
                                  )
                                }
                                placeholder="عنوان المسابقة *"
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                نص الشارة
                              </label>
                              <input
                                type="text"
                                value={comp.badge_label}
                                onChange={(e) =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, badge_label: e.target.value } : x
                                    )
                                  )
                                }
                                placeholder="مثال: تصويت مفتوح"
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                حالة المسابقة
                              </label>
                              <select
                                value={comp.status}
                                onChange={(e) =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            status: e.target.value as 'active' | 'upcoming' | 'ended',
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                              >
                                <option value="active">جارية (التصويت مفتوح)</option>
                                <option value="upcoming">قادمة قريباً</option>
                                <option value="ended">منتهية (عرض النتائج)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                شكل عرض هذه المسابقة
                              </label>
                              <select
                                value={comp.card_style || 'inherit'}
                                onChange={(e) =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            card_style: e.target.value as CompetitionItem['card_style'],
                                          }
                                        : x
                                    )
                                  )
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                              >
                                <option value="inherit">اتباع الشكل العام للمسابقات</option>
                                <option value="podium">منصة التتويج والمراكز الأولى</option>
                                <option value="cards">بطاقات مرشحين شبكية</option>
                                <option value="compact">قائمة مدمجة</option>
                                <option value="royal-gold">تصميم ذهبي ملكي</option>
                                <option value="glass-modern">بطاقة عصرية شفافة (Glass)</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                تاريخ ووقت البدء (اختياري)
                              </label>
                              <input
                                type="datetime-local"
                                dir="ltr"
                                value={(comp.start_date_iso || '').slice(0, 16)}
                                onChange={(e) =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, start_date_iso: e.target.value } : x
                                    )
                                  )
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                تاريخ ووقت الإغلاق
                              </label>
                              <input
                                type="datetime-local"
                                dir="ltr"
                                value={(comp.end_date_iso || '').slice(0, 16)}
                                onChange={(e) =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, end_date_iso: e.target.value } : x
                                    )
                                  )
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                خلفية المسابقة (لون HEX، تدرج CSS، أو رابط صورة)
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={comp.card_bg || ''}
                                  onChange={(e) =>
                                    setCompetitionsList((prev) =>
                                      prev.map((x, i) =>
                                        i === idx ? { ...x, card_bg: e.target.value } : x
                                      )
                                    )
                                  }
                                  placeholder="#FFFBEB أو linear-gradient(...) أو https://..."
                                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                                />
                                {comp.card_bg && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCompetitionsList((prev) =>
                                        prev.map((x, i) => (i === idx ? { ...x, card_bg: '' } : x))
                                      )
                                    }
                                    className="px-2 py-2 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                                  >
                                    مسح
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="text-slate-500">خلفيات سريعة للمسابقة:</span>
                            {[
                              { label: 'تدرج ذهبي دافئ', val: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)' },
                              { label: 'تدرج أزرق سماوي', val: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)' },
                              { label: 'تدرج أخضر زمردي', val: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)' },
                              { label: 'تدرج بنفسجي ناعم', val: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)' },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                  setCompetitionsList((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, card_bg: preset.val } : x))
                                  )
                                }
                                className="px-2 py-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:border-[#1E40AF] cursor-pointer"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>

                          <input
                            type="text"
                            value={comp.description}
                            onChange={(e) =>
                              setCompetitionsList((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, description: e.target.value } : x
                                )
                              )
                            }
                            placeholder="وصف المسابقة وشروط الترشح..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />

                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[11px] font-medium text-slate-600">
                                اختر الإنتاجات المرشحة في هذه المسابقة ({comp.work_ids.length} مختار):
                              </div>
                              {(nomineeSearch || nomineeCornerFilter !== 'all' || nomineeTypeFilter !== 'all') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNomineeSearch('');
                                    setNomineeCornerFilter('all');
                                    setNomineeTypeFilter('all');
                                  }}
                                  className="text-[11px] text-[#1E40AF] hover:underline cursor-pointer"
                                >
                                  إعادة ضبط فلاتر البحث
                                </button>
                              )}
                            </div>

                            {nomineeWorks.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div className="relative">
                                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                  <input
                                    type="text"
                                    value={nomineeSearch}
                                    onChange={(e) => setNomineeSearch(e.target.value)}
                                    placeholder="بحث بعنوان العمل أو اسم التلميذ..."
                                    className="w-full pr-8 pl-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px]"
                                  />
                                </div>
                                <select
                                  value={nomineeCornerFilter}
                                  onChange={(e) => setNomineeCornerFilter(e.target.value)}
                                  aria-label="تصفية حسب الركن أو التصنيف"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px]"
                                >
                                  <option value="all">كل الأركان والتصنيفات</option>
                                  {categories.map((cat) => (
                                    <option key={cat.id} value={String(cat.id)}>
                                      {cat.parent_id ? `↳ ${cat.name}` : cat.name}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={nomineeTypeFilter}
                                  onChange={(e) => setNomineeTypeFilter(e.target.value)}
                                  aria-label="تصفية حسب نوع المحتوى"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px]"
                                >
                                  <option value="all">كل أنواع المحتوى</option>
                                  {Object.entries(CONTENT_TYPE_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                      {label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {nomineeWorks.length === 0 ? (
                              <div className="text-[11px] text-slate-400">
                                لا توجد أعمال منشورة متاحة حالياً للاختيار.
                              </div>
                            ) : (() => {
                              const q = nomineeSearch.trim().toLowerCase();
                              const catFilterId = nomineeCornerFilter !== 'all' ? Number(nomineeCornerFilter) : null;
                              const filteredNominees = nomineeWorks.filter((w) => {
                                if (nomineeTypeFilter !== 'all' && w.content_type !== nomineeTypeFilter) {
                                  return false;
                                }
                                if (catFilterId !== null && Number.isInteger(catFilterId)) {
                                  const matchesCat =
                                    w.category_id === catFilterId ||
                                    w.subcategory_id === catFilterId ||
                                    (Array.isArray(w.extra_category_ids) &&
                                      w.extra_category_ids.includes(catFilterId));
                                  if (!matchesCat) return false;
                                }
                                if (q) {
                                  const hay = `${w.title} ${w.student_name} ${w.keywords || ''}`.toLowerCase();
                                  if (!hay.includes(q)) return false;
                                }
                                return true;
                              });

                              if (filteredNominees.length === 0) {
                                return (
                                  <div className="p-3 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-500 text-center">
                                    لا توجد أعمال مطابقة لخيارات التصفية المحددة.
                                  </div>
                                );
                              }

                              return (
                                <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-lg border border-slate-200 bg-white">
                                  {filteredNominees.map((w) => {
                                    const checked = comp.work_ids.includes(w.id);
                                    return (
                                      <label
                                        key={w.id}
                                        className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[11px] cursor-pointer ${
                                          checked
                                            ? 'bg-amber-50 text-amber-900 font-semibold'
                                            : 'hover:bg-slate-50 text-slate-700'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2 min-w-0">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                              setCompetitionsList((prev) =>
                                                prev.map((x, i) =>
                                                  i === idx
                                                    ? {
                                                        ...x,
                                                        work_ids: checked
                                                          ? x.work_ids.filter((id) => id !== w.id)
                                                          : [...x.work_ids, w.id],
                                                      }
                                                    : x
                                                )
                                              )
                                            }
                                            className="w-3.5 h-3.5 accent-amber-600 shrink-0"
                                          />
                                          <span className="truncate">
                                            {w.title} {w.student_name ? `— ${w.student_name}` : ''}
                                          </span>
                                        </span>
                                        <span className="text-[10px] text-slate-400 shrink-0">
                                          {CONTENT_TYPE_LABELS[w.content_type]}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 4B. Competition Official Results Minutes Settings */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-[#1E40AF]" />
                        <span>إعدادات واستخراج محضر نتائج المسابقات الجاهز للطباعة</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        تُستخدم هذه البيانات في ورقة النتائج الرسمية القابلة للطباعة من لوحة الإعدادات فقط لتوثيق الأنشطة المدرسية.
                      </p>
                    </div>
                    {competitionsList.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={selectedPrintCompId || competitionsList[0]?.id || ''}
                          onChange={(e) => setSelectedPrintCompId(e.target.value)}
                          aria-label="اختر المسابقة لطباعة المحضر أو الشهادة"
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium max-w-[240px]"
                        >
                          {competitionsList.map((c, cIdx) => (
                            <option key={c.id} value={c.id}>
                              {c.title || `مسابقة #${cIdx + 1}`}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const targetComp =
                              competitionsList.find((c) => c.id === selectedPrintCompId) ||
                              competitionsList[0];
                            if (targetComp) setMinutesCompModal(buildCompetitionPrintView(targetComp));
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-bold hover:bg-[#1E3A8A] cursor-pointer shrink-0"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>معاينة وطباعة محضر النتائج</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        ترويسة الأكاديمية والمديرية في المحضر
                      </label>
                      <input
                        type="text"
                        value={form.comp_minutes_directorate || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, comp_minutes_directorate: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        صفة الموقّع أسفل المحضر
                      </label>
                      <input
                        type="text"
                        value={form.comp_minutes_signature_label || ''}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            comp_minutes_signature_label: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      نص المصادقة والاعتماد من لجنة الأنشطة في المحضر
                    </label>
                    <textarea
                      rows={2}
                      value={form.comp_minutes_committee_note || ''}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, comp_minutes_committee_note: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                    />
                  </div>
                </section>

                {/* 4C. Customizable Excellence Certificate Settings & Live Preview */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-600" />
                        <span>إعدادات وتخصيص شهادة التفوق في المسابقات (الدائمة والمؤقتة)</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        عدّل الشعار، العنوان، النص، الختم، والتوقيع ثم احفظ إعدادات الشواهد لتصبح معتمدة تلقائياً عند الطباعة من الإعدادات.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {competitionsList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const targetComp =
                              competitionsList.find((c) => c.id === selectedPrintCompId) ||
                              competitionsList[0];
                            if (targetComp) {
                              const view = buildCompetitionPrintView(targetComp);
                              setCertPrintModal({
                                comp: view,
                                workId: view.nominees[0]?.work.id ?? null,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs sm:text-sm font-bold hover:bg-amber-100 cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-amber-700" />
                          <span>طباعة شهادة التفوق</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          persistSettings(
                            undefined,
                            'تم حفظ إعدادات الشواهد ومحاضر النتائج واعتمادها في كافة الشواهد بنجاح.'
                          )
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 text-white text-xs sm:text-sm font-bold shadow-xs hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{saving ? 'جاري الحفظ...' : 'حفظ إعدادات الشواهد'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        قالب وتصميم الشهادة
                      </label>
                      <select
                        value={form.cert_theme || 'royal-gold'}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_theme: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="royal-gold">ذهبي ملكي للتفوق</option>
                        <option value="academic-blue">أزرق أكاديمي رسمي</option>
                        <option value="emerald-honor">أخضر زمردي تكريمي</option>
                        <option value="classic-border">إطار كلاسيكي وقور</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        اللون الأساسي لإطار وعناوين الشهادة
                      </label>
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(form.cert_accent_color || '')
                              ? form.cert_accent_color
                              : '#B45309'
                          }
                          onChange={(e) =>
                            setForm((f) => ({ ...f, cert_accent_color: e.target.value }))
                          }
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={form.cert_accent_color || '#B45309'}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, cert_accent_color: e.target.value }))
                          }
                          className="flex-1 text-xs font-mono text-left border-0 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        اسم المؤسسة في الشهادة
                      </label>
                      <input
                        type="text"
                        value={form.cert_school_name || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_school_name: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        الوزارة / الجهة الوصية
                      </label>
                      <input
                        type="text"
                        value={form.cert_directorate || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_directorate: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        عنوان الشهادة الرئيسي
                      </label>
                      <input
                        type="text"
                        value={form.cert_title || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        العنوان الفرعي للشهادة
                      </label>
                      <input
                        type="text"
                        value={form.cert_subtitle || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_subtitle: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-medium text-slate-600">
                        نص مضمون الشهادة (يدعم المتغيرات التلقائية):
                      </label>
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        {[
                          { token: '{student}', label: 'اسم التلميذ' },
                          { token: '{work}', label: 'عنوان العمل' },
                          { token: '{competition}', label: 'اسم المسابقة' },
                          { token: '{school}', label: 'اسم المؤسسة' },
                          { token: '{rank}', label: 'المرتبة' },
                          { token: '{year}', label: 'الموسم' },
                        ].map((ph) => (
                          <button
                            key={ph.token}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                cert_body_template: `${f.cert_body_template || ''} ${ph.token}`.trim(),
                              }))
                            }
                            className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-[#1E40AF] cursor-pointer"
                          >
                            + {ph.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={form.cert_body_template || ''}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, cert_body_template: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        رابط شعار الشهادة (Logo — مباشر أو Drive)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={form.cert_logo_url || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_logo_url: e.target.value }))
                        }
                        placeholder="/assets/aistudio/LOGO_e619da1e.png"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        رابط صورة الخاتم الرسمي (اختياري)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={form.cert_stamp_url || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_stamp_url: e.target.value }))
                        }
                        placeholder="https://... أو رابط Google Drive للختم"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        نص الخاتم الرقمي (عند عدم وضع صورة)
                      </label>
                      <input
                        type="text"
                        value={form.cert_stamp_text || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_stamp_text: e.target.value }))
                        }
                        placeholder="ختم المؤسسة التربوية"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        رابط صورة التوقيع (اختياري)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={form.cert_signature_url || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_signature_url: e.target.value }))
                        }
                        placeholder="https://... أو رابط Drive للتوقيع"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-left"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        صفة الموقّع على الشهادة
                      </label>
                      <input
                        type="text"
                        value={form.cert_signature_label || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_signature_label: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        اسم المدير / المنسق الموقّع
                      </label>
                      <input
                        type="text"
                        value={form.cert_director_name || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_director_name: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        ملاحظة أسفل الشهادة
                      </label>
                      <input
                        type="text"
                        value={form.cert_footer_note || ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cert_footer_note: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  </div>

                  {/* Live Certificate Preview */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-100/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Printer className="w-4 h-4 text-amber-700" />
                        <span>معاينة حية فورية لشهادة التفوق قبل الحفظ والاعتماد:</span>
                      </span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          persistSettings(
                            undefined,
                            'تم حفظ إعدادات الشواهد ومحاضر النتائج واعتمادها في كافة الشواهد بنجاح.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>حفظ إعدادات الشواهد</span>
                      </button>
                    </div>
                    <CertificateDocumentView
                      config={form}
                      studentName="سلمى الإدريسي"
                      workTitle="إذاعة براعم الجنوب: حكاية الماء"
                      competitionTitle="مسابقة أفضل مشروع وإبداع طلابي"
                      rankLabel="المرتبة الأولى — المركز الأول"
                      votesCount={42}
                      compactPreview
                    />
                  </div>
                </section>
              </div>
            )}

            {/* Sticky Save Bar with Confirmation Dropdown */}
            <div className="sticky bottom-4 z-20 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4 shadow-sm">
              <span className="text-xs text-slate-500">
                تُطبق التغييرات فوراً على واجهة الزوار فور تأكيد الحفظ.
              </span>
              <ConfirmActionDropdown
                variant="primary"
                title="تأكيد حفظ الإعدادات"
                message="هل تريد اعتماد التعديلات وحفظ جميع إعدادات المنصة وتحديثها للزوار الآن؟"
                confirmLabel="نعم، حفظ الإعدادات"
                busy={saving}
                busyLabel="جاري الحفظ..."
                onConfirm={() => persistSettings()}
                renderTrigger={({ onClick }) => (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={onClick}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات'}</span>
                  </button>
                )}
              />
            </div>
          </form>
        ) : (
          /* TAB 4: Admin Credentials & Multi-User RBAC Management */
          <div className="space-y-6">
            {/* Self Credentials Update */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#1E40AF]" />
                <span>تحديث بيانات دخول حسابك الشخصي ({auth.displayName || auth.username})</span>
              </h2>

              {auth.envManaged ? (
                <p className="text-sm text-slate-600 leading-relaxed">
                  بيانات دخول المدير مضبوطة حالياً عبر متغيرات البيئة (Environment Variables) في إعدادات الخادم، ولا يمكن تعديلها من هنا. لتغييرها، عدّل القيم في لوحة Cloudflare Pages ثم أعد النشر.
                </p>
              ) : (
                <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
                  {passFeedback && (
                    <div
                      className={`p-3 rounded-lg border text-sm ${
                        passFeedback.type === 'error'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {passFeedback.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        كلمة المرور الحالية *
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        اسم مستخدم جديد (اختياري)
                      </label>
                      <input
                        type="text"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder={auth.username || ''}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        كلمة مرور جديدة (6 أحرف+)
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <ConfirmActionDropdown
                    variant="primary"
                    title="تأكيد تحديث بيانات الدخول"
                    message="هل تريد اعتماد بيانات الدخول الجديدة لحسابك الآن؟"
                    confirmLabel="تحديث البيانات"
                    onConfirm={handlePasswordChange}
                    renderTrigger={({ onClick }) => (
                      <button
                        type="button"
                        onClick={onClick}
                        className="px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1E3A8A] cursor-pointer"
                      >
                        تحديث بيانات الدخول
                      </button>
                    )}
                  />
                </form>
              )}
            </div>

            {/* Multi-User Management & Task Permissions */}
            {canManageUsers && !auth.envManaged && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#1E40AF]" />
                    <span>إدارة المستخدمين وتحديد مهامهم (الصلاحيات)</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    أضف مشرفين أو أساتذة بحسابات مستقلة وحدد لكل مستخدم المهام المسموح له بتنفيذها داخل لوحة الإدارة.
                  </p>
                </div>

                {userFeedback && (
                  <div
                    className={`p-3 rounded-lg border text-sm ${
                      userFeedback.type === 'error'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    {userFeedback.text}
                  </div>
                )}

                {/* Create New User Form */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <UserPlus className="w-4 h-4 text-[#1E40AF]" />
                    <span>إضافة مستخدم جديد</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        اسم المستخدم للدخول *
                      </label>
                      <input
                        type="text"
                        value={createUserUsername}
                        onChange={(e) => setCreateUserUsername(e.target.value)}
                        placeholder="مثال: ahmed.prof"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        الاسم الكامل / الصفة
                      </label>
                      <input
                        type="text"
                        value={createUserDisplay}
                        onChange={(e) => setCreateUserDisplay(e.target.value)}
                        placeholder="مثال: الأستاذ أحمد - منسق النادي"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        كلمة المرور (6 أحرف+) *
                      </label>
                      <input
                        type="password"
                        value={createUserPassword}
                        onChange={(e) => setCreateUserPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">تحديد المهام والصلاحيات:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ALL_ADMIN_PERMISSIONS.map((perm) => (
                        <label
                          key={perm}
                          className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={createUserPerms.includes(perm)}
                            onChange={() =>
                              togglePermissionInList(createUserPerms, setCreateUserPerms, perm)
                            }
                            className="w-4 h-4 accent-[#1E40AF]"
                          />
                          <span>{ADMIN_PERMISSION_LABELS[perm]}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={createUserActive}
                        onChange={(e) => setCreateUserActive(e.target.checked)}
                        className="w-4 h-4 accent-[#1E40AF]"
                      />
                      <span>تفعيل الحساب مباشرة</span>
                    </label>

                    <ConfirmActionDropdown
                      variant="primary"
                      title="تأكيد إضافة مستخدم"
                      message={
                        createUserUsername.trim()
                          ? `هل تريد إنشاء حساب المستخدم «${createUserUsername.trim()}» بالصلاحيات المحددة؟`
                          : 'سيتم التحقق من البيانات وإنشاء الحساب.'
                      }
                      confirmLabel="إنشاء المستخدم"
                      busy={creatingUser}
                      onConfirm={handleCreateUser}
                      renderTrigger={({ onClick }) => (
                        <button
                          type="button"
                          disabled={creatingUser}
                          onClick={onClick}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs sm:text-sm font-medium hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>{creatingUser ? 'جاري الإنشاء...' : 'إضافة المستخدم وحفظ مهامه'}</span>
                        </button>
                      )}
                    />
                  </div>
                </div>

                {/* Existing Users List */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800">
                    قائمة المستخدمين والمسؤولين ({users.length})
                  </h3>

                  {usersLoading ? (
                    <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
                  ) : (
                    <div className="space-y-3">
                      {users.map((u) => {
                        const isEditing = editingUserId === u.id;
                        const isSelf = u.username === auth.username;
                        return (
                          <div
                            key={u.id}
                            className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
                          >
                            {isEditing ? (
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">
                                      الاسم المعروض
                                    </label>
                                    <input
                                      type="text"
                                      value={editUserDisplay}
                                      onChange={(e) => setEditUserDisplay(e.target.value)}
                                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">
                                      كلمة مرور جديدة (اتركها فارغة للإبقاء على الحالية)
                                    </label>
                                    <input
                                      type="password"
                                      value={editUserPassword}
                                      onChange={(e) => setEditUserPassword(e.target.value)}
                                      placeholder="••••••"
                                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                                    />
                                  </div>
                                </div>

                                {!u.is_primary && (
                                  <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {ALL_ADMIN_PERMISSIONS.map((perm) => (
                                        <label
                                          key={perm}
                                          className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 cursor-pointer"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={editUserPerms.includes(perm)}
                                            onChange={() =>
                                              togglePermissionInList(
                                                editUserPerms,
                                                setEditUserPerms,
                                                perm
                                              )
                                            }
                                            className="w-3.5 h-3.5 accent-[#1E40AF]"
                                          />
                                          <span>{ADMIN_PERMISSION_LABELS[perm]}</span>
                                        </label>
                                      ))}
                                    </div>

                                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={editUserActive}
                                        onChange={(e) => setEditUserActive(e.target.checked)}
                                        className="w-4 h-4 accent-[#1E40AF]"
                                      />
                                      <span>حساب مفعّل ويمكنه تسجيل الدخول</span>
                                    </label>
                                  </>
                                )}

                                <div className="flex items-center gap-2">
                                  <ConfirmActionDropdown
                                    variant="primary"
                                    title="تأكيد تعديل المستخدم"
                                    message={`هل تريد حفظ التعديلات على صلاحيات وبيانات «${u.username}»؟`}
                                    confirmLabel="حفظ التعديلات"
                                    busy={savingUserId === u.id}
                                    onConfirm={() => handleUpdateUser(u.id)}
                                    renderTrigger={({ onClick }) => (
                                      <button
                                        type="button"
                                        disabled={savingUserId === u.id}
                                        onClick={onClick}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>حفظ التعديلات</span>
                                      </button>
                                    )}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setEditingUserId(null)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>إلغاء</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Shield
                                      className={`w-4 h-4 ${
                                        u.is_primary ? 'text-[#1E40AF]' : 'text-slate-500'
                                      }`}
                                    />
                                    <span className="font-bold text-sm text-slate-900">
                                      {u.display_name || u.username}
                                    </span>
                                    <span dir="ltr" className="text-xs font-mono text-slate-500">
                                      @{u.username}
                                    </span>
                                    {u.is_primary && (
                                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1E40AF] text-[11px] font-semibold">
                                        المدير الرئيسي
                                      </span>
                                    )}
                                    <span
                                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                        u.is_active
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-rose-50 text-rose-700'
                                      }`}
                                    >
                                      {u.is_active ? 'مفعّل' : 'معطّل'}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap gap-1.5">
                                    {u.permissions.map((p) => (
                                      <span
                                        key={p}
                                        className="text-[11px] px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700"
                                      >
                                        {ADMIN_PERMISSION_LABELS[p] || p}
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingUserId(u.id);
                                      setEditUserDisplay(u.display_name || u.username);
                                      setEditUserActive(u.is_active);
                                      setEditUserPerms(u.permissions);
                                      setEditUserPassword('');
                                    }}
                                    title="تعديل بيانات ومهام المستخدم"
                                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>

                                  {!u.is_primary && !isSelf && (
                                    <ConfirmDeleteDropdown
                                      title="تأكيد حذف المستخدم"
                                      message={`هل تريد حذف حساب المستخدم «${u.display_name || u.username}» نهائياً؟`}
                                      confirmLabel="حذف الحساب"
                                      busy={savingUserId === u.id}
                                      onConfirm={() => handleDeleteUser(u.id)}
                                      renderTrigger={({ onClick }) => (
                                        <button
                                          type="button"
                                          onClick={onClick}
                                          title="حذف المستخدم"
                                          className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      )}
                                    />
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Relocated Backup & Restore Card inside Security & Users Tab */}
            {(canManageSettings || canManageUsers || auth.isPrimary) && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Download className="w-5 h-5 text-[#1E40AF]" />
                    <span>النسخ الاحتياطي والاستعادة الكاملة (JSON Backup &amp; Restore)</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    تصدير جميع بيانات المنصة (الإعدادات، التصنيفات، الإنتاجات، التعليقات، وطلبات الإذاعة) في ملف JSON واحد لحفظه أو استرجاعه عند الانتقال لموسم دراسي جديد.
                  </p>
                </div>

                {backupFeedback && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2 ${
                      backupFeedback.type === 'error'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    {backupFeedback.type === 'error' ? (
                      <XCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{backupFeedback.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900">
                        تصدير نسخة احتياطية شاملة
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        يحفظ نسخة آمنة من كافة محتويات المنصة وإعداداتها (دون كلمات المرور) في جهازك.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={backupBusy}
                      onClick={handleExportBackup}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E40AF] text-white text-xs sm:text-sm font-medium hover:bg-[#1E3A8A] disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{backupBusy ? 'جاري التجهيز...' : 'تنزيل ملف النسخة الاحتياطية (JSON)'}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900">
                        استرجاع نسخة احتياطية محفوظة
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        اختر ملف JSON سبق تصديره لاسترجاع الإعدادات والتصنيفات والإنتاجات.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="file"
                        accept="application/json,.json"
                        onChange={(e) => setBackupImportFile(e.target.files?.[0] || null)}
                        className="flex-1 text-xs text-slate-700 file:ml-2 file:px-3 file:py-1.5 file:rounded-lg file:border file:border-slate-300 file:bg-white file:text-xs file:font-medium cursor-pointer"
                      />
                      <ConfirmActionDropdown
                        variant="warning"
                        title="تأكيد استرجاع النسخة الاحتياطية"
                        message="سيتم استبدال الإعدادات والتصنيفات والإنتاجات الحالية بمحتويات الملف المختار. هل تريد المتابعة؟"
                        confirmLabel="نعم، استرجاع الآن"
                        busy={backupBusy}
                        onConfirm={handleRestoreBackup}
                        renderTrigger={({ onClick }) => (
                          <button
                            type="button"
                            disabled={!backupImportFile || backupBusy}
                            onClick={onClick}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>استرجاع</span>
                          </button>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <CompetitionMinutesModal
        open={Boolean(minutesCompModal)}
        competition={minutesCompModal}
        settings={form}
        onClose={() => setMinutesCompModal(null)}
      />
      <CertificatePrintModal
        open={Boolean(certPrintModal)}
        competition={certPrintModal?.comp ?? null}
        initialWorkId={certPrintModal?.workId ?? null}
        settings={form}
        onClose={() => setCertPrintModal(null)}
      />
    </AdminLayout>
  );
}
