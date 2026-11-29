import type { LucideIcon } from 'lucide-react';
import {
  Sparkles,
  Tag,
  Calculator,
  Receipt,
  Settings as SettingsIcon,
  Filter,
  AlertTriangle,
  ShieldCheck,
  Users,
  Gauge,
  Wallet,
  CalendarDays,
  Scissors,
} from 'lucide-react';

export interface WhatsNewStep {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Lista di punti chiave (bullet) opzionale */
  bullets?: string[];
  /** Colore tema per il gradient della card (tailwind color name, es. 'blue', 'purple') */
  accent: 'blue' | 'green' | 'purple' | 'amber' | 'pink';
}

export interface WhatsNewContent {
  version: string;
  steps: WhatsNewStep[];
}

/**
 * Contenuto "Cosa c'e' di nuovo" per ogni versione.
 * Il modal mostra il blocco corrispondente alla versione corrente dell'app
 * (vedi WhatsNew.tsx) la prima volta che l'utente avvia dopo l'aggiornamento.
 */
export const WHATS_NEW: Record<string, WhatsNewContent> = {
  '1.0.10': {
    version: '1.0.10',
    steps: [
      {
        icon: CalendarDays,
        accent: 'amber',
        title: 'Da fare: controlla i giorni di apertura',
        description:
          "Le nuove medie giornaliere e orarie si basano sui giorni in cui il negozio e' aperto. Controlla che siano giusti, ci vogliono pochi secondi.",
        bullets: [
          'Apri "Il mio portafoglio" dal menu a sinistra',
          'In alto seleziona i giorni di apertura (di base: da martedi\' a sabato) e l\'orario (di base: 9:00 - 19:00)',
          'Le festivita\' nazionali sono gia\' escluse in automatico',
          'Per ferie o chiusure correggi i giorni del mese nella tabella in fondo alla pagina',
        ],
      },
      {
        icon: Wallet,
        accent: 'blue',
        title: 'Nuova sezione: Il mio portafoglio',
        description:
          "Quanto incassi in media ogni giorno, ogni ora, ogni settimana e ogni mese, sommando negozio e preventivi.",
        bullets: [
          'Interruttore "Lordo / Netto spese": vedi gli incassi oppure il guadagno dopo le spese del mese',
          'Pareggio orario: quanto devi incassare ogni ora per coprire le spese',
          'Mese migliore e peggiore e confronto con l\'anno precedente',
          'Grafico mese per mese, con un suo interruttore lordo/netto',
        ],
      },
      {
        icon: Scissors,
        accent: 'purple',
        title: 'Nuova icona',
        description:
          "HairGest ha una nuova icona con le forbici, piu' nitida. Se nel Dock vedi ancora quella vecchia, chiudi e riapri l'app.",
      },
      {
        icon: ShieldCheck,
        accent: 'green',
        title: 'I tuoi dati sono al sicuro',
        description:
          "Incassi, spese, pagamenti e impostazioni restano esattamente come prima. Il calcolo di tasse e INPS non cambia. All'avvio l'app crea automaticamente una copia di sicurezza dell'archivio.",
      },
    ],
  },
  '1.0.9': {
    version: '1.0.9',
    steps: [
      {
        icon: AlertTriangle,
        accent: 'amber',
        title: 'Da fare: inserisci il contratto della dipendente',
        description:
          "Nella pagina Fiscale c'e' la nuova sezione Dipendente. Per avere i conti giusti inserisci il contratto e tutti gli F24 della dipendente versati da gennaio 2026 a oggi.",
        bullets: [
          'Vai in Fiscale e scorri fino alla sezione "Dipendente"',
          'Premi "Aggiungi contratto dipendente": CCNL Acconciatura ed Estetica, Aiuto parrucchiera, 20 ore, assunzione gennaio 2026, retribuzione lorda mensile',
          'Registra ogni F24 della dipendente da gennaio 2026: data di pagamento, mese di competenza e importo',
          'Lo stipendio netto continua a registrarlo in Spese, categoria "Stipendio"',
        ],
      },
      {
        icon: Users,
        accent: 'blue',
        title: 'Nuova sezione Dipendente',
        description:
          "Tieni sotto controllo il contratto e gli F24 della dipendente direttamente nel Fiscale.",
        bullets: [
          'Griglia dei mesi: vedi subito quali F24 mancano (scadenza il 16 del mese successivo)',
          'Ripartizione facoltativa per voce: INPS, IRPEF, addizionali, INAIL, altro',
          'Nuovo riquadro "F24 dipendente" e utile netto stimato che tiene conto degli F24 versati',
        ],
      },
      {
        icon: Gauge,
        accent: 'purple',
        title: 'Limite forfettario per il personale',
        description:
          "Nel forfettario le spese per lavoro dipendente non possono superare 20.000 euro lordi l'anno. L'app stima il costo dal contratto e ti avvisa quando ti avvicini al limite.",
        bullets: [
          'Avviso giallo oltre l\'80%, avviso rosso oltre il 100%',
          'Il limite si puo\' modificare in Impostazioni > Configurazione Fiscale',
          'Il calcolo e\' una stima: il perimetro esatto va confermato con il commercialista',
        ],
      },
      {
        icon: ShieldCheck,
        accent: 'green',
        title: 'I tuoi dati sono al sicuro',
        description:
          "Incassi, spese, pagamenti tasse e impostazioni restano esattamente come prima. Il calcolo di imposta sostitutiva e INPS non cambia. All'avvio l'app crea automaticamente una copia di sicurezza dell'archivio.",
      },
    ],
  },
  '1.0.8': {
    version: '1.0.8',
    steps: [
      {
        icon: AlertTriangle,
        accent: 'amber',
        title: 'Importante: ricontrolla la Configurazione Fiscale',
        description:
          "Nelle versioni precedenti il tasto Salva della Configurazione Fiscale non registrava alcuni parametri INPS. Se li avevi modificati, l'app sta ancora usando i valori predefiniti 2026: reinseriscili adesso, bastano pochi secondi.",
        bullets: [
          'Vai in Impostazioni > Configurazione Fiscale',
          "Ricontrolla: contributo fisso annuo, reddito minimale, soglia e aliquota del 2° scaglione, riduzione 35%",
          'Premi "Salva Configurazione" e attendi il messaggio verde "Configurazione salvata"',
          "Coefficiente di redditivita', aliquota imposta sostitutiva e aliquota INPS 1° scaglione erano gia' salvati correttamente",
        ],
      },
      {
        icon: ShieldCheck,
        accent: 'green',
        title: 'I tuoi dati sono al sicuro',
        description:
          "Incassi, spese, pagamenti F24 e impostazioni del profilo restano esattamente come prima. All'avvio della nuova versione l'app crea automaticamente una copia di sicurezza dell'archivio.",
        bullets: [
          'Nessun dato storico modificato o cancellato',
          "Ogni tasto Salva in Impostazioni ora ti conferma il salvataggio, o ti avvisa se qualcosa non va",
          "Se svuoti per errore un'aliquota, l'app te lo segnala invece di salvare 0",
        ],
      },
    ],
  },
  '1.0.7': {
    version: '1.0.7',
    steps: [
      {
        icon: Filter,
        accent: 'blue',
        title: 'Riepilogo fiscale piu' + ' preciso',
        description:
          'Le spese di Affitto e Finanziamenti non sono piu' + ' considerate come spese operative nel riepilogo fiscale, perche' + ' non riflettono la gestione corrente dell\'attivita\'.',
        bullets: [
          'Affitto: costo immobile, escluso dal calcolo utile operativo',
          'Finanziamenti: rimborso capitale/interessi, escluso',
          'Restano comunque visibili in pagina Spese e nei report mensili',
          "L'utile netto stimato in Fiscale ora riflette solo le spese di gestione",
        ],
      },
    ],
  },
  '1.0.6': {
    version: '1.0.6',
    steps: [
      {
        icon: Sparkles,
        accent: 'purple',
        title: 'Una versione pensata per il tuo commercialista',
        description:
          "Abbiamo riscritto il modulo fiscale per essere conforme alla Circolare INPS 14/2026. Ora il calcolo delle tasse e dei contributi e' preciso, con tracciamento dei pagamenti e separazione tra incassi e fatturato fiscale.",
        bullets: [
          'Canale "Privato" rinominato in "Preventivi"',
          'Calcolo INPS corretto a scaglioni',
          'Tracciamento manuale F24 versati',
          'Riduzione 35% per forfettari (opzionale)',
        ],
      },
      {
        icon: Tag,
        accent: 'green',
        title: 'Da "Privato" a "Preventivi"',
        description:
          'Il canale "Privato" si chiama ora "Preventivi". Tutti i tuoi incassi storici sono stati preservati e migrati automaticamente nel nuovo canale.',
        bullets: [
          'I preventivi continuano a essere visibili in Incassi (totale e grafico a torta)',
          'Non concorrono al fatturato fiscale (non si pagano tasse sui preventivi)',
          'Nella pagina Incassi ora vedi 3 KPI primari: Totale, Fatturato Fiscale, Preventivi',
        ],
      },
      {
        icon: Calculator,
        accent: 'blue',
        title: 'Calcolo tasse riscritto da zero',
        description:
          "Il modulo fiscale ora rispecchia esattamente la normativa 2026 per artigiani in regime forfettario. Niente piu' approssimazioni.",
        bullets: [
          'INPS fisso annuo: 4.521,36 EUR (4 rate trimestrali)',
          'IVS variabile a scaglioni: 24% sopra 18.808 EUR, 25% oltre 56.224 EUR',
          'Imposta sostitutiva calcolata sull\'imponibile NETTO (dedotti i contributi pagati)',
          'Visualizzazione di prossima scadenza INPS in evidenza',
        ],
      },
      {
        icon: Receipt,
        accent: 'amber',
        title: 'Tieni traccia di ogni F24',
        description:
          "Vai in Fiscale > Registra Pagamento ogni volta che versi un F24. L'app ti mostra in tempo reale quanto hai pagato, quanto resta da pagare e l'accantonamento residuo.",
        bullets: [
          'Tre categorie: INPS Fisso, INPS Variabile, Imposta Sostitutiva',
          'Saldo residuo per ogni voce, sempre aggiornato',
          'Excel di esportazione include il foglio "Pagamenti Tasse"',
        ],
      },
      {
        icon: SettingsIcon,
        accent: 'pink',
        title: 'Configurabile per il futuro',
        description:
          "In Impostazioni > Configurazione Fiscale trovi tutti i parametri INPS modificabili. L'anno prossimo, quando i numeri cambieranno, basta aggiornarli senza aspettare una nuova release.",
        bullets: [
          'Contributo fisso, minimale, scaglioni e aliquote sono editabili',
          'Toggle "Riduzione 35%": attiva se hai presentato domanda all\'INPS entro il 28 febbraio',
          'Tutti i tuoi dati storici restano intatti, ricalcolati con la nuova formula',
        ],
      },
    ],
  },
};

const STORAGE_KEY = 'hairgest_last_seen_version';

/** Versione gia' vista dall'utente (null se mai aperta dopo aggiornamento) */
export function getLastSeenVersion(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Marca la versione come "vista" — non mostra piu' il modal per questa versione */
export function markVersionAsSeen(version: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, version);
  } catch {
    // ignore
  }
}

/** Decide se mostrare il modal What's New */
export function shouldShowWhatsNew(currentVersion: string): boolean {
  if (!WHATS_NEW[currentVersion]) return false; // nessun contenuto per questa versione
  const lastSeen = getLastSeenVersion();
  return lastSeen !== currentVersion;
}
