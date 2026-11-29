# Changelog

Tutte le modifiche significative a HairGest sono documentate in questo file.
Formato basato su [Keep a Changelog](https://keepachangelog.com/it/1.1.0/),
versioning semantico [SemVer](https://semver.org/lang/it/).

## [1.0.10] - 2026-11-29

### Aggiunto
- **Nuova pagina "Il mio portafoglio"**: KPI del negozio calcolati su
  incassi totali (NEGOZIO + PREVENTIVI): media giornaliera, oraria,
  settimanale e mensile, spese medie giornaliere, pareggio orario, utile
  medio, margine, mese migliore/peggiore, confronto con l'anno precedente,
  incidenza preventivi.
- Interruttore **Lordo / Netto spese** per tutta la pagina e uno dedicato
  sul grafico: netto = incassi - tutte le spese del mese.
- Giorni di apertura (default martedi'-sabato) e orario continuato
  (default 9:00-19:00) configurabili; festivita' nazionali escluse in
  automatico; correzione manuale dei giorni per mese (ferie, chiusure).
- Nuova icona dell'app (forbici, sfondo trasparente).

### Note
- Nessuna modifica a schema DB o migrazioni. Orari, giorni e correzioni
  sono salvati in `localStorage` (non inclusi nel backup del DB).
- Le medie usano gli incassi totali inclusi i PREVENTIVI: non sono valori
  fiscali. Il modulo fiscale e' invariato.

## [1.0.9] - 2026-10-16

### Aggiunto
- **Sezione Dipendente nella pagina Fiscale**: contratto (CCNL, qualifica,
  livello, ore settimanali, assunzione/fine, lordo mensile, mensilita') e
  registro degli F24 versati per la dipendente, con ripartizione facoltativa
  per voce (INPS, IRPEF, addizionali, INAIL, altro) validata contro il totale.
- Griglia mesi di competenza con evidenza degli F24 mancanti (scadenza il 16
  del mese successivo).
- KPI "F24 dipendente"; l'utile netto stimato in Fiscale sottrae gli F24
  pagati nell'anno (principio di cassa) come voce separata.
- Indicatore limite forfettario spese lavoro dipendente (L. 190/2014,
  art. 1 c. 54 lett. b), soglia configurabile in Impostazioni (default
  20.000 EUR).

### Corretto
- Inizializzazione DB eseguita una sola volta anche con il doppio mount di
  React StrictMode (in dev causava "duplicate column name").

### Note
- Nuove tabelle `employees` ed `employee_f24_payments` (CREATE IF NOT EXISTS)
  e nuova colonna `fiscal_config.employee_cost_limit_cents` (ALTER idempotente).
  Nessun dato esistente modificato o cancellato.
- Imponibile, INPS artigiani e imposta sostitutiva invariati (i costi del
  personale non sono deducibili nel forfettario). La Dashboard mostra ancora
  l'utile netto senza F24.

## [1.0.8] - 2026-09-11

### Corretto
- **Salvataggio Configurazione Fiscale**: il tasto "Salva Configurazione" in
  Impostazioni ignorava i parametri INPS introdotti in v1.0.5
  (`inps_fixed_annual_cents`, `inps_minimale_cents`,
  `inps_scaglione2_threshold_cents`, `inps_rate_2`, `inps_reduction_35`):
  la whitelist dei campi in `useFiscal.updateConfig` non era stata aggiornata.
  Coefficiente, aliquota imposta e aliquota INPS 1° scaglione erano invece
  salvati correttamente. Chi aveva modificato i parametri INPS deve reinserirli.

### Aggiunto
- Feedback visibile sui tasti Salva di Profilo, Configurazione Fiscale e
  Obiettivi ("Salvato" / messaggio di errore, bottone disabilitato durante
  il salvataggio).
- Validazione in Configurazione Fiscale: coefficiente e aliquote devono essere
  tra 1 e 100 (un campo svuotato non viene piu' salvato come 0).
- Step nel modal "Cosa c'è di nuovo" che invita a ricontrollare i parametri INPS.

### Note
- Nessuna modifica allo schema DB e nessuna nuova migration.

## [1.0.7] - 2026-05-03

### Modificato
- **Riepilogo fiscale piu' preciso**: le spese delle categorie `Affitto` e
  `Finanziamenti` non sono piu' considerate "spese operative" nel calcolo
  dell'utile netto stimato. Restano comunque visibili e tracciate normalmente
  nella pagina Spese e nei report mensili.
- Costante `OPERATING_EXCLUDED_EXPENSE_CATEGORIES` in `lib/constants.ts`
  determina quali categorie escludere.
- `useExpenses` espone `operatingExpensesCents` e `excludedExpensesCents`.
- Excel export: riga "Spese operative" e "Spese escluse" separate.

### Aggiunto
- Step nel modal "Cosa c'è di nuovo" che spiega la modifica.

## [1.0.6] - 2026-05-03

### Aggiunto
- **Modal "Cosa c'è di nuovo"** tutorial-style multi-step (`WhatsNew.tsx`):
  parte automaticamente al primo avvio dopo un aggiornamento. Tracciamento
  via `localStorage` con chiave `hairgest_last_seen_version`. Contenuto
  versione-specifico in `lib/whatsNew.ts`.
- 5 step illustrati per la v1.0.6: overview, Preventivi, calcolo INPS,
  tracciamento F24, configurazione fiscale.

## [1.0.5] - 2026-05-03 (skipped, mai pubblicata ai clienti)

Bozza di staging interna, superata dalla v1.0.6 prima della pubblicazione.

### Modificato
- **Canale "PRIVATO" rinominato in "PREVENTIVI"**. Migrazione automatica
  preserva tutti i record `revenues` esistenti (rename via `UPDATE` sul
  `channel_id` invariato).
- I preventivi **non concorrono al fatturato fiscale** (sono esclusi via
  `FISCAL_EXCLUDED_CHANNELS`).
- Pagina Incassi: 3 KPI primari di pari livello (Totale Incassi,
  Fatturato Fiscale, Preventivi).

### Aggiunto
- **Calcolo fiscale corretto** secondo Circolare INPS n. 14/2026:
  - Contributo fisso annuo (4.521,36 EUR) sempre dovuto, in 4 rate
    trimestrali (18 mag, 20 ago, 16 nov, 16 feb 2027).
  - IVS variabile a scaglioni: 24% sopra il minimale (18.808 EUR),
    25% oltre 56.224 EUR.
  - Riduzione 35% opzionale per forfettari (toggle in Impostazioni).
  - Imposta sostitutiva calcolata su imponibile NETTO = imponibile lordo
    - INPS effettivamente pagato nell'anno (principio di cassa).
- **Tracciamento manuale F24** versati: nuova tabella `tax_payments`,
  hook `useTaxPayments`, sezione dedicata in pagina Fiscale con
  dovuto/pagato/saldo per ogni voce.
- **Configurazione fiscale ampliata**: contributo fisso, minimale, scaglioni
  e aliquote modificabili da Impostazioni > Configurazione Fiscale.
- **Backup automatico DB pre-migrazione**: copia `hairgest.db` →
  `hairgest.db.backup-pre-vX.Y.Z` nella appDataDir prima di toccare lo schema.
- **Workflow GitHub Actions in modalita' staging** (`releaseDraft: true`):
  ogni `git push --tags` crea una bozza, pubblicazione manuale via
  `gh release edit ... --draft=false --latest`.
- Excel export: nuovo sheet "Pagamenti Tasse", sheet "Fiscale" aggiornato
  con calcolo a scaglioni e separazione fatturato/preventivi.

### Migrazione DB
- `ALTER TABLE fiscal_config ADD COLUMN ...` per i nuovi campi INPS.
- `CREATE TABLE tax_payments`.
- `UPDATE revenue_channels SET name = 'PREVENTIVI' WHERE name = 'PRIVATO'`
  (idempotente, edge case `PRIVATO + PREVENTIVI` coesistenti gestito).
- Tutte le operazioni in `runMigrations()` sono **idempotenti** e
  **preservano i dati esistenti**.

## [1.0.4] - 2026-04-19

### Modificato
- Fix configurazione bundle Tauri (`createUpdaterArtifacts: true`,
  `plugins.sql.preload` come array).

## [1.0.2] - 2026-02-14

### Aggiunto
- Firma artefatti updater Tauri con chiave privata.

## [1.0.1] - 2026-02-14

### Aggiunto
- Sistema di update automatico via Tauri updater.

## [1.0.0] - Initial release

- Gestionale Tauri 2 desktop per saloni di parrucchieri italiani.
- React 19 + TypeScript + SQLite.
- 8 pagine: Dashboard, Incassi, Spese, Mensile, Negozio, Fiscale,
  Proiezioni, Impostazioni.
- Regime forfettario (calcolo originale, sostituito in v1.0.5).
- Backup/restore database, export Excel.
