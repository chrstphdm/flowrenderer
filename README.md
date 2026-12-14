# FlowRenderer

Version expérimentale : **0.6.4-alpha.0** (API headless et contrats v1/v2). Les sources historiques intactes sont dans [`prototype/`](prototype/README.md).

Visualisation de workflows **Nextflow** : opérateurs, channels, filiation, rejets et rejeu. Aucun moteur d’exécution, aucune règle de jeu.

La première priorité est la validation sur les traces authentiques de Zero Emit, pas la migration graphique. Voir [contrats v1/v2](docs/trace-contract.md). Les validations sur les traces authentiques et le navigateur restent distinctes.

## Commandes

```bash
npm install
npm test
npm run test:consumer
mkdir -p site
npm run demo:build
```

Ouvrir `site/index.html` sur ordinateur. CI de tests Node ajoutée ; le workflow Pages est manuel et nécessite une configuration Pages (source GitHub Actions) et la validation de la publication.

Lire [AGENTS.md](AGENTS.md) et [LICENSE_REVIEW.md](LICENSE_REVIEW.md). Le package reste privé et non publié sur npm.

La CI Trace contract vérifie les deux versions sur des traces du simulateur Zero Emit épinglé (660 par contrat), sans exécuter Nextflow natif. Le site de démonstration conserve les exemples environnementaux, mais leur mise en forme est une politique d'exemple distincte du rendu.

Voir [API publique headless](docs/public-api.md). Le démonstrateur pilote la session par son curseur ; le sous-chemin Svelte fournit une vue expérimentale.

Vue Svelte 5 expérimentale avec placement ELK : [documentation](docs/svelte-view.md). Le prototype SVG reste disponible ; la parité visuelle n'est pas encore complète.

Inspecteur Svelte indépendant : `flowrenderer/inspector`, détails paginés et filiation observée.

Validation navigateur sur traces réelles : [protocole et limites](docs/real-trace-browser.md). Elle complète les tests synthétiques et la matrice historique v1/v2 ; elle ne remplace pas une revue graphique sur Chrome cible.
