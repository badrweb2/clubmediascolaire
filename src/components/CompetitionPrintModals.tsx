import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  Crown,
  FileText,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { isSafeUrl, normalizeImageUrl } from '../lib/mediaUtils.ts';
import type { CertThemeId, CompetitionPublicView, PlatformSettings } from '../types.ts';

function ensureCompetitionPrintRoot(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  let el = document.getElementById('competition-print-root');
  if (!el) {
    el = document.createElement('div');
    el.id = 'competition-print-root';
    document.body.appendChild(el);
  }
  return el;
}

function formatArabicDateOnly(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (!Number.isFinite(d.getTime())) return new Date().toISOString().slice(0, 10);
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export interface CertificateConfigLike {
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
  academic_year?: string;
}

interface CertificateDocumentViewProps {
  config: CertificateConfigLike;
  studentName: string;
  workTitle: string;
  competitionTitle: string;
  rankLabel?: string;
  dateText?: string;
  votesCount?: number;
  compactPreview?: boolean;
}

const CERT_THEME_STYLES: Record<
  CertThemeId,
  {
    outerBg: string;
    borderStyle: string;
    innerBorder: string;
    titleColor: string;
    badgeBg: string;
  }
> = {
  'royal-gold': {
    outerBg: 'linear-gradient(135deg, #fffdf7 0%, #fef9e7 52%, #fffbeb 100%)',
    borderStyle: 'border-[#b45309]',
    innerBorder: 'border-amber-400/70',
    titleColor: 'text-amber-900',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  'academic-blue': {
    outerBg: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 55%, #f8fafc 100%)',
    borderStyle: 'border-[#1e40af]',
    innerBorder: 'border-blue-300',
    titleColor: 'text-blue-950',
    badgeBg: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  'emerald-honor': {
    outerBg: 'linear-gradient(135deg, #ffffff 0%, #ecfdf5 55%, #f0fdf4 100%)',
    borderStyle: 'border-[#047857]',
    innerBorder: 'border-emerald-300',
    titleColor: 'text-emerald-950',
    badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  'classic-border': {
    outerBg: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
    borderStyle: 'border-slate-800',
    innerBorder: 'border-slate-400',
    titleColor: 'text-slate-900',
    badgeBg: 'bg-slate-100 text-slate-900 border-slate-300',
  },
};

export const CertificateDocumentView: React.FC<CertificateDocumentViewProps> = ({
  config,
  studentName,
  workTitle,
  competitionTitle,
  rankLabel = 'المرتبة الأولى — تميز وتفوق',
  dateText,
  votesCount,
  compactPreview = false,
}) => {
  const themeId = (
    ['royal-gold', 'academic-blue', 'emerald-honor', 'classic-border'].includes(config.cert_theme)
      ? config.cert_theme
      : 'royal-gold'
  ) as CertThemeId;
  const theme = CERT_THEME_STYLES[themeId];
  const accentColor = /^#[0-9a-f]{3,8}$/i.test(config.cert_accent_color || '')
    ? config.cert_accent_color
    : '#B45309';

  const logoSrc = normalizeImageUrl(config.cert_logo_url || '');
  const hasLogo = Boolean(logoSrc && isSafeUrl(logoSrc));
  const stampSrc = normalizeImageUrl(config.cert_stamp_url || '');
  const hasStamp = Boolean(stampSrc && isSafeUrl(stampSrc));
  const sigSrc = normalizeImageUrl(config.cert_signature_url || '');
  const hasSig = Boolean(sigSrc && isSafeUrl(sigSrc));

  const school = config.cert_school_name || 'المؤسسة التعليمية';
  const year = config.academic_year || '';
  const bodyText = (config.cert_body_template || '')
    .replace(/\{school\}/g, school)
    .replace(/\{student\}/g, studentName || 'التلميذ(ة) المبدع(ة)')
    .replace(/\{work\}/g, workTitle || 'العمل التربوي')
    .replace(/\{competition\}/g, competitionTitle || 'المسابقة المدرسية')
    .replace(/\{rank\}/g, rankLabel || 'تميز وتفوق')
    .replace(/\{year\}/g, year);

  return (
    <div
      dir="rtl"
      style={{ background: theme.outerBg, borderColor: accentColor }}
      className={`cert-print-page relative w-full rounded-2xl border-[6px] shadow-md overflow-hidden ${
        compactPreview ? 'p-4 sm:p-5' : 'p-6 sm:p-10'
      }`}
    >
      {/* Decorative inner frame */}
      <div
        style={{ borderColor: accentColor }}
        className={`relative rounded-xl border-2 border-dashed ${
          compactPreview ? 'p-4 sm:p-5' : 'p-6 sm:p-8'
        } space-y-5 bg-white/60`}
      >
        {/* Corner accents */}
        <span
          style={{ backgroundColor: accentColor }}
          className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full opacity-75"
        />
        <span
          style={{ backgroundColor: accentColor }}
          className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full opacity-75"
        />
        <span
          style={{ backgroundColor: accentColor }}
          className="absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full opacity-75"
        />
        <span
          style={{ backgroundColor: accentColor }}
          className="absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full opacity-75"
        />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div className="text-right space-y-1">
            {config.cert_directorate && (
              <p className="text-xs font-bold text-slate-700">{config.cert_directorate}</p>
            )}
            <p style={{ color: accentColor }} className="text-sm sm:text-base font-extrabold">
              {school}
            </p>
            {year && <p className="text-[11px] text-slate-500">الموسم الدراسي: {year}</p>}
          </div>

          {hasLogo ? (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shadow-xs shrink-0">
              <img
                src={logoSrc}
                alt={school}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div
              style={{ borderColor: accentColor, color: accentColor }}
              className="w-16 h-16 rounded-2xl border-2 bg-white flex items-center justify-center shrink-0"
            >
              <Award className="w-8 h-8" />
            </div>
          )}

          <div className="text-left space-y-1 text-xs text-slate-600">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${theme.badgeBg}`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{rankLabel}</span>
            </span>
            <div className="text-[11px] text-slate-500">
              تاريخ الإصدار: {dateText || formatArabicDateOnly()}
            </div>
          </div>
        </div>

        {/* Certificate Main Title & Recipient */}
        <div className="text-center space-y-3 py-1">
          <h2
            style={{ color: accentColor }}
            className={`font-display font-extrabold tracking-tight ${
              compactPreview ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-4xl'
            }`}
          >
            {config.cert_title || 'شهادة تفوق وإبداع مدرسي'}
          </h2>
          {config.cert_subtitle && (
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              {config.cert_subtitle}
            </p>
          )}

          <div className="pt-2">
            <div className="text-xs font-medium text-slate-500 mb-1">تُمنح بكل فخر وتقدير إلى:</div>
            <div
              style={{ borderColor: accentColor }}
              className={`inline-block border-b-2 px-6 pb-1.5 font-display font-extrabold text-slate-900 ${
                compactPreview ? 'text-lg sm:text-xl' : 'text-xl sm:text-3xl'
              }`}
            >
              {studentName || 'التلميذ(ة) المبدع(ة)'}
            </div>
          </div>

          <p
            className={`mx-auto max-w-2xl leading-relaxed text-slate-700 font-medium ${
              compactPreview ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
            }`}
          >
            {bodyText}
          </p>

          {(workTitle || typeof votesCount === 'number') && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
              {workTitle && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-800 font-semibold">
                  <span>المشروع / العمل:</span>
                  <span>{workTitle}</span>
                </span>
              )}
              {typeof votesCount === 'number' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                  <span>الأصوات الحاصل عليها:</span>
                  <span className="tabular-nums">{votesCount}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer: Stamp & Signature */}
        <div className="grid grid-cols-1 sm:grid-cols-3 items-end gap-4 pt-3 border-t border-slate-200/80">
          {/* Official Stamp */}
          <div className="flex flex-col items-center sm:items-start justify-end">
            {hasStamp ? (
              <img
                src={stampSrc}
                alt="ختم المؤسسة"
                referrerPolicy="no-referrer"
                className="h-20 w-20 object-contain opacity-90"
              />
            ) : (
              <div
                style={{ borderColor: accentColor, color: accentColor }}
                className="w-24 h-24 rounded-full border-2 border-dashed flex flex-col items-center justify-center text-center p-2 opacity-85"
              >
                <ShieldCheck className="w-4 h-4 mb-0.5" />
                <span className="text-[10px] font-bold leading-tight">
                  {config.cert_stamp_text || 'ختم المؤسسة'}
                </span>
              </div>
            )}
          </div>

          {/* Footer verification note */}
          <div className="text-center text-[11px] text-slate-500">
            {config.cert_footer_note}
          </div>

          {/* Signature */}
          <div className="flex flex-col items-center sm:items-end text-center sm:text-left space-y-1">
            {hasSig && (
              <img
                src={sigSrc}
                alt="التوقيع"
                referrerPolicy="no-referrer"
                className="h-12 max-w-[140px] object-contain"
              />
            )}
            <div className="text-xs font-bold text-slate-800">
              {config.cert_signature_label || 'مدير المؤسسة والمنسق التربوي'}
            </div>
            {config.cert_director_name && (
              <div style={{ color: accentColor }} className="text-xs font-extrabold">
                {config.cert_director_name}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface CompetitionMinutesModalProps {
  open: boolean;
  competition: CompetitionPublicView | null;
  settings: PlatformSettings;
  onClose: () => void;
}

export const CompetitionMinutesModal: React.FC<CompetitionMinutesModalProps> = ({
  open,
  competition,
  settings,
  onClose,
}) => {
  const [printRoot, setPrintRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      setPrintRoot(ensureCompetitionPrintRoot());
    }
  }, [open]);

  if (!open || !competition) return null;

  const logoSrc = normalizeImageUrl(settings.cert_logo_url || settings.logo_url || '');
  const hasLogo = Boolean(logoSrc && isSafeUrl(logoSrc));
  const stampSrc = normalizeImageUrl(settings.cert_stamp_url || '');
  const hasStamp = Boolean(stampSrc && isSafeUrl(stampSrc));
  const sigSrc = normalizeImageUrl(settings.cert_signature_url || '');
  const hasSig = Boolean(sigSrc && isSafeUrl(sigSrc));

  const totalComments = competition.nominees.reduce(
    (sum, n) => sum + Number(n.work.comments_count || 0),
    0
  );
  const effectiveStatus = competition.effective_status || competition.status;
  const statusLabel =
    effectiveStatus === 'active'
      ? 'تصويت جاري'
      : effectiveStatus === 'upcoming'
        ? 'مجدولة قريباً'
        : 'مكتملة / منتهية';

  const minutesMarkup = (
    <div dir="rtl" className="minutes-print-page space-y-5 text-slate-900">
      {/* Official Header */}
      <div className="print-section rounded-xl border border-slate-300 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-800">
              {settings.comp_minutes_directorate || settings.cert_directorate}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              محضر رسمي لنتائج المسابقة: {competition.title}
            </h2>
            <p className="text-xs text-slate-600">
              {settings.cert_school_name || settings.school_name} • الموسم الدراسي {settings.academic_year}
            </p>
          </div>
          {hasLogo && (
            <img
              src={logoSrc}
              alt={settings.school_name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 object-contain rounded-lg bg-white border border-slate-200 p-1"
            />
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-lg bg-white border border-slate-200 p-2.5">
            <div className="text-slate-500">عدد الأعمال المتنافسة</div>
            <div className="mt-0.5 text-base font-extrabold text-slate-900 tabular-nums">
              {competition.nominees.length}
            </div>
          </div>
          <div className="rounded-lg bg-white border border-slate-200 p-2.5">
            <div className="text-slate-500">إجمالي الأصوات المسجلة</div>
            <div className="mt-0.5 text-base font-extrabold text-blue-800 tabular-nums">
              {competition.total_votes}
            </div>
          </div>
          <div className="rounded-lg bg-white border border-slate-200 p-2.5">
            <div className="text-slate-500">إجمالي التعليقات</div>
            <div className="mt-0.5 text-base font-extrabold text-emerald-700 tabular-nums">
              {totalComments}
            </div>
          </div>
          <div className="rounded-lg bg-white border border-slate-200 p-2.5">
            <div className="text-slate-500">الحالة والتاريخ</div>
            <div className="mt-0.5 font-bold text-slate-800">
              {statusLabel} • {formatArabicDateOnly()}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-4 text-[11px] text-slate-600">
          <span>
            <strong>طبيعة المسابقة:</strong>{' '}
            {competition.end_date_iso ? 'مؤقتة بتاريخ إغلاق' : 'دائمة / مستمرة'}
          </span>
          {competition.start_date_iso && (
            <span>
              <strong>تاريخ الانطلاق:</strong> {formatArabicDateOnly(competition.start_date_iso)}
            </span>
          )}
          {competition.end_date_iso && (
            <span>
              <strong>تاريخ الإغلاق:</strong> {formatArabicDateOnly(competition.end_date_iso)}
            </span>
          )}
        </div>
      </div>

      {/* Results Table */}
      <div className="print-table-section">
        <h3 className="mb-2 text-sm font-bold text-slate-900">
          جدول الترتيب النهائي للأعمال المشاركة والنتائج الموثقة
        </h3>
        <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-blue-50 text-blue-950">
              <th className="w-[9%] border border-slate-300 px-2 py-2 text-center">الرتبة</th>
              <th className="w-[26%] border border-slate-300 px-2 py-2 text-right">عنوان العمل</th>
              <th className="w-[20%] border border-slate-300 px-2 py-2 text-right">التلميذ / الفريق</th>
              <th className="w-[14%] border border-slate-300 px-2 py-2 text-right">المستوى والقسم</th>
              <th className="w-[13%] border border-slate-300 px-2 py-2 text-right">الركن</th>
              <th className="w-[6%] border border-slate-300 px-2 py-2 text-center">الأصوات</th>
              <th className="w-[6%] border border-slate-300 px-2 py-2 text-center">النسبة</th>
              <th className="w-[6%] border border-slate-300 px-2 py-2 text-center">التعليقات</th>
            </tr>
          </thead>
          <tbody>
            {competition.nominees.map((nom, idx) => {
              const pct =
                competition.total_votes > 0
                  ? Math.round((nom.votes / competition.total_votes) * 100)
                  : 0;
              return (
                <tr
                  key={nom.work.id}
                  className={idx < 3 ? 'bg-amber-50/40' : idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                >
                  <td className="border border-slate-300 px-2 py-1.5 text-center font-extrabold">
                    {idx === 0 ? 'الأول (1)' : idx === 1 ? 'الثاني (2)' : idx === 2 ? 'الثالث (3)' : `#${idx + 1}`}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 font-semibold break-words">
                    {nom.work.title}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 break-words">
                    {nom.work.student_name || '—'}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 break-words">
                    {[nom.work.grade_level, nom.work.class_section].filter(Boolean).join(' • ') || '—'}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 break-words">
                    {nom.work.category_name || '—'}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center font-bold tabular-nums">
                    {nom.votes}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-blue-800 tabular-nums">
                    {pct}%
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                    {nom.work.comments_count || 0}
                  </td>
                </tr>
              );
            })}
            {competition.nominees.length === 0 && (
              <tr>
                <td colSpan={8} className="border border-slate-300 px-2 py-4 text-center text-slate-500">
                  لا توجد أعمال مرشحة مسجلة في هذه المسابقة.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Committee approval note & stamps */}
      <div className="print-section rounded-xl border border-slate-300 bg-white p-4 space-y-4">
        {settings.comp_minutes_committee_note && (
          <p className="text-xs leading-relaxed text-slate-700">
            <strong>ملاحظة لجنة الأنشطة والمصادقة:</strong> {settings.comp_minutes_committee_note}
          </p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-slate-200 pt-4">
          <div className="flex items-center gap-3">
            {hasStamp ? (
              <img
                src={stampSrc}
                alt="ختم المؤسسة"
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-contain"
              />
            ) : (
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-slate-400 flex items-center justify-center text-center p-2 text-[10px] font-bold text-slate-600">
                {settings.cert_stamp_text || 'ختم المؤسسة'}
              </div>
            )}
          </div>

          <div className="text-left space-y-1">
            {hasSig && (
              <img
                src={sigSrc}
                alt="التوقيع"
                referrerPolicy="no-referrer"
                className="h-10 object-contain mr-auto"
              />
            )}
            <p className="text-xs font-bold text-slate-800">
              {settings.comp_minutes_signature_label || 'توقيع رئيس اللجنة ومدير المؤسسة'}
            </p>
            {settings.cert_director_name && (
              <p className="text-xs font-semibold text-blue-900">{settings.cert_director_name}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div
        dir="rtl"
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-xs"
      >
        <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#1E40AF]" />
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  معاينة محضر نتائج المسابقة
                </h2>
                <p className="text-xs text-slate-600">
                  وثيقة رسمية مهيأة للطباعة A4 بدون قص ومناسبة لتقارير الأنشطة المدرسية.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1E3A8A] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة / حفظ كـ PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>إغلاق</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
            <div className="mx-auto max-w-4xl rounded-xl bg-white p-5 sm:p-6 shadow-md">
              {minutesMarkup}
            </div>
          </div>
        </div>
      </div>

      {printRoot && createPortal(minutesMarkup, printRoot)}
    </>
  );
};

interface CertificatePrintModalProps {
  open: boolean;
  competition: CompetitionPublicView | null;
  initialWorkId?: number | null;
  settings: PlatformSettings;
  onClose: () => void;
}

const RANK_LABELS = ['المرتبة الأولى — المركز الأول', 'المرتبة الثانية — المركز الثاني', 'المرتبة الثالثة — المركز الثالث'];

export const CertificatePrintModal: React.FC<CertificatePrintModalProps> = ({
  open,
  competition,
  initialWorkId,
  settings,
  onClose,
}) => {
  const [printRoot, setPrintRoot] = useState<HTMLElement | null>(null);
  const [selectedWorkId, setSelectedWorkId] = useState<number>(0);
  const [studentName, setStudentName] = useState('');
  const [workTitle, setWorkTitle] = useState('');
  const [rankLabel, setRankLabel] = useState(RANK_LABELS[0]);
  const [votesCount, setVotesCount] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!open || !competition) return;
    setPrintRoot(ensureCompetitionPrintRoot());
    const idx =
      initialWorkId != null
        ? competition.nominees.findIndex((n) => n.work.id === initialWorkId)
        : 0;
    const resolvedIdx = idx >= 0 ? idx : 0;
    const nom = competition.nominees[resolvedIdx];
    if (nom) {
      setSelectedWorkId(nom.work.id);
      setStudentName(nom.work.student_name || 'تلميذ(ة) مبدع(ة)');
      setWorkTitle(nom.work.title);
      setRankLabel(RANK_LABELS[resolvedIdx] || `المركز #${resolvedIdx + 1} — مشاركة متميزة`);
      setVotesCount(nom.votes);
    } else {
      setSelectedWorkId(0);
      setStudentName('تلميذ(ة) مبدع(ة)');
      setWorkTitle('');
      setRankLabel('شهادة تقدير ومشاركة متميزة');
      setVotesCount(undefined);
    }
  }, [open, competition, initialWorkId]);

  if (!open || !competition) return null;

  const handleSelectNominee = (workId: number) => {
    setSelectedWorkId(workId);
    const idx = competition.nominees.findIndex((n) => n.work.id === workId);
    if (idx >= 0) {
      const nom = competition.nominees[idx];
      setStudentName(nom.work.student_name || 'تلميذ(ة) مبدع(ة)');
      setWorkTitle(nom.work.title);
      setRankLabel(RANK_LABELS[idx] || `المركز #${idx + 1} — مشاركة متميزة`);
      setVotesCount(nom.votes);
    }
  };

  const certNode = (
    <CertificateDocumentView
      config={settings}
      studentName={studentName}
      workTitle={workTitle}
      competitionTitle={competition.title}
      rankLabel={rankLabel}
      dateText={formatArabicDateOnly()}
      votesCount={votesCount}
    />
  );

  return (
    <>
      <div
        dir="rtl"
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-xs"
      >
        <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-600" />
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  طباعة شهادة التفوق — {competition.title}
                </h2>
                <p className="text-xs text-slate-600">
                  اختر الفائز أو عدّل الاسم والمرتبة مباشرة ثم اطبع الشهادة بتنسيق A4 أفقي معتمد.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-800 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الشهادة (أفقي A4)</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>إغلاق</span>
              </button>
            </div>
          </div>

          {/* Recipient customization bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-b border-slate-200 bg-white px-5 py-3 text-xs">
            {competition.nominees.length > 0 && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">اختيار العمل / الفائز</label>
                <select
                  value={selectedWorkId}
                  onChange={(e) => handleSelectNominee(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900"
                >
                  {competition.nominees.map((nom, idx) => (
                    <option key={nom.work.id} value={nom.work.id}>
                      #{idx + 1} — {nom.work.student_name || nom.work.title} ({nom.votes} صوت)
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-700 mb-1">اسم التلميذ(ة) على الشهادة</label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">العمل الإبداعي</label>
              <input
                type="text"
                value={workTitle}
                onChange={(e) => setWorkTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">المرتبة / الشارة</label>
              <input
                type="text"
                value={rankLabel}
                onChange={(e) => setRankLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
            <div className="mx-auto max-w-5xl">{certNode}</div>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>تستعمل هذه الشهادة الإعدادات والشعار والختم والتوقيع المعتمدة من لوحة الإدارة.</span>
            </div>
          </div>
        </div>
      </div>

      {printRoot && createPortal(certNode, printRoot)}
    </>
  );
};
