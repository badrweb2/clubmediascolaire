import React, { useEffect, useState } from 'react';
import { CheckCircle2, HeartHandshake, Lightbulb, MessageSquareHeart, Send, Sparkles } from 'lucide-react';
import type { RadioFontScale, RadioRequestItem, RadioRequestsStyle } from '../types.ts';
import { isSettingEnabled } from '../lib/settingsDefaults.ts';
import { useApp } from '../context/AppContext.tsx';

export function RadioRequestsWidget({
  styleMode,
  showApprovedOnly = false,
  compact = false,
  onSubmitted,
}: {
  styleMode?: RadioRequestsStyle;
  showApprovedOnly?: boolean;
  compact?: boolean;
  onSubmitted?: () => void;
}) {
  const { settings } = useApp();
  const effectiveStyle: RadioRequestsStyle =
    styleMode || (settings.radio_requests_style as RadioRequestsStyle) || 'card';
  const showApproved = isSettingEnabled(settings.radio_requests_show_approved);

  const [requestType, setRequestType] = useState<'dedication' | 'suggestion'>('dedication');
  const [senderName, setSenderName] = useState('');
  const [senderRole, setSenderRole] = useState('');
  const [targetPerson, setTargetPerson] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [approvedItems, setApprovedItems] = useState<RadioRequestItem[]>([]);

  useEffect(() => {
    if (!showApproved) return;
    let active = true;
    fetch('/api/public/radio/requests')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: RadioRequestItem[] }) => {
        if (active && Array.isArray(data.items)) {
          setApprovedItems(data.items);
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [showApproved]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (senderName.trim().length < 2) {
      setFeedback({ type: 'err', text: 'يرجى كتابة اسمك الكامل أو اسم الأسرة.' });
      return;
    }
    if (message.trim().length < 3) {
      setFeedback({ type: 'err', text: 'يرجى كتابة نص الإهداء أو الاقتراح الإذاعي.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/radio/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_type: requestType,
          sender_name: senderName.trim(),
          sender_role: senderRole.trim(),
          target_person: targetPerson.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'تعذر إرسال الرسالة حالياً.' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: data.message || 'تم إرسال رسالتك إلى فريق الإذاعة للمراجعة بنجاح.',
      });
      setMessage('');
      setTargetPerson('');
      onSubmitted?.();
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم. يرجى المحاولة مجدداً.' });
    } finally {
      setSubmitting(false);
    }
  };

  const requestsFontScale = (settings.radio_requests_font_scale as RadioFontScale | undefined) || 'normal';
  const reqScale =
    requestsFontScale === 'compact'
      ? {
          heading: compact ? 'text-xs' : 'text-sm sm:text-base',
          sub: 'text-[11px]',
          body: 'text-xs',
          cardText: 'text-[11px]',
        }
      : requestsFontScale === 'large'
        ? {
            heading: compact ? 'text-base' : 'text-lg sm:text-xl',
            sub: 'text-sm',
            body: 'text-base',
            cardText: 'text-sm',
          }
        : requestsFontScale === 'xlarge'
          ? {
              heading: compact ? 'text-lg' : 'text-xl sm:text-2xl',
              sub: 'text-base',
              body: 'text-lg',
              cardText: 'text-base',
            }
          : {
              heading: compact ? 'text-sm' : 'text-base sm:text-lg',
              sub: 'text-xs',
              body: 'text-sm',
              cardText: 'text-xs',
            };

  const isGlass = effectiveStyle === 'glass';
  const containerClass = isGlass
    ? 'rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 text-white p-5 sm:p-6'
    : effectiveStyle === 'compact' || compact
      ? 'rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 p-4'
      : 'rounded-2xl bg-white border border-slate-200 text-slate-900 p-5 sm:p-6 shadow-xs';

  const inputClass = isGlass
    ? `w-full px-3.5 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white placeholder:text-white/60 ${reqScale.body} focus:outline-none focus:ring-2 focus:ring-white/40`
    : `w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 ${reqScale.body} focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25 focus:border-[#1E40AF]`;

  return (
    <div className={containerClass}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isGlass ? 'bg-white/20 text-white' : 'bg-blue-50 text-[#1E40AF] border border-blue-100'
            }`}
          >
            <MessageSquareHeart className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`font-bold ${reqScale.heading}`}>
              {settings.radio_requests_title || 'صندوق الإهداءات والاقتراحات الإذاعية'}
            </h3>
            <p className={`${reqScale.sub} mt-0.5 leading-relaxed ${isGlass ? 'text-white/80' : 'text-slate-500'}`}>
              شارك تحية لتلاميذك وزملائك أو اقترح فقرة جديدة لإذاعة براعم الجنوب (تُنشر بعد المراجعة)
            </p>
          </div>
        </div>
      </div>

      {!showApprovedOnly && (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRequestType('dedication')}
              className={`px-3 py-2.5 rounded-xl ${reqScale.sub} font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                requestType === 'dedication'
                  ? isGlass
                    ? 'bg-white text-slate-900 border-white'
                    : 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : isGlass
                    ? 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>إهداء وتحية</span>
            </button>
            <button
              type="button"
              onClick={() => setRequestType('suggestion')}
              className={`px-3 py-2.5 rounded-xl ${reqScale.sub} font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                requestType === 'suggestion'
                  ? isGlass
                    ? 'bg-white text-slate-900 border-white'
                    : 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : isGlass
                    ? 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>اقتراح فقرة إذاعية</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="الاسم الكامل (تلميذ / أسرة / أستاذ) *"
              maxLength={80}
              required
              className={inputClass}
            />
            <input
              type="text"
              value={senderRole}
              onChange={(e) => setSenderRole(e.target.value)}
              placeholder="الصفة أو القسم (مثلاً: القسم 5/أ أو ولي أمر)"
              maxLength={60}
              className={inputClass}
            />
          </div>

          {requestType === 'dedication' && (
            <input
              type="text"
              value={targetPerson}
              onChange={(e) => setTargetPerson(e.target.value)}
              placeholder="إهداء إلى (اختياري — زميل، قسم، أستاذ، فريق النادي...)"
              maxLength={80}
              className={inputClass}
            />
          )}

          <textarea
            rows={compact ? 2 : 3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              requestType === 'dedication'
                ? 'اكتب رسالة التحية والتشجيع...'
                : 'اكتب فكرة الفقرة أو الموضوع الإذاعي المقترح...'
            }
            maxLength={400}
            required
            className={inputClass}
          />

          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 ${reqScale.sub} font-medium flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? isGlass
                    ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-300/30'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : isGlass
                    ? 'bg-red-500/25 text-red-100 border border-red-300/30'
                    : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full sm:w-auto px-5 py-2.5 rounded-xl ${reqScale.sub} font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
              isGlass
                ? 'bg-white text-slate-900 hover:bg-blue-50'
                : 'bg-[#1E40AF] text-white hover:bg-[#1D4ED8]'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'جاري الإرسال...' : 'إرسال إلى استوديو الإذاعة'}</span>
          </button>
        </form>
      )}

      {showApproved && approvedItems.length > 0 && (
        <div className={`${showApprovedOnly ? '' : 'mt-5 pt-4 border-t'} ${isGlass ? 'border-white/15' : 'border-slate-200/80'}`}>
          <div className={`flex items-center gap-1.5 ${reqScale.sub} font-bold mb-2.5`}>
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>إهداءات واقتراحات معتمدة على الهواء</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-0.5">
            {approvedItems.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl p-3 ${reqScale.cardText} border ${
                  isGlass ? 'bg-white/10 border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold">
                    {item.sender_name}
                    {item.sender_role ? ` (${item.sender_role})` : ''}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      item.request_type === 'suggestion'
                        ? isGlass
                          ? 'bg-amber-400/25 text-amber-100'
                          : 'bg-amber-100 text-amber-800'
                        : isGlass
                          ? 'bg-emerald-400/25 text-emerald-100'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {item.request_type === 'suggestion' ? 'اقتراح فقرة' : 'إهداء'}
                  </span>
                </div>
                {item.target_person && (
                  <p className={`text-[11px] mb-1 ${isGlass ? 'text-white/75' : 'text-slate-500'}`}>
                    إلى: {item.target_person}
                  </p>
                )}
                <p className={`leading-relaxed ${isGlass ? 'text-white/95' : 'text-slate-700'}`}>
                  {item.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
