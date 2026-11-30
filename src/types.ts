export type ContentType =
  | 'video'
  | 'audio'
  | 'image'
  | 'pdf'
  | 'presentation'
  | 'project';

export type SourceMethod = 'gdrive' | 'direct' | 'youtube' | 'project_bundle';

export type PublishStatus = 'published' | 'draft';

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
  description: string;
  student_name: string;
  grade_level: string;
  class_section: string;
  publish_date: string;
  content_type: ContentType;
  source_method: SourceMethod;
  original_url: string;
  embed_url: string;
  media_mime: string;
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
  sort_order: number;
  is_sample: boolean;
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
  // Display preferences
  show_view_counts: string;
  show_share_button: string;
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
  font_family: string;
  card_radius: string;
  enable_ui_sounds: string;
  hero_zoom_enabled: string;
  announcement_enabled: string;
  announcement_text: string;
  announcement_bg_color: string;
  default_catalog_sort: string;
  font_size_scale: string;
  cards_per_row: string;
  enable_animations: string;
  show_back_to_top: string;
  hidden_nav_keys_json: string;
  custom_nav_items_json: string;
  hero_extra_covers_json: string;
  ui_sound_preset: string;
  social_links_json: string;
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
  radio_gdrive_audio_url: string;
  radio_pinned_below_announcement: string;
  radio_logo_url: string;
  radio_effects_enabled: string;
  radio_shuffle_enabled: string;
  radio_show_visualizer: string;
  radio_include_video_as_audio: string;
  radio_default_collapsed: string;
  // Gallery & Project Extra Images Display Settings
  gallery_layout_mode: string;
  gallery_click_zoom: string;
  gallery_show_captions: string;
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
  total_views: number;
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
