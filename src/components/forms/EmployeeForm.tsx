import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CurrencyInput } from '@/components/shared/CurrencyInput';
import type { Employee } from '@/lib/types';
import type { EmployeeInput } from '@/hooks/useEmployees';

const INPUT_CLASS = 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm';

interface EmployeeFormProps {
  initialData?: Employee | null;
  onSubmit: (data: EmployeeInput) => void | Promise<void>;
  onCancel?: () => void;
}

export function EmployeeForm({ initialData, onSubmit, onCancel }: EmployeeFormProps) {
  const [name, setName] = useState(initialData?.name ?? '');
  const [ccnl, setCcnl] = useState(initialData?.ccnl ?? 'Acconciatura ed Estetica');
  const [qualifica, setQualifica] = useState(initialData?.qualifica ?? 'Aiuto parrucchiera');
  const [livello, setLivello] = useState(initialData?.livello ?? '');
  const [weeklyHours, setWeeklyHours] = useState<number>(initialData?.weekly_hours ?? 20);
  const [hireDate, setHireDate] = useState(initialData?.hire_date ?? '');
  const [endDate, setEndDate] = useState(initialData?.end_date ?? '');
  const [monthlyGross, setMonthlyGross] = useState(initialData?.monthly_gross_cents ?? 0);
  const [mensilita, setMensilita] = useState<number>(initialData?.mensilita ?? 14);
  const [notes, setNotes] = useState(initialData?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Inserisci il nome del dipendente'); return; }
    if (!hireDate) { setError('Inserisci la data di assunzione'); return; }
    if (endDate && endDate < hireDate) { setError('La data di fine non puo\' precedere la data di assunzione'); return; }
    if (!Number.isFinite(weeklyHours) || weeklyHours <= 0) { setError('Ore settimanali non valide'); return; }
    if (!Number.isFinite(mensilita) || mensilita < 1 || mensilita > 16) { setError('Mensilita\' non valide (1-16)'); return; }
    setError(null);
    onSubmit({
      name: name.trim(),
      ccnl: ccnl.trim(),
      qualifica: qualifica.trim(),
      livello: livello.trim(),
      weekly_hours: weeklyHours,
      hire_date: hireDate,
      end_date: endDate || null,
      monthly_gross_cents: monthlyGross,
      mensilita: Math.round(mensilita),
      notes,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Nome e cognome *</Label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>CCNL</Label>
          <input type="text" value={ccnl} onChange={(e) => setCcnl(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div className="space-y-2">
          <Label>Qualifica</Label>
          <input type="text" value={qualifica} onChange={(e) => setQualifica(e.target.value)} className={INPUT_CLASS} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Livello (opzionale)</Label>
          <input type="text" value={livello} onChange={(e) => setLivello(e.target.value)} placeholder="Es. 5°" className={INPUT_CLASS} />
        </div>
        <div className="space-y-2">
          <Label>Ore settimanali</Label>
          <input type="number" value={weeklyHours} min={1} max={60} step={0.5}
            onChange={(e) => setWeeklyHours(Number(e.target.value))} className={INPUT_CLASS} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Data assunzione *</Label>
          <input type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div className="space-y-2">
          <Label>Data fine rapporto (opzionale)</Label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={INPUT_CLASS} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Retribuzione lorda mensile</Label>
          <CurrencyInput value={monthlyGross} onChange={setMonthlyGross} />
          <p className="text-xs text-muted-foreground">Dalla busta paga o dal consulente del lavoro</p>
        </div>
        <div className="space-y-2">
          <Label>Mensilita'</Label>
          <input type="number" value={mensilita} min={1} max={16} step={1}
            onChange={(e) => setMensilita(Number(e.target.value))} className={INPUT_CLASS} />
          <p className="text-xs text-muted-foreground">Incluse tredicesima e quattordicesima</p>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Note</Label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>Annulla</Button>
        )}
        <Button type="submit">
          {initialData ? 'Aggiorna' : 'Salva Contratto'}
        </Button>
      </div>
    </form>
  );
}
