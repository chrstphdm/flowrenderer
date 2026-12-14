# Revue visuelle : FlowRenderer 0.6.4 face au prototype SVG (2026-12-14)

- **Comparé** : `0.6.4-alpha.0` (#21, `1cda3f9`, consommateur Svelte de `examples/svelte-consumer`, mode de détail « Auto ») et le prototype SVG de la même branche (`prototype/build-demo.cjs`), qui garde le rendu historique et lit les traces v2.
- **Traces** : vraies traces du simulateur Zero Emit (main `292aa49`, graine 0), exportées par `prototype/export-zeroemit-traces.mjs`. Les 33 traces sont conformes aux sorties natives enregistrées.
- **Navigateur** : Chrome 158 sur Mac, 1440×1000, DPR 2. Aucune erreur console dans les six chargements.

Revue d'apparence et de lisibilité pédagogique. La justesse sémantique est couverte par les tests de #21.

## Constats

| Cas | Prototype SVG | 0.6.4 | Écart |
|---|---|---|---|
| **fork** (`fork-*-15`, `fork-*-37`) | Deux courbes distinctes partent du port de `of`, chacune nommée `numbers` : la filiation se lit d'un coup d'œil. | Routage orthogonal : les deux arêtes partagent leur premier segment ; la branche du bas part **sous le badge de la branche du haut**. À l'étape 15, elle semble naître d'un channel « Closed · 0 » alors qu'elle est ouverte avec 2 éléments. | **Filiation ambiguë** (anomalie 1). |
| **join** (`join-basic-*-18`) | Convergence claire, entrées nommées `left`/`right` ; les tuples montrent leur **clé** (`C09 ·2`, `B01 ·2`, `A01 ·3`), l'élément sans partenaire attend au-dessus de `join`. | Convergence lisible (deux ports) ; les tuples deviennent `[ ] 2 items` / `3 items` : **la clé disparaît**, alors que c'est elle qui explique `join`. L'attente se réduit à « Waiting 1 ». | **Perte d'information pédagogique** (anomalie 2). |
| **filter** (`filter-truth-*-20`) | Les éléments écartés ont une **destination visible** (pile « × 2 ÉCARTÉS », historique, pas un channel) ; l'élément évalué est marqué `× null`. | Un compteur rouge `REJ 2` ; les écartés disparaissent. L'élément en cours s'affiche en « null » dans la carte. Gain : pictogrammes de type (`#`, `Aa`, `[ ]`, `MAP`) qui ne reposent pas sur la seule couleur. | **Rejet moins visible** (anomalie 3). |
| Ensemble | Nœuds compacts à pictogramme pixel art, noms de channels sur les arêtes, compte « n émis », jetons de valeur sur les arêtes. | Cartes larges, avec six compteurs chacune (IN/OUT/REJ/Waiting/Unsub.) et le numéro de ligne ; pictogrammes réduits ; pas de nom de channel, badges « Open/Closed · n ». Le badge « Occurrences · 108 % » chevauche le coin de la carte en haut à droite. | Plus informatif, moins expressif (anomalies 4 et 5). |

## Anomalies proposées, sans nouvelle fonctionnalité technique

1. **Fork** : faire partir chaque arête du port avec son propre tracé, ou placer le badge après la séparation des branches, pour que chaque branche se rattache à son producteur.
2. **Join** : afficher la clé des tuples dans les jetons (comme le prototype : `A01 ·3`), au moins en mode détaillé.
3. **Filter** : rendre visible la destination des éléments écartés (pile ou marque « écarté » près du nœud), pas seulement le compteur `REJ`.
4. **Noms de channels** : reprendre le nom de variable (`numbers`, `left`, `right`) sur les arêtes ; il relie le graphe au code.
5. **Densité des cartes** : en vue d'ensemble, ne garder que les compteurs utiles à l'étape et rendre au pictogramme sa place, comme dans le prototype ; corriger le chevauchement du badge de zoom.

Conservé et réussi en 0.6.4 : convergence de `join` sur des ports distincts, arêtes fermées en pointillé, étape courante encadrée, légende de l'étape sous le graphe, pictogrammes de type des valeurs.

## Méthode

Consommateur construit depuis le tarball (`npm pack`), prototype construit par `build-demo.cjs` ; les deux reçoivent la même trace par leur bouton d'import, puis le curseur est placé aux positions 0, 40 %, 70 % et 100 %. Captures du graphe à chaque position (8 retenues ici).
