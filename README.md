# FlowRenderer

Version de référence expérimentale : **0.5.1**. Les sources historiques intactes sont dans [`prototype/`](prototype/README.md).

Visualisation de workflows **Nextflow** : opérateurs, channels, filiation, rejets et rejeu. Aucun moteur d’exécution, aucune règle de jeu.

La première priorité est la validation sur les traces authentiques de Zero Emit, pas la migration graphique. Le contrat de trace v2 proposé dans Zero Emit #56 devra faire l’objet d’un adaptateur et de tests avant intégration.

## Commandes

```bash
npm test
mkdir -p site
npm run demo:build
```

Ouvrir `site/index.html` sur ordinateur. CI de tests Node ajoutée ; le workflow Pages est manuel et nécessite une configuration Pages (source GitHub Actions) et la validation de la publication.

Lire [AGENTS.md](AGENTS.md) et [LICENSE_REVIEW.md](LICENSE_REVIEW.md). Le package reste privé et non publié sur npm.
