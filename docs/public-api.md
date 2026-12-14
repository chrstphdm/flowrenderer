# API publique de rejeu — V0.5.3 alpha

La bibliothèque headless n'instancie ni DOM, ni worker, ni timer. Elle reçoit une trace Nextflow v1/v2 enregistrée, avec ses sorties éventuelles. Le consommateur choisit le rythme et la position. La console et le graphe doivent utiliser le même snapshot.

```ts
import { createReplay } from "flowrenderer";

const replay = createReplay({ trace, stdout, viewLines });
const layout = replay.getLayout();

// Zero Emit utilise un index -1 avant le premier événement.
function onHostPosition(index: number) {
  const snapshot = replay.seek(index + 1);
  // Transmettre snapshot.frame au graphe, snapshot.console à la console,
  // snapshot.transition au composant d'inspection.
  return snapshot;
}
```

- createReplay accepte un bundle inconnu (ex. désérialisation JSON), vérifie version, structure, types des données et références de base, puis possède une copie des données. Pas de validation exhaustive de la sémantique de Nextflow ; pas d'inférence de types tuple, ni de réexécution. Les extensions inconnues ne deviennent pas des événements.
- seek exige un entier dans 0..eventCount. 0 signifie aucun événement observé, eventCount signifie tous les événements disponibles, sans préjuger du succès. previousFrame correspond toujours au préfixe précédent, même après un saut arrière. Un même curseur ne recompile pas le préfixe ; les résultats publics sont néanmoins copiés.
- getInfo, getCursor, getLayout, getSnapshot, getPositions, getQueues, getDependencies, getLineage, getEdgeStats sont des lectures ; Map/Set et tableaux renvoyés sont détachés de l'état interne, typés readonly, pas nécessairement gelés à l'exécution. Aucun callback métier n'est exécuté.
- Le layout est le layout SVG historique, pas ELK. Le moteur de projection reconstitue encore le préfixe complet à chaque nouveau curseur (hors cache du préfixe précédent). Les gros historiques nécessitent un benchmark et une stratégie de checkpoint ultérieure. Aucun gain de performance promis.
- Le démonstrateur SVG utilise la même session ; son toolbar conserve le timer pédagogique et transmet les positions. Ce package ne fournit pas encore un composant SVG/Svelte montable : les sources du démonstrateur ne constituent pas une API d'interface.
- L'API est compilée en CommonJS avec déclarations TypeScript. Le test consommateur installe l'archive npm réelle, compile et exécute des consommateurs ESM et CJS. Le paquet reste privé et non publié. Générer et committer un lockfile avant publication.
- La CI inter-dépôts vérifie aussi la projection publique sur les vrais simulateurs v1/v2 (660 traces chacun) à chaque préfixe testé. Aucun lancement de Nextflow natif supplémentaire. Voir docs/trace-contract.md.

## Suite

Valider en Chrome le démonstrateur et l'import v2 ; mesurer les grandes traces avant de changer l'algorithme. Ensuite introduire un composant visuel contrôlé par le snapshot (Svelte Flow/ELK à évaluer), puis adapter Zero Emit. Le contrôleur de rejeu reste dans l'application. Pas de fusion ni publication sans accord.
