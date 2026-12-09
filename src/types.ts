export type ContentType =
  | 'video'
  | 'audio'
  | 'image'
  | 'pdf'
  | 'presentation'
  | 'project';

export type SourceMethod = 'gdrive' | 'direct' | 'youtube' | 'project_bundle';

export type PublishStatus = 'published' | 'draft' | 'pending_review' | 'scheduled';

export type EmbedHealth = 'ok' | 'warning' | 'blocked';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  description: string;
  sort_order: number;
  created_at: string;
  item_count?: number;
}

export interface ExtraMediaItem {
  title: string;
  content_type: ContentType;
  source_method: SourceMethod;
  original_url: string;
  embed_url: string;
  media_mime?: string;
}

export interface WorkItem {
  id: number;
  title: string;
  primary_media_title?: string;
  description: string;
  student_name: string;
  student_avatar_url?: string;
  grade_level: string;
  class_section: string;
  club_id?: string;
  publish_date: string;
  publish_at?: string;
  series_id?: string;
  series_order?: number;
  content_type: ContentType;
  source_method: SourceMethod;
  original_url: string;
  embed_url: string;
  media_mime: string;
  intro_audio_url?: string;
  thumbnail_url: string;
  gallery_urls: string[];
  extra_media: ExtraMediaItem[];
  category_id: number;
  subcategory_id: number | null;
  extra_category_ids: number[];
  category_name?: string;
  subcategory_name?: string | null;
  keywords: string;
  status: PublishStatus;
  featured: boolean;
  embed_status: EmbedHealth;
  embed_note: string;
  views_count: number;
  likes_count: number;
  comments_count?: number;
  sort_order: number;
  url_slug?: string;
  is_sample: boolean;
  created_by?: string;
  approved_by?: string;
  created_at: string;
  updated_at: string;
}

export interface PlatformSettings {
  school_name: string;
  platform_title: string;
  platform_tagline: string;
  hero_cover_url: string;
  logo_url: string;
  academic_year: string;
  footer_note: string;
  // Extended hero & footer
  hero_badge_text: string;
  hero_primary_btn_text: string;
  hero_secondary_btn_text: string;
  hero_secondary_btn_enabled: string;
  hero_secondary_btn_target: string;
  hero_extra_buttons_json: string;
  hero_random_btn_enabled: string;
  hero_random_btn_text: string;
  footer_publish_note: string;
  primary_color: string;
  // Main navigation labels
  nav_home_label: string;
  nav_videos_label: string;
  nav_audio_label: string;
  nav_innovations_label: string;
  nav_projects_label: string;
  nav_activities_label: string;
  nav_works_label: string;
  nav_presentations_label: string;
  nav_competitions_label: string;
  nav_designs_label: string;
  // Homepage section titles & visibility toggles ('1' or '0')
  show_stats_bar: string;
  show_categories_section: string;
  categories_section_title: string;
  show_latest_section: string;
  latest_section_title: string;
  show_featured_section: string;
  featured_section_title: string;
  show_most_viewed_section: string;
  most_viewed_section_title: string;
  show_radio_corner: string;
  radio_corner_title: string;
  show_art_corner: string;
  art_corner_title: string;
  show_video_corner: string;
  video_corner_title: string;
  show_project_corner: string;
  project_corner_title: string;
  // Display preferences & Privacy
  show_view_counts: string;
  show_share_button: string;
  home_section_limit: string;
  privacy_show_student_name: string;
  privacy_show_grade_section: string;
  // About page & supervisor
  about_button_label: string;
  about_title: string;
  about_definition: string;
  about_contents: string;
  about_objectives: string;
  supervisor_name: string;
  supervisor_title: string;
  supervisor_bio: string;
  about_faq_json: string;
  // Comprehensive backgrounds, theme bank & extra platform controls
  active_theme_id: string;
  bg_site: string;
  bg_home: string;
  bg_pages: string;
  bg_cards: string;
  bg_work_detail: string;
  bg_header: string;
  bg_footer: string;
  font_family: string;
  heading_font_family: string;
  text_color: string;
  muted_text_color: string;
  heading_color: string;
  heading_weight: string;
  card_radius: string;
  enable_ui_sounds: string;
  hero_zoom_enabled: string;
  announcement_enabled: string;
  announcement_text: string;
  announcement_bg_color: string;
  announcement_speed: string;
  default_catalog_sort: string;
  font_size_scale: string;
  cards_per_row: string;
  enable_animations: string;
  show_back_to_top: string;
  hidden_nav_keys_json: string;
  custom_nav_items_json: string;
  hero_extra_covers_json: string;
  home_promo_video_enabled: string;
  home_promo_video_url: string;
  home_promo_video_title: string;
  home_promo_video_subtitle: string;
  home_promo_video_placement: string;
  ui_sound_preset: string;
  social_links_json: string;
  // Honor Roll & Creative Student Portfolio
  honor_roll_enabled: string;
  honor_roll_clickable_names: string;
  honor_roll_show_in_nav: string;
  honor_roll_title: string;
  honor_roll_placement: string;
  honor_roll_style: string;
  honor_roll_limit: string;
  honor_roll_show_stats: string;
  // Events Calendar & Live Countdown
  events_enabled: string;
  events_show_in_nav: string;
  events_title: string;
  events_placement: string;
  events_style: string;
  events_font_size: string;
  events_card_theme: string;
  events_card_radius: string;
  events_card_shadow: string;
  events_calendar_json: string;
  // Floating & Standalone Dual-Mode Radio Station
  radio_enabled: string;
  radio_station_name: string;
  radio_station_subtitle: string;
  radio_ticker_text: string;
  radio_theme: string;
  radio_category_ids_json: string;
  radio_live_stream_url: string;
  radio_live_active: string;
  radio_jingle_url: string;
  radio_jingle_frequency: string;
  radio_badge_visible: string;
  radio_badge_text: string;
  radio_gdrive_audio_url: string;
  radio_pinned_below_announcement: string;
  radio_logo_url: string;
  radio_on_air_image_url: string;
  radio_effects_enabled: string;
  radio_shuffle_enabled: string;
  radio_show_visualizer: string;
  radio_include_video_as_audio: string;
  radio_default_collapsed: string;
  // Radio Dedications/Suggestions & Schedule & Controls
  radio_requests_enabled: string;
  radio_requests_title: string;
  radio_requests_placement: string;
  radio_requests_style: string;
  radio_requests_show_approved: string;
  radio_ticker_include_requests: string;
  radio_ticker_include_comments: string;
  radio_font_scale: string;
  radio_requests_font_scale: string;
  radio_ticker_speed: string;
  radio_ticker_marquee: string;
  radio_requests_auto_approve: string;
  radio_schedule_enabled: string;
  radio_schedule_title: string;
  radio_schedule_placement: string;
  radio_schedule_style: string;
  radio_schedule_json: string;
  radio_sleep_timer_enabled: string;
  radio_speed_control_enabled: string;
  // Gallery & Project Extra Images Display Settings
  gallery_layout_mode: string;
  gallery_click_zoom: string;
  gallery_show_captions: string;
  // Global platform-wide audio intro URL / Google Drive folder
  global_audio_intro_url: string;
  // Moderated Encouraging Comments on Works
  comments_enabled: string;
  comments_title: string;
  comments_placement: string;
  comments_style: string;
  comments_show_role: string;
  comments_limit: string;
  comments_auto_approve: string;
  // Automatic Student Achievement Badges
  student_badges_enabled: string;
  student_badges_config_json: string;
  // WhatsApp Rich Link Previews
  whatsapp_preview_enabled: string;
  whatsapp_preview_include_student: string;
  whatsapp_preview_include_category: string;
  whatsapp_preview_description_prefix: string;
  whatsapp_preview_fallback_image: string;
  // Series & Playlists System
  series_enabled: string;
  series_show_in_nav: string;
  series_nav_position: string;
  series_title: string;
  series_placement: string;
  series_style: string;
  series_show_count: string;
  series_show_description: string;
  series_items_json: string;
  // Independent School Clubs Profiles
  clubs_enabled: string;
  clubs_show_in_nav: string;
  clubs_title: string;
  clubs_placement: string;
  clubs_style: string;
  clubs_show_supervisor: string;
  clubs_show_members: string;
  clubs_show_goals: string;
  clubs_show_works_count: string;
  clubs_list_json: string;
  // Interactive Competitions, Minutes & Printable Certificates
  competitions_enabled: string;
  competitions_title: string;
  competitions_placement: string;
  competitions_style: string;
  competitions_allow_voting: string;
  competitions_show_results: string;
  competitions_show_countdown: string;
  competitions_json: string;
  comp_minutes_directorate: string;
  comp_minutes_committee_note: string;
  comp_minutes_signature_label: string;
  cert_school_name: string;
  cert_directorate: string;
  cert_title: string;
  cert_subtitle: string;
  cert_body_template: string;
  cert_logo_url: string;
  cert_stamp_url: string;
  cert_stamp_text: string;
  cert_signature_url: string;
  cert_signature_label: string;
  cert_director_name: string;
  cert_theme: string;
  cert_accent_color: string;
  cert_footer_note: string;
  // Scheduled Publishing, Audit Log & Term Reports
  scheduled_publishing_enabled: string;
  audit_log_enabled: string;
  dashboard_show_audit_log: string;
  audit_log_limit: string;
  report_term_label: string;
  report_director_name: string;
  report_include_stats: string;
  report_include_students: string;
  report_include_works: string;
}

export type AnnouncementSpeed = 'slow' | 'normal' | 'fast';
export type HonorRollStyle = 'cards' | 'podium' | 'table';
export type HonorRollPlacement = 'both' | 'home_top' | 'home_bottom' | 'page_only';
export type EventsStyle = 'banner' | 'cards' | 'timeline';
export type EventsPlacement = 'both' | 'home_top' | 'home_bottom' | 'page_only';
export type EventsFontSize = 'small' | 'normal' | 'large' | 'xlarge';
export type EventsCardThemeId =
  | 'royal-blue'
  | 'emerald-campus'
  | 'amber-gold'
  | 'violet-creative'
  | 'rose-festival'
  | 'slate-minimal'
  | 'light-clean';
export type EventsCardRadius = 'sharp' | 'rounded' | 'soft';
export type EventsCardShadow = 'flat' | 'soft' | 'elevated';
export type RadioRequestsPlacement = 'radio_bottom' | 'radio_side' | 'floating_btn' | 'both';
export type RadioRequestsStyle = 'card' | 'compact' | 'glass';
export type RadioSchedulePlacement = 'below_player' | 'side_panel' | 'collapsible';
export type RadioScheduleStyle = 'grid' | 'list' | 'compact';
export type CommentsPlacement = 'below_player' | 'below_details';
export type CommentsStyle = 'cards' | 'compact' | 'timeline';
export type SeriesPlacement = 'home_top' | 'home_bottom' | 'page_only' | 'both';
export type SeriesStyle = 'cards' | 'list' | 'compact';
export type SeriesNavPosition = 'start' | 'after_audio' | 'middle' | 'before_about' | 'end';
export type ClubsPlacement = 'home_top' | 'home_bottom' | 'page_only' | 'both';
export type ClubsStyle = 'cards' | 'compact' | 'spotlight';
export type CompetitionsPlacement = 'home_top' | 'home_bottom' | 'competitions_page' | 'both';
export type CompetitionsStyle = 'podium' | 'cards' | 'compact';
export type CompetitionCardStyle = 'inherit' | 'podium' | 'cards' | 'compact' | 'royal-gold' | 'glass-modern';
export type HomePromoVideoPlacement = 'below_hero' | 'above_hero_media' | 'home_bottom';
export type RadioFontScale = 'compact' | 'normal' | 'large' | 'xlarge';
export type CertThemeId = 'royal-gold' | 'academic-blue' | 'emerald-honor' | 'classic-border';

export interface WorkCommentItem {
  id: number;
  work_id: number;
  work_title?: string;
  author_name: string;
  author_role: string;
  message: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string;
  created_at: string;
}

export interface SeriesExternalMediaItem {
  id: string;
  title: string;
  streamUrl: string;
  embedUrl: string;
  gdriveFileId: string | null;
  originalUrl: string;
  kind: 'audio' | 'video' | 'image' | 'pdf' | 'file';
}

export interface WorkSeriesItem {
  id: string;
  title: string;
  description: string;
  cover_url: string;
  media_url?: string;
  accent_color: string;
  enabled: boolean;
}

export interface SchoolClubMemberItem {
  name: string;
  avatar_url?: string;
}

export interface SchoolClubItem {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  goals: string;
  founded_at?: string;
  components?: string;
  supervisor: string;
  members: SchoolClubMemberItem[];
  category_ids: number[];
  accent_color: string;
  emblem: string;
  cover_url: string;
  enabled: boolean;
}

export type StudentBadgeMetricKey =
  | 'audio_works'
  | 'project_works'
  | 'club_active'
  | 'comp_podium_or_votes'
  | 'comp_winner'
  | 'total_works'
  | 'featured_or_views';

export interface StudentBadgeRule {
  id: string;
  label: string;
  description: string;
  icon: string;
  accent_color: string;
  metric_key: StudentBadgeMetricKey;
  threshold: number;
  enabled: boolean;
}

export interface StudentComputedBadge extends StudentBadgeRule {
  current_value: number;
  earned: boolean;
}

export interface StudentBadgeStats {
  audio_works: number;
  project_works: number;
  club_active: number;
  comp_podium_or_votes: number;
  comp_winner: number;
  total_works: number;
  featured_or_views: number;
}

export interface CompetitionItem {
  id: string;
  title: string;
  description: string;
  badge_label: string;
  start_date_iso?: string;
  end_date_iso: string;
  status: 'active' | 'upcoming' | 'ended';
  work_ids: number[];
  card_bg?: string;
  card_style?: CompetitionCardStyle;
  show_countdown?: boolean;
  enabled: boolean;
}

export interface CompetitionPublicView extends CompetitionItem {
  effective_status?: 'active' | 'upcoming' | 'ended';
  total_votes: number;
  user_voted_work_id: number | null;
  nominees: Array<{
    work: WorkItem;
    votes: number;
  }>;
}

export interface RadioTickerExtra {
  text: string;
  source: 'request' | 'comment';
}

export interface AuditLogItem {
  id: number;
  actor_username: string;
  actor_display_name: string;
  action_type: string;
  entity_type: string;
  entity_id: string;
  entity_title: string;
  details: string;
  created_at: string;
}

export interface TermReportData {
  generated_at: string;
  school_name: string;
  platform_title: string;
  academic_year: string;
  term_label: string;
  director_name: string;
  summary: {
    total_works: number;
    published_works: number;
    pending_review_works: number;
    scheduled_works: number;
    draft_works: number;
    total_views: number;
    total_likes: number;
    total_comments: number;
    total_site_visits: number;
    unique_students: number;
  };
  by_grade: Array<{
    grade_level: string;
    works_count: number;
    total_views: number;
    total_likes: number;
  }>;
  by_category: Array<{
    category_name: string;
    works_count: number;
    total_views: number;
    total_likes: number;
  }>;
  by_club: Array<{
    club_name: string;
    supervisor: string;
    members_count: number;
    works_count: number;
    total_views: number;
    total_likes: number;
  }>;
  top_students: HonorRollEntry[];
  works: WorkItem[];
}

export interface PlatformEventItem {
  id: string;
  title: string;
  date_iso: string;
  category: string;
  location: string;
  description: string;
  link_url?: string;
  enabled: boolean;
}

export interface RadioScheduleItem {
  id: string;
  day: string;
  time_slot: string;
  program_name: string;
  host_name: string;
  description: string;
  enabled: boolean;
}

export interface RadioRequestItem {
  id: number;
  sender_name: string;
  sender_role: string;
  request_type: 'dedication' | 'suggestion';
  target_person: string;
  message: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string;
  created_at: string;
}

export interface HonorRollEntry {
  student_name: string;
  student_avatar_url?: string;
  grade_level: string;
  class_section: string;
  works_count: number;
  total_views: number;
  total_likes: number;
  latest_thumbnail: string;
  latest_title: string;
  categories: string[];
  badge_stats?: StudentBadgeStats;
}

export interface StudentPortfolioResponse {
  privacy_hidden?: boolean;
  honorRoll: HonorRollEntry[];
  student?: {
    student_name: string;
    student_avatar_url?: string;
    grade_level: string;
    class_section: string;
    works_count: number;
    total_views: number;
    total_likes: number;
    categories: string[];
    badge_stats?: StudentBadgeStats;
  } | null;
  works?: WorkItem[];
}

export type RadioThemeId =
  | 'studio-classic'
  | 'emerald-educational'
  | 'kids-bara3im'
  | 'retro-wood'
  | 'glass-modern';

export type GalleryLayoutMode =
  | 'grid'
  | 'showcase'
  | 'masonry'
  | 'carousel'
  | 'magazine';

export interface RadioTrack {
  key: string;
  workId: number;
  title: string;
  studentName: string;
  categoryName: string;
  contentType: ContentType;
  sourceMethod: SourceMethod;
  originalUrl: string;
  embedUrl: string;
  streamUrl: string;
  introUrl?: string;
  youtubeId: string | null;
  gdriveFileId: string | null;
  thumbnailUrl: string;
  publishDate: string;
}

export interface RadioJingleItem {
  id: string;
  title: string;
  streamUrl: string;
  gdriveFileId: string | null;
}

export type UiSoundPreset = 'classic' | 'soft' | 'chime' | 'playful' | 'crisp';

export type SocialIconKey =
  | 'website'
  | 'youtube'
  | 'facebook'
  | 'instagram'
  | 'x'
  | 'tiktok'
  | 'telegram'
  | 'whatsapp'
  | 'mail';

export interface SocialLinkItem {
  id: string;
  label: string;
  url: string;
  icon: SocialIconKey;
  enabled: boolean;
}

export interface CustomNavItem {
  id: string;
  label: string;
  target_type: 'category' | 'route' | 'url';
  target_value: string;
  enabled: boolean;
}

export type AdminPermission =
  | 'manage_works'
  | 'submit_pending_works'
  | 'delete_works'
  | 'manage_categories'
  | 'manage_settings'
  | 'manage_users';

export interface AdminUserSummary {
  id: number;
  username: string;
  display_name: string;
  permissions: AdminPermission[];
  is_active: boolean;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface PublicSiteStats {
  total_site_visits: number;
  today_site_visits: number;
  unique_visitors: number;
  total_work_views: number;
}

export interface AdminStats {
  total_items: number;
  total_videos: number;
  total_audio: number;
  total_images: number;
  total_projects: number;
  total_pdfs: number;
  total_presentations: number;
  published_count: number;
  draft_count: number;
  pending_review_count: number;
  scheduled_count: number;
  pending_comments_count: number;
  total_views: number;
  total_likes: number;
  total_site_visits: number;
  today_site_visits: number;
  unique_visitors: number;
  latest_items: WorkItem[];
}

export interface LinkInspectionResult {
  valid: boolean;
  source_method: SourceMethod;
  detected_content_type: ContentType;
  original_url: string;
  embed_url: string;
  thumbnail_url: string;
  media_mime: string;
  embed_status: EmbedHealth;
  message: string;
  guidance: string[];
}

export interface AuthState {
  needsSetup: boolean;
  authenticated: boolean;
  username: string | null;
  displayName?: string;
  permissions: AdminPermission[];
  isPrimary?: boolean;
  envManaged?: boolean;
}
