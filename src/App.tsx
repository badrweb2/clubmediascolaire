import React, { useEffect, useState } from 'react';
import { ArrowUp, ShieldAlert } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { RadioProvider } from './context/RadioContext.tsx';
import { VisitorHeader } from './components/VisitorHeader.tsx';
import { VisitorFooter } from './components/VisitorFooter.tsx';
import { FloatingRadioPlayer } from './components/FloatingRadioPlayer.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { CatalogPage } from './pages/public/CatalogPage.tsx';
import { WorkDetailPage } from './pages/public/WorkDetailPage.tsx';
import { AboutPage } from './pages/public/AboutPage.tsx';
import { RadioStationPage } from './pages/public/RadioStationPage.tsx';
import { StudentProfilePage } from './pages/public/StudentProfilePage.tsx';
import { EventsPage } from './pages/public/EventsPage.tsx';
import { SeriesPage } from './pages/public/SeriesPage.tsx';
import { ClubsPage } from './pages/public/ClubsPage.tsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.tsx';
import { AdminLayout } from './pages/admin/AdminLayout.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminWorkEditorPage } from './pages/admin/AdminWorkEditorPage.tsx';
import { AdminWorksPage } from './pages/admin/AdminWorksPage.tsx';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage.tsx';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage.tsx';
import { isSettingEnabled } from './lib/settingsDefaults.ts';
import { parseWorkDetailRoute } from './lib/mediaUtils.ts';
import { resolveBackgroundStyle } from './lib/themePresets.ts';
import { CompetitionsSection } from './components/CompetitionsSection.tsx';
import type { AdminPermission, CompetitionsStyle } from './types.ts';

function ProtectedAdminGate({
  children,
  requiredPermission,
}: {
  children: React.ReactNode;
  requiredPermission?: AdminPermission | AdminPermission[];
}) {
  const { auth, navigate, hasPermission } = useApp();

  useEffect(() => {
    if (!auth.authenticated) {
      navigate('/admin/login');
    }
  }, [auth.authenticated, navigate]);

  if (!auth.authenticated) {
    return <AdminLoginPage />;
  }

  if (requiredPermission) {
    const perms = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
    const allowed = perms.some((p) => hasPermission(p));
    if (!allowed) {
      return (
        <AdminLayout title="صلاحية محدودة">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-lg font-bold text-slate-900">
              ليس لديك صلاحية للوصول إلى هذا القسم
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              حسابك مفعّل لمهام محددة فقط. يمكنك العودة إلى لوحة الإحصائيات أو التواصل مع المدير
              العام لمنحك هذه الصلاحية.
            </p>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1E3A8A] cursor-pointer"
            >
              العودة إلى لوحة التحكم
            </button>
          </div>
        </AdminLayout>
      );
    }
  }

  return <>{children}</>;
}

function RouterView() {
  const { pathname, searchParams, navigate, settings } = useApp();
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 320);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Admin routes (strictly separated from visitor UI)
  if (pathname === '/admin/login') {
    return <AdminLoginPage />;
  }
  if (pathname === '/admin') {
    return (
      <ProtectedAdminGate>
        <AdminDashboardPage />
      </ProtectedAdminGate>
    );
  }
  if (pathname === '/admin/add') {
    return (
      <ProtectedAdminGate requiredPermission={['manage_works', 'submit_pending_works']}>
        <AdminWorkEditorPage />
      </ProtectedAdminGate>
    );
  }
  if (pathname.startsWith('/admin/edit/')) {
    const id = Number(pathname.replace('/admin/edit/', ''));
    return (
      <ProtectedAdminGate requiredPermission={['manage_works', 'submit_pending_works']}>
        <AdminWorkEditorPage editId={Number.isInteger(id) && id > 0 ? id : undefined} />
      </ProtectedAdminGate>
    );
  }
  if (pathname === '/admin/works') {
    return (
      <ProtectedAdminGate requiredPermission={['manage_works', 'submit_pending_works']}>
        <AdminWorksPage />
      </ProtectedAdminGate>
    );
  }
  if (pathname === '/admin/categories') {
    return (
      <ProtectedAdminGate requiredPermission="manage_categories">
        <AdminCategoriesPage />
      </ProtectedAdminGate>
    );
  }
  if (pathname === '/admin/settings') {
    return (
      <ProtectedAdminGate requiredPermission={['manage_settings', 'manage_users']}>
        <AdminSettingsPage />
      </ProtectedAdminGate>
    );
  }

  if (pathname === '/radio-bara3im-aljanoub') {
    return <RadioStationPage />;
  }

  // Public Visitor Interface (zero admin affordances)
  let publicContent: React.ReactNode = <HomePage />;
  let routeBgRaw = settings.bg_home || settings.bg_site;
  const parsedWorkRoute = parseWorkDetailRoute(pathname);

  if (pathname === '/works') {
    publicContent = <CatalogPage mode="all" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/videos') {
    publicContent = <CatalogPage mode="videos" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/audio') {
    publicContent = <CatalogPage mode="audio" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/innovations') {
    publicContent = <CatalogPage mode="innovations" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/projects') {
    publicContent = <CatalogPage mode="projects" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/activities') {
    publicContent = <CatalogPage mode="activities" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/creations') {
    publicContent = <CatalogPage mode="creations" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/presentations') {
    publicContent = <CatalogPage mode="presentations" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/competitions') {
    publicContent = <CatalogPage mode="competitions" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/competition' || pathname.startsWith('/competition/')) {
    const paramCompId =
      pathname.startsWith('/competition/')
        ? decodeURIComponent(pathname.replace('/competition/', '').split('/')[0] || '')
        : searchParams.get('id') || '';
    publicContent = (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/', { restoreScroll: true })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:text-[#1E40AF] hover:border-blue-200 shadow-xs cursor-pointer"
          >
            <span>← العودة إلى الرئيسية</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/competitions')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:border-amber-300 cursor-pointer"
          >
            <span>أرشيف قسم المسابقات والتحديات</span>
          </button>
        </div>
        <CompetitionsSection
          title={settings.competitions_title || 'مسابقة أفضل مشروع وإبداع للموسم الدراسي'}
          styleMode={(settings.competitions_style as CompetitionsStyle) || 'podium'}
          allowVoting={settings.competitions_allow_voting !== '0'}
          showResults={settings.competitions_show_results !== '0'}
          showCountdown={settings.competitions_show_countdown !== '0'}
          selectedCompetitionId={paramCompId || undefined}
          standaloneMode
        />
      </div>
    );
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/designs') {
    publicContent = <CatalogPage mode="designs" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/gallery') {
    publicContent = <CatalogPage mode="gallery" />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/students' || pathname === '/student') {
    publicContent = <StudentProfilePage />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/events') {
    publicContent = <EventsPage />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/series') {
    publicContent = <SeriesPage />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/clubs' || pathname.startsWith('/clubs/')) {
    const slugFromPath = pathname.startsWith('/clubs/')
      ? decodeURIComponent(pathname.replace('/clubs/', '').split('/')[0] || '')
      : '';
    publicContent = <ClubsPage initialClubSlug={slugFromPath || undefined} />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (pathname === '/about') {
    publicContent = <AboutPage />;
    routeBgRaw = settings.bg_pages || settings.bg_site;
  } else if (parsedWorkRoute.isWorkRoute) {
    publicContent = (
      <WorkDetailPage
        workId={parsedWorkRoute.legacyId}
        workType={parsedWorkRoute.contentType}
        workSlugPath={parsedWorkRoute.slugPath}
      />
    );
    routeBgRaw = settings.bg_work_detail || settings.bg_pages || settings.bg_site;
  }

  const pageBackgroundStyle = resolveBackgroundStyle(routeBgRaw);
  const backToTopEnabled = isSettingEnabled(settings.show_back_to_top);
  const radioEnabled = isSettingEnabled(settings.radio_enabled);
  const isRadioPinnedOnHome =
    pathname === '/' && settings.radio_pinned_below_announcement === '1';
  const showBottomFloatingRadio = radioEnabled && !isRadioPinnedOnHome;

  return (
    <div
      style={pageBackgroundStyle}
      className={`min-h-screen flex flex-col bg-[#F8FAFC] transition-colors duration-300 ${
        showBottomFloatingRadio ? 'pb-24' : ''
      }`}
    >
      <VisitorHeader />
      <main className="flex-1">{publicContent}</main>
      <VisitorFooter />

      {showBottomFloatingRadio && <FloatingRadioPlayer variant="floating" />}

      {backToTopEnabled && showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{ backgroundColor: settings.primary_color || '#1E40AF' }}
          title="العودة للأعلى"
          aria-label="العودة للأعلى"
          className={`fixed left-6 z-40 w-11 h-11 rounded-full text-white shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 hover:shadow-xl active:scale-95 cursor-pointer ${
            showBottomFloatingRadio ? 'bottom-28' : 'bottom-6'
          }`}
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <RadioProvider>
        <RouterView />
      </RadioProvider>
    </AppProvider>
  );
}
