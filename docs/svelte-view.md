# V0.6 alpha — vue Svelte Flow

La projection publique V0.5.3 reste inchangée. Le sous-chemin expérimental `flowrenderer/svelte` fournit un composant Svelte 5. Le graphe (référence stable pour une exécution) et le snapshot de rejeu sont fournis par l'hôte. ELK calcule les positions à chaque nouveau graphe ; Svelte Flow dessine les liens smoothstep. Les ports sont distincts et les IDs originaux préservés. Aucun timer, exécution Nextflow, création de lien ou édition de script dans le composant.

```svelte
<script lang="ts">
 import FlowGraph from "flowrenderer/svelte";
 import { createReplay, type TraceBundle } from "flowrenderer";
 let { bundle }: {bundle:TraceBundle} = $props();
 // Exemple : bundle stable pour cette instance.
 const replay=createReplay(bundle);
 let snapshot=$state.raw(replay.getSnapshot());
 function seek(cursor:number){snapshot=replay.seek(cursor);}
</script>
<div style="height:440px">
 <FlowGraph graph={bundle.trace.graph} {snapshot} onNodeSelect={id=>console.log(id)}/>
</div>
<button onclick={()=>seek(0)}>Reset</button>
```

Le composant expose des compteurs de réception, émission, rejet, attente, sorties sans abonné et fermeture de channel ; les nombres sont des occurrences observées dans la projection, pas des tâches ni des temps. Les pictogrammes proviennent du catalogue original (HTML SVG généré à partir de constantes fiables). Les données de trace sont du texte échappé par Svelte. La vue détaillée HTML permet d'inspecter et sélectionner des opérateurs et channels sans canvas. Le composant reste en lecture seule. La console appartient à l'hôte et utilise exactement le même snapshot.

Premier incrément, **pas encore de parité complète avec la démo SVG** : pas d'animation individuelle des jetons, pas de zoom sémantique dédié ni d'inspecteur de filiation intégré. Les liens ne suivent pas encore les points de contrôle ELK ; seule la disposition des nœuds est issue d'ELK. Le moteur ELK s'exécute sans worker dédié pour l'instant. Ne pas annoncer de performance sur de grands graphes. Le prototype historique est conservé.

## Consommateur indépendant

```bash
npm install
npm test
npm run check:visual
npm run test:layout
npm run test:visual
npm --prefix examples/svelte-consumer run dev
npm --prefix examples/svelte-consumer exec -- playwright install chromium
npm run test:browser
```

Le consommateur installe le tarball, compile les composants, et propose un exemple synthétique et l'import JSON d'une trace. La CI navigateur utilise Chromium automatisé, pas le navigateur cible sur le Mac. Les versions transitives doivent être verrouillées, et les notices de tiers (Svelte Flow MIT, ELK EPL-2.0 ou GPL-3.0-or-later : utiliser l'option EPL-2.0) doivent être revues avant distribution d'un bundle public. Aucune publication Pages/npm autorisée par cet incrément. Ne pas fusionner avant #7 puis #9 et accord du propriétaire.
