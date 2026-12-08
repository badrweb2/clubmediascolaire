import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AdminPermission, AuthState, Category, PlatformSettings, PublicSiteStats } from '../types.ts';
import {
  ALL_ADMIN_PERMISSIONS,
  DEFAULT_PLATFORM_SETTINGS,
  isSettingEnabled,
} from '../lib/settingsDefaults.ts';
import {
  initGlobalUiSounds,
  playNavSound,
  setUiSoundPreset,
  setUiSoundsEnabled,
} from '../lib/uiSounds.ts';
import { resolveFontFamilyStack } from '../lib/themePresets.ts';
import { parseWorkDetailRoute } from '../lib/mediaUtils.ts';

interface SessionOptions {
  displayName?: string;
  permissions?: AdminPermission[];
  isPrimary?: boolean;
}

export interface NavigateOptions {
  restoreScroll?: boolean;
}

interface AppContextValue {
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string, options?: NavigateOptions) => void;
  lastPublicRoute: string | null;
  settings: PlatformSettings;
  categories: Category[];
  siteStats: PublicSiteStats;
  globalAudioIntros: string[];
  refreshPublicBootstrap: () => Promise<void>;
  auth: AuthState;
  token: string | null;
  hasPermission: (perm: AdminPermission) => boolean;
  hasAnyPermission: (perms: AdminPermission[]) => boolean;
  isAssistantTeacherOnly: boolean;
  setSession: (
    token: string,
    username: string,
    envManaged?: boolean,
    options?: SessionOptions
  ) => void;
  clearSession: () => Promise<void>;
  refreshAuthStatus: () => Promise<void>;
  apiFetch: <T>(url: string, init?: RequestInit) => Promise<T>;
}

const DEFAULT_SITE_STATS: PublicSiteStats = {
  total_site_visits: 0,
  today_site_visits: 0,
  unique_visitors: 0,
  total_work_views: 0,
};

const AppContext = createContext<AppContextValue | null>(null);

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem('alhassan_visitor_id');
    if (existing) return existing;
    const next =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem('alhassan_visitor_id', next);
    return next;
  } catch {
    return `v-${Date.now()}`;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locationUrl, setLocationUrl] = useState<string>(
    () => window.location.pathname + window.location.search
  );
  const [lastPublicRoute, setLastPublicRoute] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem('alhassan_last_public_route');
    } catch {
      return null;
    }
  });
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [siteStats, setSiteStats] = useState<PublicSiteStats>(DEFAULT_SITE_STATS);
  const [globalAudioIntros, setGlobalAudioIntros] = useState<string[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthState>({
    needsSetup: false,
    authenticated: false,
    username: null,
    permissions: [],
    envManaged: false,
  });
  const visitSentRef = useRef(false);
  const scrollMapRef = useRef<Record<string, number>>((() => {
    try {
      const raw = window.sessionStorage.getItem('alhassan_scroll_map');
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  })());
  const restoreCleanupRef = useRef<(() => void) | null>(null);

  const scheduleScrollRestore = useCallback((targetY: number) => {
    if (restoreCleanupRef.current) {
      restoreCleanupRef.current();
      restoreCleanupRef.current = null;
    }
    if (!Number.isFinite(targetY) || targetY <= 0) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    let cancelled = false;
    let settled = false;
    const cancel = () => {
      cancelled = true;
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
    };
    window.addEventListener('wheel', cancel, { passive: true, once: true });
    window.addEventListener('touchstart', cancel, { passive: true, once: true });

    const attempt = () => {
      if (cancelled) return;
      const maxScrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScrollable >= targetY - 40) {
        window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
        if (Math.abs(window.scrollY - targetY) <= 45) {
          settled = true;
        }
      } else {
        window.scrollTo({ top: Math.min(targetY, maxScrollable), behavior: 'instant' as ScrollBehavior });
      }
    };

    const startTime = Date.now();
    const timer = window.setInterval(() => {
      if (cancelled || settled || Date.now() - startTime > 1500) {
        window.clearInterval(timer);
        if (!cancelled && !settled) attempt();
        return;
      }
      attempt();
    }, 60);

    requestAnimationFrame(() => attempt());

    restoreCleanupRef.current = () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
    };
  }, []);

  useEffect(() => {
    const cleanupSounds = initGlobalUiSounds();
    return () => {
      cleanupSounds();
      if (restoreCleanupRef.current) restoreCleanupRef.current();
    };
  }, []);

  useEffect(() => {
    setUiSoundsEnabled(isSettingEnabled(settings.enable_ui_sounds));
  }, [settings.enable_ui_sounds]);

  useEffect(() => {
    setUiSoundPreset(settings.ui_sound_preset);
  }, [settings.ui_sound_preset]);

  useEffect(() => {
    const stack = resolveFontFamilyStack(settings.font_family);
    const headingKey =
      settings.heading_font_family && settings.heading_font_family !== 'inherit'
        ? settings.heading_font_family
        : settings.font_family;
    const headingStack = resolveFontFamilyStack(headingKey);
    document.documentElement.style.setProperty('--font-sans', stack.sans);
    document.documentElement.style.setProperty('--font-display', headingStack.display);
    document.documentElement.style.setProperty('--default-font-family', stack.sans);
    document.body.style.fontFamily = stack.sans;
  }, [settings.font_family, settings.heading_font_family]);

  useEffect(() => {
    const scale = settings.font_size_scale;
    document.documentElement.style.fontSize =
      scale === 'compact'
        ? '15px'
        : scale === 'large'
          ? '17.5px'
          : scale === 'xlarge'
            ? '19px'
            : '16px';
  }, [settings.font_size_scale]);

  useEffect(() => {
    const root = document.documentElement;
    const isHex = (v: string | undefined) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test((v || '').trim());

    const textColor = isHex(settings.text_color) ? settings.text_color.trim() : '';
    const mutedColor = isHex(settings.muted_text_color) ? settings.muted_text_color.trim() : '';
    const headingColor = isHex(settings.heading_color) ? settings.heading_color.trim() : '';
    const headingWeight =
      settings.heading_weight === '600' ||
      settings.heading_weight === '700' ||
      settings.heading_weight === '800'
        ? settings.heading_weight
        : '700';

    if (textColor) {
      root.style.setProperty('--platform-text-color', textColor);
      root.setAttribute('data-custom-text', '1');
    } else {
      root.style.removeProperty('--platform-text-color');
      root.removeAttribute('data-custom-text');
    }

    if (mutedColor) {
      root.style.setProperty('--platform-muted-color', mutedColor);
      root.setAttribute('data-custom-muted', '1');
    } else {
      root.style.removeProperty('--platform-muted-color');
      root.removeAttribute('data-custom-muted');
    }

    if (headingColor) {
      root.style.setProperty('--platform-heading-color', headingColor);
      root.setAttribute('data-custom-heading', '1');
    } else {
      root.style.removeProperty('--platform-heading-color');
      root.removeAttribute('data-custom-heading');
    }

    if (headingWeight !== '700') {
      root.style.setProperty('--platform-heading-weight', headingWeight);
      root.setAttribute('data-custom-heading-weight', '1');
    } else {
      root.style.removeProperty('--platform-heading-weight');
      root.removeAttribute('data-custom-heading-weight');
    }
  }, [
    settings.text_color,
    settings.muted_text_color,
    settings.heading_color,
    settings.heading_weight,
  ]);

  useEffect(() => {
    const animationsEnabled = isSettingEnabled(settings.enable_animations);
    document.documentElement.classList.toggle('reduce-motion-platform', !animationsEnabled);
  }, [settings.enable_animations]);

  useEffect(() => {
    const onPopState = () => {
      const nextFull = window.location.pathname + window.location.search;
      setLocationUrl(nextFull);
      const savedY = scrollMapRef.current[nextFull];
      if (typeof savedY === 'number' && savedY > 0) {
        scheduleScrollRestore(savedY);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [scheduleScrollRestore]);

  const navigate = useCallback(
    (to: string, options?: NavigateOptions) => {
      const currentPathOnly = window.location.pathname;
      const current = currentPathOnly + window.location.search;
      const isWorkPage = parseWorkDetailRoute(currentPathOnly).isWorkRoute;

      if (!currentPathOnly.startsWith('/admin') && !isWorkPage) {
        scrollMapRef.current[current] = window.scrollY;
        setLastPublicRoute(current);
        try {
          window.sessionStorage.setItem('alhassan_last_public_route', current);
          window.sessionStorage.setItem('alhassan_scroll_map', JSON.stringify(scrollMapRef.current));
        } catch {
          // ignore
        }
      }

      if (to !== current) {
        playNavSound();
        window.history.pushState({}, '', to);
        setLocationUrl(to);
      }

      if (options?.restoreScroll) {
        const savedY = scrollMapRef.current[to];
        scheduleScrollRestore(typeof savedY === 'number' ? savedY : 0);
      } else {
        if (restoreCleanupRef.current) {
          restoreCleanupRef.current();
          restoreCleanupRef.current = null;
        }
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [scheduleScrollRestore]
  );

  const apiFetch = useCallback(
    async <T,>(url: string, init: RequestInit = {}): Promise<T> => {
      const headers = new Headers(init.headers);
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401 && token) {
          setToken(null);
          setAuth((prev) => ({
            ...prev,
            authenticated: false,
            username: null,
            permissions: [],
            isPrimary: false,
          }));
        }
        throw new Error((data as { error?: string }).error || 'حدث خطأ أثناء الاتصال بالخادم.');
      }
      return data as T;
    },
    [token]
  );

  const refreshPublicBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) return;
      const data = (await res.json()) as {
        settings?: PlatformSettings;
        categories?: Category[];
        siteStats?: PublicSiteStats;
        globalAudioIntros?: string[];
      };
      if (data.settings) setSettings(data.settings);
      if (data.categories) setCategories(data.categories);
      if (data.siteStats) setSiteStats(data.siteStats);
      if (Array.isArray(data.globalAudioIntros)) setGlobalAudioIntros(data.globalAudioIntros);
    } catch {
      // ignore transient network errors
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/status', { headers });
      if (!res.ok) return;
      const data = (await res.json()) as AuthState;
      setAuth({
        ...data,
        permissions: Array.isArray(data.permissions) ? data.permissions : [],
      });
      if (!data.authenticated && token) {
        setToken(null);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    refreshPublicBootstrap();
    refreshAuthStatus();
  }, [refreshPublicBootstrap, refreshAuthStatus]);

  // Record 1 real visit per browser session on public pages
  useEffect(() => {
    if (visitSentRef.current) return;
    if (window.location.pathname.startsWith('/admin')) return;

    let alreadySent = false;
    try {
      alreadySent = window.sessionStorage.getItem('alhassan_session_visit_sent') === '1';
    } catch {
      alreadySent = false;
    }
    if (alreadySent) {
      visitSentRef.current = true;
      return;
    }

    visitSentRef.current = true;
    try {
      window.sessionStorage.setItem('alhassan_session_visit_sent', '1');
    } catch {
      // ignore
    }

    const visitorId = getOrCreateVisitorId();
    fetch('/api/public/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: window.location.pathname || '/',
        visitor_id: visitorId,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { siteStats?: PublicSiteStats } | null) => {
        if (data?.siteStats) {
          setSiteStats(data.siteStats);
        }
      })
      .catch(() => {
        // ignore transient network error
      });
  }, []);

  const setSession = useCallback(
    (
      nextToken: string,
      username: string,
      envManaged = false,
      options?: SessionOptions
    ) => {
      setToken(nextToken);
      setAuth({
        needsSetup: false,
        authenticated: true,
        username,
        displayName: options?.displayName || username,
        permissions: options?.permissions || [...ALL_ADMIN_PERMISSIONS],
        isPrimary: options?.isPrimary ?? true,
        envManaged,
      });
    },
    []
  );

  const hasPermission = useCallback(
    (perm: AdminPermission) => {
      if (!auth.authenticated) return false;
      if (auth.isPrimary || auth.envManaged) return true;
      return Array.isArray(auth.permissions) && auth.permissions.includes(perm);
    },
    [auth]
  );

  const hasAnyPermission = useCallback(
    (perms: AdminPermission[]) => perms.some((p) => hasPermission(p)),
    [hasPermission]
  );

  const isAssistantTeacherOnly =
    auth.authenticated &&
    !auth.isPrimary &&
    !auth.envManaged &&
    Array.isArray(auth.permissions) &&
    auth.permissions.includes('submit_pending_works') &&
    !auth.permissions.includes('manage_works');

  const clearSession = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore
      }
    }
    setToken(null);
    setAuth((prev) => ({
      ...prev,
      authenticated: false,
      username: null,
      displayName: undefined,
      permissions: [],
      isPrimary: false,
    }));
  }, [token]);

  const qIdx = locationUrl.indexOf('?');
  const pathname = qIdx === -1 ? locationUrl : locationUrl.slice(0, qIdx);
  const searchParams = new URLSearchParams(qIdx === -1 ? '' : locationUrl.slice(qIdx + 1));

  return (
    <AppContext.Provider
      value={{
        pathname,
        searchParams,
        navigate,
        lastPublicRoute,
        settings,
        categories,
        siteStats,
        globalAudioIntros,
        refreshPublicBootstrap,
        auth,
        token,
        hasPermission,
        hasAnyPermission,
        isAssistantTeacherOnly,
        setSession,
        clearSession,
        refreshAuthStatus,
        apiFetch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
