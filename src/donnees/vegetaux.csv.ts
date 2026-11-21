// Base végétale initiale, générée par IA : chaque fiche est marquée « à vérifier » par défaut.
// Même format que l'import/export CSV de l'application (séparateur point-virgule).
// Codes : croissance l/m/r, eau f/m/e, feuillage c/p/s, exposition S (soleil) M (mi-ombre) O (ombre).
export const VEGETAUX_CSV = `genre;espece;cultivar;nomCommun;categorie;port;hauteur;largeur;croissance;exposition;sols;phMin;phMax;eau;rusticite;floraisonDebut;floraisonFin;couleurFleur;couleurFeuillage;feuillage;biodiversite;toxicite;conditionnements
Acer;campestre;;Érable champêtre;arbre;boule;12;8;m;S,M;tous;6;8;m;-25;4;5;#c9d66b;#5f8f3a;c;Mellifère, haies bocagères;;RN 8/10:48|Motte 14/16:190
Acer;palmatum;Atropurpureum;Érable du Japon pourpre;arbre;boule;4;4;l;M;humifere,limoneux;5;6.5;m;-18;4;5;#8a2b3a;#7a2433;c;Faible;;C10L:65|C35L:190
Acer;platanoides;;Érable plane;arbre;boule;20;14;r;S,M;tous;5.5;8;m;-30;4;4;#cfd86a;#4f8a35;c;Mellifère précoce;;RN 8/10:45|Motte 16/18:260
Amelanchier;lamarckii;;Amélanchier de Lamarck;arbre;boule;6;4;m;S,M;limoneux,sableux,humifere;5;7;m;-25;4;5;#ffffff;#6a9a45;c;Mellifère, baies pour les oiseaux;;C10L:38|Motte 150/200:120
Betula;pendula;;Bouleau verruqueux;arbre;colonne;18;7;r;S;sableux,limoneux,humifere;4.5;7;m;-35;4;4;#c9c27a;#6aa84f;c;Hôte de nombreux insectes;Pollen allergisant;RN 8/10:42|Cépée 250/300:165
Carpinus;betulus;;Charme commun;arbre;boule;18;12;m;S,M,O;argileux,limoneux,calcaire;5.5;8;m;-28;4;5;#b8c56a;#4d8a3a;c;Abri pour oiseaux (marcescent);;RN 8/10:46|Motte 14/16:185
Cercis;siliquastrum;;Arbre de Judée;arbre;boule;8;6;m;S;calcaire,sableux,limoneux;6.5;8.5;f;-15;4;5;#d24b9a;#6b9a4a;c;Très mellifère;;C10L:42|Motte 12/14:210
Cornus;kousa;;Cornouiller du Japon;arbre;boule;6;5;l;S,M;humifere,limoneux;5;6.5;m;-20;6;6;#f5f1dc;#5e9442;c;Fruits pour oiseaux;;C10L:58|C35L:175
Fagus;sylvatica;;Hêtre commun;arbre;boule;25;15;l;S,M,O;limoneux,calcaire,humifere;5;7.5;m;-28;4;5;;#4a8636;c;Faînes pour la faune;;RN 6/8:44|Motte 14/16:210
Fraxinus;ornus;;Frêne à fleurs;arbre;boule;10;7;m;S;calcaire,sableux,limoneux;6;8.5;f;-20;5;6;#f3f0d8;#5a9040;c;Mellifère;;RN 8/10:52|Motte 14/16:205
Ginkgo;biloba;;Arbre aux quarante écus;arbre;colonne;20;8;l;S;tous;5;8;m;-30;0;0;;#7fae45;c;Faible;Ovules malodorants et irritants (pieds femelles);C10L:55|Motte 12/14:240
Lagerstroemia;indica;;Lilas des Indes;arbre;boule;5;3.5;m;S;limoneux,sableux;5.5;7.5;m;-12;7;9;#e0457b;#5b9140;c;Mellifère;;C10L:45|C35L:160
Liquidambar;styraciflua;;Copalme d'Amérique;arbre;cone;20;10;m;S;limoneux,argileux,humifere;5;7;m;-22;0;0;;#5a9a3c;c;Faible;;C10L:48|Motte 14/16:230
Magnolia;grandiflora;;Magnolia à grandes fleurs;arbre;cone;15;8;l;S,M;limoneux,humifere,sableux;5;7;m;-15;6;9;#fbf7e6;#2f5f33;p;Coléoptères pollinisateurs;;C10L:60|C50L:280
Magnolia;x soulangeana;;Magnolia de Soulange;arbre;boule;6;5;l;S,M;humifere,limoneux;5;7;m;-20;3;4;#eab6cf;#5d9645;c;Faible;;C10L:52|C35L:185
Malus;;Evereste;Pommier d'ornement 'Evereste';arbre;boule;6;4;m;S;tous;5.5;7.5;m;-25;4;5;#fbe9ee;#568f3d;c;Mellifère, fruits pour oiseaux;;C10L:44|Motte 10/12:150
Olea;europaea;;Olivier;arbre;boule;8;6;l;S;calcaire,sableux;6.5;8.5;f;-10;5;6;#eee9c0;#8a9a7a;p;Pollen pour abeilles;;C10L:40|C70L:320
Pinus;pinea;;Pin parasol;arbre;etale;15;10;m;S;sableux,calcaire;5.5;8;f;-12;0;0;;#3f6a3c;p;Graines pour la faune;;C10L:38|C70L:290
Prunus;serrulata;Kanzan;Cerisier du Japon 'Kanzan';arbre;boule;8;6;m;S;limoneux,calcaire;6;8;m;-22;4;5;#f29ac0;#5e9442;c;Faible (fleurs doubles);;RN 8/10:55|Motte 12/14:195
Prunus;avium;;Merisier;arbre;boule;18;10;r;S,M;limoneux,calcaire,argileux;5.5;8;m;-28;4;4;#ffffff;#538c3b;c;Mellifère, cerises pour oiseaux;Feuilles et noyaux toxiques;RN 8/10:42|Motte 14/16:175
Pyrus;calleryana;Chanticleer;Poirier d'ornement;arbre;cone;12;5;m;S;tous;5.5;8;m;-25;4;4;#ffffff;#4f8a3a;c;Mellifère;;RN 8/10:58|Motte 14/16:215
Quercus;robur;;Chêne pédonculé;arbre;boule;25;18;l;S;argileux,limoneux;5;7.5;m;-30;0;0;;#4c8436;c;Exceptionnel, centaines d'espèces hôtes;Glands toxiques pour chevaux et bovins;RN 6/8:46|Motte 14/16:240
Quercus;ilex;;Chêne vert;arbre;boule;15;10;l;S,M;calcaire,sableux,limoneux;6;8.5;f;-15;0;0;;#3e6a3f;p;Abri et glands pour la faune;;C10L:42|Motte 14/16:260
Sorbus;aucuparia;;Sorbier des oiseleurs;arbre;boule;10;6;m;S,M;sableux,limoneux,humifere;4.5;7;m;-35;5;6;#fbf8e8;#5d9544;c;Mellifère, baies très prisées des oiseaux;Baies crues indigestes;RN 8/10:46|Motte 12/14:170
Tilia;cordata;;Tilleul à petites feuilles;arbre;boule;20;12;m;S,M;limoneux,calcaire,argileux;6;8;m;-30;6;7;#eee6a0;#4f8a3a;c;Très mellifère;;RN 8/10:48|Motte 14/16:195
Albizia;julibrissin;;Arbre à soie;arbre;etale;7;7;r;S;sableux,limoneux;6;8;f;-12;7;8;#f2a1c4;#6aa04a;c;Mellifère;;C10L:42|C35L:150
Abelia;x grandiflora;;Abélia;arbuste;boule;1.8;1.8;m;S,M;limoneux,sableux,humifere;5.5;7.5;m;-15;6;10;#fbeef0;#4d7f3a;s;Mellifère longue durée;;C3L:9|C10L:24
Berberis;thunbergii;Atropurpurea;Épine-vinette pourpre;arbuste;boule;1.5;1.5;m;S,M;tous;5.5;8;f;-25;4;5;#e9d04b;#7a2a3a;c;Baies pour oiseaux, abri épineux;Baies et racines légèrement toxiques;C3L:8|C10L:22
Buddleja;davidii;;Arbre aux papillons;arbuste;boule;3;2.5;r;S;calcaire,sableux,limoneux;6;8.5;f;-20;7;9;#8a4fb0;#6f9a6a;c;Nectar pour papillons;Potentiellement envahissant, préférer les cultivars stériles;C3L:9|C10L:22
Buxus;sempervirens;;Buis commun;arbuste;boule;2;1.5;l;S,M,O;calcaire,limoneux;6;8.5;f;-20;3;4;#d8d98a;#3e6e36;p;Mellifère précoce;Toute la plante est toxique, sensible à la pyrale;C3L:10|C10L:32
Callicarpa;bodinieri;Profusion;Arbuste aux bonbons;arbuste;boule;2.5;2;m;S,M;limoneux,humifere;5.5;7;m;-18;7;7;#c79ad0;#5b9244;c;Baies pour oiseaux en hiver;;C3L:11|C10L:26
Camellia;japonica;;Camélia du Japon;arbuste;boule;3;2;l;M,O;humifere;4.5;6;m;-12;2;4;#d8344f;#2f5f33;p;Faible;;C3L:16|C10L:42
Ceanothus;thyrsiflorus;Repens;Céanothe rampant;arbuste;etale;1;2.5;r;S;sableux,limoneux;5.5;7.5;f;-10;4;6;#4a6fd0;#3c6e3a;p;Très mellifère;;C3L:10|C10L:24
Choisya;ternata;;Oranger du Mexique;arbuste;boule;2;2;m;S,M;limoneux,sableux,humifere;5.5;7.5;m;-12;4;6;#ffffff;#4a8a3a;p;Mellifère;;C3L:10|C10L:25
Cistus;x purpureus;;Ciste pourpre;arbuste;boule;1.2;1.2;r;S;sableux,calcaire;6;8.5;f;-10;5;7;#d6459a;#6d8a5f;p;Pollen pour abeilles sauvages;;C3L:9|C10L:22
Cornus;alba;Sibirica;Cornouiller blanc à bois rouge;arbuste;boule;2.5;2.5;r;S,M;argileux,limoneux,humifere;5;7.5;e;-35;5;6;#f5f2de;#5f9644;c;Baies pour oiseaux;;C3L:8|C10L:20
Cotinus;coggygria;Royal Purple;Arbre à perruque pourpre;arbuste;boule;3.5;3;m;S;calcaire,sableux,limoneux;6;8.5;f;-20;6;7;#c9a0b0;#6a2338;c;Faible;Sève irritante;C3L:12|C10L:28
Deutzia;gracilis;;Deutzia grêle;arbuste;boule;1;1;m;S,M;limoneux,humifere;6;7.5;m;-25;5;6;#ffffff;#5c9645;c;Mellifère;;C3L:9|C10L:22
Euonymus;alatus;Compactus;Fusain ailé nain;arbuste;boule;1.5;1.8;l;S,M;tous;5.5;8;m;-25;5;6;#c8d48a;#5a9242;c;Baies pour oiseaux;Fruits toxiques;C3L:12|C10L:30
Forsythia;x intermedia;;Forsythia;arbuste;boule;2.5;2;r;S,M;tous;5.5;8;m;-25;3;4;#f2d21f;#5b9443;c;Faible;;C3L:8|C10L:19
Hibiscus;syriacus;;Althéa, mauve en arbre;arbuste;colonne;2.5;1.5;m;S;limoneux,calcaire;6;8;m;-20;7;9;#b56ad0;#4f8c3c;c;Mellifère;;C3L:10|C10L:24
Hydrangea;macrophylla;;Hortensia;arbuste;boule;1.5;1.5;m;M,O;humifere,limoneux;4.5;6.5;e;-18;6;9;#5f8fd8;#3f7f3a;c;Faible (fleurs stériles);Feuilles et boutons toxiques;C3L:11|C10L:26
Hydrangea;paniculata;Limelight;Hortensia paniculé 'Limelight';arbuste;boule;2.2;1.8;m;S,M;limoneux,humifere,argileux;5;7.5;m;-28;7;9;#e6efc0;#4c8a3c;c;Moyenne;Feuilles et boutons toxiques;C3L:13|C10L:29
Hydrangea;quercifolia;;Hortensia à feuilles de chêne;arbuste;boule;1.8;2;l;M;humifere,limoneux;5;6.5;m;-20;6;8;#f6f2e2;#4f8638;c;Moyenne;Feuilles toxiques;C3L:14|C10L:32
Lavandula;angustifolia;Hidcote;Lavande vraie 'Hidcote';arbuste;boule;0.5;0.6;m;S;calcaire,sableux;6.5;8.5;f;-20;6;8;#5b4fb0;#8a9a8a;p;Très mellifère;;C1L:4|C3L:8
Mahonia;x media;Charity;Mahonia 'Charity';arbuste;colonne;3;2;m;M,O;humifere,limoneux,argileux;5.5;7.5;m;-15;11;2;#f0d530;#35633a;p;Nectar hivernal pour bourdons;Racines toxiques;C3L:14|C10L:34
Nandina;domestica;;Bambou sacré;arbuste;colonne;1.8;1;l;S,M;limoneux,humifere;5.5;7.5;m;-15;6;7;#ffffff;#5a8a3a;p;Faible;Baies toxiques pour oiseaux et animaux domestiques;C3L:11|C10L:27
Perovskia;atriplicifolia;Blue Spire;Sauge de Russie;arbuste;boule;1.2;1;r;S;calcaire,sableux;6.5;8.5;f;-25;7;9;#7f7fd8;#a5b0a0;c;Très mellifère;;C2L:7|C3L:9
Philadelphus;coronarius;;Seringat;arbuste;boule;3;2.5;r;S,M;tous;6;8;m;-28;5;6;#ffffff;#588f40;c;Mellifère;;C3L:9|C10L:22
Physocarpus;opulifolius;Diabolo;Physocarpe pourpre;arbuste;boule;2.5;2;r;S,M;tous;5;7.5;m;-30;6;6;#f1dfe2;#4b1f2c;c;Mellifère;;C3L:10|C10L:24
Pittosporum;tobira;Nanum;Pittospore nain;arbuste;boule;0.8;1;l;S,M;sableux,limoneux,calcaire;6;8;f;-8;5;6;#fbf6dc;#3d7038;p;Mellifère;;C3L:11|C10L:27
Rosa;;The Fairy;Rosier 'The Fairy';arbuste;etale;0.7;1;m;S;limoneux,argileux;6;7.5;m;-25;6;10;#f3a8c4;#447c38;c;Faible (fleurs doubles);;C3L:12|RN:8
Rosa;rugosa;;Rosier rugueux;arbuste;boule;1.5;1.5;r;S;sableux,limoneux;5.5;7.5;f;-35;6;9;#d6408a;#4a8338;c;Mellifère, cynorrhodons pour oiseaux;Drageonnant, à surveiller;C3L:9|RN:4
Rosmarinus;officinalis;;Romarin;arbuste;boule;1.5;1.2;m;S;calcaire,sableux;6.5;8.5;f;-12;2;5;#8aa0e0;#4a6a4a;p;Très mellifère précoce;;C1L:4|C3L:8
Spiraea;japonica;Goldflame;Spirée du Japon;arbuste;boule;0.8;1;m;S,M;tous;5.5;7.5;m;-28;6;8;#d8508a;#a8b83a;c;Mellifère;;C3L:8|C10L:19
Syringa;vulgaris;;Lilas commun;arbuste;boule;4;3;m;S;calcaire,limoneux;6.5;8.5;m;-30;4;5;#a77fd0;#4f8a3c;c;Mellifère;;C3L:11|C10L:28
Viburnum;opulus;Roseum;Viorne boule de neige;arbuste;boule;3;3;r;S,M;argileux,limoneux,humifere;5.5;8;m;-30;5;6;#ffffff;#588f40;c;Faible (fleurs stériles);Baies de l'espèce type toxiques crues;C3L:10|C10L:24
Weigela;florida;;Weigélia;arbuste;boule;2;2;m;S,M;tous;5.5;8;m;-25;5;6;#e06a9a;#548c3c;c;Mellifère;;C3L:8|C10L:20
Sambucus;nigra;;Sureau noir;arbuste;boule;5;4;r;S,M;tous;5.5;8;m;-28;6;6;#f5f1da;#4c8638;c;Mellifère, baies très appréciées des oiseaux;Baies crues, feuilles et écorce toxiques;C3L:8|RN 60/90:3
Corylus;avellana;;Noisetier;arbuste;boule;5;4;r;S,M;tous;5.5;8;m;-30;1;3;#d8c860;#568c3c;c;Pollen précoce, noisettes pour la faune;Pollen allergisant;C3L:8|RN 60/90:3
Carpinus;betulus;;Charmille (haie);haie;colonne;3;0.8;m;S,M,O;argileux,limoneux,calcaire;5.5;8;m;-28;0;0;;#4d8a3a;c;Nidification, feuillage marcescent;;RN 60/90:2.5|C3L:7
Fagus;sylvatica;;Hêtre en haie;haie;colonne;3;0.8;l;S,M;limoneux,calcaire,humifere;5;7.5;m;-28;0;0;;#4a8636;c;Abri hivernal (marcescent);;RN 60/90:3|C3L:8
Taxus;baccata;;If commun;haie;colonne;3;1;l;S,M,O;tous;6;8.5;m;-25;0;0;;#2c5530;p;Arilles pour oiseaux, nidification;Toute la plante est mortelle sauf l'arille;C3L:12|Motte 80/100:38
Ligustrum;vulgare;;Troène commun;haie;colonne;2.5;1;r;S,M;tous;6;8.5;f;-25;6;7;#ffffff;#40743a;s;Mellifère, baies pour oiseaux;Baies et feuilles toxiques;RN 60/90:2|C3L:6
Photinia;x fraseri;Red Robin;Photinia 'Red Robin';haie;colonne;3;1.5;r;S,M;limoneux,sableux,humifere;5.5;7.5;m;-15;4;5;#fbf8ec;#8a3a30;p;Mellifère;;C3L:9|C10L:24
Prunus;lusitanica;;Laurier du Portugal;haie;colonne;4;2;m;S,M,O;tous;5.5;8;m;-15;6;6;#fbf8e6;#2f5f33;p;Mellifère, baies pour oiseaux;Feuilles et fruits toxiques;C3L:10|C10L:28
Elaeagnus;x ebbingei;;Chalef d'Ebbing;haie;colonne;3;2;r;S,M;sableux,limoneux,calcaire;6;8.5;f;-15;10;11;#f2eed6;#6a8a6a;p;Nectar d'automne;;C3L:9|C10L:23
Viburnum;tinus;;Laurier-tin;haie;boule;2.5;2;m;S,M,O;tous;6;8;f;-12;11;4;#fbeef0;#35663a;p;Floraison hivernale mellifère;Baies toxiques;C3L:9|C10L:24
Osmanthus;x burkwoodii;;Osmanthe de Burkwood;haie;boule;2.5;2;l;S,M;limoneux,calcaire,humifere;6;8;m;-18;4;5;#ffffff;#35633a;p;Mellifère;;C3L:13|C10L:32
Crataegus;monogyna;;Aubépine monogyne;haie;boule;5;3;m;S,M;tous;6;8.5;f;-30;5;6;#ffffff;#4f8a3a;c;Exceptionnel, mellifère, baies, nidification;Sensible au feu bactérien (plantation réglementée localement);RN 60/90:2|C3L:7
Cornus;mas;;Cornouiller mâle;haie;boule;4;3;l;S,M;calcaire,limoneux,argileux;6;8.5;f;-28;2;3;#e8d23a;#548c3c;c;Pollen très précoce, fruits;;RN 60/90:3|C3L:9
Thuja;occidentalis;Smaragd;Thuya 'Émeraude';haie;cone;3;1;l;S,M;limoneux,humifere,argileux;5.5;8;m;-35;0;0;;#3f7a3f;p;Faible;Feuillage toxique;C3L:8|Motte 100/125:22
Prunus;spinosa;;Prunellier;haie;boule;3;2.5;m;S;tous;6;8.5;f;-30;3;4;#ffffff;#4c8638;c;Mellifère précoce, abri épineux;Drageonnant;RN 60/90:2|C3L:7
Achillea;millefolium;Terracotta;Achillée 'Terracotta';vivace;touffe;0.7;0.5;m;S;sableux,calcaire,limoneux;6;8;f;-28;6;9;#d8873a;#7a9a6a;s;Mellifère, syrphes;;G9:3.5|C2L:7
Agapanthus;;Headbourne Hybrids;Agapanthe;vivace;touffe;0.8;0.6;m;S;sableux,limoneux;6;7.5;m;-12;7;8;#4f6fd0;#3f7a3a;c;Mellifère;Sève irritante;C2L:9|C5L:18
Alchemilla;mollis;;Alchémille;vivace;touffe;0.4;0.6;r;S,M;tous;5.5;7.5;m;-28;6;7;#cfd84a;#6a9a4a;c;Faible;;G9:3.5|C2L:7
Anemone;hupehensis;September Charm;Anémone du Japon;vivace;touffe;0.9;0.6;m;M;limoneux,humifere,argileux;5.5;7.5;m;-20;8;10;#eaa8c8;#3f7a3a;c;Pollen d'arrière-saison;Sève irritante;G9:4|C2L:8
Aster;novi-belgii;;Aster d'automne;vivace;touffe;1;0.6;r;S;limoneux,argileux;6;8;m;-30;9;10;#7a5fc8;#4a8038;c;Nectar d'automne pour papillons;;G9:3.5|C2L:7
Astilbe;x arendsii;;Astilbe;vivace;touffe;0.8;0.5;m;M,O;humifere,argileux;5.5;7;e;-28;6;8;#e0608a;#3f7a3a;c;Moyenne;;G9:4|C2L:8
Bergenia;cordifolia;;Bergénia;vivace;touffe;0.4;0.6;l;S,M,O;tous;5.5;8;f;-30;3;4;#e0709a;#3a6e36;p;Nectar précoce;;G9:3.5|C2L:7
Brunnera;macrophylla;Jack Frost;Myosotis du Caucase;vivace;touffe;0.4;0.5;m;M,O;humifere,limoneux;5.5;7.5;m;-28;4;5;#6f9fe8;#a8c0a8;c;Mellifère;;G9:5|C2L:9
Echinacea;purpurea;;Échinacée pourpre;vivace;touffe;0.9;0.5;m;S;limoneux,sableux;6;8;m;-28;7;9;#c84f8a;#4a8038;c;Mellifère, graines pour chardonnerets;;G9:4|C2L:8
Echinops;ritro;;Chardon boule;vivace;touffe;1;0.6;m;S;calcaire,sableux;6;8.5;f;-28;7;8;#5f7fd0;#7a9080;c;Très mellifère;;G9:4|C2L:8
Epimedium;x versicolor;Sulphureum;Fleur des elfes;vivace;touffe;0.3;0.5;l;M,O;humifere,limoneux;5.5;7;m;-25;4;5;#eee08a;#4f8a3c;s;Faible;;G9:5|C2L:9
Erigeron;karvinskianus;;Vergerette de Karvinski;vivace;touffe;0.3;0.5;r;S;sableux,calcaire;6;8.5;f;-12;5;10;#fbf0f4;#5a9040;s;Mellifère longue durée;Se ressème abondamment;G9:3.5|C2L:7
Euphorbia;characias;wulfenii;Euphorbe des garrigues;vivace;touffe;1.2;1;m;S;calcaire,sableux;6.5;8.5;f;-12;3;5;#c8d83a;#6a8a7a;p;Nectar précoce;Latex irritant et toxique;C2L:9|C5L:16
Gaura;lindheimeri;;Gaura;vivace;touffe;1;0.7;r;S;sableux,calcaire,limoneux;6;8;f;-15;6;10;#fbeef4;#4f8a3c;c;Mellifère;;G9:3.5|C2L:7
Geranium;;Rozanne;Géranium vivace 'Rozanne';vivace;touffe;0.5;0.8;r;S,M;tous;5.5;8;m;-25;6;10;#6a6fe0;#4a8038;c;Mellifère;;G9:5|C2L:9
Geranium;macrorrhizum;;Géranium à gros rhizome;vivace;touffe;0.4;0.6;m;S,M,O;tous;5.5;8;f;-28;5;6;#d870a8;#5a9040;s;Mellifère;;G9:3.5|C2L:7
Helleborus;orientalis;;Hellébore d'Orient;vivace;touffe;0.45;0.5;l;M,O;humifere,calcaire,argileux;6;8;m;-25;1;4;#b88aa8;#35663a;p;Nectar hivernal;Toute la plante est toxique;G9:5|C2L:10
Hemerocallis;;Stella de Oro;Hémérocalle 'Stella de Oro';vivace;touffe;0.4;0.5;m;S,M;tous;6;7.5;m;-30;6;9;#f2c21f;#4f8a3c;c;Faible;Très toxique pour les chats;G9:4.5|C2L:8
Heuchera;;Palace Purple;Heuchère pourpre;vivace;touffe;0.4;0.45;m;M;humifere,limoneux;6;7.5;m;-28;6;8;#f2e8e0;#5a2a3a;p;Faible;;G9:4.5|C2L:8
Hosta;sieboldiana;Elegans;Hosta bleu;vivace;touffe;0.7;1;l;M,O;humifere,argileux;5.5;7.5;e;-30;7;8;#e8e0f0;#5a8a80;c;Faible;Toxique pour chiens et chats, sensible aux limaces;G9:5|C2L:10
Iris;germanica;;Iris des jardins;vivace;touffe;0.8;0.4;m;S;calcaire,sableux,limoneux;6.5;8.5;f;-28;5;6;#6a4fc0;#6a9a6a;p;Bourdons;Rhizome toxique;G9:4|C2L:8
Kniphofia;uvaria;;Tritoma;vivace;touffe;1;0.6;m;S;sableux,limoneux;6;7.5;m;-15;6;9;#f0702a;#4f8a3c;s;Nectar abondant;;G9:4.5|C2L:9
Nepeta;x faassenii;Six Hills Giant;Népéta;vivace;touffe;0.8;0.8;r;S;calcaire,sableux,limoneux;6;8.5;f;-28;5;9;#7a80e0;#8a9a8a;c;Très mellifère;Attire les chats;G9:3.5|C2L:7
Paeonia;lactiflora;;Pivoine herbacée;vivace;touffe;0.9;0.8;l;S;argileux,limoneux,calcaire;6.5;8;m;-30;5;6;#f0a0c0;#3f7a3a;c;Faible (fleurs doubles);Légèrement toxique;C2L:12|C5L:22
Persicaria;amplexicaulis;Firetail;Renouée 'Firetail';vivace;touffe;1.2;1;r;S,M;argileux,limoneux,humifere;5.5;7.5;e;-25;7;10;#d0304a;#4a8038;c;Très mellifère;;G9:4.5|C2L:8
Rudbeckia;fulgida;Goldsturm;Rudbeckia 'Goldsturm';vivace;touffe;0.7;0.5;m;S;limoneux,argileux;6;7.5;m;-30;8;10;#f2b81f;#4a8038;c;Mellifère, graines pour oiseaux;;G9:3.5|C2L:7
Salvia;nemorosa;Caradonna;Sauge des bois 'Caradonna';vivace;touffe;0.5;0.45;m;S;calcaire,sableux,limoneux;6;8.5;f;-28;5;8;#5a3fb0;#5a8a50;c;Très mellifère;;G9:4|C2L:8
Sedum;spectabile;Herbstfreude;Orpin d'automne;vivace;touffe;0.5;0.5;m;S;sableux,calcaire,limoneux;6;8.5;f;-30;8;10;#c85a7a;#7aa080;c;Nectar d'automne pour papillons;;G9:3.5|C2L:7
Verbena;bonariensis;;Verveine de Buenos Aires;vivace;touffe;1.4;0.5;r;S;sableux,limoneux;6;8;f;-10;6;10;#9a5fd0;#4f8a3c;c;Papillons;Se ressème, courte durée de vie;G9:3.5|C2L:7
Stachys;byzantina;;Oreille d'ours;vivace;nappe;0.3;0.6;r;S;sableux,calcaire;6;8.5;f;-28;6;7;#c890c8;#b8c4b8;p;Abeilles cotonnières;;G9:3.5|C2L:7
Digitalis;purpurea;;Digitale pourpre;vivace;touffe;1.4;0.5;r;M;humifere,sableux;4.5;6.5;m;-25;6;7;#c85aa8;#4f8a3c;s;Bourdons;Toute la plante est mortelle;G9:3.5|C2L:7
Alcea;rosea;;Rose trémière;vivace;colonne;2;0.5;r;S;calcaire,sableux,limoneux;6;8.5;f;-20;7;9;#e0607a;#5a9040;c;Mellifère;Sensible à la rouille;G9:3.5|C2L:7
Calamagrostis;x acutiflora;Karl Foerster;Calamagrostide 'Karl Foerster';graminee;colonne;1.6;0.6;r;S,M;tous;5.5;8;m;-30;6;8;#c8a868;#6a9a4a;c;Abri hivernal pour insectes;;G9:4.5|C3L:9
Carex;oshimensis;Evergold;Laîche 'Evergold';graminee;touffe;0.3;0.4;m;M,O;humifere,limoneux;5.5;7.5;m;-20;0;0;;#c8d06a;p;Faible;;G9:4|C2L:8
Carex;testacea;;Laîche orangée;graminee;touffe;0.45;0.5;m;S,M;sableux,limoneux;5.5;7.5;m;-12;0;0;;#c8904a;p;Faible;;G9:4|C2L:8
Cortaderia;selloana;Pumila;Herbe de la pampa naine;graminee;touffe;1.5;1.2;r;S;sableux,limoneux;6;8;f;-15;9;10;#f0e8d0;#6a9a5a;p;Faible;Espèce exotique envahissante, commerce interdit en France depuis 2023;C3L:12|C10L:28
Deschampsia;cespitosa;;Canche cespiteuse;graminee;touffe;0.9;0.6;m;S,M;argileux,humifere,limoneux;5;7.5;e;-30;6;8;#d8c88a;#4a8038;s;Hôte de papillons;;G9:4|C2L:8
Festuca;glauca;Elijah Blue;Fétuque bleue;graminee;touffe;0.25;0.3;m;S;sableux,calcaire;6;8.5;f;-28;6;7;#c8c8a0;#7a9ab0;p;Faible;;G9:3.5|C2L:7
Hakonechloa;macra;Aureola;Herbe du Japon dorée;graminee;touffe;0.4;0.6;l;M,O;humifere,limoneux;5.5;7;m;-20;0;0;;#d8d04a;c;Faible;;G9:6|C2L:11
Imperata;cylindrica;Red Baron;Herbe sanglante;graminee;touffe;0.4;0.3;l;S,M;humifere,limoneux;5.5;7.5;m;-15;0;0;;#a82a2a;c;Faible;;G9:5|C2L:9
Miscanthus;sinensis;Gracillimus;Eulalie 'Gracillimus';graminee;touffe;1.8;1.2;m;S;tous;5.5;8;m;-25;9;10;#d8b8a0;#5a9040;c;Abri hivernal, graines;;C3L:10|C10L:24
Molinia;caerulea;;Molinie bleue;graminee;touffe;1;0.5;l;S,M;humifere,argileux,sableux;4.5;7;e;-30;8;9;#8a6a8a;#5a9040;c;Hôte de papillons;;G9:4.5|C2L:8
Panicum;virgatum;Heavy Metal;Panic érigé;graminee;colonne;1.3;0.6;m;S;tous;5.5;8;f;-30;8;9;#c8a8a0;#7a9a9a;c;Graines pour oiseaux;;G9:4.5|C3L:9
Pennisetum;alopecuroides;Hameln;Herbe aux écouvillons;graminee;touffe;0.7;0.7;m;S;sableux,limoneux;6;7.5;m;-18;8;10;#d8c8a8;#5a9040;c;Graines pour oiseaux;;G9:4.5|C3L:9
Stipa;tenuissima;;Cheveux d'ange;graminee;touffe;0.5;0.4;r;S;sableux,calcaire;6;8.5;f;-15;6;8;#e0d8a8;#8aa85a;s;Faible;Se ressème abondamment;G9:3.5|C2L:7
Stipa;gigantea;;Avoine géante;graminee;touffe;2;1;m;S;sableux,calcaire;6;8.5;f;-15;6;8;#e0c868;#6a9a5a;p;Faible;;C3L:11|C10L:26
Clematis;montana;Rubens;Clématite des montagnes;grimpante;colonne;8;3;r;S,M;limoneux,calcaire,humifere;6;8;m;-20;5;6;#f0b8d0;#4a8038;c;Mellifère;Sève irritante;C3L:14
Clematis;;Jackmanii;Clématite 'Jackmanii';grimpante;colonne;3.5;1.5;m;S,M;limoneux,calcaire,humifere;6;8;m;-25;7;9;#5a2fa0;#4a8038;c;Moyenne;Sève irritante;C3L:15
Hedera;helix;;Lierre commun;grimpante;colonne;15;4;m;S,M,O;tous;5.5;8.5;f;-25;9;10;#c8d06a;#2f5f33;p;Exceptionnel, nectar tardif, baies hivernales, abri;Baies et feuilles toxiques;C3L:8
Hydrangea;anomala;petiolaris;Hortensia grimpant;grimpante;colonne;10;4;l;M,O;humifere,limoneux;5;7;m;-25;6;7;#fbf8ec;#3f7a3a;c;Mellifère;Feuilles toxiques;C3L:16
Jasminum;nudiflorum;;Jasmin d'hiver;grimpante;colonne;3;2;m;S,M;tous;6;8;f;-18;12;3;#f2d21f;#3f7a3a;c;Nectar hivernal;;C3L:11
Lonicera;periclymenum;;Chèvrefeuille des bois;grimpante;colonne;5;2;r;S,M;limoneux,humifere,argileux;5.5;7.5;m;-25;6;9;#f0e0a0;#4a8038;c;Papillons de nuit, baies pour oiseaux;Baies toxiques;C3L:11
Parthenocissus;tricuspidata;Veitchii;Vigne vierge de Veitch;grimpante;colonne;15;6;r;S,M,O;tous;5.5;8;m;-25;6;7;#c8d06a;#4a8038;c;Mellifère, baies pour oiseaux;Baies toxiques;C3L:11
Passiflora;caerulea;;Passiflore bleue;grimpante;colonne;6;2;r;S;sableux,limoneux;6;7.5;m;-10;6;9;#a8b8f0;#3f7a3a;s;Mellifère;Feuilles toxiques;C3L:13
Rosa;;Pierre de Ronsard;Rosier grimpant 'Pierre de Ronsard';grimpante;colonne;3;2;m;S;argileux,limoneux;6;7.5;m;-20;6;10;#f8c8d8;#447c38;c;Faible (fleurs doubles);;C4L:24|RN:16
Trachelospermum;jasminoides;;Jasmin étoilé;grimpante;colonne;6;3;m;S,M;limoneux,sableux,humifere;5.5;7.5;m;-12;6;8;#ffffff;#2f5f33;p;Mellifère;Latex irritant;C3L:15|C10L:38
Vitis;vinifera;;Vigne;grimpante;colonne;8;4;r;S;calcaire,sableux,limoneux;6;8.5;f;-20;6;6;#c8d06a;#5a9040;c;Fruits pour oiseaux;;C3L:12
Wisteria;sinensis;;Glycine de Chine;grimpante;colonne;15;6;r;S;limoneux,argileux;6;7.5;m;-20;4;5;#a890e0;#5a9040;c;Bourdons, abeilles charpentières;Graines et gousses toxiques, support solide requis;C3L:18|C10L:45
Ajuga;reptans;Atropurpurea;Bugle rampante pourpre;couvre-sol;nappe;0.15;0.5;r;M,O;argileux,humifere,limoneux;5.5;7.5;m;-30;4;6;#4a4fc0;#4a3040;p;Mellifère;;G9:3.5
Cerastium;tomentosum;;Céraiste, corbeille d'argent;couvre-sol;nappe;0.15;0.6;r;S;sableux,calcaire;6;8.5;f;-30;5;6;#ffffff;#b8c4b8;p;Mellifère;;G9:3.5
Cotoneaster;dammeri;;Cotonéaster rampant;couvre-sol;nappe;0.2;1.5;r;S,M;tous;6;8;f;-25;5;6;#ffffff;#35663a;p;Mellifère, baies pour oiseaux;Baies légèrement toxiques, sensible au feu bactérien;C2L:6|C3L:8
Hypericum;calycinum;;Millepertuis à grandes fleurs;couvre-sol;nappe;0.4;1;r;S,M,O;tous;5.5;8;f;-20;6;9;#f2d21f;#4a8038;p;Pollen;Drageonnant, peut devenir envahissant;G9:3.5|C2L:6
Lamium;maculatum;Beacon Silver;Lamier maculé;couvre-sol;nappe;0.2;0.6;r;M,O;humifere,limoneux;6;7.5;m;-28;5;7;#c860a8;#a8c0a8;s;Bourdons;;G9:3.5
Pachysandra;terminalis;;Pachysandre;couvre-sol;nappe;0.25;0.5;l;M,O;humifere,limoneux;5;7;m;-28;4;5;#f2f0e0;#3f7a3a;p;Faible;;G9:3.5|C2L:6
Thymus;serpyllum;;Thym serpolet;couvre-sol;nappe;0.08;0.4;m;S;sableux,calcaire;6;8.5;f;-28;6;8;#c870b8;#5a8a50;p;Très mellifère;;G9:3.5
Vinca;minor;;Petite pervenche;couvre-sol;nappe;0.15;0.8;r;M,O;tous;6;8;m;-28;4;5;#6a70e0;#2f5f33;p;Nectar précoce;Toute la plante est toxique;G9:3.5|C2L:6
Waldsteinia;ternata;;Fraisier doré;couvre-sol;nappe;0.12;0.5;m;M,O;humifere,limoneux,argileux;5.5;7.5;m;-28;4;5;#f2d21f;#3f7a3a;p;Faible;;G9:3.5
Sedum;spurium;;Orpin bâtard;couvre-sol;nappe;0.1;0.4;r;S;sableux,calcaire;6;8.5;f;-30;7;8;#d85a8a;#6a9a6a;p;Mellifère;;G9:3.5
Juniperus;horizontalis;Blue Chip;Genévrier rampant;couvre-sol;nappe;0.3;2;l;S;sableux,calcaire,limoneux;5.5;8;f;-35;0;0;;#6a8a9a;p;Abri pour petite faune;;C3L:11|C10L:26
Geranium;sanguineum;;Géranium sanguin;couvre-sol;nappe;0.25;0.5;m;S,M;calcaire,sableux,limoneux;6;8.5;f;-30;5;8;#c8308a;#4a8038;c;Mellifère;;G9:3.5
Solanum;lycopersicum;;Tomate;potagere;colonne;1.5;0.6;r;S;limoneux,humifere;6;7;e;2;6;9;#f2d21f;#4a8038;c;Bourdons;Feuilles et tiges toxiques;G9:2.5
Cucurbita;pepo;;Courgette;potagere;touffe;0.6;1.2;r;S;limoneux,humifere;6;7.5;e;2;6;9;#f2c21f;#4a8038;c;Abeilles;;G9:2.5
Lactuca;sativa;;Laitue;potagere;touffe;0.25;0.3;r;S,M;limoneux,humifere;6;7.5;m;-4;0;0;;#8ac85a;c;Faible;;Motte x6:3
Daucus;carota;;Carotte;potagere;touffe;0.3;0.1;m;S;sableux,limoneux;6;7;m;-5;0;0;;#5a9a40;c;Ombelles pour syrphes (2e année);;Semis:3
Phaseolus;vulgaris;;Haricot vert;potagere;touffe;0.5;0.3;r;S;limoneux,sableux;6;7.5;m;2;6;8;#ffffff;#4a8038;c;Fixe l'azote;Graines crues toxiques;Semis:3.5
Allium;porrum;;Poireau;potagere;colonne;0.6;0.15;m;S;limoneux,argileux,humifere;6;7.5;m;-10;0;0;;#5a8a70;c;Faible;;Botte x50:6
Fragaria;x ananassa;;Fraisier;potagere;nappe;0.25;0.35;m;S,M;humifere,limoneux,sableux;5.5;6.5;m;-20;4;6;#ffffff;#3f7a3a;s;Mellifère;;G9:2.5
Rubus;idaeus;;Framboisier;potagere;colonne;1.6;0.6;r;S,M;humifere,limoneux;5.5;6.5;m;-30;5;6;#ffffff;#4a8038;c;Très mellifère;Drageonnant;C3L:8|RN:4
Ribes;rubrum;;Groseillier à grappes;potagere;boule;1.4;1.2;m;S,M;limoneux,argileux,humifere;6;7;m;-30;4;4;#c8d08a;#4a8038;c;Mellifère, fruits pour oiseaux;;C3L:9|RN:5
Ribes;nigrum;;Cassissier;potagere;boule;1.5;1.3;m;S,M;limoneux,argileux,humifere;6;7;m;-30;4;4;#c8c08a;#447c38;c;Mellifère;;C3L:9|RN:5
Vaccinium;corymbosum;;Myrtillier arbustif;potagere;boule;1.5;1.2;l;S,M;humifere,sableux;4;5.5;e;-28;5;5;#fbf0f0;#4a8038;c;Bourdons, fruits;;C3L:14
Malus;domestica;;Pommier demi-tige;potagere;boule;5;4;m;S;limoneux,argileux;6;7.5;m;-28;4;5;#fbe0e8;#4a8038;c;Très mellifère;;RN scion:22|C10L:42
Pyrus;communis;;Poirier demi-tige;potagere;cone;6;4;m;S;limoneux,argileux;6;7.5;m;-25;4;4;#ffffff;#4a8038;c;Mellifère;;RN scion:22|C10L:42
Prunus;domestica;;Prunier;potagere;boule;6;5;m;S;limoneux,argileux,calcaire;6;8;m;-25;3;4;#ffffff;#4a8038;c;Mellifère précoce;;RN scion:22|C10L:42
Ficus;carica;;Figuier;potagere;boule;5;5;m;S;calcaire,sableux,limoneux;6;8.5;f;-12;0;0;;#4a8038;c;Fruits pour oiseaux;Latex irritant;C3L:14|C10L:36
Thymus;vulgaris;;Thym commun;potagere;boule;0.3;0.4;m;S;calcaire,sableux;6.5;8.5;f;-18;5;6;#d8a0d0;#6a8a6a;p;Très mellifère;;G9:3
Salvia;officinalis;;Sauge officinale;potagere;boule;0.6;0.8;m;S;calcaire,sableux;6.5;8.5;f;-18;6;7;#8a70d0;#8a9a8a;p;Très mellifère;;G9:3.5|C2L:7
Allium;schoenoprasum;;Ciboulette;potagere;touffe;0.3;0.3;m;S,M;limoneux,humifere;6;7.5;m;-30;5;6;#c080d0;#4a8a40;c;Mellifère;;G9:3
Mentha;spicata;;Menthe verte;potagere;touffe;0.6;1;r;S,M;humifere,argileux,limoneux;6;7.5;e;-25;7;9;#d8b0e0;#4a8a40;c;Mellifère;Très traçante, planter en bac ou avec barrière;G9:3
Petroselinum;crispum;;Persil;potagere;touffe;0.3;0.3;m;S,M;limoneux,humifere;6;7.5;m;-10;0;0;;#4a9a40;c;Ombelles pour auxiliaires (2e année);;G9:2.5
Ocimum;basilicum;;Basilic;potagere;touffe;0.4;0.3;m;S;limoneux,humifere;6;7.5;m;5;7;9;#ffffff;#5aa848;c;Mellifère;;G9:2.5
Rheum;rhabarbarum;;Rhubarbe;potagere;touffe;1;1.2;m;S,M;humifere,argileux,limoneux;5.5;7;e;-30;5;6;#f0e8d0;#4a8038;c;Faible;Limbe des feuilles toxique (acide oxalique);C3L:9
Cynara;scolymus;;Artichaut;potagere;touffe;1.4;1.2;m;S;limoneux,humifere,sableux;6.5;7.5;m;-8;7;8;#8a5fc8;#8a9a8a;c;Très mellifère si laissé en fleur;;G9:4|C3L:8
`
