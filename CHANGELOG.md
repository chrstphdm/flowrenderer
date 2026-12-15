# Changelog

## Qualification bêta du 15 décembre 2026 (#29)

La vue et l’inspecteur acceptent `lang="fr"` ou `lang="en"`. Cadrage sur les dimensions ELK à l’ouverture et au redimensionnement, seuils de zoom ajustés, branches séparées et copies numérotées. Les éléments sans paire dépendent du motif enregistré. La fermeture non observée reste indéterminée. Le consommateur masque la sélection au changement de préfixe et produit les textes de licence du bundle. API et version privée inchangées.

## Stabilisation RC (0.6.4-alpha.0)

Noms de canaux enregistrés, aperçu explicite du premier élément scalaire des tableaux, historique des rejets et valeur du rejet courant, réduction des compteurs en vue d'ensemble. Verrouillage du consommateur par #23 ; version de paquet inchangée avant consolidation.

## 0.6.4-alpha.0 — inspecteur

Inspection paginée du préfixe, valeurs imbriquées, filiation, rejets et historique observé. Composant Svelte indépendant et sélection hôte. Correction du conteneur de détails HTML du consommateur ; validation Chromium synthétique 5/5 sur b74a6d9. Ajout d'une CI indépendante sur les traces réelles du simulateur Zero Emit (voir docs/real-trace-browser.md).

## 0.6.3-alpha.0 — zoom sémantique

Trois représentations pilotées par le zoom réel avec hystérésis, groupes exacts par type observable, contrôle hôte et alternative HTML indépendante. Aucun changement de trace, de placement ou de rejeu.

## 0.6.2-alpha.0 — transitions observées

Animations d'émission/réception, pulse opérateur, bande de filiation et rejet, activation hôte et reduced motion. Aucune nouvelle sémantique ni horloge.

## 0.6.1-alpha.0 — occurrences visibles

Jetons typés dans les channels et files d'attente, aperçu borné à trois, surplus exact, sélection d'occurrence, aucun changement de projection. Pas encore d'animation.

## 0.6.0-alpha.0 — vue Svelte Flow

Vue contrôlée par snapshot, placement ELK, pictogrammes et compteurs de rejeu, navigation textuelle, consommateur Vite. Pas encore d'animation de jetons ni de parité SVG.

## 0.5.3-alpha.0 — API de rejeu

Session headless pilotée par le consommateur, snapshots indépendants, déclarations TypeScript, contrôle de structure et référence, démonstrateur utilisant la même session, test de tarball ESM/CJS. Aucun nouveau backend visuel ni publication.

## 0.5.2 — contrats v1/v2

Validation explicite des versions et des plages stdout, println sans jeton, sorties view multilignes, projection par préfixe et scénario synthétique v2. Le modèle graphique SVG reste inchangé. Validation navigateur à réaliser.

## 0.5.1 — import expérimental

Sources conservées dans `prototype/`. Aucun statut de version stable ni validation supplémentaire de Nextflow/PixiJS revendiqué.
