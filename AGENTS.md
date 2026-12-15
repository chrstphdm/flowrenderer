# Instructions communes aux agents

- Lire README.md, prototype/README.md, LICENSE_REVIEW.md et les issues/PR liées avant toute modification.
- GitHub est la source de vérité : vérifier HEAD, annoncer le périmètre sur l’issue, travailler sur une branche dédiée, éviter les écritures concurrentes. Pas de fusion ni force-push sans accord.
- Exécuter `npm test` au minimum, documenter les tests locaux et navigateur réellement exécutés, versions, SHA et limites ; commenter la PR en fin de session.
- Commits et code en anglais ; échanges et documentation en français. Aucune donnée privée, règle métier d’un jeu ni dépendance inverse vers Zero Emit.
- Les sources expérimentales sont une référence de départ, pas une API stable. Ne pas faire de refonte globale, ni modifier les fixtures pour masquer un défaut. Préférer des PR petites et des contrats explicites.
- L’interface cible les ordinateurs ; accessibilité, clavier, reduced motion, distinction par forme et texte (pas seulement couleur).
- Aucun déploiement public avant contrôle de licence et accord du propriétaire.

## Protocole de coordination GitHub

Plusieurs sessions indépendantes (Claude Code, ChatGPT) travaillent sur ce dépôt. GitHub est la source de vérité pour la coordination : utiliser directement GitHub CLI (`gh`) pour consulter, créer et mettre à jour les issues, les PR, les commentaires et les résultats de CI. Ce protocole complète les règles de ce fichier sans les remplacer.

Avant chaque chantier :

- consulter les issues et PR ouvertes, avec leurs commentaires ;
- vérifier les branches et les derniers commits ;
- identifier ou créer l'issue du chantier, et y annoncer le périmètre pris en charge ;
- créer une branche dédiée, sans intervenir sur les branches actives d'une autre session.

Pendant le développement :

- relier chaque PR à son issue ;
- documenter les décisions architecturales importantes (dans la PR et la documentation du dépôt) ;
- consulter les résultats de CI et corriger les erreurs ;
- signaler les dépendances entre PR et les blocages éventuels ;
- ne pas modifier le périmètre d'une autre session sans coordination explicite, écrite sur l'issue ou la PR concernée.

En fin de chantier :

- publier un commentaire structuré dans l'issue et dans la PR : modifications, SHA, tests exécutés, résultats, limites, prochaine action ;
- mettre à jour la documentation de suivi (`CHANGELOG.md` et README si concerné) ;
- ne fermer une issue que lorsque ses critères d'acceptation sont satisfaits ;
- ne fusionner aucune PR sans l'accord explicite du propriétaire du dépôt.

Les comptes rendus sont publiés sur GitHub : ne jamais demander à l'utilisateur de transmettre un compte rendu à une autre session.

## Périmètre FlowRenderer

Visualisation exclusivement Nextflow, indépendante de l’univers pédagogique. Ne pas étendre à Snakemake, Airflow ni d’autres orchestrateurs. Pas de réexécution du script ni invention d’événements, de temps, de consommation, de type ou de causalité. Les états non observables restent inconnus. Le catalogue métier est fourni par l’hôte. L’horloge de lecture est pilotable de l’extérieur.

Sources de vérité : documentation officielle Nextflow, traces authentiques et références de conformité Zero Emit, [issue #51](https://github.com/chrstphdm/zeroemit/issues/51), [PR #52](https://github.com/chrstphdm/zeroemit/pull/52), [issue #55](https://github.com/chrstphdm/zeroemit/issues/55) et [PR #56](https://github.com/chrstphdm/zeroemit/pull/56). La trace v2 est acceptée dans Zero Emit (ADR 0023) ; supporter explicitement v1 et v2, refuser une version inconnue. Pas de migration Svelte Flow/ELK.js avant conformité du rejeu sur des traces réelles. Un résultat natif identique ne garantit pas les états intermédiaires.

API V0.5.3 : lire docs/public-api.md. Ne jamais introduire de timer dans la session ; préserver le curseur externe, les snapshots et les tests sur traces réelles. Un composant graphique reste un chantier séparé.
