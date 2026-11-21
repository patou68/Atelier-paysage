# Atelier Paysage

Application web de conception d'aménagements de jardin pour paysagistes : plan 2D, vue 3D synchronisée, base végétale, contrôles de cohérence, métré, devis et documents PDF.

## Lancer

```bash
npm install
npm run dev
```

`npm run build` produit la version statique dans `dist/` (chemins relatifs, déployable sur n'importe quel hébergement de fichiers).

## Organisation du code

| Dossier | Rôle |
| --- | --- |
| `src/modele/` | Types du modèle unique (`types.ts`) et magasin Zustand persistant avec annuler/rétablir (`magasin.ts`) |
| `src/donnees/` | Catalogue d'ouvrages et matériaux, base végétale en CSV, prix unitaires, projet d'exemple |
| `src/calculs/` | Fonctions pures : géométrie, métré et devis, contrôles, croissance et saisons, soleil, calendrier |
| `src/vue2d/` | Plan Konva : dessin, sélection, tracé, mesure, cotes, calibrage du fond |
| `src/vue3d/` | Scène react-three-fiber ; `rendus/` contient un composant par type d'objet, à remplacer pour passer à des modèles réalistes |
| `src/exports/` | PDF vectoriels à l'échelle (jsPDF) : plan, plan de plantation, devis, carnet, synthèse |
| `src/panneaux/` | Bibliothèque, propriétés et pages de l'application |

## Données

- Tout est enregistré dans le `localStorage` du navigateur (clé `atelier-paysage-v1`). Export et import des projets en JSON, de la base végétale en CSV.
- La base végétale d'origine (`src/donnees/vegetaux.csv.ts`) a été générée par IA. Chaque fiche porte un champ « vérifiée », faux par défaut, à cocher après relecture.
- Les prix du catalogue sont des ordres de grandeur à remplacer par vos propres coûts de revient.

## Limites connues

- Le contrôle d'exposition utilise l'exposition dominante de la fiche client, pas l'ombre calculée à l'emplacement de chaque plante.
- L'heure de la simulation d'ensoleillement est l'heure solaire, sans décalage d'heure légale.
- Les captures 3D ne sont pas conservées après fermeture de l'application.
- Le relief se limite aux plateformes à niveau et aux talus à pente constante.
