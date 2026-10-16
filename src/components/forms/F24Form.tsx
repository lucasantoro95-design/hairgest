import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CurrencyInput } from '@/components/shared/CurrencyInput';
import { MONTHS_IT } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import type { EmployeeF24Payment } from '@/lib/types';
import type { EmployeeF24Input } from '@/hooks/useEmployees';

const INPUT_CLASS = 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm';

/** Mese precedente rispetto alla data di pagamento (YYYY-MM-DD) */
function previousMonthOf(dateStr: string): { year: number; month: number } {
  const [y, m] = dateStr.split('-').map(Number);
  if (!y || !m) {
    const now = new Date();
    return previousMonthOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`);
  }
  return m === 1 ? { year: y - 1, month: 12 } : { year: y, month: m - 1 };
}

interface F24FormProps {
  employeeId: number;
  initialData?: EmployeeF24Payment | null;
  /** Tutti gli F24 del business, per l'avviso duplicati */
  existingPayments: EmployeeF24Payment[];
  onSubmit: (data: EmployeeF24Input) => void | Promise<void>;
  onCancel?: () => void;
}

export function F24Form({ employeeId, initialData, existingPayments, onSubmit, onCancel }: F24FormProps) {
  const todayStr = new Date().toISOString().split('T')[0];
  const initialPaymentDate = initialData?.payment_date ?? todayStr;
  const defaultCompetence = previousMonthOf(initialPaymentDate);

  const [paymentDate, setPaymentDate] = useState(initialPaymentDate);
  const [competenceYear, setCompetenceYear] = useState(initialData?.competence_year ?? defaultCompetence.year);
  const [competenceMonth, setCompetenceMonth] = useState(initialData?.competence_month ?? defaultCompetence.month);
  // Per un nuovo F24 la competenza segue la data di pagamento finche' l'utente non la cambia a mano
  const [competenceTouched, setCompetenceTouched] = useState(!!initialData);
  const [amountCents, setAmountCents] = useState(initialData?.amount_cents ?? 0);

  const hasInitialBreakdown = !!initialData && (
    initialData.inps_cents != null || initialData.irpef_cents != null || initialData.addizionali_cents != null ||
    initialData.inail_cents != null || initialData.altro_cents != null
  );
  const [showBreakdown, setShowBreakdown] = useState(hasInitialBreakdown);
  const [inps, setInps] = useState(initialData?.inps_cents ?? 0);
  const [irpef, setIrpef] = useState(initialData?.irpef_cents ?? 0);
  const [addizionali, setAddizionali] = useState(initialData?.addizionali_cents ?? 0);
  const [inail, setInail] = useState(initialData?.inail_cents ?? 0);
  const [altro, setAltro] = useState(initialData?.altro_cents ?? 0);
  const [notes, setNotes] = useState(initialData?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const baseYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => baseYear - 3 + i);
  if (!years.includes(competenceYear)) years.unshift(competenceYear);

  const breakdownSum = inps + irpef + addizionali + inail + altro;
  const anyVoiceFilled = [inps, irpef, addizionali, inail, altro].some((v) => v > 0);
  const breakdownMismatch = anyVoiceFilled && breakdownSum !== amountCents;

  const duplicate = useMemo(
    () => existingPayments.some((p) =>
      p.employee_id === employeeId &&
      p.competence_year === competenceYear &&
      p.competence_month === competenceMonth &&
      p.id !== initialData?.id
    ),
    [existingPayments, employeeId, competenceYear, competenceMonth, initialData?.id]
  );

  const handlePaymentDateChange = (value: string) => {
    setPaymentDate(value);
    if (!competenceTouched && value) {
      const prev = previousMonthOf(value);
      setCompetenceYear(prev.year);
      setCompetenceMonth(prev.month);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentDate) { setError('Inserisci la data di pagamento'); return; }
    if (amountCents <= 0) { setError('Inserisci l\'importo totale dell\'F24'); return; }
    if (breakdownMismatch) {
      setError(`La somma delle voci (${formatCurrency(breakdownSum)}) deve essere uguale all'importo totale (${formatCurrency(amountCents)})`);
      return;
    }
    setError(null);
    const voice = (v: number) => (anyVoiceFilled ? v : null);
    onSubmit({
      employee_id: employeeId,
      payment_date: paymentDate,
      competence_year: competenceYear,
      competence_month: competenceMonth,
      amount_cents: amountCents,
      inps_cents: voice(inps),
      irpef_cents: voice(irpef),
      addizionali_cents: voice(addizionali),
      inail_cents: voice(inail),
      altro_cents: voice(altro),
      notes,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-xs text-muted-foreground bg-muted rounded-lg p-3">
        Registra qui solo l'F24 della dipendente. Lo stipendio netto va in Spese, categoria Stipendio.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Data pagamento *</Label>
          <input type="date" value={paymentDate} onChange={(e) => handlePaymentDateChange(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div className="space-y-2">
          <Label>Importo totale F24 *</Label>
          <CurrencyInput value={amountCents} onChange={setAmountCents} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Mese di competenza</Label>
          <select
            value={competenceMonth}
            onChange={(e) => { setCompetenceMonth(Number(e.target.value)); setCompetenceTouched(true); }}
            className={INPUT_CLASS}
          >
            {MONTHS_IT.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label>Anno di competenza</Label>
          <select
            value={competenceYear}
            onChange={(e) => { setCompetenceYear(Number(e.target.value)); setCompetenceTouched(true); }}
            className={INPUT_CLASS}
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {duplicate && (
        <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Esiste gia' un F24 per {MONTHS_IT[competenceMonth - 1]} {competenceYear} per questa dipendente.
            Puoi comunque salvarlo (es. ravvedimento o integrazione).
          </span>
        </div>
      )}

      <div className="border border-border rounded-lg">
        <button
          type="button"
          onClick={() => setShowBreakdown((s) => !s)}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-left"
        >
          {showBreakdown ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          Ripartizione per voce (opzionale)
        </button>
        {showBreakdown && (
          <div className="px-3 pb-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Contributi INPS dipendente</Label>
                <CurrencyInput value={inps} onChange={setInps} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Ritenute IRPEF (cod. 1001)</Label>
                <CurrencyInput value={irpef} onChange={setIrpef} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Addizionali regionali/comunali</Label>
                <CurrencyInput value={addizionali} onChange={setAddizionali} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">INAIL</Label>
                <CurrencyInput value={inail} onChange={setInail} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Altro</Label>
                <CurrencyInput value={altro} onChange={setAltro} />
              </div>
            </div>
            <p className={`text-xs ${breakdownMismatch ? 'text-destructive' : 'text-muted-foreground'}`}>
              Somma voci: {formatCurrency(breakdownSum)} / Totale: {formatCurrency(amountCents)}
              {breakdownMismatch && ' — la somma deve coincidere con il totale'}
            </p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Note</Label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Es. protocollo F24, ravvedimento, ecc."
          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>Annulla</Button>
        )}
        <Button type="submit" disabled={amountCents <= 0 || breakdownMismatch}>
          {initialData ? 'Aggiorna' : 'Registra F24'}
        </Button>
      </div>
    </form>
  );
}
