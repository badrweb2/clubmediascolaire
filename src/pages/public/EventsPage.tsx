import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import type {
  EventsCardRadius,
  EventsCardShadow,
  EventsCardThemeId,
  EventsFontSize,
  EventsStyle,
} from '../../types.ts';
import { parseEventsCalendarJson } from '../../lib/settingsDefaults.ts';
import { useApp } from '../../context/AppContext.tsx';
import { EventsCountdownSection } from '../../components/EventsCountdownSection.tsx';

export function EventsPage() {
  const { settings, navigate } = useApp();

  const events = useMemo(
    () => parseEventsCalendarJson(settings.events_calendar_json),
    [settings.events_calendar_json]
  );

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#1E40AF]"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى الرئيسية</span>
      </button>

      {events.length > 0 ? (
        <EventsCountdownSection
          title={settings.events_title || 'تقويم الأنشطة والفعاليات القادمة'}
          events={events}
          styleMode={(settings.events_style as EventsStyle) || 'cards'}
          fontSize={(settings.events_font_size as EventsFontSize) || 'normal'}
          cardTheme={(settings.events_card_theme as EventsCardThemeId) || 'royal-blue'}
          cardRadius={(settings.events_card_radius as EventsCardRadius) || 'soft'}
          cardShadow={(settings.events_card_shadow as EventsCardShadow) || 'soft'}
          showStandaloneLink={false}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-base font-bold text-slate-900">لا توجد فعاليات مبرمجة حالياً في التقويم</p>
          <p className="mt-1.5 text-sm text-slate-500">
            سيتم إعلان الأنشطة والمسابقات المدرسية القادمة هنا فور جدولتها من طرف الإدارة.
          </p>
        </div>
      )}
    </div>
  );
}
