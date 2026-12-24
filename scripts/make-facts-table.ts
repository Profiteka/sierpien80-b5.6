/**
 * Odświeża tabelę tekstów w docs/FAKTY_UZYTE.md na podstawie content/*.json.
 * Uruchomienie: npm run make:facts
 */
import { writeFileSync } from 'node:fs';
import { FACTS_FILE, withFreshTable } from './factsTable.ts';

writeFileSync(FACTS_FILE, withFreshTable());
