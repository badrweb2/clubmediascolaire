import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  HeartHandshake,
  MessageSquareHeart,
  Send,
  UserCheck,
} from 'lucide-react';
import type { CommentsStyle, WorkCommentItem } from '../types.ts';

interface WorkCommentsSectionProps {
  workId: number;
  title?: string;
  styleMode?: CommentsStyle;
  showRole?: boolean;
  comments: WorkCommentItem[];
  cardBgStyle?: React.CSSProperties;
  radiusClass?: string;
}

export function WorkCommentsSection({
  workId,
  title = 'عبارات التشجيع والرسائل التربوية',
  styleMode = 'cards',
  showRole = true,
  comments,
  cardBgStyle,
  radiusClass = 'rounded-2xl',
}: WorkCommentsSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('ولي أمر');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // ضمان صارم: لا تظهر للزوار إلا العبارات المعتمدة من طرف المشرف
  const approvedComments = useMemo(
    () => comments.filter((c) => c.status === 'approved'),
    [comments]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (authorName.trim().length < 2) {
      setError('يرجى إدخال اسم المرسل (حرفان على الأقل).');
      return;
    }
    if (message.trim().length < 3) {
      setError('يرجى كتابة عبارة تشجيعية (3 أحرف على الأقل).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/works/${workId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: authorName.trim(),
          author_role: authorRole.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'تعذر إرسال العبارة التشجيعية حالياً.');
        return;
      }
      setSuccessMsg(
        data.message ||
          'تم استلام عبارتك التشجيعية بنجاح، وهي الآن قيد المراجعة ولن تُنشر للزوار إلا بعد موافقة المشرف.'
      );
      setAuthorName('');
      setMessage('');
    } catch {
      setError('تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      style={cardBgStyle}
      className={`bg-white border border-slate-200 ${radiusClass} p-6 sm:p-8 space-y-6`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">
              كلمات الدعم والتحفيز المعتمدة من المشرف الإداري للتلاميذ المبدعين
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700 tabular-nums">
          <HeartHandshake className="w-3.5 h-3.5 text-rose-600" />
          <span>{approvedComments.length} رسالة معتمدة</span>
        </span>
      </div>

      {/* Approved comments display */}
      {approvedComments.length > 0 ? (
        <>
          {styleMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {approvedComments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-blue-100 text-[#1E40AF] flex items-center justify-center text-xs font-bold shrink-0">
                        {c.author_name.slice(0, 1)}
                      </span>
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {c.author_name}
                      </span>
                    </div>
                    {showRole && c.author_role && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 shrink-0">
                        {c.author_role}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {c.message}
                  </p>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {(c.created_at || '').slice(0, 10)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {styleMode === 'compact' && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/40">
              {approvedComments.map((c) => (
                <div key={c.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900">{c.author_name}</span>
                      {showRole && c.author_role && (
                        <span className="text-slate-500">({c.author_role})</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{c.message}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                    {(c.created_at || '').slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {styleMode === 'timeline' && (
            <div className="space-y-4 border-r-2 border-blue-200 pr-4 mr-2">
              {approvedComments.map((c) => (
                <div key={c.id} className="relative bg-slate-50 border border-slate-200/80 rounded-xl p-4">
                  <span className="absolute -right-[23px] top-4 w-3 h-3 rounded-full bg-[#1E40AF] ring-4 ring-white" />
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#1E40AF]" />
                      <span className="text-sm font-bold text-slate-900">{c.author_name}</span>
                      {showRole && c.author_role && (
                        <span className="text-xs text-slate-500">— {c.author_role}</span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {(c.created_at || '').slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{c.message}</p>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center text-sm text-slate-500">
          كن أول من يترك عبارة تشجيعية محفزة لصاحب هذا الإنتاج المميز.
        </div>
      )}

      {/* Submission form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">أرسل عبارة تشجيعية</h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            <Clock className="w-3 h-3" />
            <span>لا تُنشر العبارات للزوار إلا بعد موافقة المشرف</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              الاسم الكامل *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="مثال: الأستاذ كريم / أم سلمى"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              الصفة التربوية
            </label>
            <select
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
            >
              <option value="ولي أمر">ولي أمر / أسرة</option>
              <option value="أستاذ(ة)">أستاذ(ة)</option>
              <option value="تلميذ(ة)">تلميذ(ة)</option>
              <option value="إدارة المؤسسة">عضو تربوي / إداري</option>
              <option value="زائر مهتم">زائر مهتم</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            رسالة التشجيع *
          </label>
          <textarea
            rows={3}
            required
            maxLength={450}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="اكتب كلمة طيبة تحفّز التلميذ على الاستمرار والتألق..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
          />
        </div>

        {error && (
          <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'جاري الإرسال...' : 'إرسال للمراجعة والتشجيع'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
