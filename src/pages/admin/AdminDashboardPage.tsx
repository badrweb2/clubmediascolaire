import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Headphones,
  Heart,
  History,
  Image as ImageIcon,
  Layers,
  MessageSquareHeart,
  Play,
  PlusCircle,
  Printer,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { AdminLayout } from './AdminLayout.tsx';
import { ConfirmActionDropdown } from '../../components/ConfirmActionDropdown.tsx';
import { TermReportPrintModal } from '../../components/TermReportPrintModal.tsx';
import { CONTENT_TYPE_LABELS, formatArabicDate, getWorkDetailPath } from '../../lib/mediaUtils.ts';
import { downloadTermExcelReport } from '../../lib/termReports.ts';
import type { AdminStats, AuditLogItem, PublishStatus, TermReportData } from '../../types.ts';

const STATUS_BADGES: Record<PublishStatus, { label: string; cls: string }> = {
  published: { label: 'منشور', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  pending_review: { label: 'بانتظار المراجعة', cls: 'text-amber-800 bg-amber-50 border-amber-200' },
  scheduled: { label: 'مجدول للنشر', cls: 'text-blue-700 bg-blue-50 border-blue-200' },
  draft: { label: 'مسودة', cls: 'text-slate-600 bg-slate-100 border-slate-200' },
};

export function AdminDashboardPage() {
  const { apiFetch, navigate, hasPermission, hasAnyPermission, isAssistantTeacherOnly, settings } = useApp();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resetting, setResetting] = useState(false);

  // Term Reports
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportData, setReportData] = useState<TermReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Audit Log
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditQuery, setAuditQuery] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);

  const showAuditPanel =
    !isAssistantTeacherOnly &&
    settings.audit_log_enabled !== '0' &&
    settings.dashboard_show_audit_log !== '0';

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<AdminStats>('/api/admin/stats');
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الإحصائيات.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadAuditLogs = useCallback(async () => {
    if (!showAuditPanel) return;
    setAuditLoading(true);
    try {
      const limit = Math.max(5, Math.min(100, Number(settings.audit_log_limit) || 25));
      const data = await apiFetch<{ items: AuditLogItem[] }>(`/api/admin/audit-logs?limit=${limit}`);
      setAuditLogs(Array.isArray(data.items) ? data.items : []);
    } catch {
      setAuditLogs([]);
    } finally {
      setAuditLoading(false);
    }
  }, [apiFetch, showAuditPanel, settings.audit_log_limit]);

  useEffect(() => {
    loadStats();
    loadAuditLogs();
  }, [loadStats, loadAuditLogs]);

  const handleResetStats = async () => {
    setResetting(true);
    try {
      await apiFetch('/api/admin/stats/reset', { method: 'POST' });
      await loadStats();
      await loadAuditLogs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تصفير العدادات.');
    } finally {
      setResetting(false);
    }
  };

  const fetchTermReport = async (): Promise<TermReportData | null> => {
    const data = await apiFetch<TermReportData>('/api/admin/reports/term');
    setReportData(data);
    return data;
  };

  const handleOpenReportModal = async () => {
    setReportModalOpen(true);
    setReportLoading(true);
    try {
      await fetchTermReport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات التقرير الفصلي.');
    } finally {
      setReportLoading(false);
    }
  };

  const handleDirectExcelReport = async () => {
    setExportingExcel(true);
    setError('');
    try {
      const data = await fetchTermReport();
      if (data) {
        await downloadTermExcelReport(data, {
          includeStats: settings.report_include_stats !== '0',
          includeStudents: settings.report_include_students !== '0',
          includeWorks: settings.report_include_works !== '0',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تصدير التقرير الفصلي بصيغة Excel.');
    } finally {
      setExportingExcel(false);
    }
  };

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.actor_display_name.toLowerCase().includes(q) ||
        l.actor_username.toLowerCase().includes(q) ||
        l.entity_title.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q) ||
        l.action_type.toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  const statCards = stats
    ? [
        { label: 'إجمالي زيارات المنصة (حقيقي)', value: stats.total_site_visits, icon: Activity },
        { label: 'زيارات اليوم', value: stats.today_site_visits, icon: Activity },
        { label: 'الزوار الفريدون', value: stats.unique_visitors, icon: Users },
        { label: 'مشاهدات الإنتاجات الفعلية', value: stats.total_views, icon: Eye },
        { label: 'التشجيعات (إعجاب)', value: stats.total_likes || 0, icon: Heart },
        { label: 'إجمالي الإنتاجات', value: stats.total_items, icon: Layers },
        { label: 'المحتويات المنشورة', value: stats.published_count, icon: CheckCircle2 },
        { label: 'بانتظار المراجعة', value: stats.pending_review_count || 0, icon: Clock },
        { label: 'مجدولة للنشر التلقائي', value: stats.scheduled_count || 0, icon: CalendarClock },
        { label: 'تعليقات قيد المراجعة', value: stats.pending_comments_count || 0, icon: MessageSquareHeart },
        { label: 'المسودات', value: stats.draft_count, icon: Edit3 },
        { label: 'الفيديوهات', value: stats.total_videos, icon: Play },
        { label: 'التسجيلات الصوتية والإذاعة', value: stats.total_audio, icon: Headphones },
        { label: 'الصور والفنون', value: stats.total_images, icon: ImageIcon },
        { label: 'المشاريع المدرسية', value: stats.total_projects, icon: FolderKanban },
        {
          label: 'العروض وملفات PDF',
          value: stats.total_pdfs + stats.total_presentations,
          icon: FileText,
        },
      ]
    : [];

  return (
    <AdminLayout title="لوحة التحكم والإحصائيات">
      <div className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              ملخص المنصة والإحصائيات الحقيقية
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              متابعة فورية لعدد الزيارات الفعلية، سير المراجعة الإدارية، وتصدير التقارير الفصلية لمجالس المؤسسة.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isAssistantTeacherOnly && (
              <>
                <button
                  type="button"
                  disabled={exportingExcel}
                  onClick={handleDirectExcelReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-medium hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{exportingExcel ? 'جاري التجهيز...' : 'تصدير التقرير الفصلي (Excel)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenReportModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1E40AF] text-xs sm:text-sm font-medium hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  <span>تقرير PDF / معاينة</span>
                </button>
              </>
            )}

            {hasPermission('manage_settings') && (
              <ConfirmActionDropdown
                variant="warning"
                title="تأكيد تصفير العدادات"
                message="هل تريد تصفير جميع عدادات الزيارات والمشاهدات والبدء من الصفر؟"
                confirmLabel="تأكيد التصفير"
                busy={resetting}
                busyLabel="جاري التصفير..."
                onConfirm={handleResetStats}
                renderTrigger={({ onClick }) => (
                  <button
                    type="button"
                    onClick={onClick}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>تصفير الزيارات</span>
                  </button>
                )}
              />
            )}
            {hasAnyPermission(['manage_works', 'submit_pending_works']) && (
              <button
                type="button"
                onClick={() => navigate('/admin/add')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1E3A8A] cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{isAssistantTeacherOnly ? 'رفع إنتاج للمراجعة' : 'إضافة محتوى جديد'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Pending Review / Comments Quick Alerts */}
        {!loading && stats && hasPermission('manage_works') && (stats.pending_review_count > 0 || stats.pending_comments_count > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stats.pending_review_count > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-amber-900">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>يوجد {stats.pending_review_count} عمل(اً) مرفوعة بانتظار المراجعة والاعتماد.</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/works?status=pending_review')}
                  className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 cursor-pointer shrink-0"
                >
                  مراجعة الآن
                </button>
              </div>
            )}
            {stats.pending_comments_count > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-rose-900">
                  <MessageSquareHeart className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>يوجد {stats.pending_comments_count} عبارة تشجيعية جديدة بانتظار الاعتماد.</span>
                </div>
                {hasPermission('manage_settings') && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin/settings?tab=community')}
                    className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer shrink-0"
                  >
                    مراجعة التعليقات
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">{card.label}</div>
                    <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {card.value}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#1E40AF] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Latest Added Works Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              أحدث الإنتاجات المضافة
            </h2>
            <button
              type="button"
              onClick={() => navigate('/admin/works')}
              className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
            >
              إدارة جميع المحتويات
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-medium">العنوان</th>
                  <th className="py-3 px-4 font-medium">النوع</th>
                  <th className="py-3 px-4 font-medium">التصنيف</th>
                  <th className="py-3 px-4 font-medium">تاريخ النشر</th>
                  <th className="py-3 px-4 font-medium">الحالة</th>
                  <th className="py-3 px-4 font-medium">المشاهدات</th>
                  <th className="py-3 px-4 font-medium">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(stats?.latest_items || []).map((item) => {
                  const badge = STATUS_BADGES[item.status] || STATUS_BADGES.draft;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-[260px] truncate">
                        {item.title}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {CONTENT_TYPE_LABELS[item.content_type]}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {item.category_name}
                      </td>
                      <td className="py-3 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                        {formatArabicDate(item.publish_date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {item.views_count}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {hasAnyPermission(['manage_works', 'submit_pending_works']) ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/edit/${item.id}`)}
                            className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                          >
                            تعديل ومعاينة
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(getWorkDetailPath(item))}
                            className="text-xs font-medium text-slate-600 hover:underline cursor-pointer"
                          >
                            معاينة
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!loading && (!stats?.latest_items || stats.latest_items.length === 0) && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      لا توجد محتويات مضافة بعد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Administrative Audit Log Panel */}
        {showAuditPanel && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#1E40AF]" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  سجل العمليات الإدارية (Audit Log)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="بحث في السجل..."
                    className="pr-8 pl-3 py-1.5 rounded-lg border border-slate-300 text-xs w-48 sm:w-64"
                  />
                </div>
                <button
                  type="button"
                  onClick={loadAuditLogs}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  تحديث
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">التاريخ والوقت</th>
                    <th className="py-2.5 px-4 font-medium">المسؤول</th>
                    <th className="py-2.5 px-4 font-medium">الإجراء</th>
                    <th className="py-2.5 px-4 font-medium">العنصر</th>
                    <th className="py-2.5 px-4 font-medium">التفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLoading ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        جاري تحميل السجل التاريخي...
                      </td>
                    </tr>
                  ) : filteredAuditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        <div className="inline-flex items-center gap-1.5">
                          <ClipboardList className="w-4 h-4" />
                          <span>لا توجد عمليات موثقة مطابقة بعد.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap" dir="ltr">
                          {log.created_at.replace('T', ' ').slice(0, 16)}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                          {log.actor_display_name || log.actor_username}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px]">
                            {log.action_type}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900 max-w-[200px] truncate">
                          {log.entity_title || log.entity_type}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 max-w-[280px] truncate">
                          {log.details}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <TermReportPrintModal
        open={reportModalOpen}
        data={reportData}
        loading={reportLoading}
        initialIncludeStats={settings.report_include_stats !== '0'}
        initialIncludeStudents={settings.report_include_students !== '0'}
        initialIncludeWorks={settings.report_include_works !== '0'}
        onClose={() => setReportModalOpen(false)}
      />
    </AdminLayout>
  );
}
