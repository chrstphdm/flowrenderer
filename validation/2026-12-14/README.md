# Validation sur les vraies traces de Zero Emit — 2026-12-14

FlowRenderer testé : `main` 5db5d78 (import V0.5.1 inchangé), `prototype/test-imported.cjs`.

Deux contrats de trace, **à ne pas confondre** :

| Contrat | Source Zero Emit | SHA | Trace |
| --- | --- | --- | --- |
| **v1** (référence) | `main` | 2bae5474b951603829782657475d7609291be4fd | sans `schemaVersion` ; `view` porte un rang `stdout` ; `println` n'a pas d'événement |
| **v2** (proposé, ADR 0023, zeroemit#56) | `feat/replay-console-contract` | 430eade79ecba08718ebef3c7172ebf8a6459894 | `schemaVersion: 2` ; `view` et `println` portent `stdout` et `count` |

## 1. Nextflow natif (dans Zero Emit, pas ici)

Nextflow 26.10.7 (version épinglée), OpenJDK 21, `NXF_AGENT_MODE=false`. `pnpm conformance:record` rejoue les 52 entrées du corpus (33 cas de `conformance/cases` et 19 niveaux) et réécrit `conformance/runs.json`.

- v1 : fichier identique au fichier versionné (`git diff --exit-code` vide).
- v2 : identique également.
- SHA-256 de `runs.json` dans les deux cas : `7c6f8eaa6a227d8d45f2287929bee06b048db642098a83e9747e52e1b1afd70b`.

Le contrat v2 ne change donc aucune sortie observable de Nextflow natif sur ce corpus. Un résultat natif identique ne garantit pas les états intermédiaires : la trace reste une observation du simulateur.

## 2. Traces du simulateur

`prototype/export-zeroemit-traces.mjs`, 20 graines (0 à 19) par cas, vrai `run()` du simulateur construit depuis chaque SHA. Résultats : [`v1/export-report.json`](v1/export-report.json), [`v2/export-report.json`](v2/export-report.json).

- v1 : 660 traces, 660 conformes aux sorties natives enregistrées, aucune tronquée.
- v2 : 660 traces, 660 conformes, aucune tronquée.
- **v2 est purement additive** : sur les 660 paires, en retirant les événements `println`, les champs `count` et `schemaVersion`, puis en renumérotant `step`, on retrouve exactement la trace v1 (graphe, événements et ordre), avec `stdout`, `viewLines` et statut identiques.

Événements (toutes graines) : v1 emit 7360, deliver 5240, view 2240, close 2220, discard 340 ; v2 identique, plus 1540 `println`.

## 3. FlowRenderer V0.5.1 sur ces traces

| Contrat | Passées | Échouées | Journal |
| --- | --- | --- | --- |
| v1 | 660 | 0 | [`v1/test-imported.log`](v1/test-imported.log) |
| v2 | 540 | 120 | [`v2/test-imported.log`](v2/test-imported.log) |

- v1 : registre indépendant des liens FIFO, fermetures, filiation, rejets, lignes `view` et références, vérifié à chaque préfixe. **Portée réelle** : 5 cas sur 33 n'ont pas de graphe (`groovy-act1`, `groovy-more`, `lists-maps`, `map-plus`, `println-values`) et leurs 100 traces sont vides ; 560 traces portent réellement le rejeu (28 cas). Opérateurs couverts : `filter`, `map` (dont `map-null`), `view`, `branch`, plusieurs abonnés (`fork`), `mix`, `join` (dont clés seules, doublons, valeurs multiples), `combine`, `collect`, `toList`, `groupTuple`, `fromList`, `fromPath`, `fromFilePairs`, `splitCsv`.
- v2 : les 120 échecs sont les 6 cas qui contiennent `println` (les 5 ci-dessus et `read-json`), refusés avec « Événement non pris en charge : println ». C'est le comportement voulu (refuser plutôt qu'inventer).
- **Défaut** : V0.5.1 ne lit pas `schemaVersion`. Il accepte en silence les traces v2 sans `println` (540) comme s'il s'agissait de v1. L'adaptateur v2 doit vérifier la version explicitement, accepter v1 et v2 et refuser toute version inconnue (AGENTS.md).
- Non couvert par le corpus réel : trace tronquée, trace en erreur et états inconnus (testés seulement sur scénarios synthétiques, `npm test`).

## Traces représentatives

`println-values-seed-0.json` (sans graphe : vide en v1, cinq `println` en v2) et `join-basic-seed-0.json` (graphe et rejets), dans `v1/` et `v2/`.

## Reproduire

Depuis un clone de Zero Emit au SHA voulu, avec Nextflow épinglé et Java 21 :

```bash
pnpm install --frozen-lockfile && pnpm build
NXF_AGENT_MODE=false pnpm conformance:record && git diff --exit-code conformance/runs.json
node /chemin/flowrenderer/prototype/export-zeroemit-traces.mjs /tmp/traces 20
node /chemin/flowrenderer/prototype/test-imported.cjs /tmp/traces
```
