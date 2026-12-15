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
<div style="display:grid;grid-template-rows:440px auto">
 <FlowGraph graph={bundle.trace.graph} {snapshot} onNodeSelect={id=>console.log(id)}/>
</div>
<button onclick={()=>seek(0)}>Reset</button>
```

Le conteneur de l’exemple réserve une hauteur au graphe et une seconde ligne automatique à l’alternative HTML. Ne pas contraindre l’ensemble à une hauteur fixe : en dépliant les détails, ceux-ci doivent repousser les contrôles et l’inspecteur suivants, pas les recouvrir.

Le graphe et l’inspecteur acceptent la prop réactive `lang` (anglais `en` par défaut, français `fr`). Les identifiants, valeurs et motifs enregistrés restent inchangés. Le cadrage utilise les dimensions ELK au montage et quand le conteneur change de taille. Le curseur ne déclenche aucun recadrage. La fermeture est indéterminée avant `close`. Seul le motif `join-unmatched` alimente « sans paire ».

Le composant expose des compteurs de réception, émission, rejet, attente, sorties sans abonné et fermeture de channel ; les nombres sont des occurrences observées dans la projection, pas des tâches ni des temps. Les pictogrammes proviennent du catalogue original (HTML SVG généré à partir de constantes fiables). Les données de trace sont du texte échappé par Svelte. La vue détaillée HTML permet d'inspecter et sélectionner des opérateurs et channels sans canvas. Le composant reste en lecture seule. La console appartient à l'hôte et utilise exactement le même snapshot.

Premier incrément, **pas encore de parité complète avec la démo SVG** : pas d'animation individuelle des jetons, pas de zoom sémantique dédié ni d'inspecteur de filiation intégré. Les liens ne suivent pas encore les points de contrôle ELK ; seule la disposition des nœuds est issue d'ELK. Le moteur ELK s'exécute sans worker dédié pour l'instant. Ne pas annoncer de performance sur de grands graphes. Le prototype historique est conservé.

## Consommateur indépendant

```bash
npm ci
npm test
npm run check:visual
npm run test:layout
npm run test:visual
npm --prefix examples/svelte-consumer run dev
npm --prefix examples/svelte-consumer exec -- playwright install chromium
npm run test:browser
```

Le consommateur installe le tarball, compile les composants, et propose un exemple synthétique et l'import JSON d'une trace. La CI navigateur utilise Chromium automatisé, pas le navigateur cible sur le Mac. Les versions transitives doivent être verrouillées, et les notices de tiers (Svelte Flow MIT, ELK EPL-2.0 ou GPL-3.0-or-later : utiliser l'option EPL-2.0) doivent être revues avant distribution d'un bundle public. Aucune publication Pages/npm autorisée par cet incrément. Ne pas fusionner avant #7 puis #9 et accord du propriétaire.

## V0.6.1 — occurrences visibles

Les channels affichent jusqu'à trois occurrences en attente, et les opérateurs jusqu'à trois entrées retenues ; le compteur et le surplus restent exacts. La clé est celle de l'occurrence enregistrée (`item:edge` dans les traces actuelles), pas le texte de la valeur. Un fork peut donc montrer le même item sur deux channels. Les fichiers, maps, tableaux, chaînes, nombres, booléens et null sont distingués par texte, forme et couleur. Le format ne permet pas de déduire tuple vs liste : tableau uniquement. Les données affichées sont échappées par Svelte, le texte exact est accessible dans le libellé et via `onTokenSelect(token)` (facultatif), y compris dans l'alternative HTML. Aucun événement n'est ajouté au rejeu ; aucune animation de déplacement dans cette version. Les aperçus sont bornés et le placement garde une marge supplémentaire, mais le chevauchement des labels sur les graphes denses reste à étudier avec le zoom sémantique. Les occurrences terminales et les rejets restent des compteurs, l'inspecteur complet viendra séparément.

## V0.6.2 — animation des événements observés

L'hôte peut fournir `animateStep={true}` lors d'un pas de lecture avant, et `motionDurationMs={320}` (0 désactive, maximum 1000 ms). Par défaut aucune animation. Le composant vérifie aussi que le graphe est identique et que le curseur affiché avance exactement d'un événement ; l'hôte doit transmettre false pour le scrub, même adjacent. Les préférences reduced motion sont observées dynamiquement. Aucun timer de rejeu interne. Les états et la console sont mis à jour immédiatement, sans attendre la fin d'un effet.

Les émissions observées animent un fantôme du port source vers le milieu du chemin Svelte Flow, les réceptions du milieu vers le port cible uniquement si l'occurrence existait avant et est projetée à l'entrée après. Maximum 12 fantômes par événement ; les compteurs ne sont pas bornés. Les fantômes s'effacent et ne sont ni des jetons sélectionnables ni de nouveaux événements. Un effet visuel local signale l'opérateur (rejet compris). La bande de transition montre les parents enregistrés, les valeurs émises et les motifs de rejet, avec distinction entre parent historique, occurrence encore en attente et occurrence qui n'est plus en attente dans la projection. Elle ne prétend pas démontrer une consommation native. Le graphe peut être vide, notamment pour println. Aucun mouvement n'est inventé pour println, close ou error. Pas encore d'animation de convergence individuelle des parents ni de zoom sémantique. Les durées sont pédagogiques, pas des temps Nextflow.

## V0.6.3 — zoom sémantique

`detailMode` vaut `auto` par défaut, ou `overview`, `grouped`, `detail` sur décision de l'hôte. En mode automatique, une observation du viewport Svelte Flow déclenche la représentation sans recalcul ELK. Hystérésis : aperçu → groupes à 65 %, groupes → aperçu sous 55 %, groupes → occurrences à 90 %, occurrences → groupes sous 80 %. Les sauts directs restent possibles. Le placement, les ports, la topologie, le curseur et les compteurs restent identiques. Les groupes intermédiaires comptent toutes les occurrences en attente par type observable (y compris les copies sur chaque channel après un fork). Ils ne regroupent ni par valeur ni par causalité : un tableau n'est pas un tuple déduit. Les trois types les plus nombreux sont visibles, avec un surplus exact en nombre d'occurrences et de types ; les égalités sont départagées par identifiant de type. L'aperçu détaillé reste limité aux trois premières occurrences par file ; le texte accessible conserve ces aperçus et les huit groupes possibles indépendamment du zoom. Les fantômes de déplacement sont masqués dans les deux vues grossières sans relancer le rejeu ; la bande de transition reste visible. Aucun nœud ou lien n'est supprimé, aucun regroupement topologique ni culling n'est annoncé. La sélection exhaustive des occurrences, le parcours de filiation et le traitement des chevauchements sur les grands graphes restent à faire.

## V0.6.4 — inspecteur autonome

`import FlowInspector from "flowrenderer/inspector"`. Props : `session`, `cursor` (celui du snapshot affiché), `query` (sélection contrôlée par l'hôte), `onSelect` (y compris null). La session n'est jamais déplacée par l'inspecteur ; si son curseur diffère du curseur affiché, l'inspection est indisponible. Le consommateur branche onNodeSelect/onEdgeSelect/onTokenSelect vers operator/channel/history. La pagination (20 lignes) accède à toutes les occurrences présentes, sans se limiter aux aperçus du graphe. Les collections imbriquées sont dépliables et paginées par 20 éléments ; clés de map typées, chemin de fichier exact, aucune inférence tuple/liste. L'historique regroupe les événements observés portant l'identifiant d'item, toutes branches confondues ; il ne constitue pas un trajet causal unique d'une copie. Les ancêtres sont uniques et parcourus en largeur ; les rejets restent des événements distincts. Un retour avant l'émission n'affiche plus ni valeur, ni filiation, ni historique de cet item. Pas de surlignage du chemin sur le graphe dans cette version. L'inspecteur n'accède pas au code source ni aux données futures ; le host doit fournir la bonne session et réinitialiser sa sélection lors d'un changement de trace.

## Stabilisation RC de la lisibilité

Le nom de canal affiché sur son arête provient exclusivement du champ `name` de la trace ; sans nom, afficher son ID. Un tableau dont le premier élément est scalaire affiche sa position observée `[0]`, sa valeur et le nombre d'éléments. Il ne s'agit pas d'une inférence de tuple ou de clé de jointure. L'historique de rejet est distinct d'un canal et compte seulement les rejets observés au curseur ; la valeur rejetée est affichée uniquement lorsque l'événement courant est un rejet. La vue d'ensemble réduit les compteurs sans perte d'information dans les détails accessibles. Le badge de zoom est sorti de la surface du graphe.

La convergence animée des parents reste hors périmètre. Aucun changement de trace, de logique de rejeu ou d'exécution.

### Séparation des branches de fork

Les canaux partageant le même port de sortie enregistré sont routés par des courbes distinctes, ordonnées par position du port d'arrivée puis ID. Le badge est placé sur sa propre courbe à 53 % du paramètre de Bézier, après divergence. Le port logique reste partagé, aucune duplication d'événement, ni nouvelle causalité. Les sorties distinctes d’un nœud sont également séparées. Seuls les abonnés d’un même port portent un indice de copie. Les arêtes isolées gardent leur routage historique. La séparation générale des badges sur des graphes denses n'est pas garantie ; le cas fork de la trace native est vérifié sous Chromium.
