# Atelier Paysage

Application web de conception d'aménagements de jardin pour paysagistes : plan 2D, vue 3D synchronisée, base végétale, contrôles de cohérence, métré, devis et documents PDF.

## Lancer

```bash
npm install
npm run dev
```

| Commande | Résultat |
| --- | --- |
| `npm test` | Tests automatiques (Vitest) |
| `npm run build` | Application installable (PWA) dans `dist/`, à déposer sur un hébergement de fichiers statiques |
| `npm run build:fichier` | Toute l'application dans un seul fichier `dist-single/index.html`, à ouvrir sans serveur (sans installation ni mise à jour automatique) |

Les chemins sont relatifs : `dist/` fonctionne à la racine d'un domaine comme dans un sous-dossier. L'installation et le mode hors connexion exigent une adresse en HTTPS (ou `localhost`).

## Publier une nouvelle version

1. Augmenter `version` dans `package.json` (1.1.1 pour une correction, 1.2.0 pour une nouveauté) et compléter `CHANGELOG.md`.
2. Construire avec `npm run build` et déposer le contenu de `dist/`.
3. Les applications installées détectent la nouvelle version à leur ouverture, ou dans l'heure si elles restent ouvertes, et proposent de mettre à jour.

Toute modification du modèle de données (`src/modele/types.ts`) doit s'accompagner d'une hausse de `VERSION_DONNEES` et d'une étape de migration dans `src/modele/migrations.ts`, testée dans `migrations.test.ts`.

## Organisation du code

| Dossier | Rôle |
| --- | --- |
| `src/modele/` | Types du modèle unique (`types.ts`), magasin Zustand avec annuler/rétablir (`magasin.ts`), enregistrement IndexedDB (`stockage.ts`), migrations des données et fichiers (`migrations.ts`) |
| `src/donnees/` | Catalogue d'ouvrages et matériaux, base végétale en CSV, prix unitaires, projet d'exemple |
| `src/calculs/` | Fonctions pures : géométrie, relief (triangulation, courbes de niveau, cubatures), métré et devis, contrôles, croissance et saisons, soleil, calendrier |
| `src/vue2d/` | Plan Konva : dessin, sélection, tracé, mesure, cotes, calibrage du fond |
| `src/vue3d/` | Scène react-three-fiber ; `rendus/` contient un composant par type d'objet, à remplacer pour passer à des modèles réalistes |
| `src/exports/` | PDF vectoriels à l'échelle (jsPDF) : plan, plan de plantation, devis, carnet, synthèse |
| `src/panneaux/` | Bibliothèque, propriétés et pages de l'application |

## Données

- Tout est enregistré dans IndexedDB (base `atelier-paysage`). Les données de la version 1.0, stockées dans `localStorage`, sont reprises au premier lancement.
- Exports : sauvegarde complète et projets en JSON (avec numéro de format), base végétale en CSV.
- La base végétale d'origine (`src/donnees/vegetaux.csv.ts`) a été générée par IA. Chaque fiche porte un champ « vérifiée », faux par défaut, à cocher après relecture.
- Les prix du catalogue sont des ordres de grandeur à remplacer par vos propres coûts de revient.

## Limites connues

- Plateformes et talus sont encore rectangulaires ; les autres surfaces, les bassins et les massifs acceptent une forme libre.

- Le contrôle d'exposition utilise l'exposition dominante de la fiche client, pas l'ombre calculée à l'emplacement de chaque plante.
- L'heure de la simulation d'ensoleillement est l'heure solaire, sans décalage d'heure légale.
- Le relief est interpolé linéairement entre les points saisis (sommets et points cotés) : il ne représente ni talus raides ni murs de soutènement existants tant qu'ils ne sont pas relevés par des points.
