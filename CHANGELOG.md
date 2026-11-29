# Historique des versions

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
