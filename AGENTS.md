# Instructions communes aux agents

- Lire README.md, prototype/README.md, LICENSE_REVIEW.md et les issues/PR liées avant toute modification.
- GitHub est la source de vérité : vérifier HEAD, annoncer le périmètre sur l’issue, travailler sur une branche dédiée, éviter les écritures concurrentes. Pas de fusion ni force-push sans accord.
- Exécuter `npm test` au minimum, documenter les tests locaux et navigateur réellement exécutés, versions, SHA et limites ; commenter la PR en fin de session.
- Commits et code en anglais ; échanges et documentation en français. Aucune donnée privée, règle métier d’un jeu ni dépendance inverse vers Zero Emit.
- Les sources expérimentales sont une référence de départ, pas une API stable. Ne pas faire de refonte globale, ni modifier les fixtures pour masquer un défaut. Préférer des PR petites et des contrats explicites.
- L’interface cible les ordinateurs ; accessibilité, clavier, reduced motion, distinction par forme et texte (pas seulement couleur).
- Aucun déploiement public avant contrôle de licence et accord du propriétaire.

## Périmètre FlowRenderer

Visualisation exclusivement Nextflow, indépendante de l’univers pédagogique. Ne pas étendre à Snakemake, Airflow ni d’autres orchestrateurs. Pas de réexécution du script ni invention d’événements, de temps, de consommation, de type ou de causalité. Les états non observables restent inconnus. Le catalogue métier est fourni par l’hôte. L’horloge de lecture est pilotable de l’extérieur.

Sources de vérité : documentation officielle Nextflow, traces authentiques et références de conformité Zero Emit, [issue #51](https://github.com/chrstphdm/zeroemit/issues/51), [PR #52](https://github.com/chrstphdm/zeroemit/pull/52), [issue #55](https://github.com/chrstphdm/zeroemit/issues/55) et [PR #56](https://github.com/chrstphdm/zeroemit/pull/56). La trace v2 est une proposition à valider ; supporter explicitement v1 et v2, refuser une version inconnue. Pas de migration Svelte Flow/ELK.js avant conformité du rejeu sur des traces réelles. Un résultat natif identique ne garantit pas les états intermédiaires.
