export type ThemeVariant = {
  page: string
  surface: string
  cover: string
  accentText: string
  heading: string
  divider: string
  /** Overrides the muted text token when the theme surface is always dark. */
  mutedForeground?: string
}

const DEFAULT_VARIANT: ThemeVariant = {
  page: 'bg-background text-foreground',
  surface: 'bg-card text-card-foreground border border-border/80',
  cover: 'bg-gradient-to-b from-primary/15 via-background to-background',
  accentText: 'text-primary',
  heading: 'font-serif tracking-tight',
  divider: 'border-border/70',
}

export const THEME_VARIANTS: Record<string, ThemeVariant> = {
  'rustic-sage': {
    page: 'bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100',
    surface:
      'bg-white/90 text-stone-900 border border-stone-200/90 dark:bg-stone-900/90 dark:text-stone-100 dark:border-stone-800',
    cover:
      'bg-gradient-to-b from-primary/15 via-stone-50 to-stone-50 dark:via-stone-950 dark:to-stone-950',
    accentText: 'text-primary',
    heading: 'font-serif tracking-tight',
    divider: 'border-stone-200 dark:border-stone-800',
  },
  'classic-ivory': {
    page: 'bg-amber-50/40 text-stone-900 dark:bg-stone-950 dark:text-amber-50',
    surface:
      'bg-white text-stone-900 border border-amber-200/70 dark:bg-stone-900 dark:text-amber-50 dark:border-amber-900/40',
    cover:
      'bg-gradient-to-b from-primary/12 via-amber-50/40 to-amber-50/20 dark:via-stone-950 dark:to-stone-950',
    accentText: 'text-primary',
    heading: 'font-serif tracking-wide',
    divider: 'border-amber-200/70 dark:border-amber-900/40',
  },
  'royal-navy': {
    // Always dark, so form fields and badges use the dark tokens too.
    page: 'dark bg-slate-950 text-slate-100',
    surface: 'bg-slate-900/90 text-slate-100 border border-slate-800',
    cover: 'bg-gradient-to-b from-primary/25 via-slate-950 to-slate-950',
    // The theme's own navy is unreadable on navy, so accent text is mixed with the light foreground.
    accentText: 'text-[color-mix(in_oklab,var(--primary)_45%,var(--foreground))]',
    heading: 'font-serif tracking-tight',
    divider: 'border-slate-800',
    mutedForeground: 'var(--invitation-dark-muted-foreground)',
  },
}

export function getThemeVariant(code: string | null | undefined): ThemeVariant {
  if (!code) return DEFAULT_VARIANT
  return THEME_VARIANTS[code] ?? DEFAULT_VARIANT
}
