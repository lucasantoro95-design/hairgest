import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type Database from '@tauri-apps/plugin-sql';
import { getDb, initSchema, isDbSeeded, runMigrations } from '@/lib/database';
import { seedDatabase } from '@/lib/seed';
import { preMigrationBackup } from '@/lib/preMigrationBackup';

interface DatabaseContextValue {
  db: Database | null;
  loading: boolean;
  error: string | null;
}

const DatabaseContext = createContext<DatabaseContextValue>({
  db: null,
  loading: true,
  error: null,
});

// Init schema/seed/migrazioni UNA sola volta per processo. Senza questo, StrictMode (dev)
// monta il provider due volte e lancia due init in parallelo: entrambe vedono una colonna
// mancante e la seconda ALTER fallisce con "duplicate column name".
let initPromise: Promise<Database> | null = null;

function initDatabaseOnce(): Promise<Database> {
  if (!initPromise) {
    initPromise = (async () => {
      await initSchema();

      const seeded = await isDbSeeded();
      if (!seeded) {
        await seedDatabase();
      } else {
        // Backup di sicurezza prima di toccare lo schema/dati di un DB esistente
        await preMigrationBackup();
        await runMigrations();
      }

      return getDb();
    })().catch((err) => {
      initPromise = null; // permette un nuovo tentativo
      throw err;
    });
  }
  return initPromise;
}

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const database = await initDatabaseOnce();
        if (!cancelled) {
          setDb(database);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DatabaseContext.Provider value={{ db, loading, error }}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase(): DatabaseContextValue {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
}
