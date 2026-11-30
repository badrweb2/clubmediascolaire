import type { RadioThemeId } from '../types.ts';
import { VALID_RADIO_THEMES } from './settingsDefaults.ts';

export interface RadioThemeStyles {
  id: RadioThemeId;
  barContainer: string;
  barBorder: string;
  titleText: string;
  subText: string;
  accentBg: string;
  accentText: string;
  pillBg: string;
  pillActive: string;
  controlBtn: string;
  primaryPlayBtn: string;
  visualizerBar: string;
  tickerBg: string;
  studioHero: string;
  cardSurface: string;
  cardBorder: string;
  isDark: boolean;
}

const THEME_MAP: Record<RadioThemeId, RadioThemeStyles> = {
  'studio-classic': {
    id: 'studio-classic',
    barContainer: 'bg-slate-950/95 backdrop-blur-md text-white shadow-2xl',
    barBorder: 'border-slate-800',
    titleText: 'text-white',
    subText: 'text-slate-300',
    accentBg: 'bg-blue-500/20 border border-blue-400/30',
    accentText: 'text-blue-300',
    pillBg: 'bg-slate-900/90 text-slate-300 border border-slate-700',
    pillActive: 'bg-[#1E40AF] text-white border border-blue-400/50 shadow-sm',
    controlBtn: 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700',
    primaryPlayBtn: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg shadow-blue-900/40',
    visualizerBar: 'bg-blue-400',
    tickerBg: 'bg-slate-900/80 border-t border-slate-800 text-slate-300',
    studioHero:
      'bg-gradient-to-br from-slate-950 via-slate-900 to-[#0F2461] text-white border border-slate-800',
    cardSurface: 'bg-slate-900/90 text-white',
    cardBorder: 'border-slate-800',
    isDark: true,
  },
  'emerald-educational': {
    id: 'emerald-educational',
    barContainer: 'bg-emerald-950/95 backdrop-blur-md text-white shadow-2xl',
    barBorder: 'border-emerald-800',
    titleText: 'text-white',
    subText: 'text-emerald-200',
    accentBg: 'bg-emerald-500/20 border border-emerald-400/30',
    accentText: 'text-emerald-300',
    pillBg: 'bg-emerald-900/80 text-emerald-100 border border-emerald-700',
    pillActive: 'bg-emerald-600 text-white border border-emerald-400/60 shadow-sm',
    controlBtn: 'bg-emerald-900/80 hover:bg-emerald-800 text-white border border-emerald-700',
    primaryPlayBtn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-lg',
    visualizerBar: 'bg-emerald-400',
    tickerBg: 'bg-emerald-900/70 border-t border-emerald-800 text-emerald-100',
    studioHero:
      'bg-gradient-to-br from-emerald-950 via-[#064E3B] to-teal-950 text-white border border-emerald-800',
    cardSurface: 'bg-emerald-950/90 text-white',
    cardBorder: 'border-emerald-800',
    isDark: true,
  },
  'kids-bara3im': {
    id: 'kids-bara3im',
    barContainer: 'bg-gradient-to-r from-[#EA580C] via-[#D97706] to-[#E11D48] text-white shadow-2xl',
    barBorder: 'border-amber-300/60',
    titleText: 'text-white',
    subText: 'text-amber-50',
    accentBg: 'bg-white/20 border border-white/30',
    accentText: 'text-yellow-100',
    pillBg: 'bg-black/20 text-white/90 border border-white/25',
    pillActive: 'bg-white text-[#C2410C] font-bold border border-white shadow-sm',
    controlBtn: 'bg-white/15 hover:bg-white/25 text-white border border-white/25',
    primaryPlayBtn: 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-bold shadow-lg',
    visualizerBar: 'bg-yellow-200',
    tickerBg: 'bg-black/20 border-t border-white/20 text-amber-50',
    studioHero:
      'bg-gradient-to-br from-[#EA580C] via-[#F59E0B] to-[#DB2777] text-white border border-amber-300',
    cardSurface: 'bg-white text-slate-900',
    cardBorder: 'border-amber-200',
    isDark: true,
  },
  'retro-wood': {
    id: 'retro-wood',
    barContainer: 'bg-[#2C1810]/95 backdrop-blur-md text-amber-50 shadow-2xl',
    barBorder: 'border-amber-700/60',
    titleText: 'text-amber-50',
    subText: 'text-amber-200/90',
    accentBg: 'bg-amber-500/20 border border-amber-400/35',
    accentText: 'text-amber-300',
    pillBg: 'bg-[#3D2216] text-amber-200 border border-amber-800',
    pillActive: 'bg-amber-500 text-slate-950 font-bold border border-amber-300 shadow-sm',
    controlBtn: 'bg-[#3D2216] hover:bg-[#4F2D1E] text-amber-100 border border-amber-800',
    primaryPlayBtn: 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold shadow-lg',
    visualizerBar: 'bg-amber-400',
    tickerBg: 'bg-[#21110B] border-t border-amber-800/60 text-amber-200',
    studioHero:
      'bg-gradient-to-br from-[#2C1810] via-[#451A03] to-[#78350F] text-amber-50 border border-amber-700/60',
    cardSurface: 'bg-[#361D13] text-amber-50',
    cardBorder: 'border-amber-800/70',
    isDark: true,
  },
  'glass-modern': {
    id: 'glass-modern',
    barContainer: 'bg-white/95 backdrop-blur-md text-slate-900 shadow-2xl',
    barBorder: 'border-slate-200',
    titleText: 'text-slate-900',
    subText: 'text-slate-600',
    accentBg: 'bg-blue-50 border border-blue-200',
    accentText: 'text-[#1E40AF]',
    pillBg: 'bg-slate-100 text-slate-700 border border-slate-200',
    pillActive: 'bg-[#1E40AF] text-white border border-[#1E40AF] shadow-sm',
    controlBtn: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200',
    primaryPlayBtn: 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white shadow-md',
    visualizerBar: 'bg-[#1E40AF]',
    tickerBg: 'bg-slate-50 border-t border-slate-200 text-slate-600',
    studioHero:
      'bg-gradient-to-br from-white via-blue-50/70 to-indigo-50 text-slate-900 border border-slate-200 shadow-sm',
    cardSurface: 'bg-white text-slate-900',
    cardBorder: 'border-slate-200',
    isDark: false,
  },
};

export function resolveRadioTheme(themeId: string | undefined): RadioThemeStyles {
  if (themeId && VALID_RADIO_THEMES.includes(themeId as RadioThemeId)) {
    return THEME_MAP[themeId as RadioThemeId];
  }
  return THEME_MAP['studio-classic'];
}
