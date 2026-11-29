/**
 * Statistiche negozio: medie giornaliere/orarie/settimanali.
 *
 * Gli incassi sono registrati per MESE, quindi le medie giornaliere sono stimate
 * dividendo l'incasso del mese per i giorni di apertura effettivi del mese
 * (giorni della settimana aperti, escluse le festivita' nazionali).
 *
 * NOTA: qui si usa l'incasso TOTALE (NEGOZIO + PREVENTIVI). E' una forzatura voluta
 * per le statistiche operative; NON usare questi valori per calcoli fiscali.
 */

export interface ShopSchedule {
  /** Giorni della settimana aperti, 0 = domenica ... 6 = sabato */
  openWeekdays: number[];
  /** Orario apertura "HH:MM" */
  openTime: string;
  /** Orario chiusura "HH:MM" */
  closeTime: string;
}

export const DEFAULT_SHOP_SCHEDULE: ShopSchedule = {
  openWeekdays: [2, 3, 4, 5, 6], // martedi' - sabato
  openTime: '09:00',
  closeTime: '19:00',
};

export const WEEKDAYS_IT = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'] as const;
/** Ordine di visualizzazione: lunedi' -> domenica */
export const WEEKDAY_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

const SCHEDULE_STORAGE_KEY = 'hairgest_shop_schedule';
const OVERRIDES_STORAGE_KEY = 'hairgest_stats_open_days_override';

export function loadShopSchedule(): ShopSchedule {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return DEFAULT_SHOP_SCHEDULE;
    const parsed = JSON.parse(raw) as Partial<ShopSchedule>;
    return {
      openWeekdays: Array.isArray(parsed.openWeekdays) ? parsed.openWeekdays : DEFAULT_SHOP_SCHEDULE.openWeekdays,
      openTime: parsed.openTime ?? DEFAULT_SHOP_SCHEDULE.openTime,
      closeTime: parsed.closeTime ?? DEFAULT_SHOP_SCHEDULE.closeTime,
    };
  } catch {
    return DEFAULT_SHOP_SCHEDULE;
  }
}

export function saveShopSchedule(schedule: ShopSchedule): void {
  localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedule));
}

/** Override manuale dei giorni di apertura per mese, chiave "YYYY-MM" */
export type OpenDaysOverrides = Record<string, number>;

export function overrideKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function loadOpenDaysOverrides(): OpenDaysOverrides {
  try {
    const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OpenDaysOverrides) : {};
  } catch {
    return {};
  }
}

export function saveOpenDaysOverrides(overrides: OpenDaysOverrides): void {
  localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
}

/** Ore di apertura giornaliere (orario continuato) */
export function dailyOpenHours(schedule: ShopSchedule): number {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  return Math.max(0, toMin(schedule.closeTime) - toMin(schedule.openTime)) / 60;
}

/** Domenica di Pasqua (algoritmo di Meeus/Jones/Butcher) */
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** Festivita' nazionali italiane come set di "M-D" (mese 1-12) */
function italianHolidays(year: number): Set<string> {
  const easterMonday = easterSunday(year);
  easterMonday.setDate(easterMonday.getDate() + 1);
  return new Set([
    '1-1', '1-6', '4-25', '5-1', '6-2', '8-15', '11-1', '12-8', '12-25', '12-26',
    `${easterMonday.getMonth() + 1}-${easterMonday.getDate()}`,
  ]);
}

/**
 * Giorni di apertura calcolati per un mese.
 * @param upToDay se presente, conta solo i giorni fino a questo giorno incluso (mese in corso)
 */
export function computeOpenDays(year: number, month: number, schedule: ShopSchedule, upToDay?: number): number {
  const holidays = italianHolidays(year);
  const daysInMonth = new Date(year, month, 0).getDate();
  const last = upToDay ? Math.min(upToDay, daysInMonth) : daysInMonth;
  let count = 0;
  for (let day = 1; day <= last; day++) {
    const weekday = new Date(year, month - 1, day).getDay();
    if (!schedule.openWeekdays.includes(weekday)) continue;
    if (holidays.has(`${month}-${day}`)) continue;
    count++;
  }
  return count;
}

export interface MonthStats {
  month: number;
  revenue_cents: number;
  expense_cents: number;
  open_days: number;
  computed_open_days: number;
  is_overridden: boolean;
  /** Mese incluso nelle medie (ha incassi registrati e giorni di apertura > 0) */
  included: boolean;
  /** Mese in corso: giorni contati fino ad oggi */
  is_partial: boolean;
  open_hours: number;
  daily_avg_cents: number;
  hourly_avg_cents: number;
  daily_profit_cents: number;
  /** Guadagno netto orario del mese: (incassi - spese) / ore */
  hourly_profit_cents: number;
}

/** Lordo = solo incassi (NEGOZIO + PREVENTIVI); Netto = incassi - spese del mese */
export type StatsMode = 'lordo' | 'netto';

export interface PeriodStats {
  months: MonthStats[];
  included_months: number;
  total_revenue_cents: number;
  total_expense_cents: number;
  total_open_days: number;
  total_open_hours: number;
  daily_avg_cents: number;
  hourly_avg_cents: number;
  weekly_avg_cents: number;
  monthly_avg_cents: number;
  daily_expense_cents: number;
  hourly_expense_cents: number;
  daily_profit_cents: number;
  hourly_profit_cents: number;
  margin_percent: number;
  weekly_profit_cents: number;
  monthly_profit_cents: number;
  best_month: MonthStats | null;
  worst_month: MonthStats | null;
  /** Mese migliore/peggiore per guadagno netto giornaliero */
  best_month_net: MonthStats | null;
  worst_month_net: MonthStats | null;
}

/** Valore giornaliero del mese nella modalita' scelta */
export function monthDaily(m: MonthStats, mode: StatsMode): number {
  return mode === 'netto' ? m.daily_profit_cents : m.daily_avg_cents;
}

/** Valore orario del mese nella modalita' scelta */
export function monthHourly(m: MonthStats, mode: StatsMode): number {
  return mode === 'netto' ? m.hourly_profit_cents : m.hourly_avg_cents;
}

/**
 * Calcola le statistiche dell'anno.
 * Sono incluse nelle medie solo le mensilita' con incassi registrati (> 0);
 * le spese considerate sono quelle degli stessi mesi, per coerenza.
 */
export function computePeriodStats(
  year: number,
  revenueByMonth: number[], // 12 valori in centesimi (indice 0 = gennaio)
  expenseByMonth: number[], // 12 valori in centesimi
  schedule: ShopSchedule,
  overrides: OpenDaysOverrides,
  today: Date = new Date()
): PeriodStats {
  const hoursPerDay = dailyOpenHours(schedule);
  const isCurrentYear = today.getFullYear() === year;
  const currentMonth = today.getMonth() + 1;

  const months: MonthStats[] = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const isPartial = isCurrentYear && month === currentMonth;
    const isFuture = (isCurrentYear && month > currentMonth) || year > today.getFullYear();
    const computed = isFuture ? 0 : computeOpenDays(year, month, schedule, isPartial ? today.getDate() : undefined);
    const key = overrideKey(year, month);
    const isOverridden = key in overrides;
    const openDays = isOverridden ? Math.max(0, overrides[key]) : computed;
    const revenue = revenueByMonth[i] ?? 0;
    const expense = expenseByMonth[i] ?? 0;
    const openHours = openDays * hoursPerDay;
    const included = revenue > 0 && openDays > 0;
    return {
      month,
      revenue_cents: revenue,
      expense_cents: expense,
      open_days: openDays,
      computed_open_days: computed,
      is_overridden: isOverridden,
      included,
      is_partial: isPartial,
      open_hours: openHours,
      daily_avg_cents: openDays > 0 ? Math.round(revenue / openDays) : 0,
      hourly_avg_cents: openHours > 0 ? Math.round(revenue / openHours) : 0,
      daily_profit_cents: openDays > 0 ? Math.round((revenue - expense) / openDays) : 0,
      hourly_profit_cents: openHours > 0 ? Math.round((revenue - expense) / openHours) : 0,
    };
  });

  const inc = months.filter((m) => m.included);
  const totalRevenue = inc.reduce((s, m) => s + m.revenue_cents, 0);
  const totalExpense = inc.reduce((s, m) => s + m.expense_cents, 0);
  const totalDays = inc.reduce((s, m) => s + m.open_days, 0);
  const totalHours = inc.reduce((s, m) => s + m.open_hours, 0);
  const openDaysPerWeek = schedule.openWeekdays.length;
  const div = (a: number, b: number) => (b > 0 ? Math.round(a / b) : 0);

  // Miglior/peggior mese per media giornaliera, escluso il mese in corso (parziale)
  const ranked = inc.filter((m) => !m.is_partial);
  const pool = ranked.length > 0 ? ranked : inc;
  const bestWorst = (mode: StatsMode) => {
    const best = pool.reduce<MonthStats | null>((b, m) => (!b || monthDaily(m, mode) > monthDaily(b, mode) ? m : b), null);
    const worst = pool.reduce<MonthStats | null>((w, m) => (!w || monthDaily(m, mode) < monthDaily(w, mode) ? m : w), null);
    return { best, worst: worst && best && worst.month !== best.month ? worst : null };
  };
  const gross = bestWorst('lordo');
  const net = bestWorst('netto');

  const dailyAvg = div(totalRevenue, totalDays);
  const dailyExpense = div(totalExpense, totalDays);

  return {
    months,
    included_months: inc.length,
    total_revenue_cents: totalRevenue,
    total_expense_cents: totalExpense,
    total_open_days: totalDays,
    total_open_hours: totalHours,
    daily_avg_cents: dailyAvg,
    hourly_avg_cents: div(totalRevenue, totalHours),
    weekly_avg_cents: dailyAvg * openDaysPerWeek,
    monthly_avg_cents: div(totalRevenue, inc.length),
    daily_expense_cents: dailyExpense,
    hourly_expense_cents: div(totalExpense, totalHours),
    daily_profit_cents: dailyAvg - dailyExpense,
    hourly_profit_cents: div(totalRevenue - totalExpense, totalHours),
    margin_percent: totalRevenue > 0 ? ((totalRevenue - totalExpense) / totalRevenue) * 100 : 0,
    weekly_profit_cents: (dailyAvg - dailyExpense) * openDaysPerWeek,
    monthly_profit_cents: div(totalRevenue - totalExpense, inc.length),
    best_month: gross.best,
    worst_month: gross.worst,
    best_month_net: net.best,
    worst_month_net: net.worst,
  };
}
