import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock,
  CalendarRange,
  Wallet,
  Receipt,
  Gauge,
  PiggyBank,
  Trophy,
  TrendingDown,
  Info,
  RotateCcw,
  Percent,
} from 'lucide-react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Header } from '@/components/layout/Header';
import { KpiCard } from '@/components/shared/KpiCard';
import { useBusinesses } from '@/hooks/useBusinesses';
import { useRevenues } from '@/hooks/useRevenues';
import { useExpenses } from '@/hooks/useExpenses';
import { CURRENT_YEAR, MONTHS_IT, MONTHS_SHORT_IT } from '@/lib/constants';
import { centsToEuro, cn, formatCurrency, formatPercent } from '@/lib/utils';
import { calculateMoMChange } from '@/lib/calculations';
import {
  computePeriodStats,
  dailyOpenHours,
  loadOpenDaysOverrides,
  loadShopSchedule,
  monthDaily,
  monthHourly,
  overrideKey,
  saveOpenDaysOverrides,
  saveShopSchedule,
  WEEKDAYS_IT,
  WEEKDAY_DISPLAY_ORDER,
  type OpenDaysOverrides,
  type ShopSchedule,
  type StatsMode,
} from '@/lib/statistics';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const selectClass =
  'h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function formatHours(h: number): string {
  return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(h);
}

const MODE_STORAGE_KEY = 'hairgest_stats_mode';

function loadMode(): StatsMode {
  return localStorage.getItem(MODE_STORAGE_KEY) === 'netto' ? 'netto' : 'lordo';
}

interface ModeSwitchProps {
  value: StatsMode;
  onChange: (mode: StatsMode) => void;
  size?: 'sm' | 'md';
}

/** Switch Lordo (solo incassi) / Netto (incassi - spese) */
function ModeSwitch({ value, onChange, size = 'md' }: ModeSwitchProps) {
  const options: { mode: StatsMode; label: string; title: string }[] = [
    { mode: 'lordo', label: 'Lordo', title: 'Solo incassi (NEGOZIO + PREVENTIVI)' },
    { mode: 'netto', label: 'Netto spese', title: 'Incassi meno le spese del mese' },
  ];
  return (
    <div className="inline-flex rounded-lg border border-input bg-secondary p-0.5">
      {options.map((o) => (
        <button
          key={o.mode}
          type="button"
          title={o.title}
          onClick={() => onChange(o.mode)}
          className={cn(
            'rounded-md font-medium transition-colors',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            value === o.mode
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Statistiche() {
  const { currentBusiness } = useBusinesses();
  const businessId = currentBusiness?.id ?? 1;
  const [year, setYear] = useState(CURRENT_YEAR);
  const [schedule, setSchedule] = useState<ShopSchedule>(loadShopSchedule);
  const [overrides, setOverrides] = useState<OpenDaysOverrides>(loadOpenDaysOverrides);
  const [mode, setMode] = useState<StatsMode>(loadMode);
  // Il grafico ha il suo switch: segue quello generale, ma si puo' cambiare da solo
  const [chartMode, setChartMode] = useState<StatsMode>(mode);
  useEffect(() => setChartMode(mode), [mode]);

  const changeMode = (next: StatsMode) => {
    setMode(next);
    localStorage.setItem(MODE_STORAGE_KEY, next);
  };
  const isNet = mode === 'netto';

  const { revenueByMonth, preventiviRevenueCents, totalRevenueCents } = useRevenues(businessId, year);
  const { expensesByMonth } = useExpenses(businessId, year);
  const prev = useRevenues(businessId, year - 1);
  const prevExpenses = useExpenses(businessId, year - 1);

  const stats = useMemo(
    () =>
      computePeriodStats(
        year,
        revenueByMonth.map((m) => m.total_cents),
        expensesByMonth.map((m) => m.total_cents),
        schedule,
        overrides
      ),
    [year, revenueByMonth, expensesByMonth, schedule, overrides]
  );

  const prevStats = useMemo(
    () =>
      computePeriodStats(
        year - 1,
        prev.revenueByMonth.map((m) => m.total_cents),
        prevExpenses.expensesByMonth.map((m) => m.total_cents),
        schedule,
        overrides
      ),
    [year, prev.revenueByMonth, prevExpenses.expensesByMonth, schedule, overrides]
  );

  const hoursPerDay = dailyOpenHours(schedule);
  // Valori nella modalita' scelta (lordo = incassi, netto = incassi - spese)
  const daily = isNet ? stats.daily_profit_cents : stats.daily_avg_cents;
  const hourly = isNet ? stats.hourly_profit_cents : stats.hourly_avg_cents;
  const weekly = isNet ? stats.weekly_profit_cents : stats.weekly_avg_cents;
  const monthly = isNet ? stats.monthly_profit_cents : stats.monthly_avg_cents;
  const prevDaily = isNet ? prevStats.daily_profit_cents : prevStats.daily_avg_cents;
  const prevHourly = isNet ? prevStats.hourly_profit_cents : prevStats.hourly_avg_cents;
  const prevHasData = prevStats.included_months > 0;
  const bestMonth = isNet ? stats.best_month_net : stats.best_month;
  const worstMonth = isNet ? stats.worst_month_net : stats.worst_month;
  const word = isNet ? 'Guadagno netto' : 'Incasso';
  // Variazione % sull'anno prima: solo con base positiva, altrimenti il segno non ha senso
  const yoy = prevHasData && prevDaily > 0 ? calculateMoMChange(daily, prevDaily) : null;
  const preventiviShare = totalRevenueCents > 0 ? (preventiviRevenueCents / totalRevenueCents) * 100 : 0;

  const updateSchedule = (next: ShopSchedule) => {
    setSchedule(next);
    saveShopSchedule(next);
  };

  const toggleWeekday = (day: number) => {
    const has = schedule.openWeekdays.includes(day);
    updateSchedule({
      ...schedule,
      openWeekdays: has
        ? schedule.openWeekdays.filter((d) => d !== day)
        : [...schedule.openWeekdays, day].sort((a, b) => a - b),
    });
  };

  const setOverride = (month: number, value: string) => {
    const key = overrideKey(year, month);
    const next = { ...overrides };
    if (value === '') {
      delete next[key];
    } else {
      const n = Math.max(0, Math.min(31, Math.round(Number(value))));
      if (Number.isNaN(n)) return;
      next[key] = n;
    }
    setOverrides(next);
    saveOpenDaysOverrides(next);
  };

  const chartData = stats.months.map((m, i) => ({
    name: MONTHS_SHORT_IT[m.month - 1],
    [`Media giornaliera ${year}`]: m.included ? centsToEuro(monthDaily(m, chartMode)) : null,
    [`Media giornaliera ${year - 1}`]: prevStats.months[i].included
      ? centsToEuro(monthDaily(prevStats.months[i], chartMode))
      : null,
  }));

  const years = Array.from({ length: 2030 - 2024 + 1 }, (_, i) => 2024 + i);
  const hasData = stats.included_months > 0;

  return (
    <div>
      <Header
        title="Il mio portafoglio"
        description={`KPI del negozio ${year} - ${currentBusiness?.name ?? "Attivita'"}`}
      >
        <ModeSwitch value={mode} onChange={changeMode} />
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectClass}>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </Header>

      {/* Orari negozio */}
      <div className="bg-card rounded-xl border border-border p-5 mb-6">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-sm font-semibold mb-2">Giorni di apertura</p>
            <div className="flex gap-1.5">
              {WEEKDAY_DISPLAY_ORDER.map((d) => {
                const active = schedule.openWeekdays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleWeekday(d)}
                    className={cn(
                      'h-8 w-11 rounded-md text-xs font-medium border transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-muted-foreground border-input hover:bg-accent'
                    )}
                  >
                    {WEEKDAYS_IT[d]}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Orario continuato</p>
            <div className="flex items-center gap-2 text-sm">
              <input
                type="time"
                value={schedule.openTime}
                onChange={(e) => updateSchedule({ ...schedule, openTime: e.target.value })}
                className={selectClass}
              />
              <span className="text-muted-foreground">-</span>
              <input
                type="time"
                value={schedule.closeTime}
                onChange={(e) => updateSchedule({ ...schedule, closeTime: e.target.value })}
                className={selectClass}
              />
              <span className="text-muted-foreground ml-1">{formatHours(hoursPerDay)} ore/giorno</span>
            </div>
          </div>
        </div>
        <div className="flex items-start gap-2 mt-4 text-xs text-muted-foreground">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <p>
            Gli incassi si registrano per mese: le medie dividono l'incasso del mese (NEGOZIO + PREVENTIVI)
            per i giorni di apertura, escluse le festivita' nazionali. Contano solo i mesi con incassi
            registrati; il mese in corso conta i giorni fino ad oggi. Per ferie o chiusure modifica i giorni
            nella tabella in fondo.
          </p>
        </div>
      </div>

      {!hasData ? (
        <div className="bg-card rounded-xl border border-border p-10 text-center text-sm text-muted-foreground">
          Nessun incasso registrato per il {year}.
        </div>
      ) : (
        <>
          {/* Medie (lordo o netto) */}
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            {isNet ? 'Guadagni medi al netto delle spese' : 'Incassi medi'}
          </h2>
          {isNet && (
            <p className="text-xs text-muted-foreground -mt-2 mb-3">
              Incassi (NEGOZIO + PREVENTIVI) meno tutte le spese registrate negli stessi mesi. Prima di tasse e INPS.
            </p>
          )}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <KpiCard
              title={`${word} medio giornaliero`}
              value={formatCurrency(daily)}
              icon={<CalendarDays className="w-5 h-5" />}
              subtitle={`Su ${stats.total_open_days} giorni di apertura`}
              trend={yoy == null ? undefined : yoy > 0 ? 'up' : yoy < 0 ? 'down' : 'neutral'}
              trendValue={yoy == null ? undefined : `${yoy > 0 ? '+' : ''}${formatPercent(yoy)} vs ${year - 1}`}
            />
            <KpiCard
              title={`${word} medio orario`}
              value={formatCurrency(hourly)}
              icon={<Clock className="w-5 h-5" />}
              subtitle={`Su ${formatHours(stats.total_open_hours)} ore di apertura`}
            />
            <KpiCard
              title={`${word} medio settimanale`}
              value={formatCurrency(weekly)}
              icon={<CalendarRange className="w-5 h-5" />}
              subtitle={`${schedule.openWeekdays.length} giorni a settimana`}
            />
            <KpiCard
              title={`${word} medio mensile`}
              value={formatCurrency(monthly)}
              icon={<Wallet className="w-5 h-5" />}
              subtitle={`Su ${stats.included_months} ${stats.included_months === 1 ? 'mese' : 'mesi'}`}
            />
          </div>

          {/* Costi e utile */}
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Costi e utile</h2>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <KpiCard
              title="Spese medie giornaliere"
              value={formatCurrency(stats.daily_expense_cents)}
              icon={<Receipt className="w-5 h-5" />}
              subtitle="Tutte le spese, affitto incluso"
            />
            <KpiCard
              title="Pareggio orario"
              value={formatCurrency(stats.hourly_expense_cents)}
              icon={<Gauge className="w-5 h-5" />}
              subtitle="Da incassare ogni ora per coprire le spese"
            />
            <KpiCard
              title="Utile medio giornaliero"
              value={formatCurrency(stats.daily_profit_cents)}
              icon={<PiggyBank className="w-5 h-5" />}
              subtitle={`${formatCurrency(stats.hourly_profit_cents)} all'ora, prima delle tasse`}
            />
            <KpiCard
              title="Margine"
              value={formatPercent(stats.margin_percent)}
              icon={<Percent className="w-5 h-5" />}
              subtitle="(Incassi - spese) / incassi"
            />
          </div>

          {/* Confronti */}
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Confronti</h2>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <KpiCard
              title="Mese migliore"
              value={bestMonth ? MONTHS_IT[bestMonth.month - 1] : '-'}
              icon={<Trophy className="w-5 h-5" />}
              subtitle={bestMonth ? `${formatCurrency(monthDaily(bestMonth, mode))} al giorno${isNet ? ' netti' : ''}` : undefined}
            />
            <KpiCard
              title="Mese peggiore"
              value={worstMonth ? MONTHS_IT[worstMonth.month - 1] : '-'}
              icon={<TrendingDown className="w-5 h-5" />}
              subtitle={worstMonth ? `${formatCurrency(monthDaily(worstMonth, mode))} al giorno${isNet ? ' netti' : ''}` : undefined}
            />
            <KpiCard
              title={`Media giornaliera ${year - 1}${isNet ? ' (netto)' : ''}`}
              value={prevHasData ? formatCurrency(prevDaily) : '-'}
              icon={<CalendarDays className="w-5 h-5" />}
              subtitle={prevHasData ? `${formatCurrency(prevHourly)} all'ora` : 'Nessun dato'}
            />
            <KpiCard
              title="Incidenza preventivi"
              value={formatPercent(preventiviShare)}
              icon={<Wallet className="w-5 h-5" />}
              subtitle={`${formatCurrency(preventiviRevenueCents)} sul totale incassi`}
            />
          </div>

          {/* Grafico */}
          <div className="bg-card rounded-xl border border-border p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">
                {chartMode === 'netto' ? 'Guadagno netto medio giornaliero per mese' : 'Incasso medio giornaliero per mese'}
              </h3>
              <ModeSwitch value={chartMode} onChange={setChartMode} size="sm" />
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} tickFormatter={(v) => `${v.toLocaleString('it-IT')} €`} />
                <Tooltip
                  formatter={(value: number | undefined) => (value != null ? formatCurrency(Math.round(value * 100)) : '')}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                {chartMode === 'netto' && <ReferenceLine y={0} stroke="#64748B" />}
                <Bar
                  dataKey={`Media giornaliera ${year}`}
                  fill={chartMode === 'netto' ? '#10B981' : '#3B82F6'}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  dataKey={`Media giornaliera ${year - 1}`}
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ fill: '#94A3B8', r: 3 }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Dettaglio mensile */}
      <div className="bg-card rounded-xl border border-border p-5">
        <h3 className="text-sm font-semibold text-foreground mb-1">Dettaglio mensile</h3>
        <p className="text-xs text-muted-foreground mb-4">
          I giorni di apertura sono calcolati in automatico. Modificali per ferie o chiusure straordinarie.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mese</TableHead>
              <TableHead className="w-40">Giorni aperti</TableHead>
              <TableHead className="text-right">Ore</TableHead>
              <TableHead className="text-right">Incassi</TableHead>
              <TableHead className="text-right">Spese</TableHead>
              <TableHead className="text-right">Netto mese</TableHead>
              <TableHead className="text-right">{isNet ? 'Netto/giorno' : 'Media/giorno'}</TableHead>
              <TableHead className="text-right">{isNet ? 'Netto/ora' : 'Media/ora'}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.months.map((m) => (
              <TableRow key={m.month} className={cn(!m.included && 'text-muted-foreground')}>
                <TableCell className="font-medium">
                  {MONTHS_IT[m.month - 1]}
                  {m.is_partial && <span className="ml-1.5 text-xs text-muted-foreground">(in corso)</span>}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={31}
                      value={m.open_days}
                      onChange={(e) => setOverride(m.month, e.target.value)}
                      className={cn(selectClass, 'h-8 w-16 px-2', m.is_overridden && 'border-amber-400 bg-amber-50')}
                    />
                    {m.is_overridden && (
                      <button
                        type="button"
                        onClick={() => setOverride(m.month, '')}
                        title={`Ripristina calcolo automatico (${m.computed_open_days})`}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">{formatHours(m.open_hours)}</TableCell>
                <TableCell className="text-right">{formatCurrency(m.revenue_cents)}</TableCell>
                <TableCell className="text-right">{formatCurrency(m.expense_cents)}</TableCell>
                <TableCell
                  className={cn(
                    'text-right',
                    m.included && m.revenue_cents - m.expense_cents < 0 && 'text-destructive',
                    m.included && m.revenue_cents - m.expense_cents > 0 && 'text-success'
                  )}
                >
                  {m.included ? formatCurrency(m.revenue_cents - m.expense_cents) : '-'}
                </TableCell>
                <TableCell
                  className={cn('text-right font-medium', isNet && m.included && m.daily_profit_cents < 0 && 'text-destructive')}
                >
                  {m.included ? formatCurrency(monthDaily(m, mode)) : '-'}
                </TableCell>
                <TableCell
                  className={cn('text-right', isNet && m.included && m.hourly_profit_cents < 0 && 'text-destructive')}
                >
                  {m.included ? formatCurrency(monthHourly(m, mode)) : '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
