# Validation navigateur sur traces réelles

Le workflow **Real trace browser** complète les tests historiques et la matrice v1/v2. Il épingle Zero Emit au commit `0e543368eef63550b30c41c3ba9e18dec3fcddbc` (main observé le 14 décembre 2026), construit le simulateur et régénère 33 cas × 20 graines. Les sorties sont comparées aux références natives enregistrées de Nextflow 26.10.7 ; le workflow n'exécute pas Nextflow natif.

Le registre indépendant de `prototype/test-imported.cjs` contrôle les 660 traces v2. Chromium utilise le consommateur Vite du tarball installé, six traces de graine 0, dont branch-basic, fork, join-basic, filter-truth, from-file-pairs, println-values. Pour chaque cas : topologie, compteurs de channels, console exacte (plages stdout), contrôle du curseur aux bornes et autour des premières/dernières occurrences de chaque type d'événement, retour arrière, reset, sélection clavier d'un channel et inspection d'un item puis disparition de sa valeur avant émission. Les tests échouent sur une erreur de page. Le cas sans graphe exerce la console sans workflow.

## Exécution locale

Après export des traces v2 dans un répertoire absolu avec `prototype/export-zeroemit-traces.mjs` depuis le clone Zero Emit épinglé :

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run test:visual
npm --prefix examples/svelte-consumer exec -- playwright install chromium
FLOWRENDERER_REAL_TRACES=/chemin/absolu/traces npm --prefix examples/svelte-consumer run test:browser -- --config=playwright.real.config.ts
```

La CI standard reste indépendante et exécute ses six scénarios synthétiques. Le rapport d'export et les résultats navigateur disponibles sont conservés comme artefact CI.

## Limites

Il ne s'agit pas d'une comparaison des états intermédiaires avec Nextflow natif, d'une revue visuelle ou d'un test d'intégration dans l'interface Zero Emit. Les tests navigateur couvrent six cas et des préfixes choisis ; ils ne couvrent pas les 660 traces ni chaque préfixe. L'inspecteur y est contrôlé sur les valeurs observées, les scénarios synthétiques couvrent les collections imbriquées et la filiation. La validation clavier complète, les licences transitives, les lockfiles et Chrome cible restent à traiter séparément. Pas de publication ni de fusion autorisée par cet incrément.

Voir la [recette bêta](qualification-beta.md) pour le contrôle local complémentaire avec Chrome, le workflow nommé et le consommateur verrouillé.
