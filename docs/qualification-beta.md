# Recette bêta · 15 décembre 2026

**Avis favorable à une intégration privée avec repli SVG.** Base [#28](https://github.com/chrstphdm/flowrenderer/pull/28) `3a928ae28440205c7530dfbbb8c9a6f7230246cf`, incluant #23 et #26. Le main FlowRenderer `51d7666` contient la revue #24, pas la pile Svelte. Aucun changement de version, de contrat headless ou de sources historiques. La [fiche de coordination #29](https://github.com/chrstphdm/flowrenderer/issues/29) donne le SHA qualifié et la CI.

## Intégration dans Zero Emit

Copie isolée du main `532a11938b2bdc51c03c134bb77c2a61544d3b48` avec le montage de [#133](https://github.com/chrstphdm/zeroemit/pull/133) `2e10958694d3ace2b77827abb0bba68a709388a2`, les ressources HD locales et BiomeRenderer `d37490ba76a6f57b90bb488f33974fbb714fe5b5`. Aucun changement dans les branches du jeu.

1. Actualiser la référence FlowRenderer du workflow de #133. Conserver `npm ci`, `npm run build` et les imports existants. La version contrôlée par le test reste `0.6.4-alpha.0`.
2. Dans `rc-flow-loader.ts`, ajouter `lang?: "fr" | "en"` aux props de Graph. Dans `RcFlowView.svelte`, passer `<Graph {lang} graph={trace.graph} {snapshot} onNodeSelect={selectNode} animateStep={false} />`. Sans cette adaptation, le graphe reste en anglais. Le composant autonome d’inspection accepte aussi `lang`. #133 ne le monte pas.
3. Garder `observedIndex + 1`, la référence stable du graphe, les tableaux `stdout` et `viewLines` de la même exécution et le retour SVG. Les données facultatives absentes devraient être omises si l’hôte prend en charge des traces sans texte. Les remplacer par des tableaux vides peut contredire les plages enregistrées. Aucun problème sur les RunResult testés.

## Contrôles effectués

Mac arm64, Node 24.23.0, npm 11.8.0, pnpm 12.26.0, Chrome 159.0.8154.59 piloté par Playwright 1.66.0, Svelte 5.60.2, Svelte Flow 1.7.1, ELK.js 0.12.0, Vite 8.4.2, TypeScript 6.0.3.

- `npm ci`, `npm test` (prototype, 7 tests de contrat, 9 tests API, build inclus), `test:consumer` (TypeScript strict ESM et CJS), `demo:build`, `check:visual`, `test:layout` (12), `test:visual` et génération des notices réussis. Aucun diagnostic Svelte. Avertissements de taille Vite et, en développement, de Svelte Flow sur les tableaux réactifs et les raccourcis. Aucun plantage observé.
- Deux `npm pack --ignore-scripts` après build donnent 32 fichiers, 37 136 octets compressés, SHA-256 `c5ec7c4d59e0ba4c9fbd924bad92eb89c767b2d3a86a840b3c279e8e323917c8`. Les 93 entrées externes du consommateur restent verrouillées. Reconstruction et captures dans une copie autonome du consommateur installé hors du dépôt. [Inventaire et limites de redistribution](../LICENSE_REVIEW.md).
- Export et registre indépendant avec `FLOWRENDERER_PUBLIC_API=1` sur 660 traces v1 (`2bae547`), 660 v2 (`549ee85`), 174 v2 récentes (58 cas × 3 graines) et quatre solutions de niveau (graine 0). Aucun échec. Versions inconnues refusées. Aucune incompatibilité relevée sur les événements des cas récents, dont opérateurs, paramètres, méthodes, workflows nommés et imbriqués. Le graphe représente les nœuds enregistrés, sans ajouter de frontières de sous-workflows. Sorties comparées aux références Nextflow 26.10.7 existantes. Aucun lancement natif ni preuve d’identité des états intermédiaires. Les files locales restent une projection des relations observées.
- Chrome sur le consommateur, 6 tests synthétiques et 8 sur traces réelles. Préfixes console, files, fermetures, erreurs et troncature, filiation, valeurs imbriquées et fichiers, saut, remontée, remise à zéro, clavier, focus, changement de langue, animations et mouvement réduit. Le panneau texte permet l’accès aux valeurs tronquées. Les scénarios réels contrôlent des positions choisies. Pas de lecteur d’écran testé.
- Jeu compilé avec les deux moteurs, `pnpm architecture:check` et contrat #133 réussis (27 niveaux, 3 graines, 2 604 comparaisons). Chrome 1440 × 1000, mouvement réduit, solutions de référence. En 1.1, le terminal reçoit le println et l’hôte masque le graphe vide. En 2.1, 3.1 et 4.1, premier pas, fin, changement de taille, sélection clavier vers CodeMirror, remise à zéro commune et retour au SVG. En 4.1, SIEVE émet `treated.json` au pas 6 avec son parent et la console attend encore. Au pas 14, elle affiche 10 et 28. Aucune erreur JavaScript relevée. L’assemblage final du jeu reste à tester.

## Reproduire sur Chrome

Après `npm run test:visual`, utiliser le [protocole d’export](real-trace-browser.md) avec le main Zero Emit indiqué ci-dessus. La CI historique, sur un corpus plus ancien, omet `FLOWRENDERER_NAMED`.

```sh
export FLOWRENDERER_CHROME=1
npm run test:browser
FLOWRENDERER_REAL_TRACES=/chemin/absolu/traces FLOWRENDERER_NAMED=1 \
  npm --prefix examples/svelte-consumer run test:browser -- --config=playwright.real.config.ts
node scripts/dependency-evidence.cjs
```

## Captures vérifiées

- [Huit opérateurs à 50 %](qualification-beta/branch-basic.png) · les trois sorties sont séparées, avec les ports d’origine. Le cadrage initial pouvait couper le graphe à 200 %. Il utilise désormais toutes les dimensions ELK.
- [Copies et files au pas 19](qualification-beta/fork.png) · même nom enregistré, deux badges distincts. « Fin ? » signifie que la fermeture n’est pas observée à cette position.
- [Join terminé](qualification-beta/join-basic.png) · deux éléments sans paire d’après `join-unmatched`. Les rejets de filtre restent séparés.

À très faible zoom, utiliser les commandes de zoom et l’alternative texte. La vue globale du workflow nommé à 16 nœuds descend à 28 %. Le corpus agrégé `operators-more` (200 nœuds) rencontre le plancher de 15 %. Le cadrage complet et l’absence de collisions ne sont pas garantis pour ces tailles.

## Limite observée du producteur v2

Deux sondes supplémentaires du simulateur `532a119` (graine 0, sans comparaison native) donnent des livraisons sans parent de sortie ni événement de rejet associé. Pour `channel.of(1,2,3).first().view()`, les valeurs 2 et 3 sont concernées. Pour `channel.of([], [2,3]).flatten().view()`, il s’agit du tableau vide. La projection conserve ces entrées inspectables. Après fermeture de toutes les entrées, erreur ou fin de trace tronquée, la vue indique « Sort inconnu » pour les entrées résiduelles. Aucun rejet ou événement de consommation ajouté. [Capture de first](qualification-beta/first.png).
