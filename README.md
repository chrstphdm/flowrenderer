# FlowRenderer

Version expérimentale : **0.5.2** (contrats de trace v1/v2). Les sources historiques intactes sont dans [`prototype/`](prototype/README.md).

Visualisation de workflows **Nextflow** : opérateurs, channels, filiation, rejets et rejeu. Aucun moteur d’exécution, aucune règle de jeu.

La première priorité est la validation sur les traces authentiques de Zero Emit, pas la migration graphique. Voir [contrats v1/v2](docs/trace-contract.md). Les validations sur les traces authentiques et le navigateur restent distinctes.

## Commandes

```bash
npm test
mkdir -p site
npm run demo:build
```

Ouvrir `site/index.html` sur ordinateur. CI de tests Node ajoutée ; le workflow Pages est manuel et nécessite une configuration Pages (source GitHub Actions) et la validation de la publication.

Lire [AGENTS.md](AGENTS.md) et [LICENSE_REVIEW.md](LICENSE_REVIEW.md). Le package reste privé et non publié sur npm.
