import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, UserRound, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { EmployeeForm } from '@/components/forms/EmployeeForm';
import { F24Form } from '@/components/forms/F24Form';
import { formatCurrency, formatDateIT, cn } from '@/lib/utils';
import { MONTHS_SHORT_IT } from '@/lib/constants';
import {
  employeeMonthStatus,
  estimatedAnnualGrossCostCents,
  monthsWorkedInYear,
  sumF24ByVoice,
  type EmployeeMonthStatus,
} from '@/lib/calculations';
import type { Employee, EmployeeF24Payment } from '@/lib/types';
import type { EmployeeInput, EmployeeF24Input } from '@/hooks/useEmployees';

interface EmployeeSectionProps {
  year: number;
  employees: Employee[];
  f24Payments: EmployeeF24Payment[];
  limitCents: number;
  addEmployee: (data: EmployeeInput) => Promise<void>;
  updateEmployee: (id: number, data: EmployeeInput) => Promise<void>;
  deleteEmployee: (id: number) => Promise<void>;
  addF24: (data: EmployeeF24Input) => Promise<void>;
  updateF24: (id: number, data: EmployeeF24Input) => Promise<void>;
  deleteF24: (id: number) => Promise<void>;
}

const STATUS_STYLES: Record<EmployeeMonthStatus, string> = {
  covered: 'bg-green-100 text-green-800 border-green-300',
  missing: 'bg-red-100 text-red-800 border-red-300',
  pending: 'bg-muted text-muted-foreground border-border',
  not_employed: 'bg-muted/40 text-muted-foreground/60 border-border border-dashed',
};

const STATUS_LABELS: Record<EmployeeMonthStatus, string> = {
  covered: 'Pagato',
  missing: 'Mancante',
  pending: 'In attesa',
  not_employed: 'Non in forza',
};

function f24Breakdown(p: EmployeeF24Payment): string {
  const parts: string[] = [];
  if (p.inps_cents) parts.push(`INPS ${formatCurrency(p.inps_cents)}`);
  if (p.irpef_cents) parts.push(`IRPEF ${formatCurrency(p.irpef_cents)}`);
  if (p.addizionali_cents) parts.push(`Addiz. ${formatCurrency(p.addizionali_cents)}`);
  if (p.inail_cents) parts.push(`INAIL ${formatCurrency(p.inail_cents)}`);
  if (p.altro_cents) parts.push(`Altro ${formatCurrency(p.altro_cents)}`);
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function formatDeadline(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function EmployeeSection({
  year,
  employees,
  f24Payments,
  limitCents,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  addF24,
  updateF24,
  deleteF24,
}: EmployeeSectionProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [deleteEmployeeId, setDeleteEmployeeId] = useState<number | null>(null);
  const [showF24Form, setShowF24Form] = useState(false);
  const [editF24, setEditF24] = useState<EmployeeF24Payment | null>(null);
  const [deleteF24Id, setDeleteF24Id] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(
    () => employees.find((e) => e.id === selectedId) ?? employees[0] ?? null,
    [employees, selectedId]
  );

  // Costo lordo stimato complessivo vs limite forfettario
  const estimatedCost = useMemo(
    () => employees.reduce((s, e) => s + estimatedAnnualGrossCostCents(e, year), 0),
    [employees, year]
  );
  const limitPercent = limitCents > 0 ? (estimatedCost / limitCents) * 100 : 0;

  // F24 della dipendente selezionata rilevanti per l'anno (pagati nell'anno O di competenza dell'anno)
  const selectedF24 = useMemo(() => {
    if (!selected) return [];
    return f24Payments.filter((p) =>
      p.employee_id === selected.id &&
      (p.payment_date.startsWith(`${year}-`) || p.competence_year === year)
    );
  }, [f24Payments, selected, year]);

  // Totali per voce (cassa: F24 pagati nell'anno)
  const voiceTotals = useMemo(
    () => sumF24ByVoice(selectedF24.filter((p) => p.payment_date.startsWith(`${year}-`))),
    [selectedF24, year]
  );

  const monthStatus = useMemo(
    () => (selected ? employeeMonthStatus(selected, f24Payments, year, new Date()) : []),
    [selected, f24Payments, year]
  );
  const employedMonths = monthStatus.filter((m) => m.status !== 'not_employed').length;
  const coveredMonths = monthStatus.filter((m) => m.status === 'covered').length;
  const missingMonths = monthStatus.filter((m) => m.status === 'missing').length;

  const run = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleEmployeeSubmit = (data: EmployeeInput) => run(async () => {
    if (editEmployee) await updateEmployee(editEmployee.id, data);
    else await addEmployee(data);
    setShowEmployeeForm(false);
    setEditEmployee(null);
  });

  const handleF24Submit = (data: EmployeeF24Input) => run(async () => {
    if (editF24) await updateF24(editF24.id, data);
    else await addF24(data);
    setShowF24Form(false);
    setEditF24(null);
  });

  const openNewEmployee = () => { setEditEmployee(null); setShowEmployeeForm(true); };

  const f24Columns: Column<EmployeeF24Payment>[] = [
    {
      key: 'date',
      header: 'Data pagamento',
      render: (p) => formatDateIT(p.payment_date),
      sortable: true,
      sortValue: (p) => p.payment_date,
    },
    {
      key: 'competence',
      header: 'Competenza',
      render: (p) => `${MONTHS_SHORT_IT[p.competence_month - 1]} ${p.competence_year}`,
      sortable: true,
      sortValue: (p) => p.competence_year * 100 + p.competence_month,
    },
    {
      key: 'amount',
      header: 'Importo',
      render: (p) => <span className="font-medium">{formatCurrency(p.amount_cents)}</span>,
      sortable: true,
      sortValue: (p) => p.amount_cents,
      className: 'text-right',
    },
    {
      key: 'breakdown',
      header: 'Ripartizione',
      render: (p) => <span className="text-xs text-muted-foreground">{f24Breakdown(p)}</span>,
    },
    {
      key: 'notes',
      header: 'Note',
      render: (p) => <span className="text-muted-foreground text-xs">{p.notes}</span>,
    },
    {
      key: 'actions',
      header: '',
      render: (p) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setEditF24(p); setShowF24Form(true); }}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setDeleteF24Id(p.id); }}>
            <Trash2 className="w-3.5 h-3.5 text-destructive" />
          </Button>
        </div>
      ),
      className: 'w-20',
    },
  ];

  const voiceRows: { label: string; value: number }[] = [
    { label: 'Contributi INPS', value: voiceTotals.inps },
    { label: 'Ritenute IRPEF', value: voiceTotals.irpef },
    { label: 'Addizionali', value: voiceTotals.addizionali },
    { label: 'INAIL', value: voiceTotals.inail },
    { label: 'Altro', value: voiceTotals.altro },
    { label: 'Non ripartito', value: voiceTotals.unallocated },
  ].filter((r) => r.value > 0);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden mb-6">
      <div className="p-5 border-b border-border flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold">Dipendente</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Contratto e F24 versati per la dipendente. Il costo del personale non e' deducibile nel forfettario:
            non cambia imponibile, INPS e imposta sostitutiva.
          </p>
        </div>
        {employees.length > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selected?.id ?? ''}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
            <Button variant="outline" onClick={openNewEmployee}>
              <Plus className="w-4 h-4 mr-2" />
              Aggiungi dipendente
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="mx-5 mt-5 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-sm text-red-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span className="flex-1">{error}</span>
          <button type="button" className="text-xs underline" onClick={() => setError(null)}>Chiudi</button>
        </div>
      )}

      {!selected ? (
        <div className="p-8 text-center">
          <UserRound className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground mb-4">
            Nessun contratto registrato. Aggiungi la dipendente per tracciare gli F24 mensili e il limite di spesa del forfettario.
          </p>
          <Button onClick={openNewEmployee}>
            <Plus className="w-4 h-4 mr-2" />
            Aggiungi contratto dipendente
          </Button>
        </div>
      ) : (
        <div className="p-5 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            {/* Contratto */}
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-base font-semibold">{selected.name}</p>
                  <p className="text-xs text-muted-foreground">
                    CCNL {selected.ccnl} · {selected.qualifica}
                    {selected.livello ? ` · Livello ${selected.livello}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" onClick={() => { setEditEmployee(selected); setShowEmployeeForm(true); }}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteEmployeeId(selected.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Orario</span>
                  <span className="font-medium">
                    {selected.weekly_hours} h/settimana{selected.weekly_hours < 40 ? ' (part-time)' : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Assunzione</span>
                  <span className="font-medium">{formatDateIT(selected.hire_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fine rapporto</span>
                  <span className="font-medium">{selected.end_date ? formatDateIT(selected.end_date) : 'In corso'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Retribuzione lorda</span>
                  <span className="font-medium">{formatCurrency(selected.monthly_gross_cents)} × {selected.mensilita} mensilita'</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mesi lavorati {year}</span>
                  <span className="font-medium">{monthsWorkedInYear(selected, year)}</span>
                </div>
              </div>
              {selected.notes && <p className="text-xs text-muted-foreground mt-3">{selected.notes}</p>}
              {employees.length === 1 && (
                <button type="button" onClick={openNewEmployee} className="text-xs text-primary hover:underline mt-3">
                  + Aggiungi altro dipendente
                </button>
              )}
            </div>

            {/* Limite forfettario */}
            <div className="rounded-lg border border-border p-4">
              <p className="text-sm font-semibold mb-3">Limite spese lavoro dipendente</p>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Costo lordo stimato {year}</span>
                <span className="font-medium">{formatCurrency(estimatedCost)} / {formatCurrency(limitCents)}</span>
              </div>
              <Progress
                value={Math.min(100, limitPercent)}
                className={cn(
                  limitPercent > 100 && 'bg-red-100 [&>div]:bg-red-500',
                  limitPercent >= 80 && limitPercent <= 100 && 'bg-amber-100 [&>div]:bg-amber-500'
                )}
              />
              <p className="text-xs text-muted-foreground mt-1">{limitPercent.toFixed(0)}% del limite</p>
              {limitPercent > 100 ? (
                <p className="text-xs font-medium text-red-700 mt-2 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Superato il limite: rischio fuoriuscita dal regime forfettario
                </p>
              ) : limitPercent >= 80 ? (
                <p className="text-xs font-medium text-amber-700 mt-2 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Vicino al limite: verifica con il commercialista
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground mt-3">
                Limite spese per lavoro dipendente (L. 190/2014, art. 1 c. 54 lett. b).
                Stima: lordo mensile × mensilità × mesi lavorati / 12.
                Perimetro esatto da confermare con il commercialista.
              </p>
            </div>
          </div>

          {/* Griglia mesi */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold">Copertura F24 {year}</p>
              <p className="text-xs text-muted-foreground">
                Mesi coperti: {coveredMonths}/{employedMonths} · Mancanti: {missingMonths}
              </p>
            </div>
            <div className="grid grid-cols-12 gap-2">
              {monthStatus.map((m) => (
                <div
                  key={m.month}
                  title={`${STATUS_LABELS[m.status]} - Scadenza ${formatDeadline(m.deadline)}`}
                  className={cn('rounded-md border px-1 py-2 text-center', STATUS_STYLES[m.status])}
                >
                  <p className="text-xs font-semibold">{MONTHS_SHORT_IT[m.month - 1]}</p>
                  <p className="text-[10px] mt-0.5">{m.status === 'missing' ? 'mancante' : m.status === 'covered' ? 'ok' : ''}&nbsp;</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-muted-foreground">
              {(['covered', 'missing', 'pending', 'not_employed'] as EmployeeMonthStatus[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className={cn('inline-block w-3 h-3 rounded border', STATUS_STYLES[s])} />
                  {STATUS_LABELS[s]}
                </span>
              ))}
              <span>Scadenza: 16 del mese successivo alla competenza</span>
            </div>
          </div>

          {/* Totali per voce */}
          <div>
            <p className="text-sm font-semibold mb-2">F24 pagati nel {year}: {formatCurrency(voiceTotals.total)}</p>
            {voiceRows.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {voiceRows.map((r) => (
                  <span key={r.label} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs">
                    <span className="text-muted-foreground">{r.label}</span>
                    <span className="font-medium">{formatCurrency(r.value)}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Nessun F24 pagato nell'anno.</p>
            )}
          </div>

          {/* Tabella F24 */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold">F24 dipendente {year}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Registra qui solo l'F24 della dipendente. Lo stipendio netto va in Spese, categoria Stipendio.
                </p>
              </div>
              <Button onClick={() => { setEditF24(null); setShowF24Form(true); }}>
                <Plus className="w-4 h-4 mr-2" />
                Registra F24
              </Button>
            </div>
            <DataTable
              data={selectedF24}
              columns={f24Columns}
              keyExtractor={(p) => p.id}
              emptyMessage="Nessun F24 registrato per questo anno"
            />
          </div>
        </div>
      )}

      {/* Dialog contratto */}
      <Dialog open={showEmployeeForm} onOpenChange={(o) => { setShowEmployeeForm(o); if (!o) setEditEmployee(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editEmployee ? 'Modifica Contratto' : 'Nuovo Contratto Dipendente'}</DialogTitle>
          </DialogHeader>
          <EmployeeForm
            key={editEmployee?.id ?? 'new'}
            initialData={editEmployee}
            onSubmit={handleEmployeeSubmit}
            onCancel={() => { setShowEmployeeForm(false); setEditEmployee(null); }}
          />
        </DialogContent>
      </Dialog>

      {/* Dialog F24 */}
      {selected && (
        <Dialog open={showF24Form} onOpenChange={(o) => { setShowF24Form(o); if (!o) setEditF24(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editF24 ? 'Modifica F24' : `Registra F24 - ${selected.name}`}</DialogTitle>
            </DialogHeader>
            <F24Form
              key={editF24?.id ?? 'new'}
              employeeId={editF24?.employee_id ?? selected.id}
              initialData={editF24}
              existingPayments={f24Payments}
              onSubmit={handleF24Submit}
              onCancel={() => { setShowF24Form(false); setEditF24(null); }}
            />
          </DialogContent>
        </Dialog>
      )}

      <ConfirmDialog
        open={deleteEmployeeId !== null}
        onOpenChange={() => setDeleteEmployeeId(null)}
        title="Elimina Contratto"
        description="Sei sicuro di voler eliminare questo contratto? Non e' possibile eliminare un dipendente con F24 registrati."
        confirmLabel="Elimina"
        onConfirm={() => {
          const id = deleteEmployeeId;
          setDeleteEmployeeId(null);
          if (id !== null) {
            run(async () => {
              await deleteEmployee(id);
              setSelectedId(null);
            });
          }
        }}
      />

      <ConfirmDialog
        open={deleteF24Id !== null}
        onOpenChange={() => setDeleteF24Id(null)}
        title="Elimina F24"
        description="Sei sicuro di voler eliminare questo F24? Verra' rimosso dal riepilogo."
        confirmLabel="Elimina"
        onConfirm={() => {
          const id = deleteF24Id;
          setDeleteF24Id(null);
          if (id !== null) run(() => deleteF24(id));
        }}
      />
    </div>
  );
}
