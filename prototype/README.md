# FlowRenderer 0.5.1 — conformité sémantique

Laboratoire de représentation de traces Zero Emit, SVG/JS autonome. Aucun opérateur Nextflow exécuté par le composant graphique. Le dépôt Zero Emit n'est pas modifié.

## Démarrage
Ouvrir `flowrenderer-demo-v0.5.1.html` (standalone fourni à côté de l'archive), ou générer un fichier autonome avec `node build-demo.cjs`. Les 16 scénarios sont **synthétiques**. Leurs ordres ne constituent pas des garanties de Nextflow. Neuf scénarios reproduisent des cas du corpus de conformité de Zero Emit et leurs sorties attendues proviennent de Nextflow 26.10.7 (`conformance/runs.json`). Comparer les sorties d'une trace écrite à la main ne valide pas le simulateur ni les états intermédiaires natifs.

## Nouveautés
- Rejets : compteur rouge permanent, animation au rejet, aperçu des deux premières valeurs et inspection paginée. Historique pédagogique, jamais un deuxième channel ; aucun effet sur le terrain.
- Valeurs émises sans abonné : compteur distinct des occurrences actives. Les valeurs d'un `view` ne sont pas assimilées au texte affiché.
- Console : utiliser `viewLines[event.index]` en priorité, sinon `stdout[event.stdout]` (première ligne uniquement si sortie multiligne). Sans sortie fournie : signaler explicitement l'absence au lieu d'inventer une ligne à partir de la valeur. Les `println` non associés à un événement view ne sont pas rejoués dans cette console.
- Parents historiques pour les émissions multiples de `flatten`. Les parents historiques ne sont pas des jetons encore en attente. `flatten` est actuellement absent des opérateurs pris en charge dans `packages/sim/src/runtime/operators.ts` consulté. Son scénario reste expérimental.
- `combine` conserve ses entrées jusqu'à la fermeture des deux ports ; `join` écarte les non-appariés à la fermeture dans le sous-ensemble par défaut. `collect`, `toList`, `groupTuple` : exemples de fin de channel. La clé de regroupement n'est pas inventée par le renderer, mais observable dans les valeurs et la filiation des résultats. Les options non prises en charge ne sont pas validées.
- Trace incomplète ou erreur : état explicite, pas de fin normale. Le graphe initial montre la topologie de la trace, pas une analyse statique garantie du script.

## Vérification des scénarios synthétiques
```
node test.cjs
node semantic-test.cjs
node build-demo.cjs ../flowrenderer-demo-v0.5.1.html
python browser-semantic-test.py
python browser-test.py
```
Les tests Python utilisent Playwright et Chromium (`/usr/bin/chromium`, modifier si nécessaire). Ils vérifient la projection et le navigateur, pas Nextflow natif.

## Validation sur les vraies traces Zero Emit (à faire)
1. Copier `export-zeroemit-traces.mjs` à la racine d'un clone de `chrstphdm/zeroemit`.
2. Dans cet environnement, avec ses dépendances et la version Node/pnpm du dépôt :
```
pnpm install --frozen-lockfile
pnpm --filter @zeroemit/sim build
node export-zeroemit-traces.mjs flow-traces 20
```
L'exporteur appelle le vrai `run()` du simulateur TypeScript, parcourt les cas de `conformance/runs.json`, compare les sorties à la version épinglée et écrit un fichier JSON par cas/graine ainsi qu'un `_report.json`. Il n'exécute pas Nextflow natif. Le build du simulateur peut nécessiter le build des dépendances workspace selon l'état du clone ; dans ce cas exécuter `pnpm build`.
3. Dans le dossier du présent laboratoire : `node test-imported.cjs /chemin/zeroemit/flow-traces`. Comparaison à un registre indépendant des liens FIFO, fermetures, valeurs, groupes, lignes `view` et références. Tous les préfixes des traces <= 2 000 événements sont vérifiés ; échantillonnage au-delà. Les échecs sont signalés.
4. Importer quelques JSON avec le bouton Importer une trace ; examiner à l'écran des graines différentes et tous les cas de bord. Le résultat de cette revue reste à établir. Pour régénérer les références natives, utiliser le protocole de conformité du dépôt avec Nextflow épinglé, pas les fixtures du laboratoire.

## Limites / critères bloquants
- Pas de Nextflow natif ni d'exécution de Zero Emit dans l'environnement de création (réseau bloqué, dépendances indisponibles). Exporteur vérifié syntaxiquement, non testé sur le clone réel.
- Modèle des états locaux déduit de `deliver`, `emit.parents`, `discard`, `close`; il ne contient pas tous les événements de consommation (p.ex. `collect` recevant une collection vide mais n'émettant rien). Les entrées conservées peuvent être ambiguës sans événement explicite de libération. Ne pas généraliser à des opérateurs inconnus, aux options ou aux channels de valeur. Ces cas doivent être résolus avec le simulateur avant intégration.
- Pas de tâches parallèles, durées réelles, groupes de sous-workflows ou distinction garantie list/tuple sans annotations. Pas de validation exhaustive de l'ordre natif. `mix` est illustré, mais plusieurs ordonnancements réels ne sont pas encore validés.
- Rendu SVG reconstruit par étape ; Svelte Flow/ELK.js non migrés. Les tests de performance massifs et la revue pédagogique avec des élèves restent à faire.

## Sources de référence
- https://github.com/chrstphdm/zeroemit/blob/main/conformance/runs.json
- https://github.com/chrstphdm/zeroemit/blob/main/packages/sim/src/runtime/operators.ts
- https://github.com/chrstphdm/zeroemit/blob/main/packages/sim/src/runtime/dataflow.ts
- https://github.com/chrstphdm/zeroemit/blob/main/packages/sim/src/trace.ts
- https://github.com/chrstphdm/zeroemit/blob/main/packages/sim/src/run.ts
- https://docs.seqera.io/nextflow/reference/operator
