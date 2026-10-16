import { useState, useEffect, useCallback } from 'react';
import type { Employee, EmployeeF24Payment } from '@/lib/types';
import { useDatabase } from './useDatabase';

export interface EmployeeInput {
  name: string;
  ccnl: string;
  qualifica: string;
  livello: string;
  weekly_hours: number;
  hire_date: string; // YYYY-MM-DD
  end_date: string | null; // YYYY-MM-DD o null
  monthly_gross_cents: number;
  mensilita: number;
  notes: string;
}

export interface EmployeeF24Input {
  employee_id: number;
  payment_date: string; // YYYY-MM-DD
  competence_year: number;
  competence_month: number; // 1-12
  amount_cents: number;
  inps_cents: number | null;
  irpef_cents: number | null;
  addizionali_cents: number | null;
  inail_cents: number | null;
  altro_cents: number | null;
  notes: string;
}

interface UseEmployeesReturn {
  employees: Employee[];
  f24Payments: EmployeeF24Payment[];
  loading: boolean;
  addEmployee: (data: EmployeeInput) => Promise<void>;
  updateEmployee: (id: number, data: EmployeeInput) => Promise<void>;
  /** Lancia un Error con messaggio in italiano se esistono F24 collegati (nessuna cancellazione a cascata). */
  deleteEmployee: (id: number) => Promise<void>;
  addF24: (data: EmployeeF24Input) => Promise<void>;
  updateF24: (id: number, data: EmployeeF24Input) => Promise<void>;
  deleteF24: (id: number) => Promise<void>;
}

export function useEmployees(businessId: number): UseEmployeesReturn {
  const { db } = useDatabase();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [f24Payments, setF24Payments] = useState<EmployeeF24Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!db) return;
    try {
      setLoading(true);
      const emps = await db.select<Employee[]>(
        `SELECT * FROM employees
         WHERE business_id = ?
         ORDER BY hire_date ASC, id ASC`,
        [businessId]
      );
      const f24 = await db.select<EmployeeF24Payment[]>(
        `SELECT * FROM employee_f24_payments
         WHERE business_id = ?
         ORDER BY payment_date DESC, id DESC`,
        [businessId]
      );
      setEmployees(emps);
      setF24Payments(f24);
    } finally {
      setLoading(false);
    }
  }, [db, businessId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const addEmployee = useCallback(async (data: EmployeeInput) => {
    if (!db) return;
    await db.execute(
      `INSERT INTO employees (
         business_id, name, ccnl, qualifica, livello, weekly_hours,
         hire_date, end_date, monthly_gross_cents, mensilita, notes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId, data.name, data.ccnl, data.qualifica, data.livello, data.weekly_hours,
        data.hire_date, data.end_date || null, data.monthly_gross_cents, data.mensilita, data.notes ?? '',
      ]
    );
    await fetchAll();
  }, [db, businessId, fetchAll]);

  // SET esplicito su TUTTE le colonne editabili: nessun campo viene scartato in silenzio
  const updateEmployee = useCallback(async (id: number, data: EmployeeInput) => {
    if (!db) return;
    await db.execute(
      `UPDATE employees
       SET name = ?, ccnl = ?, qualifica = ?, livello = ?, weekly_hours = ?,
           hire_date = ?, end_date = ?, monthly_gross_cents = ?, mensilita = ?, notes = ?,
           updated_at = datetime('now')
       WHERE id = ? AND business_id = ?`,
      [
        data.name, data.ccnl, data.qualifica, data.livello, data.weekly_hours,
        data.hire_date, data.end_date || null, data.monthly_gross_cents, data.mensilita, data.notes ?? '',
        id, businessId,
      ]
    );
    await fetchAll();
  }, [db, businessId, fetchAll]);

  const deleteEmployee = useCallback(async (id: number) => {
    if (!db) return;
    const linked = await db.select<{ count: number }[]>(
      `SELECT COUNT(*) as count FROM employee_f24_payments WHERE employee_id = ? AND business_id = ?`,
      [id, businessId]
    );
    const count = linked[0]?.count ?? 0;
    if (count > 0) {
      throw new Error(
        `Impossibile eliminare il dipendente: ci sono ${count} F24 registrati collegati. ` +
        `Elimina prima gli F24 oppure imposta una data di fine rapporto.`
      );
    }
    await db.execute(
      `DELETE FROM employees WHERE id = ? AND business_id = ?`,
      [id, businessId]
    );
    await fetchAll();
  }, [db, businessId, fetchAll]);

  const addF24 = useCallback(async (data: EmployeeF24Input) => {
    if (!db) return;
    await db.execute(
      `INSERT INTO employee_f24_payments (
         business_id, employee_id, payment_date, competence_year, competence_month, amount_cents,
         inps_cents, irpef_cents, addizionali_cents, inail_cents, altro_cents, notes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId, data.employee_id, data.payment_date, data.competence_year, data.competence_month, data.amount_cents,
        data.inps_cents, data.irpef_cents, data.addizionali_cents, data.inail_cents, data.altro_cents, data.notes ?? '',
      ]
    );
    await fetchAll();
  }, [db, businessId, fetchAll]);

  // SET esplicito su TUTTE le colonne editabili
  const updateF24 = useCallback(async (id: number, data: EmployeeF24Input) => {
    if (!db) return;
    await db.execute(
      `UPDATE employee_f24_payments
       SET employee_id = ?, payment_date = ?, competence_year = ?, competence_month = ?, amount_cents = ?,
           inps_cents = ?, irpef_cents = ?, addizionali_cents = ?, inail_cents = ?, altro_cents = ?, notes = ?
       WHERE id = ? AND business_id = ?`,
      [
        data.employee_id, data.payment_date, data.competence_year, data.competence_month, data.amount_cents,
        data.inps_cents, data.irpef_cents, data.addizionali_cents, data.inail_cents, data.altro_cents, data.notes ?? '',
        id, businessId,
      ]
    );
    await fetchAll();
  }, [db, businessId, fetchAll]);

  const deleteF24 = useCallback(async (id: number) => {
    if (!db) return;
    await db.execute(
      `DELETE FROM employee_f24_payments WHERE id = ? AND business_id = ?`,
      [id, businessId]
    );
    await fetchAll();
  }, [db, businessId, fetchAll]);

  return {
    employees,
    f24Payments,
    loading,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addF24,
    updateF24,
    deleteF24,
  };
}
