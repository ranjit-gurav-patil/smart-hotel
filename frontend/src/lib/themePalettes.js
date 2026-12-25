export const THEME_PALETTES = [
  {
    id: 'saffron',
    name: 'Saffron Spice',
    vibe: 'Warm Heritage Dining',
    primary: '#EA580C',
    light: '#FB923C',
    dark: '#9A3412',
    soft: '#FFF6ED',
    rgb: '234, 88, 12',
    swatch: 'linear-gradient(135deg, #FB923C 0%, #EA580C 55%, #9A3412 100%)',
  },
  {
    id: 'emerald',
    name: 'Emerald Botanical',
    vibe: 'Fresh Garden & Café',
    primary: '#059669',
    light: '#34D399',
    dark: '#065F46',
    soft: '#ECFDF5',
    rgb: '5, 150, 105',
    swatch: 'linear-gradient(135deg, #34D399 0%, #059669 55%, #065F46 100%)',
  },
  {
    id: 'royal_gold',
    name: 'Royal Gold',
    vibe: 'Palace & Luxury Hotel',
    primary: '#B45309',
    light: '#F59E0B',
    dark: '#78350F',
    soft: '#FFFBEB',
    rgb: '180, 83, 9',
    swatch: 'linear-gradient(135deg, #FBBF24 0%, #B45309 55%, #78350F 100%)',
  },
  {
    id: 'crimson',
    name: 'Crimson Velvet',
    vibe: 'Fine Steakhouse & Wine',
    primary: '#BE123C',
    light: '#FB7185',
    dark: '#881337',
    soft: '#FFF1F2',
    rgb: '190, 18, 60',
    swatch: 'linear-gradient(135deg, #FB7185 0%, #BE123C 55%, #881337 100%)',
  },
  {
    id: 'ocean',
    name: 'Sapphire Coastal',
    vibe: 'Seafood & Beach Bistro',
    primary: '#0284C7',
    light: '#38BDF8',
    dark: '#075985',
    soft: '#F0F9FF',
    rgb: '2, 132, 199',
    swatch: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 55%, #075985 100%)',
  },
  {
    id: 'plum',
    name: 'Midnight Plum',
    vibe: 'Rooftop Bar & Lounge',
    primary: '#7C3AED',
    light: '#A78BFA',
    dark: '#4C1D95',
    soft: '#F5F3FF',
    rgb: '124, 58, 237',
    swatch: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 55%, #4C1D95 100%)',
  },
  {
    id: 'terracotta',
    name: 'Espresso Clay',
    vibe: 'Artisan Bakery & Roastery',
    primary: '#9A3412',
    light: '#D97706',
    dark: '#451A03',
    soft: '#FEF3C7',
    rgb: '154, 52, 18',
    swatch: 'linear-gradient(135deg, #D97706 0%, #9A3412 55%, #451A03 100%)',
  },
];

export function hexToRgbString(hex = '#EA580C') {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '234, 88, 12';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return '234, 88, 12';
  return `${r}, ${g}, ${b}`;
}

export function resolveHotelTheme(settings = {}) {
  const preset = THEME_PALETTES.find((p) => p.id === settings.themePalette) || THEME_PALETTES[0];
  const primary = settings.accentColor || preset.primary;
  const rgb = hexToRgbString(primary);
  const surfaceMode = settings.surfaceMode || 'cream';
  return {
    ...preset,
    primary,
    rgb,
    surfaceMode,
    cssVars: {
      '--brand-primary': primary,
      '--brand-light': preset.light,
      '--brand-dark': preset.dark,
      '--brand-soft': preset.soft,
      '--brand-rgb': rgb,
      '--brand-glow': `0 14px 34px -8px rgba(${rgb}, 0.52)`,
      '--brand-btn-shadow': `0 6px 0 0 ${preset.dark}, 0 18px 34px -10px rgba(${rgb}, 0.5), inset 0 1px 0 rgba(255,255,255,0.35)`,
    },
  };
}
