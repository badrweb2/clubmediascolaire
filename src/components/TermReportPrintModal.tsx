import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FileSpreadsheet,
  Printer,
  X,
  CheckSquare,
  Square,
  Award,
  BarChart3,
  BookOpen,
} from 'lucide-react';
import { downloadTermExcelReport } from '../lib/termReports.ts';
import { CONTENT_TYPE_LABELS } from '../lib/mediaUtils.ts';
import type { PublishStatus, TermReportData } from '../types.ts';

interface TermReportPrintModalProps {
  open: boolean;
  data: TermReportData | null;
  loading?: boolean;
  initialIncludeStats?: boolean;
  initialIncludeStudents?: boolean;
  initialIncludeWorks?: boolean;
  onClose: () => void;
}

const STATUS_LABELS_AR: Record<PublishStatus, string> = {
  published: 'منشور',
  draft: 'مسودة',
  pending_review: 'بانتظار المراجعة',
  scheduled: 'مجدول للنشر',
};

export const TermReportPrintModal: React.FC<TermReportPrintModalProps> = ({
  open,
  data,
  loading = false,
  initialIncludeStats = true,
  initialIncludeStudents = true,
  initialIncludeWorks = true,
  onClose,
}) => {
  const [includeStats, setIncludeStats] = useState(initialIncludeStats);
  const [includeStudents, setIncludeStudents] = useState(initialIncludeStudents);
  const [includeWorks, setIncludeWorks] = useState(initialIncludeWorks);
  const [exportingExcel, setExportingExcel] = useState(false);

  if (!open) return null;

  const handleExcelDownload = async () => {
    if (!data) return;
    setExportingExcel(true);
    try {
      await downloadTermExcelReport(data, {
        includeStats,
        includeStudents,
        includeWorks,
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const reportMarkup = data ? (
    <div dir="rtl" className="space-y-5 text-slate-900">
      {/* Institutional Header */}
      <div className="print-section rounded-xl border border-blue-200 bg-gradient-to-l from-blue-50 via-white to-slate-50 p-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-blue-100 pb-3">
          <div>
            <p className="text-xs font-semibold text-blue-700">
              المملكة المغربية • وزارة التربية الوطنية والتعليم الأولي والرياضة
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900">
              التقرير الإداري الفصلي — {data.platform_title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-700">
              {data.school_name} • {data.term_label} • الموسم الدراسي {data.academic_year}
            </p>
          </div>
          <div className="text-left text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              الجهة المُعدّة: {data.director_name || 'إدارة المؤسسة'}
            </p>
            <p className="mt-1 tabular-nums">
              تاريخ التوليد: {data.generated_at.slice(0, 10)}
            </p>
          </div>
        </div>

        {/* Quick KPI Grid */}
        {includeStats && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center">
              <div className="text-xs text-slate-500">إجمالي الإنتاجات</div>
              <div className="mt-0.5 text-lg font-extrabold text-blue-800 tabular-nums">
                {data.summary.total_works}
              </div>
              <div className="text-[11px] text-emerald-700">
                منشور: {data.summary.published_works}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center">
              <div className="text-xs text-slate-500">بانتظار المراجعة / مجدول</div>
              <div className="mt-0.5 text-lg font-extrabold text-amber-700 tabular-nums">
                {data.summary.pending_review_works + data.summary.scheduled_works}
              </div>
              <div className="text-[11px] text-slate-500">
                مراجعة: {data.summary.pending_review_works} • مجدول: {data.summary.scheduled_works}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center">
              <div className="text-xs text-slate-500">التلاميذ المشاركون</div>
              <div className="mt-0.5 text-lg font-extrabold text-indigo-700 tabular-nums">
                {data.summary.unique_students}
              </div>
              <div className="text-[11px] text-slate-500">أسماء فريدة</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center">
              <div className="text-xs text-slate-500">المشاهدات والتشجيعات</div>
              <div className="mt-0.5 text-lg font-extrabold text-rose-700 tabular-nums">
                {data.summary.total_views}
              </div>
              <div className="text-[11px] text-rose-600 tabular-nums">
                تشجيعات: {data.summary.total_likes} • تعليقات: {data.summary.total_comments}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center">
              <div className="text-xs text-slate-500">زيارات المنصة</div>
              <div className="mt-0.5 text-lg font-extrabold text-emerald-800 tabular-nums">
                {data.summary.total_site_visits}
              </div>
              <div className="text-[11px] text-slate-500">إجمالي الزيارات المسجلة</div>
            </div>
          </div>
        )}
      </div>

      {/* Breakdowns: Grades, Categories, Clubs */}
      {includeStats && (
        <div className="print-table-section space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <BarChart3 className="h-4 w-4 text-emerald-700" />
                الإحصاء حسب المستويات الدراسية
              </h3>
              <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-emerald-50 text-emerald-950">
                    <th className="w-[46%] border border-slate-300 px-2 py-1.5 text-right">المستوى الدراسي</th>
                    <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-center">الأعمال</th>
                    <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-center">المشاهدات</th>
                    <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-center">التشجيعات</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_grade.map((g, i) => (
                    <tr key={`${g.grade_level}-${i}`} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="border border-slate-300 px-2 py-1 font-medium">{g.grade_level || 'غير محدد'}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{g.works_count}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{g.total_views}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{g.total_likes}</td>
                    </tr>
                  ))}
                  {data.by_grade.length === 0 && (
                    <tr>
                      <td colSpan={4} className="border border-slate-300 px-2 py-2 text-center text-slate-500">
                        لا توجد بيانات مسجلة بعد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <BookOpen className="h-4 w-4 text-blue-700" />
                الإحصاء حسب التصنيفات الرئيسية
              </h3>
              <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-blue-50 text-blue-950">
                    <th className="w-[46%] border border-slate-300 px-2 py-1.5 text-right">التصنيف</th>
                    <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-center">الأعمال</th>
                    <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-center">المشاهدات</th>
                    <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-center">التشجيعات</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_category.map((c, i) => (
                    <tr key={`${c.category_name}-${i}`} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="border border-slate-300 px-2 py-1 font-medium">{c.category_name}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{c.works_count}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{c.total_views}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{c.total_likes}</td>
                    </tr>
                  ))}
                  {data.by_category.length === 0 && (
                    <tr>
                      <td colSpan={4} className="border border-slate-300 px-2 py-2 text-center text-slate-500">
                        لا توجد بيانات مسجلة بعد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {data.by_club.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-sm font-bold text-slate-800">حصيلة الأندية التربوية</h3>
              <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-violet-50 text-violet-950">
                    <th className="w-[28%] border border-slate-300 px-2 py-1.5 text-right">النادي المدرسي</th>
                    <th className="w-[24%] border border-slate-300 px-2 py-1.5 text-right">الأستاذ المشرف</th>
                    <th className="w-[12%] border border-slate-300 px-2 py-1.5 text-center">الأعضاء</th>
                    <th className="w-[12%] border border-slate-300 px-2 py-1.5 text-center">الإنتاجات</th>
                    <th className="w-[12%] border border-slate-300 px-2 py-1.5 text-center">المشاهدات</th>
                    <th className="w-[12%] border border-slate-300 px-2 py-1.5 text-center">التشجيعات</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_club.map((cl, i) => (
                    <tr key={`${cl.club_name}-${i}`} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="border border-slate-300 px-2 py-1 font-semibold">{cl.club_name}</td>
                      <td className="border border-slate-300 px-2 py-1">{cl.supervisor || '—'}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{cl.members_count}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{cl.works_count}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{cl.total_views}</td>
                      <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{cl.total_likes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Honor Roll */}
      {includeStudents && data.top_students.length > 0 && (
        <div className="print-table-section">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <Award className="h-4 w-4 text-amber-600" />
            أنشط التلاميذ المبدعين (لوحة الشرف)
          </h3>
          <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-amber-50 text-amber-950">
                <th className="w-[7%] border border-slate-300 px-2 py-1.5 text-center">#</th>
                <th className="w-[24%] border border-slate-300 px-2 py-1.5 text-right">اسم التلميذ / الفريق</th>
                <th className="w-[18%] border border-slate-300 px-2 py-1.5 text-right">المستوى</th>
                <th className="w-[15%] border border-slate-300 px-2 py-1.5 text-right">القسم / النادي</th>
                <th className="w-[10%] border border-slate-300 px-2 py-1.5 text-center">الأعمال</th>
                <th className="w-[10%] border border-slate-300 px-2 py-1.5 text-center">المشاهدات</th>
                <th className="w-[16%] border border-slate-300 px-2 py-1.5 text-right">المجالات</th>
              </tr>
            </thead>
            <tbody>
              {data.top_students.slice(0, 25).map((st, i) => (
                <tr key={`${st.student_name}-${i}`} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="border border-slate-300 px-2 py-1 text-center font-bold">{i + 1}</td>
                  <td className="border border-slate-300 px-2 py-1 font-semibold">{st.student_name}</td>
                  <td className="border border-slate-300 px-2 py-1">{st.grade_level || '—'}</td>
                  <td className="border border-slate-300 px-2 py-1">{st.class_section || '—'}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{st.works_count}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">{st.total_views}</td>
                  <td className="border border-slate-300 px-2 py-1 break-words">{(st.categories || []).join('، ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Works Log */}
      {includeWorks && (
        <div className="print-table-section">
          <h3 className="mb-1.5 text-sm font-bold text-slate-800">
            السجل الكامل للإنتاجات التربوية ({data.works.length})
          </h3>
          <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="w-[5%] border border-slate-300 px-1.5 py-1.5 text-center">#</th>
                <th className="w-[24%] border border-slate-300 px-2 py-1.5 text-right">عنوان الإنتاج</th>
                <th className="w-[16%] border border-slate-300 px-2 py-1.5 text-right">التلميذ / المجموعة</th>
                <th className="w-[13%] border border-slate-300 px-2 py-1.5 text-right">المستوى</th>
                <th className="w-[13%] border border-slate-300 px-2 py-1.5 text-right">التصنيف</th>
                <th className="w-[10%] border border-slate-300 px-2 py-1.5 text-center">النوع</th>
                <th className="w-[9%] border border-slate-300 px-2 py-1.5 text-center">الحالة</th>
                <th className="w-[10%] border border-slate-300 px-2 py-1.5 text-center">التفاعل</th>
              </tr>
            </thead>
            <tbody>
              {data.works.map((w, i) => (
                <tr key={w.id} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="border border-slate-300 px-1.5 py-1 text-center tabular-nums">{i + 1}</td>
                  <td className="border border-slate-300 px-2 py-1 font-medium break-words">{w.title}</td>
                  <td className="border border-slate-300 px-2 py-1 break-words">{w.student_name || '—'}</td>
                  <td className="border border-slate-300 px-2 py-1 break-words">{w.grade_level || '—'}</td>
                  <td className="border border-slate-300 px-2 py-1 break-words">{w.category_name || '—'}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center">
                    {CONTENT_TYPE_LABELS[w.content_type] || w.content_type}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center">
                    {STATUS_LABELS_AR[w.status] || w.status}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center tabular-nums">
                    {w.views_count} م • {w.likes_count} ش
                  </td>
                </tr>
              ))}
              {data.works.length === 0 && (
                <tr>
                  <td colSpan={8} className="border border-slate-300 px-2 py-3 text-center text-slate-500">
                    لا توجد أعمال مسجلة ضمن التقرير حتى الآن.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Signature footer */}
      <div className="print-section flex items-center justify-between border-t border-slate-300 pt-3 text-xs text-slate-600">
        <span>وثيقة مستخرجة آلياً من المنصة التعليمية لمدرسة {data.school_name}</span>
        <span>توقيع وخاتم الإدارة: ................................................</span>
      </div>
    </div>
  ) : null;

  return (
    <>
      <div
        dir="rtl"
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-sm"
      >
        <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                معاينة وتصدير التقرير الإداري الفصلي
              </h2>
              <p className="text-xs text-slate-600">
                مهيأ بصيغة Excel متعددة الأوراق وبنسق PDF أفقي A4 منسّق بدون قص من الجوانب.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!data || loading || exportingExcel}
                onClick={handleExcelDownload}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {exportingExcel ? 'جاري التجهيز...' : 'تصدير Excel فصلي (.xlsx)'}
              </button>
              <button
                type="button"
                disabled={!data || loading}
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                طباعة / حفظ كـ PDF (أفقي A4)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
                إغلاق
              </button>
            </div>
          </div>

          {/* Filter toggles */}
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 bg-white px-5 py-2.5 text-xs">
            <span className="font-bold text-slate-700">مكونات التقرير:</span>
            <button
              type="button"
              onClick={() => setIncludeStats((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
            >
              {includeStats ? (
                <CheckSquare className="h-4 w-4 text-blue-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              ملخص الإحصائيات والمستويات والأندية
            </button>
            <button
              type="button"
              onClick={() => setIncludeStudents((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
            >
              {includeStudents ? (
                <CheckSquare className="h-4 w-4 text-blue-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              أنشط التلاميذ ولوحة الشرف
            </button>
            <button
              type="button"
              onClick={() => setIncludeWorks((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
            >
              {includeWorks ? (
                <CheckSquare className="h-4 w-4 text-blue-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              السجل الكامل للإنتاجات
            </button>
          </div>

          {/* Scrollable Preview Body */}
          <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
            {loading ? (
              <div className="flex h-64 items-center justify-center text-sm font-semibold text-slate-500">
                جاري تجميع بيانات التقرير الفصلي...
              </div>
            ) : data ? (
              <div className="mx-auto max-w-[1050px] rounded-xl bg-white p-5 shadow-md">
                {reportMarkup}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-rose-600">
                تعذر تحميل بيانات التقرير.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated clean print-only portal target */}
      {typeof document !== 'undefined' &&
        data &&
        createPortal(
          <div id="term-report-print-root">{reportMarkup}</div>,
          document.body
        )}
    </>
  );
};
