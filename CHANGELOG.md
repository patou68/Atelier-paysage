# Historique des versions

## 1.4.0

Bassins en forme libre et rendu 3D fidèle au plan.

### Nouveautés
- Le bassin accepte la forme libre (tracé point par point, bords arrondis, conversion d'un bassin rectangulaire). En 3D : margelle de 30 cm qui suit le contour et plan d'eau horizontal, calé sur le point haut du terrain ; côté aval, la margelle émerge du sol.
- Liseré foncé au bord des surfaces en 3D (gazon, allées, terrasses), pour lire leur forme.
- Sol de la parcelle en teinte prairie sèche et gazon d'un vert plus soutenu, en 2D comme en 3D, pour que les surfaces se détachent.

### Corrections
- Vue de dessus, les surfaces triangulées étaient invisibles (faces tournées vers le bas) : gazon et massifs en forme libre (1.3), mais aussi le sol en relief (1.2), remplacé à l'écran par un plan plat. Toutes ces faces sont désormais orientées vers le ciel.
- Les formes libres suivent exactement leur contour en 3D, y compris dans les parties creuses (triangulation contrainte au lieu d'une grille).
- Surfaces posées au sol rapprochées de la caméra pour ne plus scintiller avec le terrain ; meilleure précision de profondeur.
- Les contrôles de distance aux constructions tiennent compte du contour réel d'un bassin en forme libre.

### Qualité
- 52 tests, dont l'orientation des faces 3D et l'égalité entre surface 3D et surface du plan pour des formes creuses.
- Format des données : version 5.

## 1.3.0

Formes libres.

### Nouveautés
- Gazon, allées, terrasses, dallages et massifs plantés peuvent prendre une forme quelconque : choix « Rectangle / Forme libre » en tête de la bibliothèque d'éléments, mode « Massif libre » pour les végétaux.
- Tracé point par point, fermeture par double-clic ou Entrée.
- Bords arrondis (option par objet, activée par défaut pour le gazon et les massifs) : la courbe passe par chaque point.
- Édition : glisser un point, double-clic sur la forme pour ajouter un point, double-clic sur un point pour le retirer, R pour pivoter d'un quart de tour, déplacement d'un bloc à la souris ou par la position.
- « Transformer en forme libre » convertit un rectangle existant en conservant exactement sa forme.
- Surfaces, périmètres, quantités de plants, métré, devis, contrôles de distance, 3D (y compris sur terrain en pente) et plans PDF tiennent compte du contour réel.
- L'objet sélectionné passe au premier plan sur le plan, pour que ses poignées restent accessibles même sous un bâtiment.
- La touche R fait aussi pivoter les lignes (haies, murs, réseaux) autour de leur centre.
- Variante B du projet d'exemple : gazon aux bords arrondis et massif de rudbeckias en forme libre.

### À savoir
- Avec les bords arrondis, la courbe s'arrondit vers l'extérieur entre deux points : un carré arrondi gagne environ un tiers de surface. Ajouter des points tient la courbe au plus près du tracé voulu.
- Bassin, plateforme et talus restent rectangulaires.
- Format des données : version 4. Les fichiers créés par la 1.3 ne s'ouvrent pas dans les versions antérieures, qui l'indiquent au lieu de déformer les formes libres.

## 1.2.0

Relief du terrain.

### Nouveautés
- Altitude de chaque sommet du terrain, saisie dans le panneau Terrain à côté de la longueur des côtés.
- Points cotés à l'intérieur de la parcelle : posés d'un clic avec l'outil Terrain, déplaçables, altitude modifiable ; l'altitude proposée à la pose est celle du terrain à cet endroit.
- Relief calculé par triangulation des sommets et points cotés (modèle « TIN » des relevés de géomètre).
- Plan : courbes de niveau (équidistance automatique ou choisie, courbes maîtresses tous les 5 intervalles), cotes des sommets et des points cotés, altitude sous le curseur, dénivelé et pente dans l'outil Mesure.
- Pente uniforme : donne au terrain une pente constante (en %) descendant vers la direction choisie.
- Résumé du relief : altitudes extrêmes, dénivelé, pente maximale.
- 3D : sol en relief, prolongé autour de la parcelle ; allées, pelouses, terrasses posées au sol, massifs, haies, murs, clôtures et réseaux suivent la pente ; plateformes, terrasses surélevées, bâtiments et pergolas descendent jusqu'au terrain ; la visite à pied suit le relief.
- Métré : déblais et remblais des plateformes et talus calculés par rapport au terrain réel.
- Plans PDF : courbes de niveau, cotes et légende.
- Le projet d'exemple a désormais une pente douce de 1 m vers le sud et deux points cotés.

### À savoir
- Les cotes des plateformes et talus sont exprimées dans le même repère que les altitudes du terrain. Sur un projet sans altitudes saisies (terrain à 0), rien ne change.
- Le devis du projet d'exemple passe de 35 326,91 € à 35 135,02 € HT, à cause de sa nouvelle pente ; sur terrain plat, le calcul est inchangé (vérifié par un test).
- Format des données : version 3. Les projets des versions 1.0 et 1.1 sont repris automatiquement, avec un terrain plat.

## 1.1.0

Version de fondation : rien ne change dans la façon de dessiner, mais les données sont mieux protégées et l'application s'installe.

### Données
- Enregistrement dans IndexedDB au lieu de localStorage : la place disponible passe d'environ 5 Mo à plusieurs centaines de Mo selon l'appareil.
- Les données de la version 1.0 sont reprises automatiquement au premier lancement, puis l'ancienne copie est effacée.
- Un bandeau signale tout échec d'enregistrement (stockage plein, navigation privée) au lieu de l'ignorer.
- Numéro de version du format des données, avec migration automatique des projets et sauvegardes plus anciens.
- Sauvegarde complète (projets, base végétale, prix, réglages) exportable et restaurable depuis les réglages.
- Les vues 3D capturées sont enregistrées avec chaque projet.
- L'application demande au navigateur de ne pas effacer ses données automatiquement.

### Installation
- Application installable sur ordinateur, tablette et téléphone (PWA), utilisable hors connexion, y compris la 3D et les exports PDF.
- Bandeau « Nouvelle version prête » quand une mise à jour est publiée ; vérification toutes les heures et à chaque retour sur l'application.
- Polices intégrées à l'application : plus aucun appel à un service extérieur.
- Numéro de version affiché dans les réglages.

### Performances
- Le module PDF n'est chargé qu'au premier export : fichier principal ramené de 1 140 à 710 ko.

### Qualité
- 32 tests automatiques : métré, devis, contrôles de cohérence, calendrier, base végétale, migrations et enregistrement.
- Vérification automatique sur GitHub à chaque envoi de code.

### Corrections
- Calendrier : la tâche « Renouvellement du paillage » reposait sur une condition incohérente ; elle concerne désormais les arbustes, vivaces, haies, graminées et couvre-sols présents.

## 1.0.0

Première version : plan 2D, vue 3D, base végétale, contrôles, métré, devis, documents PDF.
