# Contrats de trace v1/v2 — V0.5.2

FlowRenderer ne lance pas Nextflow. Il visualise les événements enregistrés par le producteur. Source : Zero Emit ADR 0023 et packages/sim/src/trace.ts au SHA 549ee859.

- Sans schemaVersion, ou version 1 explicite : legacy. Seules les sorties view fournies sont rejouables. Les println et les intervalles non observés ne sont jamais inventés.
- Version 2 : view et println portent stdout (index zéro-based) et count (nombre de lignes). Les plages commencent à 0, se suivent sans trou ni recouvrement, count est un entier positif ; view.index suit son propre ordre. Une version inconnue, un événement incompatible ou un bundle contradictoire est refusé.
- Le curseur est le nombre d'événements observés, de 0 à events.length. Zero Emit utilise actuellement un index d'événement de -1 à length-1 : l'adaptateur doit faire cursor = index + 1.
- consoleProjection(frame,bundle) donne rows (une entrée par événement de sortie, texte exact éventuellement multiligne), recordedLines (v2 uniquement), pending et partial. Sans texte fourni, null ; une ligne vide reste une ligne vide. Une trace tronquée n'affiche jamais la suite non observée, même si le bundle contient tout stdout. Les sorties v1 sont toujours signalées partielles.
- validateBundle valide les métadonnées et les tableaux facultatifs stdout/viewLines. Si les deux existent, le texte des view doit coïncider exactement. Une trace v2 complète doit couvrir les sorties fournies. Le graphe peut être vide (println seul). Aucun jeton, temps réel ou nœud d'opérateur n'est inventé pour println.

Le test de contrat inter-dépôts compile le simulateur aux SHA v1/v2 épinglés, exporte 20 graines par cas, vérifie les sorties contre les relevés natifs existants et les préfixes du graphe/console. Il ne relance pas Nextflow natif : la session Claude l'a validé dans #3. Les états intermédiaires ne sont pas prouvés équivalents au runtime natif. Le rendu SVG et le modèle de rétention historique restent inchangés. La convention d'affichage des identifiants de parcelles est isolée dans demo-theme.js, appliquée uniquement aux exemples embarqués. Les traces importées utilisent une présentation générique. Il ne s'agit pas encore d'une API publique stable.

Pas de migration Svelte Flow/ELK ni de déploiement automatique. Le démonstrateur reste une maquette, avec un scénario v2 synthétique explicitement identifié.

V0.5.3 : la projection est également disponible via [createReplay](public-api.md) ; l'horloge appartient au consommateur.
