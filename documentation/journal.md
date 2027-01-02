# Journal des échanges — Tison

Mémoire des décisions. Les idées encore ouvertes sont dans [idees.md](idees.md). L’ordre de travail est dans la [roadmap](roadmap.md).

## 2026-12-25 — Initiation

Ambition posée : jeu de gestion où une tribu néolithique devient une civilisation intergalactique.

Première demande : définir le jeu à l’échelle macro — gameplay, inspirations, direction artistique.

Le dépôt était vide.

## 2026-12-25 — Choix de boucle et de support

Décisions :

- Boucle dominante : **colony sim** — peuplade, bâtiments, chaînes de production, événements.
- Support : **jeu web**.

Écartées pour le cœur du jeu : 4X civilisation, changement d’échelle façon Spore comme boucle principale.

## 2026-12-25 — Échelle et direction artistique

Décisions :

- Une **seule implantation** qui grandit : camp néolithique, mégapole, puis cité orbitale.
- Direction artistique : **proposition à faire**, adaptée au web et à un colony sim sur des millénaires.

Proposition retenue ensuite : 3D stylisée, lisible, PBR simple, lumière qui change d’époque. Vue de gestion 3/4.

## 2026-12-25 — Contrainte w3dts

Décision : tout rendu 3D passe par **w3dts**.

Conséquences consignées :

- WebGPU requis.
- Pas d’autre runtime 3D.
- La maquette DA se fait en scène w3dts.
- Simulation, UI 2D et sauvegarde restent hors moteur.

## 2026-12-25 — Phasage et cap personnel

Décision : six étapes, dans cet ordre.

1. Définition, spécification, maquette DA
2. Définition, spécification, maquette gameplay des fonctions de base et de la boucle
3. Scénario et lore
4. Développement en blocking
5. Assets 3D / 2D
6. Tests et équilibrage

Cap personnel : c’est le jeu ultime de l’auteur. Le critère de réussite est le plaisir de jouer.

## 2026-12-25 — Documentation du dépôt

Décision : consigner le plan dans `documentation/`, avec README racine et roadmap.

Livré :

- [README.md](../README.md)
- [cadrage.md](cadrage.md)
- [roadmap.md](roadmap.md)
- [README.md](README.md) de documentation

## 2026-12-25 — Règles de dépôt et mémoire

Décisions :

- Mêmes règles que les dépôts produits w3dts : gitflow, tests, TDD, YAGNI, SOLID, DRY, KISS.
- Consigner tous les échanges.
- Prioriser les idées.
- Respecter les six étapes déjà définies.

Livré : [CONTRIBUTING.md](../CONTRIBUTING.md), règles Cursor, workflows gitflow, ce journal, le backlog d’idées.

## État après ces échanges

Étape 1 en cours. Définition macro consignée. Prochaine production de l’étape : spécification, puis maquette DA.

## 2026-12-25 — Premier commit du dépôt

Le dépôt GitHub était vide. Premier commit poussé sur `main`, branche `develop` créée, `develop` définie comme branche par défaut.

Pas de PR : `main` et `develop` pointaient sur le même commit. La suite du travail passe par `feature/*` vers `develop`.

## 2026-12-25 — Début de l’étape 1

Décision : ouvrir le dossier des maquettes et commencer l’étape 1.

Livré :

- [etape-1.md](etape-1.md) — spécification de la maquette DA.
- [mocup/](mocup/README.md) — dossier des maquettes.

Prochaine production : la scène w3dts de la vallée néolithique.

## État après ces échanges

Étape 1 en cours. Définition et spécification consignées. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Références de l’auteur

Références données :

- **Banished :** survie d’un petit groupe jusqu’à un village autonome et florissant. Plaisir de la survie, puis de faire grandir la colonie en nombre et en capacité.
- **Civilization III, IV et V :** gestion du territoire, évolution culturelle et technologique, parties de plusieurs dizaines d’heures. La victoire contre les autres joueurs intéresse moins.

Conséquences consignées dans le [cadrage](cadrage.md) :

- le plaisir central est survivre, puis prospérer ;
- la croissance se mesure en habitants et en capacité ;
- le territoire se gère sur le lieu, sans conquête contre d’autres joueurs ;
- la partie vise une durée longue, solo.

## État après ces échanges

Étape 1 en cours. Références de plaisir consignées. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Direction artistique Nintendo

Décision d’auteur : fan des univers Nintendo pour la DA. Univers non réaliste, coloré, « simpliste ».

Conséquences consignées :

- langage visuel seulement, sans reprendre de personnages, logos ou mondes Nintendo ;
- 3D colorée, formes simples, lecture immédiate ;
- la palette néolithique devient vive : verts francs, terre chaude, ciel clair, feu orange ;
- le photoréalisme n’est plus la voie.

Mise à jour : [cadrage.md](cadrage.md), [etape-1.md](etape-1.md), [mocup/README.md](mocup/README.md).

## État après ces échanges

Étape 1 en cours. DA Nintendo consignée. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Personnages simplistes

Décision d’auteur : personnages simplistes, sans ultra-réalisme.

Première lecture trop pauvre : cela ne veut pas dire des bonhommes bâton.

Correction : personnages stylisés et simplifiés, avec corps, vêtements, coiffure et outil lisibles. Habitants du monde Nintendo-like, pas des bâtons, pas de l’ultra-réalisme.

Consigné dans le cadrage, la spécification d’étape 1 et le dossier des maquettes.

## État après ces échanges

Étape 1 en cours. Personnages stylisés consignés. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Prompts Gemini pour la DA

Décision : écrire des prompts Gemini pour produire des illustrations d’aide à la décision, avant la scène w3dts.

Livré : [mocup/prompts-gemini-da.md](mocup/prompts-gemini-da.md) — socle commun, vue jour, nuit, planche personnages, comparaison de caméra, zoom camp.

Ces images ne sont pas des assets du jeu.

## État après ces échanges

Étape 1 en cours. Prompts DA prêts. Prochaine production : générer les illustrations, puis trancher, puis maquette w3dts.

## 2026-12-25 — Illustrations Gemini reçues

Six planches reçues et rangées dans [mocup/illustrations/](mocup/illustrations/README.md).

Lecture proposée, non encore validée :

- le look coloré et les habitants stylisés tiennent ;
- jour et nuit du même lieu tiennent ;
- la vue haute lit mieux la colonie que le plan trop proche ;
- le ton est très cozy, à équilibrer plus tard avec la survie.

## État après ces échanges

Étape 1 en cours. Illustrations consignées. En attente de décision d’auteur sur la DA.

## 2026-12-25 — Cible DA acceptée, runtime à baisser

Décision d’auteur : les illustrations Gemini sont une bonne cible.

Réserve : il faudra probablement revoir à la baisse pour un jeu 3D navigateur.

Conséquence : la cible d’ambiance est figée. La maquette w3dts reprend palette, habitants et vue de colonie, avec moins de props, une végétation plus simple et moins de détail peint.

## État après ces échanges

Étape 1 en cours. Cible DA acceptée. Prochaine production : maquette w3dts allégée.

## 2026-12-25 — Prompts de niveau de détail 3D web

Demande : proposer des prompts à partir de la cible pour voir le détail 3D possible en temps réel navigateur.

Livré : [mocup/prompts-gemini-runtime-3d.md](mocup/prompts-gemini-runtime-3d.md) — triptyque A/B/C, puis nuit, personnages et zoom du niveau retenu.

## État après ces échanges

Étape 1 en cours. Prompts runtime prêts. Prochaine production : générer le triptyque des trois niveaux.

## 2026-12-25 — Planches runtime 3D reçues

Sept planches rangées dans [mocup/illustrations/runtime/](mocup/illustrations/runtime/README.md).

Lecture proposée, non encore validée :

- A reste charmant, trop dense si tout le décor suit ce niveau ;
- B est le compromis proposé pour le navigateur ;
- C lit la colonie, mais le lieu devient trop pauvre.

Ces images imitent de la 3D. Elles ne mesurent pas le coût réel w3dts.

## État après ces échanges

Étape 1 en cours. Planches runtime consignées. En attente de validation du niveau de détail.

## 2026-12-25 — Niveau B retenu

Décision d’auteur : le niveau B ne semble pas si mal. Il devient le budget visuel de la maquette 3D navigateur.

A reste trop dense. C reste trop pauvre.

## État après ces échanges

Étape 1 en cours. Budget B retenu. Prochaine production : maquette w3dts.

## 2026-12-25 — Test B lissé, sans low-poly

Demande : un test de rendu lissé, sans le côté low-poly.

Livré : prompt R7 dans [mocup/prompts-gemini-runtime-3d.md](mocup/prompts-gemini-runtime-3d.md). Budget B conservé. Facettes interdites.

## État après ces échanges

Étape 1 en cours. Budget B retenu. Test lissé à générer avant la maquette w3dts.

## 2026-12-25 — Image R7 reçue

Planche rangée : [mocup/illustrations/runtime/r7-niveau-b-lisse.jpg](mocup/illustrations/runtime/r7-niveau-b-lisse.jpg).

Constat : l’image est presque identique à `r2`. Le rendu lissé sans low-poly n’apparaît pas vraiment. Gemini a probablement suivi la référence jointe.

## État après ces échanges

Étape 1 en cours. Budget B retenu. Test lissé non concluant.

## 2026-12-25 — Relance B lissé reçue

Planche rangée : [mocup/illustrations/runtime/r8-relance-b-lisse.jpg](mocup/illustrations/runtime/r8-relance-b-lisse.jpg).

Constat : cette fois le rendu est lissé. Arbres ronds, collines douces, habitants sans facettes, lieu encore désirable.

Réserve : le camp a changé. Abris ronds, plus d’arbres, herbe et fleurs plus peintes que B.

Lecture proposée, non encore validée : garder le budget B, viser le lissage de `r8` pour la maquette w3dts.

## 2026-12-25 — Look B lissé retenu

Décision d’auteur : ok.

Conséquences :

- budget visuel B conservé ;
- maquette w3dts en rendu lissé, comme `r8`, sans facettes low-poly ;
- densité de `r8` écartée : trop d’arbres, herbe et fleurs trop peintes.

Prochaine production : la scène w3dts de la vallée néolithique.

## État après ces échanges

Étape 1 en cours. Budget B lissé retenu. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Comment modéliser la maquette

Demande : pratiquement, comment on modélise la suite.

Proposition, non encore validée : blockout dans w3dts. Terrain et rivière du moteur, camp et habitants en primitives lisses assemblées, matériaux couleur. Pas de Blender, Meshy ni GLB à cette étape. Les assets finaux restent à l’étape 5.

## 2026-12-25 — Méthode de blockout validée, sprint maquette

Décision d’auteur : la méthode de blockout est parfaite.

Demande : préparer le sprint d’implémentation de la maquette.

Livré : [mocup/sprint-maquette-da.md](mocup/sprint-maquette-da.md) — tickets `MDA-0` à `MDA-9`.

## État après ces échanges

Étape 1 en cours. Sprint maquette prêt. Prochaine production : `MDA-1`, socle Vite + canvas w3dts.

## 2026-12-25 — Illustrations retenues dans la documentation

Demande : utiliser les illustrations retenues pour illustrer le README et la documentation.

Livré : les planches retenues s’affichent dans [README.md](../README.md) et dans la documentation. Cible : `01`, `02`, `03`, `04`, `05`. Budget : `r2`, lissage `r8`, nuit `r4`, habitants `r5`, zoom `r6`. Les comparaisons A, C et `r7` restent dans la galerie runtime.

## État après ces échanges

Étape 1 en cours. Documentation illustrée. Prochaine production : `MDA-1`, socle Vite + canvas w3dts.

## 2026-12-25 — Titre et logo : Tison

Décision d’auteur : remplacer le titre de travail **Génération**.

Titre retenu : **Tison**. Un tison garde le feu d’un foyer à l’autre. Il tient le camp, la lignée et le temps long, sans nommer une seule ère.

Logo retenu : emblème d’un feu dans un cercle de pierres, plus le mot **Tison**. Fichiers : [`public/brand/`](../public/brand/).

Écartés pour collision proche : Lignée / Lignées, Braises, Génération, Millennia, Âtre, Foyer, Hearth / Kindling.

Conséquences :

- le dossier local et le dépôt Git restent `generation` ;
- l’id interne `generation_valley` reste inchangé ;
- la maquette 3D reste sans HUD de marque.

Livré : [identite.md](identite.md), logo SVG, titre et favicon de la maquette.

## État après ces échanges

Étape 1 en cours. Titre **Tison** et logo consignés. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Maquette DA w3dts

Demande : implémenter la maquette. w3dts via les paquets npm de production.

Livré : page Vite, canvas w3dts, vallée, rivière, camp, habitants, caméra de gestion, bascule Jour / Nuit.

Paquets : `@naanouff/w3dts-core` `0.0.38`, `@naanouff/w3dts-terrain` `0.0.28`, `@naanouff/w3dts-logger` `0.0.23`, `@naanouff/w3dts-input` `0.0.22`.

`MDA-1` à `MDA-8` faits. `MDA-9` attend la relecture de l’auteur. L’étape 2 n’est pas commencée.

## État après ces échanges

Étape 1 en cours. Maquette DA ouverte. L’auteur tranche le plaisir de regard.

## 2026-12-25 — Logo : piste 04 retenue

Quatre explorations plus travaillées : géométrique, linéaire, artisanal, symbole dynamique. Planche : [identite/explorations-logo.jpg](identite/explorations-logo.jpg).

Hésitation d’auteur entre 02 et 04. 02 faisait le pont du néolithique vers le futur.

Décision : **04. Symbole dynamique**. Priorité à la lisibilité et à la DA colorée.

Livré : SVG alignés sur 04 dans [`public/brand/`](../public/brand/), [identite.md](identite.md) mis à jour.

## État après ces échanges

Étape 1 en cours. Logo 04 retenu. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — SVG officiel du logo Tison

L’auteur fournit le SVG définitif du logo : flamme dégradée, cercle de pierres, mot **Tison** vectorisé.

Livré : [`public/brand/tison-logo.svg`](../public/brand/tison-logo.svg), plus l’emblème et le favicon dérivés du même dessin.

## État après ces échanges

Étape 1 en cours. Logo SVG officiel en place. Prochaine production : maquette DA dans w3dts.

## 2026-12-25 — Lit de rivière

L’auteur juge la maquette un bon point de départ. Le lit se lisait comme un ruban bleu irrégulier, avec un arbre dans l’eau.

Livré : tracé lissé, eau dans le chenal, berges de sable, arbres et rochers hors du lit.

`MDA-9` attend toujours la relecture de l’auteur.

## État après ces échanges

Étape 1 en cours. Lit de rivière repris. L’auteur tranche le plaisir de regard.

## 2026-12-25 — Elevation map et berges

L’auteur demande une elevation map : la rivière de la cuvette montait, descendait, puis remontait.

Contrainte ajoutée : pour lire les berges, le niveau **0** reste **sous** le plan d’eau. Le lit est sous l’eau, la berge traverse le plan d’eau, la terrasse du camp est au-dessus.

Planches : [elevation-map-proposee.png](mocup/elevation-map-proposee.png), [elevation-map-coupe-berges.png](mocup/elevation-map-coupe-berges.png). Pas encore posée dans la maquette.

## 2026-12-25 — Elevation map dans la maquette

L’auteur demande de tester la carte dans la maquette 3D.

Livré : thalweg nord-sud qui descend, plan d’eau au-dessus de 0, lit sous l’eau, berges qui sortent de la rivière, terrasse du camp. Bake toujours amorcé par `@naanouff/w3dts-terrain`. Caméra recentrée sur la terrasse.

`MDA-9` attend toujours la relecture de l’auteur.

## État après ces échanges

Étape 1 en cours. Elevation map visible dans la maquette, jour et nuit. L’auteur tranche le plaisir de regard.

## 2026-12-25 — Plateau du village et plafond 6 m

L’auteur annote la carte : plateaux hachurés de part et d’autre de la rivière, village à plat. Hauteur max **6 m** au lieu de 12.

Livré dans la maquette : plateau est pour le camp, plateau ouest en face, rives plus basses, plafond à 6 m. Coupe et carte mises à jour.

## État après ces échanges

Étape 1 en cours. Village sur plateau, relief plafonné à 6 m. L’auteur tranche le plaisir de regard.

## 2026-12-25 — Relief organique

L’auteur juge le terrain trop peu organique. La terre sous le village et les berges ne doivent pas être des meshes. Pour l’instant, le travail porte sur le relief, pas sur les détails du sol.

Livré : sol du camp et berges dans le heightfield, rivière en ruban d’eau seulement, landes plus vallonnées hors du pad du village, plafond toujours à 6 m. Cartes : [elevation-map-proposee.png](mocup/elevation-map-proposee.png), [elevation-map-coupe-berges.png](mocup/elevation-map-coupe-berges.png).

## État après ces échanges

Étape 1 en cours. Relief de vallée repris. L’auteur tranche le plaisir de regard.

## 2026-12-25 — Village plat et berges basses

L’auteur compare à l’artwork : relief moins prononcé, village entièrement sur du plat. Les berges font **20 à 60 cm** de haut.

Livré : pad du village coplanaire, berges basses dans le heightfield, landes douces autour. Le plan d’eau reste au-dessus du niveau 0. Cartes mises à jour.

## État après ces échanges

Étape 1 en cours. Village à plat, berges de 20 à 60 cm. L’auteur tranche le plaisir de regard.

## 2026-12-25 — Détails de sol

L’auteur juge le relief bien mieux. Prochaine étape : chemins, berges, variation de couleur dans l’herbe.

Méthode retenue : couleurs de sommets sur le heightfield, sans mesh de détail au sol, sans texture peinte. Plan : [mocup/details-sol.md](mocup/details-sol.md). Sprint : [mocup/sprint-details-sol.md](mocup/sprint-details-sol.md). Pas encore posé dans la maquette.

## État après ces échanges

Étape 1 en cours. Relief tenu. Sprint `MDS` prêt. L’auteur lance l’implémentation quand il le décide.

## 2026-12-25 — Sol peint sur le heightfield

L’auteur demande d’implémenter les détails de sol.

Livré : terre du village, chemins de terre battue, berges sable, variation d’herbe, par couleurs de sommets. Pas de mesh de détail au sol. Résolution du heightfield portée à 193 pour lire les chemins.

## État après ces échanges

Étape 1 en cours. Sol lisible dans la maquette, jour et nuit. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Finesse du sol

L’auteur juge le premier sol un bon début, trop loin du détail de l’artwork : herbe délavée, berges trop larges, clairière en aplat, chemins trop faibles.

Livré : herbe olive en taches, liseré de berge étroit, clairière au bord irrégulier, chemins plus sombres. Lumière de jour moins lavée pour garder le chroma. Résolution du heightfield portée à 257. Toujours sans mesh de détail au sol, sans brins ni fleurs.

## État après ces échanges

Étape 1 en cours. Sol repris pour retrouver la finesse de l’artwork. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Bords de sol au pixel

L’auteur constate, au zoom camp, des escaliers verts sur les bords de clairière. Il demande parfois une transition douce, parfois un bord franc.

Méthode retenue : un seul mesh de vallée ; masques évalués au pixel depuis la position monde ; fondu court sur la clairière ; bords plus francs sur chemins et berges. Pas de mesh de détail au sol.

Livré : graphe `ValleyGroundPBR`, fonction `valley_ground_look`, sommets de vallée blancs. Le contrat CPU des masques reste dans les tests.

## État après ces échanges

Étape 1 en cours. Bords de sol évalués au pixel. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Test Meshy de l’homme adulte

L’auteur dépose un essai Meshy : [mocup/models/caveman_adult_male.glb](mocup/models/caveman_adult_male.glb).

Constat : silhouette chibi lisible, plus habitant que les capsules. Texture cartoon. Palette sombre, fourrure lourde, métier peu lisible, fichier d’environ 7,1 Mo, rig et animations hors besoin de l’étape 1.

Décision d’auteur : consigner le test et le verdict, sans poser le GLB dans la maquette. La méthode de blockout reste. Les habitants GLB attendent l’étape 5. Note : [mocup/models/README.md](mocup/models/README.md).

## État après ces échanges

Étape 1 en cours. Test Meshy consigné, maquette inchangée. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Sol organique

L’auteur juge les bords nets, trop proches de coups de pinceau. Il demande un sol plus organique, comme l’artwork.

Livré : clairière en lobes d’usage, anses d’herbe, chemins plus larges près du feu et des portes, teinte de terre usée, berge irrégulière, terre marbrée. Toujours un seul mesh, masques au pixel, sans brins ni fleurs.

## État après ces échanges

Étape 1 en cours. Sol organique posé dans la maquette. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Sol en taches

L’auteur constate que le sol n’a pas encore le rendu en taches de l’artwork.

Livré : herbe en plaques sombres et claires, clairière en taches de terre avec herbe restante, chemins en taches d’usure. Toujours un seul mesh, masques au pixel, sans brins ni fleurs.

## 2026-12-25 — Relief aux transitions de tache

L’auteur trouve les taches pas mal, et demande un relief de normale à chaque transition, pour voir.

Livré : les mêmes masques portent une hauteur de tache. Le shader en tire une normale et la branche sur le PBR. Le heightfield ne change pas. Le village reste à plat.

L’auteur aime ce relief et le garde.

## État après ces échanges

Étape 1 en cours. Relief de lumière aux transitions de tache gardé. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Ombres et HBAO

L’auteur valide le jour et la nuit. Il constate que les ombres manquent, et demande aussi le HBAO.

Livré : ombres directionnelles simples sur la vallée, soleil hors zénith pour qu’elles restent lisibles. Le graphe de la maquette ajoute le HBAO. Les lumières sont rattachées à la scène pour que leur transformée monde suive le soleil. Le ciel jour / nuit accepté reste.

## État après ces échanges

Étape 1 en cours. Ombres simples et HBAO posés. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Cycle automatique de la skybox

L’auteur garde la bascule jour / nuit, et demande en plus le cycle automatique de la skybox.

Livré : l’heure du ciel avance toute seule, le soleil, les ombres, le feu et le dégradé suivent. Les boutons Jour et Nuit sautent encore aux heures acceptées, 11 h et 22 h. Un jour de maquette dure huit minutes.

## État après ces échanges

Étape 1 en cours. Cycle de skybox posé, bascule jour / nuit conservée. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Herbe dense en relief

L’auteur demande de l’herbe en relief sur la prairie : plus l’herbe du terrain est sombre, plus l’herbe est haute. Il précise ensuite un champ dense, comme une prairie couverte.

Livré : un champ de brins sur l’herbe peinte. La hauteur suit la luminance du sol. Pas de brin sur la terre du village, les chemins, les berges ni l’eau. Le heightfield ne bouge pas. Le relief de tache reste.

## État après ces échanges

Étape 1 en cours. Herbe dense en relief posée. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Plan d’optimisation de l’herbe

L’auteur demande comment un jeu comme Zelda limite le coût de l’herbe, puis un plan d’amélioration.

Constat : le champ actuel est un mesh unique, trop lourd au chargement et en mémoire. La vue de gestion voit toute la vallée : on ne peut pas couper l’herbe lointaine comme dans un jeu à hauteur d’homme.

Plan : touffe instanciée, cases hors-champ, LOD selon le zoom, densité utile seulement si le look le permet. Vent et package végétation restent hors passe. Implémentation non commencée.

## État après ces échanges

Étape 1 en cours. Plan d’optimisation de l’herbe consigné. `MDS-3` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Herbe instanciée

L’auteur valide le plan d’optimisation et demande de commencer.

Livré : une touffe unique, répétée par instances w3dts. Hauteur et couleur par instance. La vallée est découpée en cases. Au zoom camp, les cases lointaines passent en couche plus légère. En vue de gestion, le tapis reste dense. En vue de gestion, le p95 de frame revient près de 10 ms.

## État après ces échanges

Étape 1 en cours. Herbe instanciée posée. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Inventaire de l’artwork r8

L’auteur demande la liste de tous les assets et personnages présents dans [mocup/illustrations/runtime/r8-relance-b-lisse.jpg](mocup/illustrations/runtime/r8-relance-b-lisse.jpg).

Livré : [mocup/illustrations/runtime/r8-inventaire.md](mocup/illustrations/runtime/r8-inventaire.md) — cinq habitants, trois huttes, feu, stocks, séchoir, lieu, végétation, rochers, ciel. Planche d’aide à la décision. Pas des assets du jeu. Densité de `r8` toujours écartée.

## État après ces échanges

Étape 1 en cours. Inventaire `r8` consigné. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Prompts fond blanc des assets r8

L’auteur demande un prompt sur fond blanc pour chaque asset de `r8`. Les personnages restent de côté.

Livré : [mocup/prompts-gemini-assets-r8.md](mocup/prompts-gemini-assets-r8.md) — socle commun, un prompt par asset de l’inventaire, hors habitants. Images d’aide à la décision. Pas des assets du jeu.

## État après ces échanges

Étape 1 en cours. Prompts d’assets `r8` prêts. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Couleur et longueur des brins

L’auteur demande que la couleur et la longueur des brins suivent l’herbe peinte du terrain : plus le sol est sombre, plus l’herbe est longue.

Livré : les brins prennent le look live du sol, plus le vert menthe éclairci. La hauteur suit la luminance de cette peinture. Village, chemins, berges et eau restent dégagés.

## État après ces échanges

Étape 1 en cours. Couleur et longueur des brins calées sur le sol. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Terre nue et vent dans l’herbe

L’auteur refuse l’herbe dans la terre, puis demande d’animer le champ avec des ondes de vent, comme un champ de blé au printemps.

Livré : plus aucun brin dans la clairière, les chemins, les berges ni l’eau. Le vertex shader couche les brins en ondes voyageuses. La prairie reste dense hors de la terre.

## État après ces échanges

Étape 1 en cours. Terre du camp nue, herbe animée par le vent. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Lumière de l’herbe des deux côtés

L’auteur constate qu’un côté de la vallée rend la prairie claire et l’autre sombre, puis demande de corriger.

Livré : les normales vers le ciel restent vers le ciel sur les deux faces des brins. La prairie garde la même lecture de jour en tournant la caméra. Le sol, vu d’une seule face, ne change pas.

## État après ces échanges

Étape 1 en cours. Herbe éclairée des deux côtés. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Planches d’assets r8 dans la documentation

L’auteur envoie les fiches fond blanc des assets de `r8`, puis demande de bien les exploiter dans la documentation.

Livré : vingt-trois fiches rangées dans [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md), une par asset hors habitants. L’[inventaire r8](mocup/illustrations/runtime/r8-inventaire.md) montre chaque fiche à côté de son identifiant. La spécification, le cadrage, le sol et les index s’en servent pour lire le camp, le lieu et la terre. Ce ne sont pas des assets du jeu. La maquette reste en blockout.

Encore absents : personnages, ciel `r8-c1`, lumière `r8-c2`.

## État après ces échanges

Étape 1 en cours. Fiches d’assets `r8` rangées et affichées. Ciel et lumière encore absents. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Budget tri / quad des fiches r8

L’auteur demande le budget triangles / quads de chaque prop, puis de l’ajouter aux fiches d’assets.

Livré : chaque fiche de [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md) porte son plafond. L’[inventaire r8](mocup/illustrations/runtime/r8-inventaire.md) reprend les mêmes chiffres. Un quad d’auteur = 2 triangles GPU. Sol, colline, rivière, ciel et lumière : 0 mesh de prop. Les props hors herbe restent vers 20 200 tris en densité B. L’herbe de la maquette reste le coût dominant, 641 224 tris. La maquette reste en blockout.

## État après ces échanges

Étape 1 en cours. Budget tri / quad porté sur les fiches `r8`. Ciel et lumière encore absents. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Plan d’atelier UI de la maquette

L’auteur demande un plan d’UI/UX pour gérer la maquette : lumière jour / nuit / cycle, densité d’herbe et draw distance, frame debug et FPS. Il retient ensuite un panneau d’atelier discret et masquable, avec pause et curseur d’heure, masque et vent d’herbe, ombres et HBAO, presets caméra, persistance navigateur.

Livré : [mocup/atelier-ui.md](mocup/atelier-ui.md) et [mocup/sprint-atelier-ui.md](mocup/sprint-atelier-ui.md). Tickets `MUI-0` consigné. Implémentation à venir. L’atelier reste hors HUD de jeu : Masquer rend la vallée à nu pour la relecture DA.

## État après ces échanges

Étape 1 en cours. Plan et sprint de l’atelier UI consignés. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Atelier UI de la maquette

L’auteur valide le plan et demande l’implémentation.

Livré : panneau d’atelier masquable. Auto, Jour, Nuit, pause et curseur d’heure. Herbe visible, densité, draw distance et vent. Ombres et HBAO. Vue de gestion, zoom camp, reset. Compteur FPS. Les réglages restent dans le navigateur. Masquer rend la vallée à nu.

## État après ces échanges

Étape 1 en cours. Atelier UI posé. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Foyer r8 sans flammes

L’auteur remplace la fiche du foyer par une version sans feu, plus simple à modeler.

Livré : [mocup/illustrations/assets-r8/r8-f1-foyer.png](mocup/illustrations/assets-r8/r8-f1-foyer.png) montre le cercle de pierres et le bois croisé, sans flammes ni fumée. L’inventaire, les prompts et les fiches suivent. Sur `r8`, le feu central garde ses flammes. La maquette reste en blockout.

## État après ces échanges

Étape 1 en cours. Fiche `r8-f1` sans flammes. Ciel et lumière encore absents. `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Huttes de la maquette

L’auteur demande de remplacer les huttes de blocking par les modèles.

Livré : les trois abris du camp portent les GLB `r8-h1`, `r8-h3` et `r8-h2`. Chaque mesh applique la rotation du nœud glTF, se pose au sol, et garde sa texture. Le feu, les stocks, les arbres et les habitants restent en primitives. Les autres props `r8` attendent.

## État après ces échanges

Étape 1 en cours. Huttes `r8` posées dans le camp. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Huttes un peu dans le sol

L’auteur demande de descendre un tout petit peu les huttes dans le sol.

Livré : chaque hutte s’enfonce de 8 cm. La base n’est plus pile sur le plan du village.

## État après ces échanges

Étape 1 en cours. Huttes `r8` légèrement enfoncées. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Blocking remplacé par les assets r8

L’auteur demande de remplacer le blocking par les assets IA, comme pour les huttes.

Livré : le foyer `r8-f1`, le tas de bûches `r8-s2`, les paniers `r8-s4`, les arbres `r8-v1` et les blocs `r8-r1` prennent la place des primitives. La flamme et la lumière du feu restent, hors mesh. Les habitants restent en capsules : aucun GLB `r8` de personnage. L’herbe garde le champ instancié. Fagot, petit tas, séchoir, aire, pierre de taille, buissons, fleurs et cailloux attendent : ils n’avaient pas de blocking à remplacer.

## État après ces échanges

Étape 1 en cours. Blocking du camp, des arbres et des rochers remplacé par les GLB `r8`. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Six corps types pour les habitants

L’auteur propose d’avancer sur les personnages : six avatars types, sans vêtement — homme et femme, adulte, adolescent, enfant. Les vêtements viendraient par-dessus, adaptés aux ères. Chaque avatar serait un humanoïde skinné, tous avec le même squelette.

Lecture : le découpage corps / vêtement tient pour une colonie qui traverse les ères. Le même squelette sert les animations. Les proportions d’os suivent l’âge et le sexe. En jeu, le métier reste lisible par le vêtement, la coiffure et l’outil, comme dans le [cadrage](cadrage.md). Les corps nus restent une base de modelage. Les planches `03` et `r5` montrent déjà adulte homme, adulte femme et enfant ; l’adolescent est nouveau. `r8` ne montre que des adultes.

Proposition, non encore validée. La maquette garde les capsules. Les GLB d’habitants restent hors maquette jusqu’à l’étape 5, sauf décision contraire. Prochaine piste d’aide à la décision : fiches fond blanc des six corps, puis un essai skinné.

## État après ces échanges

Étape 1 en cours. Proposition de six corps types ouverte. Habitants de la maquette toujours en capsules. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Fiches des corps types

L’auteur demande une fiche pour travailler les personnages, comme pour les assets.

Livré : [mocup/prompts-gemini-personnages.md](mocup/prompts-gemini-personnages.md) — socle commun, six prompts, un corps à la fois. Fond blanc, T-pose, face profil dos. Short de modelage uni, sans vêtement de camp, sans métier, sans outil. Références : planches `03` et `r5`. Images d’aide à la décision. Pas des assets du jeu. La maquette garde les capsules.

## État après ces échanges

Étape 1 en cours. Prompts des six corps types prêts. Habitants de la maquette toujours en capsules. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Fiches des corps types reçues

L’auteur envoie les six planches de corps types, puis demande de les ranger et de découper face, profil et arrière.

Livré : [mocup/illustrations/corps-types/](mocup/illustrations/corps-types/README.md) — six fiches, dix-huit vues. Adulte et adolescent restent proches. L’enfant se lit à la tête et aux membres. Les adultes sont plus longs que les planches `03` et `r5`. Images d’aide à la décision. Pas des assets du jeu. La maquette garde les capsules.

## État après ces échanges

Étape 1 en cours. Six fiches de corps types rangées. Habitants de la maquette toujours en capsules. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Feu de camp en particules

L’auteur demande d’utiliser les particules pour le feu du feu de camp.

Livré : le foyer `r8-f1` garde le cercle de pierres et le bois croisé. La flamme et la fumée viennent de `@naanouff/w3dts-particles` `0.1.5` : deux émetteurs, billboards cylindriques, passe transparente. La lumière ponctuelle du feu reste, surtout utile la nuit.

## État après ces échanges

Étape 1 en cours. Feu de camp en particules w3dts. Habitants de la maquette toujours en capsules. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Feu cartoon, transparence et tempo

L’auteur voit des problèmes de transparence, un feu trop peu cartoon, et une animation trop rapide pour le feu et la fumée.

Livré : le graphe de particules reprend l’alpha d’instance, un masque plus net et des aplats de couleur. La flamme reste orange, la fumée laisse voir le camp. Le feu et la fumée montent plus lentement.

## État après ces échanges

Étape 1 en cours. Feu de camp en particules, plus cartoon, plus lent, transparence relue. Habitants de la maquette toujours en capsules. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Carré de transparence du feu

L’auteur voit encore un rectangle sombre autour de la fumée et des flammes.

Cause : le HBAO lisait les normales des billboards transparents, puis assombrissait toute la carte carrée.

Livré : le HBAO se calcule sur le G-buffer opaque. La flamme et la fumée se dessinent ensuite, sans tampon de normales. Le contact au sol du HBAO reste.

## État après ces échanges

Étape 1 en cours. Feu de camp sans carré de transparence. Habitants de la maquette toujours en capsules. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Corps adultes dans la maquette

L’auteur demande de remplacer le blocking de l’homme et de la femme adultes.

Livré : les quatre adultes du camp portent les GLB `corps-h-adulte` et `corps-f-adulte`. Le porteur de bois et le chasseur sont des hommes. La cueilleuse et la personne au feu sont des femmes. L’enfant reste en capsule. Les corps gardent la pose de modelage, bras ouverts. Copies runtime : `public/models/`.

## État après ces échanges

Étape 1 en cours. Adultes de la maquette en corps types. L’enfant reste en capsule. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Respiration de l’homme

L’auteur demande d’utiliser l’animation de respiration normalement présente sur l’homme.

Livré : le porteur de bois et le chasseur jouent en boucle `Short_Breathe_and_Look_Around` du GLB `corps-h-adulte`, avec skinning GPU w3dts. Les femmes restent en pose de modelage : leur GLB n’a pas ce clip. L’enfant reste en capsule.

## État après ces échanges

Étape 1 en cours. Hommes de la maquette en respiration. Femmes encore en pose de modelage. L’enfant reste en capsule. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Idle retargeté sur les femmes

L’auteur demande de retargeter l’idle sur les autres types de personnage.

Livré : la cueilleuse et la personne au feu jouent le même `Short_Breathe_and_Look_Around`, retargeté par nom d’os depuis `corps-h-adulte`. Les rotations suivent l’écart de pose de bind. Les hanches gardent le déplacement relatif. L’enfant reste en capsule.

## État après ces échanges

Étape 1 en cours. Adultes de la maquette en idle retargeté. L’enfant reste en capsule. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Six corps types dans la maquette

L’auteur indique que tous les types de personnage sont disponibles, et demande de finaliser le remplacement du blocking.

Livré : le camp porte les six GLB de corps types, un de chaque. La personne au feu est une femme adulte. Le porteur de bois est un homme adolescent. La cueilleuse est une femme adolescente. Le chasseur est un homme adulte. Les deux enfants portent le garçon et la fille. Plus aucune capsule. Tous jouent `Short_Breathe_and_Look_Around`, retargeté depuis l’homme adulte. Les GLB sortant tous vers 1,9 m, les adolescents sont à 0,9 et les enfants à 0,72. Copies runtime : `public/models/`.

## État après ces échanges

Étape 1 en cours. Six corps types dans la maquette, idle retargeté. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Semis de prairie

L’auteur demande, de la même façon que l’herbe mais en plus petite quantité, de faire apparaître des petits cailloux, des buissons, des pierres et des fleurs dans l’herbe sur le terrain.

Livré : un semis instancié pose `r8-r2`, `r8-v2`, `r8-l3` et `r8-v4` seulement là où l’herbe pousse. La terre du village, les chemins, les berges et l’eau restent nues. La densité reste loin sous celle des brins, et loin sous celle de `r8`. Copies runtime : `public/models/`.

## État après ces échanges

Étape 1 en cours. Semis de prairie dans la maquette. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Vent sur les fleurs, les buissons et les arbres

L’auteur demande si l’on peut animer les marguerites, les buissons et les arbres, puis dit d’essayer. Les GLB `r8` de végétation n’ont ni squelette ni clip.

Livré : le même vent que l’herbe couche les fleurs, les buissons et le feuillage des arbres. La base reste plantée. Les fleurs bougent le plus, les buissons moins, les arbres surtout en cime. Cailloux, pierres, rochers et huttes restent immobiles. La case Vent de l’atelier coupe aussi ce vent.

## État après ces échanges

Étape 1 en cours. Vent sur les fleurs, les buissons et les arbres. `MUI-5`, `MDS-3`, `MHP-5` et `MDA-9` attendent la relecture de l’auteur.

## 2026-12-25 — Relecture de la maquette DA

L’auteur valide les quatre relectures encore ouvertes :

- `MDA-9` — maquette DA d’ensemble ;
- `MDS-3` — sol, taches, herbe ;
- `MHP-5` — densité et coût du champ d’herbe ;
- `MUI-5` — atelier masquable.

Le critère de passage de l’étape 1 tient : la maquette donne envie de poser les yeux sur le lieu et d’y jouer plus tard. L’étape 2 n’est pas commencée.

Restent hors de cette validation, sans la bloquer : vêtements et outils des habitants, stocks de peaux et de nourriture, GLB `r8` encore hors scène, fiches ciel et lumière, option isométrique, ton des crises.

## État après ces échanges

Étape 1 : maquette DA validée. L’étape 2 attend d’être ouverte.

## 2026-12-25 — Navmesh et déplacement aléatoire

L’auteur demande le prochain plan : exploiter le package navmesh pour le déplacement des personnages, en commençant par une marche aléatoire.

Décision : rester en étape 1. Le déplacement sert la relecture du camp, hors boucle de jeu. Le navmesh calcule les trajets. Les agents suivent le chemin. Premier jet : les six habitants du camp, zone marchable du village, clip `Walking`, idle à l’arrêt.

Livré : [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md), [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md). Tickets `NMH-1` à `NMH-6` à faire. Branche prévue : `feature/etape-1-navmesh-habitants`.

Hors de ce premier jet : marche dans toute la vallée, évitement entre habitants, `Running`, overlay de debug, FSM de patrouille, physique de colonie.

## État après ces échanges

Étape 1 : maquette DA validée. Plan et sprint navmesh habitants prêts. L’étape 2 n’est pas commencée.

## 2026-12-25 — Paufinage ciel, météo et rivière

Avant d’ouvrir l’étape 2, l’auteur demande de paufiner la maquette : pas de nuage dans la skybox, étoiles de nuit sans scintillement, premiers tests de météo (pluie, brouillard, neige) avec impact sur l’atmosphère et le terrain, et une eau de rivière travaillée.

Livré : skybox sans nuage, étoiles immobiles, rivière animée par un graphe d’eau, atelier météo Clair / Pluie / Brouillard / Neige. La pluie mouille le sol, la neige le blanchit, le brouillard voile le lointain. Ce sont des essais de relecture, pas une simulation de jeu.

## État après ces échanges

Étape 1 : maquette DA validée. Paufinage ciel, météo et rivière posé. L’étape 2 n’est pas commencée.

## 2026-12-26 — Pluie et neige sur la vallée

L’auteur constate que la pluie et la neige ne tombent que sur une bande étroite. L’émetteur partage le même tirage pour décider l’émission et l’angle de chute : avec un faible taux, toutes les gouttes partent dans la même direction.

Livré : la pluie et la neige tombent sur la vallée visible, plus seulement sur le camp. Ce sont toujours des essais de relecture.

## État après ces échanges

Étape 1 : maquette DA validée. Paufinage ciel, météo et rivière posé. La pluie et la neige couvrent la vallée. L’étape 2 n’est pas commencée.

## 2026-12-26 — Plan des flaques de pluie

L’auteur demande si des flaques peuvent apparaître pendant la pluie, dans l’herbe et dans la terre, via le système de décalque. Le moteur a déjà `DecalComponent` et une passe `02b_Decals`. Le `layerMask` n’est pas lu. Un masque de layer, s’il existait, laisserait le sol caché sous les brins.

Décision : essai dans la maquette, seulement sous Pluie, seulement sur la terre nue — village, chemins, berges. L’herbe reste en place, sans trouée.

Livré : [mocup/flaques-pluie.md](mocup/flaques-pluie.md), [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md). Ticket `MFP-0` consigné. Tickets `MFP-1` à `MFP-4` à faire. Branche prévue : `feature/etape-1-flaques-pluie`.

Hors de ce premier jet : flaques dans l’herbe, reflet PBR, boue simulée, assets d’étape 5.

## 2026-12-26 — Flaques de pluie posées

L’auteur demande d’implémenter les flaques dans la branche actuelle, `feature/etape-1-atelier-ui`.

Livré : douze décalques w3dts sur la terre nue du village, des chemins et des berges. Ils n’apparaissent que sous Pluie. L’herbe, le temps clair, le brouillard et la neige restent sans flaque. Le sol mouillé actuel tient. Tickets `MFP-1` à `MFP-3` posés. `MFP-4` attend la relecture de l’auteur.

Hors de cette passe : flaques dans l’herbe, reflet PBR, boue simulée, assets d’étape 5.

## 2026-12-26 — Flaques cartoon, reflet du ciel

L’auteur demande des flaques plus cartoon, avec un reflet du ciel. Le décalque n’écrit que l’albédo.

Livré : texture procédurale cyan, liseré bleu, taches blanches de ciel. Toujours seulement sous Pluie, sur la terre nue. `MFP-4` attend encore la relecture de l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Paufinage ciel, météo et rivière posé. La pluie et la neige couvrent la vallée. Flaques de pluie cartoon posées sous Pluie, sur la terre nue, relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Rivière plus basse, plus large

L’auteur finalise la rivière : transparence, reflet, écume de berge, courant dans le sens du lit, quelques pierres dans le lit. L’eau s’arrêtait avant les rives, puis elle passait au-dessus des berges.

Livré : plan d’eau baissé de 50 cm, lit abaissé avec lui, berges et prairie tenues. Le plan dépasse les berges pour rejoindre les rives. L’eau reste transparente, le courant suit le lit, l’écume se pose sur les berges, quelques pierres restent dans le lit.

## 2026-12-26 — Berges tenues sous le plan baissé

L’auteur constate que le niveau d’eau n’a pas baissé. Le lit et le pied des berges avaient suivi le plan : la rive restait à la même hauteur relative.

Livré : berges et prairie restent sur l’ancien profil. Seul le lit se creuse sous le plan baissé. L’eau siège environ 50 cm sous l’ancienne ligne de rive, et les berges se lisent au-dessus de l’eau.

## 2026-12-26 — Rides, fond déformé, caustiques

L’auteur valide la hauteur d’eau. Les ondulations restaient des bandes régulières, le fond ne se déformait pas, et le temps clair n’avait pas de caustiques.

Livré : rides organiques sur un plan d’eau découpé en travers, réfraction du lit et des pierres, caustiques seulement sous Clair. Pluie, brouillard et neige les éteignent.

## État après ces échanges

Étape 1 : maquette DA validée. Rivière baissée, rides organiques, relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Flaques d’eau PBR, plus de tas de neige

L’auteur constate que les flaques cartoon, cyan et taches blanches, ressemblent à des tas de neige. Le reflet doit venir de la roughness PBR et du ciel dans l’eau.

Livré : meshes d’eau transparents, albédo sombre, roughness basse, IOR `1.33`. Le ciel se reflète par l’IBL. Toujours seulement sous Pluie, sur la terre nue. Clair les éteint. `MFP-4` attend encore la relecture de l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Flaques d’eau PBR posées sous Pluie, sur la terre nue, relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Flaques variées, relief de bord

L’auteur valide le rendu d’eau. Il demande d’éviter n fois la même flaque, et d’ajouter un petit relief de normale sur le bord.

Livré : une graine stable par flaque, silhouette procédurale unique, nmap de bord. Toujours seulement sous Pluie, sur la terre nue. `MFP-4` attend encore la relecture de l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Flaques d’eau PBR variées, relief de bord, relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Écume de berge, profondeur, terre mouillée

L’auteur demande de l’écume au contact des berges, une eau cristalline et bleue sur les bords et plus verdâtre au centre, et une terre plus foncée sous l’eau jusqu’au niveau des berges.

Livré : écume au contact des rives, transparence et couleur selon la profondeur, lit et pied de berge assombris jusqu’à la ligne d’eau.

## 2026-12-26 — Grosses pierres dans les virages

L’auteur veut masquer un peu le changement de direction de l’eau. Il marque trois virages. Il demande ensuite des tailles et des rotations plus organiques, et de l’écume au contact de ces pierres.

Livré : un gros bloc `r8-r1` sur l’extérieur de chaque virage marqué, taille et rotation variées, écume autour du contact avec l’eau.

## 2026-12-26 — Nénuphares sur la rivière

L’auteur a ajouté l’asset `r8-v6-nenuphar`. Il demande d’en poser quelques-uns sur l’eau. Il précise ensuite que, contrairement aux autres plantes, ils ne bougent pas avec le vent, mais avec les ondulations de l’eau.

Livré : quelques nénuphares `r8-v6` flottent sur la rivière, hors des pierres de virage. Chaque pad suit les mêmes rides que le plan d’eau. Le vent de la prairie ne les couche pas.

## 2026-12-26 — Iris et joncs le long des berges

L’auteur demande des iris et des joncs le long des berges. Il précise ensuite que ce sont des plantes semi-aquatiques, plus proches de l’eau, avec de l’aléatoire de taille et de rotation. Les joncs peuvent mesurer jusqu’à 2 m.

Livré : iris `r8-v5` et joncs `r8-v7` au bord de l’eau, pieds parfois dans le haut-fond. Tailles et rotations variées. Les joncs vont jusqu’à près de 2 m. Le vent de la prairie les couche.

## État après ces échanges

Étape 1 : maquette DA validée. Rivière : écume, profondeur, terre mouillée, pierres de virage, nénuphares, iris et joncs, relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Sapin et petite forêt

L’auteur demande d’ajouter le sapin comme type d’arbre. Il précise ensuite que les assets de terrain peuvent jouer sur l’aléatoire de position, de rotation et d’échelle, et qu’une petite forêt est permise.

Livré : le sapin `r8-v8` pousse à côté du feuillu `r8-v1`. Une petite forêt mixte tient la colline gauche, avec des arbres isolés ailleurs. Position, rotation et échelle varient. Les blocs `r8-r1` suivent le même aléatoire. Les arbres restent hors du village, des berges et de l’eau. Le vent couche toujours le feuillage.

## État après ces échanges

Étape 1 : maquette DA validée. Sapin et petite forêt mixte posés, relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Branches fusionnées supprimées

L’auteur constate que le gitflow n’a pas supprimé la branche fusionnée. Les branches de tête doivent disparaître au merge. Seules `main` et `develop` sont protégées.

Livré : GitHub supprime désormais la branche de tête au merge. `main` et `develop` sont protégées. `feature/etape-1-atelier-ui` est retirée après la PR #1. [CONTRIBUTING.md](../CONTRIBUTING.md) garde la règle de suppression.

## État après ces échanges

Étape 1 : maquette DA validée. Gitflow : branches fusionnées supprimées, `main` et `develop` protégées. L’étape 2 n’est pas commencée.

## 2026-12-26 — Navmesh habitants posé

L’auteur demande de préparer la branche et de commencer l’implémentation du déplacement aléatoire.

Livré sur `feature/etape-1-navmesh-habitants` : paquets navmesh, agents et animation ; bake du pad du village ; six agents ; destinations au hasard, pause, clip `Walking`, yaw, collage au sol. Un triangle entre si son centroïde est marchable, pour que les poses près d’un stock restent sur le mesh. Tickets `NMH-1` à `NMH-5` posés. `NMH-6` attend la relecture de l’auteur.

Hors de cette passe : marche dans toute la vallée, évitement, `Running`, overlay de debug, étape 2.

## État après ces échanges

Étape 1 : maquette DA validée. Déplacement aléatoire des habitants posé, `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Overlays atelier du navmesh

L’auteur demande, dans l’UI atelier, des toggles pour afficher ou cacher le navmesh, les champs de vision des agents et leurs waypoints restants.

Décision : trois cases Debug, coupées au premier chargement, pour garder le look DA. Le fil bleu du mesh est relevé de 8 cm, pour rester lisible sur le terrain. Les cônes jaunes et les chemins orange se lisent au zoom camp. Les réglages restent dans le navigateur.

Livré sur `feature/etape-1-navmesh-habitants` : toggles Navmesh, Vision, Waypoints ; persist `tison.mocup.atelier`. `NMH-6` attend encore la relecture de la marche. `NMH-7` pose ces overlays.

## État après ces échanges

Étape 1 : maquette DA validée. Déplacement aléatoire des habitants posé, `NMH-6` relecture auteur. Overlays atelier du navmesh posés. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH-6 : rayon, courbe, regard

L’auteur relit la marche et note trois écarts.

- Les agents n’ont pas de rayon de corps. `arrivalRadius` 0,18 m ne sert qu’à l’arrivée. Le mesh traite un point. Les trous des huttes collent presque aux murs ; le tas de bûches n’est exclu que sur 0,5 m, alors que le GLB dépasse 0,7 m.
- Un chemin de camp suit les centres de triangles : 33 waypoints, une trentaine de virages d’environ 70°, gauche puis droite. Le yaw du corps saute vers le prochain point.
- Le regard tourne toute la racine. Les os `neck` et `Head` existent sur les six corps. `solveTwoBoneIk` du paquet animation reste une IK de positions, à poser après le clip.

Ouvert pour la suite de `NMH-6` : rayon d’agent et trous élargis, chemin lissé, regard tête et cou borné. Rien n’est encore implémenté.

## État après ces échanges

Étape 1 : maquette DA validée. Relecture `NMH-6` : rayon, courbe et regard encore ouverts. Overlays atelier posés. L’étape 2 n’est pas commencée.

## 2026-12-26 — Correctifs NMH : rayon, courbe, regard

L’auteur demande d’ajouter ces correctifs au sprint, puis de les implémenter.

Décisions :

- Rayon de corps unique `0,28 m`. Les trous du foyer, des huttes, des stocks, des rochers, de l’eau et du bord du pad s’élargissent de ce rayon. Les emprises des stocks suivent les GLB.
- Le chemin des centres de triangles se tend par ligne de vue. Le corps suit ce chemin ; le yaw s’interpole.
- Pendant la marche, la tête et le cou prennent l’écart de regard, bornés. À l’arrêt, l’idle de respiration garde le regard.

Livré sur `feature/etape-1-navmesh-habitants` : tickets `NMH-8`, `NMH-9`, `NMH-10`. Trois poses du camp ont été décalées pour rester sur le mesh élargi. `NMH-6` attend encore la relecture de l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Rayon de corps, courbe lissée et regard de tête posés. `NMH-6` relecture auteur. Overlays atelier posés. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : emprise, Bézier, collisions

L’auteur relit encore la marche.

Demandes immédiates :

- Dessin debug du cercle d’emprise au sol.
- Virages en Bézier, le zigzag ayant disparu.
- Les agents s’arrêtent après une certaine période.
- Collisions encore avec les huttes, les grosses pierres et les buissons.

Plus tard : raccourcir la vision sous pluie, brouillard ou neige, et la nuit. Cette idée reste dans le backlog.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-11` à `NMH-14`. Les emprises des huttes suivent les GLB. Les pierres suivent leur pose réelle. Les buissons du pad sont exclus. Un triangle n’entre que si sommets et centroïde sont marchables. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Emprise debug, virages Bézier, reprise de marche et écart des obstacles posés. Vision météo et heure reportée. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : emprise, glisse, allure

L’auteur relit encore la marche.

Demandes :

- Augmenter l’emprise au sol de 50 à 100 %.
- Dans les virages, les agents glissent.
- Ajouter une transition entre marche et idle.
- Au demi-tour, l’agent glisse : le déplacement ne se fait que lorsqu’il est dans la direction de son déplacement.

Décisions :

- Rayon de corps `0,49 m`, 75 % de plus que `0,28 m`. La grille du pad passe à `0,25 m` pour garder les couloirs connexes.
- Le corps pivote d’abord. Le pas n’avance que si l’écart de lacet reste sous environ 18°.
- `Blend1DMixer` mélange `Walking` et l’idle sur environ 0,28 s. Le pivot sur place reste en idle.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-15` à `NMH-17`. Une pose d’enfant a été décalée. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Emprise élargie, pas dans l’axe du corps et transition marche / idle posés. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : traversée et herbe

L’auteur relit encore les habitants.

Demandes :

- Deux agents ne doivent pas pouvoir se traverser.
- Si possible, quand ils marchent ou courent dans l’herbe, elle plie sous leurs pieds.

Décisions :

- Après le suivi de chemin, deux corps trop proches s’écartent d’un diamètre, `0,98 m`, en restant sur le mesh.
- L’herbe de prairie se plie et s’abaisse sous les pieds. La terre du camp n’a pas d’herbe. Le clip `Running` reste hors sprint ; le pli suit la pose.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-18` et `NMH-19`. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Écart entre habitants et pli de l’herbe sous les pieds posés. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : plan hors thread principal

L’auteur constate des drops de frame. Les calculs de route n’ont pas besoin du thread principal.

Demandes :

- Sortir ces calculs du thread principal, un ou plusieurs workers.

Décisions :

- Un worker possède une copie du mesh et calcule destination, `findPath`, lissage et Bézier. Six habitants n’ont pas besoin d’un second worker.
- Le thread principal ne bloque pas : l’habitant attend la réponse, puis marche. Une réponse trop ancienne est ignorée.
- L’écart entre corps reste sur le thread principal, dans la même frame, pour que deux habitants ne se traversent pas.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-20`. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Plan de marche hors thread principal posé. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Cascades d’ombres CSM

L’auteur demande d’intégrer les shadow cascades de w3dts. La maquette tenait une seule carte `extent` sur toute la vallée.

Décisions :

- Fit `frustum`, trois cascades. Les splits 30 / 56 / 104 m suivent le zoom camp, la vue de gestion et le fond de vallée.
- Les cascades restent calées sur le frustum caméra, pour garder le texel proche serré.
- Filtre `hard` conservé.

Livré sur `feature/etape-1-navmesh-habitants`.

## État après ces échanges

Étape 1 : maquette DA validée. Cascades d’ombres CSM posées. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : blocages de parcours

L’auteur constate encore des blocages. Les habitants s’empilent près du foyer et du tas de bûches, puis ne reprennent pas leur route.

Décisions :

- Un pas qui entrerait dans un autre corps est refusé ; le marcheur contourne ou attend.
- Un groupe tassé se disperse. Deux habitants bloqués près du tas de bûches reprennent la marche.
- L’arrivée se mesure au sol.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-21`. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Déblocage des parcours posé. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : replacement hors navmesh

L’auteur demande un gestionnaire d’erreur sur le placement. Les habitants peuvent se pousser hors du navmesh.

Décisions :

- Après l’écart entre corps, un gestionnaire voit tous les habitants.
- Un habitant hors mesh revient sur la case valide la plus proche.
- Un habitant déjà sur le mesh y reste.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-22`. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Replacement hors navmesh posé. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : demi-tour face à face

L’auteur demande que, lorsque deux habitants ou plus se font face, l’un des deux fasse demi-tour.

Décisions :

- Deux marcheurs qui se dirigent l’un vers l’autre forment un face-à-face.
- Celui dont l’identifiant est le plus haut cède : il pivote, puis recule.
- Un voisin à l’arrêt ne force pas ce demi-tour.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-23`. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Demi-tour face à face posé. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture NMH : écart entre chemins

L’auteur constate que les garde-fous laissent encore des blocages, et demande que deux chemins ne puissent pas être plus proches l’un de l’autre que deux rayons d’emprise d’agent.

Décisions :

- Deux chemins restent à au moins deux rayons d’emprise, `0,98 m`.
- Une nouvelle route évite les chemins déjà réservés ; une destination de flânerie ne se pose pas dessus.
- Un plan se calcule à la fois.
- Si le pas droit vers le waypoint quitte le mesh, le marcheur contourne et reprend sa route.

Livré sur `feature/etape-1-navmesh-habitants` : `NMH-24`, `NMH-25`. `NMH-6` attend encore l’auteur.

## État après ces échanges

Étape 1 : maquette DA validée. Écart entre chemins et pas hors mesh posés. `NMH-6` relecture auteur. L’étape 2 n’est pas commencée.

## 2026-12-26 — Relecture étape 1 : marche, flaques, rivière, météo

L’auteur valide `NMH-6`, `MFP-4`, la rivière et la météo.

Décisions :

- La marche des habitants tient, jour et nuit.
- Les flaques de pluie tiennent.
- La rivière et les essais météo tiennent.

L’étape 2 n’est pas commencée.

## État après ces échanges

Étape 1 : maquette DA validée. `NMH-6`, `MFP-4`, rivière et météo validés. L’étape 2 attend d’être ouverte.

## 2026-12-26 — Relecture étape 1 : forêt mixte

L’auteur valide le sapin `r8-v8`, la petite forêt mixte de la colline gauche, et la pose organique des assets de terrain.

L’étape 2 n’est pas commencée.

## État après ces échanges

Étape 1 : maquette DA validée. `NMH-6`, `MFP-4`, rivière, météo et forêt mixte validés. L’étape 2 attend d’être ouverte.

## 2026-12-26 — Documentation : mise au propre et captures ingame

L’auteur demande une mise au propre globale de la documentation, avec des images de la maquette dans le README et là où le lieu doit se voir.

Décisions :

- Le README montre le canvas w3dts. Les planches Gemini restent la cible peinte.
- L’état courant tient dans l’index de documentation, en quelques phrases. Les autres pages pointent vers lui.
- Les captures vivent dans `documentation/mocup/ingame/`.

Livré : README racine, index, roadmap, étape 1, cadrage, dossier des maquettes, pages devenues fausses, catalogue des captures.

L’étape 2 n’est pas commencée.

## 2026-12-26 — Étape 1.5 : optimisation

L’auteur ouvre une étape intermédiaire : passer le projet en revue et l’optimiser avant la suite. Taille et format des textures, FPS, mémoire.

Constat :

- les 22 GLB de `public/models/` pèsent 88,5 Mo, surtout à cause d’une texture PNG 2048 par modèle, pour 400 à 5 000 triangles ;
- en VRAM, environ 470 Mo de textures d’albédo ;
- herbe, arbres, plantes et cailloux déjà instanciés ; résolution de rendu déjà plafonnée par w3dts ;
- GLB chargés en série ; ciel, lumière et panneau recalculés à chaque image ;
- KTX2 / BC7 bloqué côté moteur : `GPUManager` ne demande pas `texture-compression-bc`.

Décisions :

- Correctif du livrable de l’étape 1, sans relancer la chaîne. Le look validé ne bouge pas.
- Textures en paliers : 1024 pour huttes, foyer, arbres et habitants ; 512 pour les petits props. WebP.
- Passe ponctuelle dans Blender, via le MCP Blender. Pas de nouvelle dépendance npm. Les originaux 2048 restent dans `documentation/mocup/models/`.
- Les cinq corps autres que l’homme adulte ne gardent que `Walking`.
- Chargement parallèle des GLB. Coût par image réduit seulement si le profil le montre.
- KTX2 / BC7 et meshopt rangés en idées.

Livré : plan [mocup/optimisation.md](mocup/optimisation.md), sprint [mocup/sprint-optimisation.md](mocup/sprint-optimisation.md), branche `feature/etape-1-5-optimisation`. `MOP-0` fait.

## 2026-12-26 — Étape 1.5 : passe d’optimisation

L’auteur demande d’implémenter le sprint. La conversation s’interrompt après le profil CPU. Elle reprend pour trancher `MOP-6` et mesurer la sortie.

Décisions :

- `MOP-6` abandonné. Sur 45 s, le ciel coûte 6,7 ms, la lumière 4,7 ms, le panneau 305 ms. Le navmesh reste le coût CPU visible. Le p95 est déjà au plafond vsync de 10,1 ms quand le GPU est libre.
- Les originaux 2048 restent dans `documentation/mocup/models/`. `public/models/` porte les copies WebP.

Livré :

- lecture `EXT_texture_webp`, envoi de texture partagé, préchargement des 22 GLB ;
- 22 GLB runtime, 3,96 Mo, paliers 1024 / 512 ;
- cinq corps hors homme adulte : seul `Walking` ;
- mesures dans [mocup/optimisation.md](mocup/optimisation.md).

Relecture de l’auteur encore due. Rien n’est commité.

## 2026-12-26 — Navmesh : marcheurs bloqués par un habitant à l’arrêt

L’auteur constate encore des habitants qui se bloquent entre eux. Le cas vu : un marcheur arrêté par un habitant immobile sur son chemin.

Constat dans le code :

- l’écart de chemin et la distance d’évitement valent tous deux `0,98 m`, sans marge pour la dérive ;
- aucun replan tant que le chemin n’est pas fini ;
- l’habitant immobile, dans le chemin réservé, ne trouve aucune sortie ;
- un habitant retenu par un autre plan relance sa pause complète ;
- le recul du face-à-face n’a pas de limite de temps.

Décisions :

- Correctif du livrable navmesh validé, sans relancer la chaîne.
- Garde-fou de progrès, environ 2 s, suivi d’un replan immédiat.
- Pause retenue corrigée, recul du face-à-face borné à environ 1,5 s.
- Marge d’écart, plan de secours et RVO / ORCA rangés en idées.

Livré : section Blocages dans [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md), tickets `NMH-26` à `NMH-30` dans [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md), branche `fix/habitants-blocage` depuis `develop`.

## 2026-12-26 — Étape 1.5 validée

L’auteur valide la [PR #5](https://github.com/naanouff/generation/pull/5). Elle est fusionnée dans `develop`.

Décisions :

- `MOP-7` validé. L’étape 1.5 est close.
- La branche `feature/etape-1-5-optimisation` est supprimée.
- `feature/etape-1-mocup` était déjà dans `develop` : elle est supprimée.

Le correctif des blocages d’habitants continue sur `fix/habitants-blocage`, rebasée sur `develop` à jour. L’étape 2 n’est pas commencée.

## 2026-12-26 — Navmesh : garde-fou des marcheurs bloqués

L’auteur demande d’implémenter le sprint des blocages. Branche `fix/habitants-blocage`.

Livré :

- `inhabitantStall.ts` : un marcheur sans progrès de `0,05 m` pendant 2 s est signalé ;
- replan immédiat, sans pause, avec la position des autres comme réserve ;
- pause retenue : un habitant prêt ne relance pas ses 1,4 s ;
- recul du face-à-face borné à 2,5 s, ou arrêté si le pas arrière quitte le mesh.

`tsc` et les 233 tests passent. `NMH-30` attend la relecture auteur. L’étape 2 n’est pas commencée.

## État après ces échanges

Étape 1 : maquette DA validée. Étape 1.5 validée, sprint `MOP`. Correctif des blocages d’habitants posé, `NMH-30` en relecture. L’étape 2 n’est pas commencée.

## 2026-12-26 — Source et fin de rivière

L’auteur apporte deux assets pour habiller le début et la fin de la rivière, puis précise l’intention : le jardin de pierres est la source, la grotte est la disparition de l’eau. Il demande ensuite le plan d’eau sur le prop de source, puis une échelle ×2 pour cacher le lit.

Décisions :

- `r8-l4` jardin de pierres à la source ; `r8-l5` grotte en fin de rivière, bouche tournée vers l’amont.
- Copies runtime WebP 1024. Originaux 2048 gardés.
- Les deux props sont à l’échelle ×2, largeur 12 m et 12,4 m, pour couvrir le lit.
- Un plan d’eau du même look que la rivière se pose sur le jardin de source.
- Meshy n’a pas livré l’eau. Cascade et bassin sont ajoutés dans Blender, dans le GLB de source, et suivent l’eau animée de la rivière.

L’étape 2 n’est pas commencée.

## 2026-12-26 — Grotte plus proche et un peu enfoncée

L’auteur demande que la grotte de fin de rivière se rapproche et s’enfonce un peu dans le sol. L’eau s’arrêtait devant la bouche, le sol de la grotte restait visible.

Décisions :

- La grotte recule de 3 m vers l’amont, sur l’axe de la rivière, bouche toujours tournée vers l’amont.
- Elle s’enfonce de 0,32 m, au lieu du calage commun des props à 0,04 m.
- La source reste en place.

L’étape 2 n’est pas commencée.

## 2026-12-26 — Cascade de source comme la référence

L’auteur valide la grotte. Il demande pour la source le rendu de la référence : cascade en marches entre les rochers, écume blanche, bassin. L’eau doit suivre le chemin dessiné par les rochers, sans onduler, avec quelques particules. Il signale ensuite que le courant de la cascade remonte.

Décisions :

- L’eau de source est refaite dans Blender : un ruban qui suit le lit de galets du jardin, six marches, puis un bassin juste au-dessus de la rivière.
- Le shader d’eau blanchit les faces raides : écume sur chaque chute, rien sur la rivière plate.
- L’eau de source n’ondule pas : propriété `waveAmplitude`, 1 pour la rivière, 0 pour la source.
- Une gerbe blanche de particules au pied de chaque chute, placée à partir des faces raides du maillage.
- Le V des UV descend avec l’eau. L’export glTF inversait le sens du courant.
- Les aides d’émetteur de particules sont partagées par le feu, la météo et la source.

L’étape 2 n’est pas commencée.

## État après ces échanges

Étape 1 : maquette DA validée. Étape 1.5 validée. Source et fin de rivière habillées. Grotte avancée sur l’eau et un peu enfoncée. Cascade de source en marches, écume, gerbes. Correctif des blocages d’habitants posé, `NMH-30` en relecture. L’étape 2 n’est pas commencée.

## 2026-12-26 — Blocages d’habitants validés

L’auteur valide la [PR #8](https://github.com/naanouff/generation/pull/8). Elle est fusionnée dans `develop`.

Décisions :

- `NMH-30` validé. Le sprint des blocages est clos.
- La branche `fix/habitants-blocage` est supprimée.
- `feature/riviere-source-grotte` était déjà dans `develop` : elle est supprimée.

L’étape 2 n’est pas commencée.

## État après ces échanges

Étape 1 : maquette DA validée. Étape 1.5 validée. Source et fin de rivière habillées. Blocages d’habitants validés, `NMH-30`. L’étape 2 n’est pas commencée.

## 2026-12-26 — Ouverture de l’étape 2

L’auteur ouvre l’étape 2 et demande un plan précis des spécifications, puis de le consigner, de préparer le sprint et la branche.

Décisions :

- La maquette gameplay se joue dans la vallée w3dts existante, avec un HUD en DOM. Graphismes provisoires acceptés.
- Une partie va de la fin de l’été au premier jour du printemps, environ 20 à 30 minutes.
- La simulation est en TypeScript. Elle n’importe aucun paquet w3dts. L’affichage 3D reste dans la vallée, via un adaptateur.
- La sauvegarde, les liens familiaux, le territoire et le placement libre restent des idées.

Livré :

- [etape-2.md](etape-2.md) — population, besoins, stocks, construction, temps, pause, coup de froid.
- [gameplay/](gameplay/README.md) et [gameplay/sprint-maquette-gameplay.md](gameplay/sprint-maquette-gameplay.md) — tickets `MGP`.
- Branche `feature/etape-2-gameplay`, depuis `develop`.

`MGP-0` attend la relecture de l’auteur. Aucun code de boucle avant cette relecture.

## 2026-12-26 — Install pnpm 11 pour ouvrir la maquette

L’auteur n’arrive pas à exécuter la maquette. `pnpm install` s’arrête : pnpm 11 ignore le script d’`esbuild`, et `pnpm dev` relance cet install.

Décisions :

- `pnpm-workspace.yaml` autorise le build d’`esbuild`.
- L’override `@naanouff/w3dts-core` `0.0.38` passe dans ce fichier. pnpm 11 ne lit plus le champ `pnpm` de `package.json`.

`pnpm install` puis `pnpm dev` ouvrent à nouveau la vallée w3dts de l’étape 1.

## État après ces échanges

Étape 2 ouverte. Spécification et sprint consignés. Branche `feature/etape-2-gameplay`. `MGP-0` relecture auteur. La maquette jouable n’est pas commencée. La vallée de l’étape 1 s’ouvre avec `pnpm dev`.

## 2026-12-26 — Sprint maquette gameplay

L’auteur demande d’implémenter le sprint de l’étape 2. Les chiffres de la spécification sont figés tels quels.

Décisions :

- `src/game/balance.ts` porte les réglages. La simulation n’importe pas w3dts.
- La faim redescend de 25 par jour si la ration est couverte. Le froid redescend de 30. Ces deux reprises n’étaient pas chiffrées dans la spec.
- La chasse d’hiver tire entre 0 et 4, pour une moyenne de 2.
- Six habitants nommés : Awa, Lio, Nia, Tor, Sami, Lina.
- Le séchoir `r8-s5` entre dans `public/models/` pour le chantier fini. L’original 2048 reste la source de cette passe.

Livré : simulation testée, HUD DOM, vallée qui suit les postes, les stocks, les chantiers et la saison. `pnpm dev` ouvre la partie. `MGP-6` attend une saison jouée par l’auteur.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Faim visible pendant la journée

L’auteur a joué : constructions et activités tiennent. Les jauges des habitants restaient à faim 0, froid 0, santé 100, parce qu’une colonie nourrie et chauffée soldait les besoins seulement en fin de journée.

Décision : la faim monte de 25 par jour au fil des heures. Le repas de fin de journée la fait redescendre si la ration est couverte. Le froid et la santé restent un solde de journée : le froid ne monte que si le feu s’éteint ou qu’une place de hutte manque.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. La faim des habitants bouge pendant la journée. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Froid et santé visibles pendant la journée

L’auteur demande le même suivi pour le froid et la santé. Les deux jauges restaient à 0 et 100 tant que le camp tenait.

Décision : le froid monte de 30 par jour au fil des heures, deux fois plus vite sans place en hutte. Le feu de fin de journée le fait redescendre si l’abri tient. La faim et le froid usent la santé pendant la journée. La santé remonte de 5 en fin de journée si les deux besoins sont sous 30. À faim 100 ou froid au-delà de 50, les pertes de santé de la spec restent le solde de journée.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. Faim, froid et santé bougent pendant la journée. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Température extérieure

L’auteur pose la boucle : pour la faim, il faut manger ; pour le froid, il faut se réchauffer. Le froid ne peut pas avancer sans une température extérieure lisible.

Décision : la température suit la saison, l’heure et le coup de froid. Elle s’affiche dans la barre du haut. Sous 14 °C, le froid monte selon l’écart. Le feu et la hutte réchauffent en fin de journée.

Chiffres figés : fin d’été 18 °C, automne 9 °C, hiver −1 °C, printemps 8 °C, amplitude jour/nuit 5 °C, coup de froid −10 °C, confort 14 °C.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. La température extérieure est lisible, et le froid en dépend. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Bonus de chaleur

L’auteur préfère des bonus en degrés plutôt qu’un solde abstrait de froid.

Décision : la hutte donne +10 °C la nuit à qui a une place. Le feu allumé donne +20 °C à 0 m, +4 °C à 20 m, dégradé linéaire, rien au-delà. Le slip de départ donne +0 °C. Les matières et la complexité des vêtements attendront d’avoir des habits. Sous 14 °C ressentis, le froid monte ; au-dessus, il redescend. Le panneau des habitants montre la température ressentie.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. Le froid suit la température ressentie. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Feu d’été et 37 °C

L’auteur note qu’en été le feu de camp ne sert peut-être que la nuit, car au-delà de 37 °C le corps humain souffre.

Décision : en fin d’été, le feu allumé ne réchauffe pas pendant les heures de travail. La nuit, il réchauffe seulement qui n’a pas de place en hutte, pour que hutte et feu ne s’empilent pas au-delà de 37 °C. Les autres saisons gardent le feu de jour et de nuit. Au-delà de 37 °C ressentis, la santé perd 2 points par degré et par jour. Le feu continue de brûler son bois d’été.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. En fin d’été, le camp de jour suit la température dehors. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Bonus et maladies

L’auteur souligne l’intérêt des bonus en degrés, surtout quand des maladies influenceront la température corporelle des habitants.

Décision : les maladies restent hors maquette d’étape 2. Elles entreront plus tard, à l’étape 4, comme un écart en degrés sur la même échelle que dehors, hutte, feu et vêtements. Rien n’est codé maintenant.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. En fin d’été, le camp de jour suit la température dehors. Les maladies attendent l’étape 4. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Santé, travail et nourriture

L’auteur pense que le travail excessif peut impacter la santé, que les maladies viendront, et que la nourriture peut impacter la santé.

Ouvert, sans coder : le travail n’use pas encore la santé. La faim l’use déjà ; l’effet du frais, du séché ou de la qualité reste à trancher. Les maladies restent à l’étape 4.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. La santé suit encore faim, froid et chaleur. Travail excessif et effet de la nourriture restent des propositions. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Nourriture avariée, diversité, environnement

L’auteur précise : la nourriture avariée ou trop peu diversifiée pourrait impacter la santé. L’environnement pourrait aussi impacter la santé.

Ouvert, sans coder : le frais se perd déjà à 3 % par jour, sans repas avarié. Cueillette et chasse vont dans le même stock. Froid et chaleur usent déjà la santé ; les autres effets d’environnement restent à trancher.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. Santé encore liée à faim, froid et chaleur. Avarié, diversité et environnement restent des propositions. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — Consigne des échanges de santé

L’auteur demande de consigner les échanges dans la documentation.

Consigne : [etape-2.md](etape-2.md) porte les règles déjà jouables — température, bonus, feu d’été, 37 °C, santé actuelle — et range hors spécification le travail excessif, l’avarié, la diversité, l’environnement et les maladies. [idees.md](idees.md) garde ces propositions. Rien de nouveau n’est codé.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. La documentation porte les règles de température et l’état incomplet de la santé. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-26 — HUD Tailwind et Lucide

L’auteur demande une passe Tailwind et Lucide, en privilégiant les icônes pour alléger l’interface.

Livré : le HUD et l’atelier passent aux icônes. Pause, vitesses, stocks, postes, habitants, chantier et atelier se lisent surtout par icône. Les nombres, les noms, Rationner, Tenir et Rejouer restent en texte. Les infobulles gardent le sens. `src/game` n’importe ni Tailwind ni Lucide.

## État après ces échanges

Étape 2 ouverte. Maquette gameplay jouable. `MGP-6` relecture auteur. L’interface de jeu est allégée. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Relecture MGP-6 : saison ok, rejouabilité faible

L’auteur a joué. Sans intervention, la lignée meurt. Une partie peut atteindre le printemps : six survivants, stocks à 0 ration et 7,6 bois, pas de naissance.

Décisions :

- la boucle de saison tient ;
- la rejouabilité ne donne pas encore envie de relancer ;
- le gameplay reste trop contemplatif.

L’étape 2 reste ouverte. Le critère de passage demande encore l’envie d’une autre partie. Rien n’est recodé dans cet échange.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Lisibilité : nuit, postes, chantier

L’auteur demande trois lectures dans la vallée : la nuit, les habitants logés dans les huttes ; le jour, un retour visuel du poste ; un chantier qui n’est plus une boîte noire.

Livré :

- la nuit, un habitant logé marche vers la porte de sa hutte, disparaît, et ressort de cette porte le matin ; sans place, il reste au feu ;
- un repère de couleur au-dessus d’un travailleur dit le poste ;
- un chantier montre le fantôme du bâtiment, et le volume réel se remplit avec l’avancement, pendant les heures de travail.

La marche suit la vitesse de l’horloge, pour que la nuit reste lisible à x2 et x4. L’étape 2 reste ouverte. La rejouabilité n’est pas tranchée par cette passe.

## 2026-12-27 — Fantôme masqué, pause, nuit à x4

L’auteur valide le fantôme de chantier, et refuse le remplissage par échelle verticale. Il demande un masque qui monte du bas vers le haut. Il constate aussi que la pause laisse marcher les habitants et tomber la météo, et qu’à x4 la nuit est trop courte pour rentrer dans les huttes.

Livré :

- le fantôme reste à taille réelle ; un masque de hauteur révèle la construction du bas vers le haut ;
- la pause fige la marche, les poses et la pluie ou la neige ;
- à x4, la marche, les virages et les déblocages suivent l’horloge, et un trajet vers une porte n’est plus vidé par les chemins réservés, pour que les habitants logés rentrent avant le matin.

L’étape 2 reste ouverte. La rejouabilité n’est pas tranchée par cette passe.

## 2026-12-27 — Animation des habitants à la vitesse de l’horloge

L’auteur demande d’aligner la vitesse d’animation des agents sur la marche déjà accélérée à x2 et x4.

Livré : les clips idle et marche, ainsi que le mélange entre les deux, avancent au rythme de l’horloge. La pause les fige toujours.

## État après ces échanges

Étape 2 ouverte. Saison jouable. Nuit, postes et chantier se lisent dans la vallée. `MGP-6` : rejouabilité encore faible. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Plan et sprint d’architecture des systèmes

Avant d’ajouter des systèmes complexes (événements et crises dynamiques, santé et alimentation détaillées, nouveaux bâtiments et chaînes de transformation, autonomie individuelle des habitants), l’auteur demande de réorganiser l’architecture sur toute la pile pour ségréguer les systèmes et les rendre interopérables, puis de consigner le plan et de préparer le sprint.

Décisions :

- Périmètre complet : `src/game`, `src/gameView`, `src/hud` et `src/mocup` (`ValleyProject` et `navRuntime`).
- Interopérabilité dans `src/game/kernel/` par trois contrats légers sans sur-abstraction YAGNI : modificateurs agrégés `ColonyModifiers`, file d’événements domaine `DomainEvent` (pause automatique et synchronisation des postes), et pipeline `SimulationSystem`.
- Systèmes métier dans `src/game/systems/` ouverts par registres d’adaptateurs (`BUILDING_DEFS`, `JOB_DEFS`, `EVENT_DEFS` avec `coldSnap` migré comme premier événement, `thermal`, `needs`, `population`, `climate`, `outcome`), tout en gardant les façades publiques de `src/game/step.ts` compatibles.
- Projection pure `src/hud/hudView.ts` hors DOM et choix de dilemmes génériques dans `src/hud/gameHud.ts` ; plus aucun calcul de règle dans l’UI.
- Découpage des deux fichiers > 700 lignes : contrôleurs `src/mocup/scene/*` autour de `ValleyProject.ts`, et extraction de `navCrowdStep.ts` et `navPoseSystem.ts` hors de `navRuntime.ts`.
- Aucune modification des chiffres de `balance.ts` ni ajout de mécanique nouvelle pendant cette refonte.

Livré :

- [gameplay/architecture-systemes.md](gameplay/architecture-systemes.md) — plan complet et contrats d’interopérabilité ;
- [gameplay/sprint-architecture-systemes.md](gameplay/sprint-architecture-systemes.md) — tickets `MAS-0` à `MAS-6` ;
- mise à jour des index, de la roadmap et du backlog d’idées. `MAS-0` est consigné.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Plan et sprint d’architecture modulaire consignés (`MAS-0`), prêts à implémenter (`MAS-1` à `MAS-6`). La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Implémentation de l’architecture des systèmes

L’auteur demande d’implémenter le sprint `MAS` dans la branche active `feature/etape-2-gameplay`.

Livré :

- noyau `src/game/kernel/` (`ColonyModifiers`, `DomainEvent`, runner) et systèmes `src/game/systems/` ouverts par registres ; `coldSnap` est le premier événement ;
- projection pure `src/hud/hudView.ts`, dilemme générique dans le HUD, `colonyView.ts` lit les modificateurs ;
- `ValleyProject.ts` orchestré par `src/mocup/scene/*` ; `navRuntime.ts` découpé en `navCrowdStep.ts` et `navPoseSystem.ts` ;
- `pnpm test` : 75 fichiers, 323 tests ; `pnpm build` passe ; session live : HUD, affectation, chantier masqué, nuit en hutte à x4, pause, annonce et choix du coup de froid.

Les chiffres de `balance.ts` restent inchangés. Aucune mécanique nouvelle. L’étape 2 reste ouverte. La rejouabilité n’est pas tranchée par cette passe.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture des systèmes livrée (`MAS`). La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Sélection dans la vallée

Pour rendre la saison moins contemplative, l’auteur propose de commencer par un système de sélection : bâtiments, agents, ressources.

Décisions :

- Première passe : sélection, fiche, et actions déjà connues du camp.
- Cibles : habitants, bâtiments, postes de travail. Les tas de bois et de nourriture attendent.
- L’affectation reste par nombre. Sélectionner un habitant ne l’envoie pas nommément à un poste.
- Un emplacement constructible lance le chantier. Un poste accepte `+` / `−`.
- La sélection reste hors de `Colony`. Le picking reste dans w3dts.

Livré :

- [gameplay/selection.md](gameplay/selection.md) — première passe ;
- [gameplay/sprint-selection.md](gameplay/sprint-selection.md) — tickets `SEL-0` à `SEL-4` ;
- mise à jour de la spec d’étape 2, des index, de la roadmap et du backlog. `SEL-0` est consigné.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection consignée (`SEL-0`), prête à implémenter. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Plan et sprint de sélection prêts

L’auteur demande de consigner le plan de sélection dans la documentation, puis de préparer le sprint sur la branche en cours `feature/etape-2-gameplay`.

Décisions déjà prises, précisées pour le sprint :

- ids de cible : `agent:<id>`, `hut:0..2`, `dryer`, `site`, `fire`, `post:<job>` ;
- les postes reçoivent une marque au sol cliquable, car ils n’ont pas encore de corps visible ;
- la fiche pure vit dans `src/gameView/selection.ts` ; le HUD ne fait que l’afficher.

Livré :

- [gameplay/selection.md](gameplay/selection.md) — plan de la première passe ;
- [gameplay/sprint-selection.md](gameplay/sprint-selection.md) — tickets `SEL-0` à `SEL-4`, prêts à lancer ;
- critère de validation d’étape 2 : un clic ouvre la fiche et permet l’action du camp.

Aucun code de sélection n’est encore écrit. `SEL-1` à `SEL-4` attendent le lancement.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Plan et sprint de sélection prêts (`SEL-0`) sur `feature/etape-2-gameplay`. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Sélection dans la vallée livrée

L’auteur demande d’implémenter le sprint de sélection sur `feature/etape-2-gameplay`.

Livré :

- cibles et fiche pure dans `src/gameView/selection.ts`, hors `Colony` ;
- panneau `#hud-inspect` : lecture projetée, `assign` / `build`, ouverture du poste ;
- picking écran dans w3dts, marques au sol des postes, surbrillance, clic / orbite ;
- la nuit, un habitant logé se sélectionne par sa hutte ;
- `pnpm test` : 77 fichiers, 331 tests ; `pnpm build` passe ; session live : habitant, hutte, feu, poste, emplacement, chantier, nuit, désélection, orbite, HUD bas et menu chantier.

Les tas de stock restent hors de cette passe. L’affectation reste par nombre. L’étape 2 reste ouverte. La rejouabilité n’est pas encore tranchée.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection livrée (`SEL`). La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Contour de sélection et survol

L’auteur demande de revoir le visuel de la sélection : un contour autour des objets, plus une passe de survol.

Décidé :

- la sélection se lit par un trait autour de la silhouette ;
- le survol teinte l’objet et pose un contour clair ;
- un objet déjà sélectionné garde le trait de sélection ;
- les postes gardent leur marque au sol, maintenant cerclée comme les autres cibles.

Livré :

- masques `hover` / `selection` en `rgba16float`, compatibles avec les pipelines de graphe w3dts ;
- contour, highlight, composition avant FXAA ;
- proxies unlit des huttes, habitants, feu, postes, emplacements et fantômes ;
- session live : hutte, habitant, feu, poste, emplacement, survol, désélection.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection livrée (`SEL`), avec contour et survol. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Contour fin à taille d’écran

L’auteur demande un contour plus fin, de taille constante à l’écran.

Décidé :

- le trait de sélection et le trait de survol mesurent un pixel d’écran ;
- la largeur ne suit plus le zoom de la caméra.

Livré :

- masques à la taille du canvas, voisinage d’un texel, échantillonnage au centre du pixel ;
- le shader garde le sampler du passe fullscreen w3dts, pour que la vallée continue de s’afficher ;
- session live : hutte sélectionnée au zoom camp et en vue de gestion, survol, désélection.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection livrée (`SEL`), avec un contour d’un pixel d’écran et le survol. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Huttes plus faciles à sélectionner

L’auteur constate que les huttes ne sont pas faciles à sélectionner.

Décidé :

- une hutte se sélectionne sur tout son corps visible, toit compris ;
- un habitant devant la hutte reste prioritaire s’il est plus proche du clic.

Livré :

- picking sur le volume projeté de la hutte, de l’emplacement vide et du chantier de hutte ;
- session live : toit et mur au zoom camp, vue de gestion, habitant encore cliquable.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection livrée (`SEL`), avec un contour d’un pixel d’écran, le survol, et un picking de hutte sur tout le corps. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Modèle de données par contrats et instances

L’auteur demande s’il existe déjà un modèle de données, puis propose de structurer le jeu autour de contrats métier explicites : un logement avec `capacity` et `heat_bonus` dont hérite la hutte, et de même pour le feu, les ateliers de travail et les lieux de stockage.

Décidé :

- exprimer l’héritage et la spécialisation en TypeScript par **interfaces et composition de capacités** (`StructureArchetype`, `HousingContract`, `HeatSourceContract`, `WorkshopContract`, `StorageContract`, `ConstructibleContract`, plus `ResourceDef` et `AgeClassDef`) associées à un état d’instance pur et sérialisable dans `Colony` (`structures: StructureInstance[]`), sans classes mutables dans l’état ;
- migrer sur ce socle le camp actuel d’étape 2 (huttes, séchoir, foyer, postes de travail, tas de stockage, habitants, ressources) **à règles et équilibrage constants**, en unifiant la source des stocks dans les dépôts et les coordonnées logiques du camp ;
- garder `src/game/` intégralement hors de w3dts.

Consigné :

- plan du modèle de données : [gameplay/modele-donnees.md](gameplay/modele-donnees.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-modele-donnees.md](gameplay/sprint-modele-donnees.md) (`MOD-0` fait, `MOD-1` à `MOD-5` prêts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` spécifié et sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Livraison du modèle de données

L’auteur demande d’implémenter le sprint `MOD` dans la scène courante.

Livré :

- catalogue `src/game/model/` : ressources, classes d’âge, contrats de structures, preset du camp ;
- `Colony.structures` comme seule source des huttes, du séchoir, du foyer, des postes, des chantiers et des stocks ;
- systèmes, HUD, vues 3D et picking branchés sur ces instances, à règles d’étape 2 constantes ;
- le poste de séchage reste une instance distincte du séchoir, pour ne pas déplacer la sélection ni la marche ;
- `pnpm check`, Vitest, `pnpm build`, et session live : stocks, affectation, chantier, nuit en hutte, sélection et contour.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Placement libre, gisements et assets de flore

L’auteur demande à sortir des emplacements figés et des stocks abstraits, puis fournit les assets de la passe.

Décidé :

- le joueur pose hutte, séchoir et entrepôt au sol, avec rotation, sans emplacement pré-posé ;
- la récolte est automatique par métier, vers le gisement le plus proche, avec priorisation au clic ; une zone de déboisement dessinée attend dans [idees.md](idees.md) ;
- bois, flore sauvage et pierre sont des gisements quantitatifs, au cas par cas : arbre, rocher et carotte s’épuisent ; buisson à baies et champignons reviennent selon la saison ;
- quatre stocks : frais, séché, bois, pierre ; l’entrepôt primitif est un jalon de capacité et de conservation ;
- cinq USDZ Meshy à convertir en GLB runtime : entrepôt (murs à refermer), buisson à baies, champignons, carotte sauvage, feuillu d’hiver.

Consigné :

- plan : [gameplay/placement-gisements.md](gameplay/placement-gisements.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-placement-gisements.md](gameplay/sprint-placement-gisements.md) (`PLG-0` fait, `PLG-1` à `PLG-7` ouverts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` spécifiés, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Livraison du placement libre et des gisements

L’auteur demande d’implémenter le sprint `PLG` sur `feature/etape-2-gameplay`.

Livré :

- chantiers de hutte, séchoir et entrepôt posables au sol, avec rotation `R` de 45° ;
- gisements quantitatifs rive camp : arbres, rochers, buissons à baies, champignons d’automne, carottes sauvages ;
- stock et métier pierre ; entrepôt `120`, perte du frais ralentie ;
- récolte automatique vers le gisement le plus proche, priorisation au clic ;
- GLB runtime WebP : entrepôt aux murs refermés, flore, feuillu d’hiver, pierre de taille ;
- `src/game/` reste isolé de w3dts.

Corrigé pendant la passe : un buisson cueilli restait vide jusqu’à l’été suivant, au lieu de se remplir chaque jour de fin d’été.

Vérifié : `pnpm check`, 365 tests Vitest, `pnpm build`, session `pnpm dev` (pose, stocks, gisements, entrepôt, contours). Le swap d’hiver des feuillus est couvert par les tests ; la session live s’est arrêtée en automne.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-27 — Analyse des chutes de performance après `PLG`

L’auteur signale de grosses chutes de performance en session et demande d’analyser le problème, de consigner le diagnostic et le plan dans la documentation, puis de préparer le sprint.

Diagnostic relevé dans le code :

- `CAMP_NAV_RADIUS` à `30 m` (`CAMP_NAV_STEP = 0.25`) porte le navmesh à ~`50 000` triangles, parcourus linéairement par `TriangleNavMesh.findTriangleContainingXZ` ; chaque travailleur affecté à un arbre, un rocher ou un chantier appelle `nearestCampNavPoint` à chaque image sur un centre creusé hors maillage (`145` à `289` scans complets, jusqu’à ~`38` millions de tests de triangles par image) ;
- `rebakeValleyNav` échantillonne `58 081` sommets et instancie deux fois `TriangleNavMesh` sur le thread principal lors d’un changement d’obstacle (~`400–900 ms` de gel) ;
- `syncResourceNodes` et `syncDynamicStructures` sont appelés en `void` à chaque image sans verrou `inFlight` ni cache persistant, ce qui duplique textures WebGPU et `SceneNode` pendant les `await` ;
- `syncSelectionOutlines` ajoute puis retire `HiddenComponent` à chaque image dès qu’une cible est sélectionnée ou survolée, incrémentant `world._generation` et invalidant tous les caches de requêtes ECS et le batching de `w3dts-core` ;
- les gisements/fantômes masqués par `scale = 0` gardent `RenderableComponent.visible = true` et `castShadow = true` (dont `32 700` triangles de champignons hors automne et `17 107` triangles d’entrepôt fantôme) ;
- le picking de survol tourne à chaque `pointermove` brut et le HUD / l’atelier réécrivent le DOM sans filtrer toutes les valeurs inchangées.

Consigné :

- analyse et plan : [gameplay/performance-boucle.md](gameplay/performance-boucle.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-performance-boucle.md](gameplay/sprint-performance-boucle.md) (`PFB-0` fait, `PFB-1` à `PFB-5` ouverts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` spécifié, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Livraison du correctif de performance de la boucle

L’auteur demande de committer la consigne `PFB`, puis d’implémenter le sprint sur `feature/etape-2-gameplay`. Les deux commits de consigne sont `a52d9f6` (`PLG`) et `e51f765` (analyse et sprint `PFB`). L’implémentation reste non committée.

Livré :

- grille spatiale XZ `1,0 m` et cache de `nearestCampNavPoint` invalidé par `navObstacleKey` ;
- `bakeCampNavMesh` sans `TriangleNavMesh` intermédiaire ; `CAMP_NAV_STEP` reste `0,25 m` après échec des essais `0,4` et `0,3` ;
- cache de props, verrous `inFlight`, masquage `visible = false` et `castShadow = false` sur les petits gisements et les fantômes ;
- `syncSelectionOutlines` sans churn de `world.generation`, disques de gisements mutualisés ;
- survol au plus une fois par image hors `draft`, un seul `colonyView` par `followColony`, HUD et atelier sans réécriture DOM inchangée ;
- `src/game/` inchangé.

Vérifié : `pnpm check`, 373 tests Vitest, `pnpm build`, session `pnpm dev` (jour, postes affectés, survol, sélection de hutte, pose de séchoir) à `65–67 FPS` et `~15 ms`. Résidu : une image à ~`580 ms` à la pose du chantier, consignée pour un bake hors thread principal.

## 2026-12-28 — Chantier : fantôme seul avec masque du bas vers le haut

L’auteur relève une régression introduite avec `PLG` : pendant la construction, un maillage plein apparaissait dans le fantôme, et le masque vertical du fantôme partait du pivot centré du GLB au lieu de sa base.

Corrigé :

- pendant `state === 'site'`, seul le fantôme translucide est visible ; le GLB plein est préchargé caché (`scale = 0`, `setEntityLocallyVisible(..., false)`) et n’apparaît qu’une fois `state === 'standing'` ;
- `fillY` du shader `ConstructionGhostPBR` s’ancre sur le bas réel du maillage (`groundOffset + localMinY * scale`), si bien que le fantôme monte progressivement du sol jusqu’au sommet entre `0 %` et `100 %`, avec remise à zéro propre des uniformes entre `setDraft` et `setSite` ;
- le masquage d’entité passe par `setEntityLocallyVisible`, ce qui retire bien `HiddenComponent` au passage `site -> standing`.

Vérifié : tests TDD sur le masquage du bâtiment plein en chantier et l’ancrage bas de `fillY`, `pnpm check`, 376 tests Vitest, session `pnpm dev` (`0 %`, mi-chantier, `100 %`).

## 2026-12-28 — Gisements collectables en GPU instancing

L’auteur demande de passer les gisements collectables en GPU instancing, comme l’herbe et le décor, pour soulager le budget de rendu.

Livré :

- `src/mocup/scene/resourceNodeScene.ts` remplace les `SceneNode` individuels (43 entités au départ, jusqu’à 57 après bascules saisonnières) par un `InstancedMeshComponent` par variante visuelle (`r8-v1`, `r8-v8`, `r8-r1`, `r8-l3`, `r8-v9`, `r8-v2`, `r8-v10`, `r8-v11`, `r8-v12`), avec `castShadow = false` sur `mushroom_patch` et `wild_carrot` ;
- signature globale et par lot : tant qu’un gisement perd du `remaining` au-dessus de `0` sans changer de visibilité ni de variante saisonnière, `syncResourceNodes` ne refait aucun calcul de matrice ni `device.queue.writeBuffer` ; seuls les lots affectés sont réécrits à l’abattage, à l’épuisement d’un buisson ou au changement de saison ;
- sélection, contour et highlight portés directement par le maillage 3D du gisement via seulement 2 proxys réutilisables (`Hover-resource-node` et `Select-resource-node` dans `selectionOutline.ts`, soit 84 entités ECS en moins par rapport aux anciens disques au sol), avec graphe `ValleyFoliageMask` dérivé de `ValleyFoliagePBR` pour suivre exactement l’oscillation du vent sur les arbres et buissons.

Vérifié : tests TDD `tests/resourceNodeScene.test.ts`, `tests/foliageWind.test.ts` et `tests/selectionOutlineVisibility.test.ts`, `pnpm check`, 378 tests Vitest, `pnpm build`, session `pnpm dev` mesurée à `~100 FPS` avec survol et sélection 3D sur arbres, buissons et blocs rocheux.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Spécification et préparation du sprint d’orientation et d’annulation des chantiers (`OCH`)

L’auteur demande que, lors du placement d’un chantier, le joueur puisse en modifier l’orientation non pas seulement par la touche `R` (gardée en fallback), mais via un helper 3D directement sur la carte avec validation et annulation explicites, et qu’il puisse également annuler une construction sélectionnée (avec `Échap` en fallback). Il demande de consigner le plan dans la documentation et de préparer le sprint.

Décisions consignées :

- pose en deux temps : le clic dans `#hud-build` ouvre un brouillon mobile annulable (`Annuler` dans `#hud-build`, re-clic, clic droit ou `Échap`), puis le clic au sol épingle le fantôme sans débiter les ressources et ouvre le helper 3D sur la carte ;
- helper 3D 100 % w3dts (`draftHelper.ts`) : anneau d’emprise, flèche directionnelle alignée sur l’entrée `(sin(yaw), cos(yaw))` et poignée avant orientable au glissé en capturant le pointeur pour ne pas faire orbiter la caméra, tout en laissant l’orbite caméra libre hors du helper ;
- pastille d’actions `#hud-draft-actions` ancrée au bâtiment sur la carte (`Valider` / `Annuler`), avec `R`, `Entrée` et `Échap` conservés en fallback ;
- séparation des fantômes de `draft` et de `site` dans `campGhost.ts` pour ne jamais perturber un chantier déjà ouvert du même type ;
- annulation d’un chantier actif sélectionné (`kind: 'site'`) via `Annuler le chantier` dans `#hud-inspect` (`cancelConstruction` / commande `cancelSite`), avec remboursement du bois et de la pierre réservés et numérotation monotone des structures sans collision d’identifiant.

Consigné :

- plan : [gameplay/orientation-chantier.md](gameplay/orientation-chantier.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-orientation-chantier.md](gameplay/sprint-orientation-chantier.md) (`OCH-0` fait, `OCH-1` à `OCH-5` ouverts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` spécifiées, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Spécification et préparation du sprint d’usure des chemins (`TCH`)

L’auteur demande de relier le dessin de la terre sur le terrain aux chemins fortement empruntés par les agents, de consigner le plan dans la documentation, puis de préparer le sprint sur `feature/etape-2-gameplay`.

Décisions consignées :

- plus de rubans `PATHS` peints : au chargement, le camp garde sa clairière ; la terre d’usage s’étale là où les habitants marchent réellement ;
- l’usure s’accumule au passage et recule si plus personne ne passe ; sous le seuil d’herbe, les brins reviennent ;
- carte d’usure sur le disque navmesh `30 m`, au pas `0,5 m` ; pause figée ; x2 / x4 suivent l’horloge comme la marche ;
- le look DA des chemins tient : taches, bord franc ~`10 cm`, terre plus sombre, pas de mesh de chemin ;
- `src/game/` inchangé ; tout le visuel reste dans w3dts, via `pathMaskTexture`.

Consigné :

- plan : [gameplay/usure-chemins.md](gameplay/usure-chemins.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-usure-chemins.md](gameplay/sprint-usure-chemins.md) (`TCH-0` fait, `TCH-1` à `TCH-4` ouverts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` spécifiées, sprint prêt à lancer. Usure des chemins `TCH` spécifiée, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Spécification et préparation du sprint d’icônes d’activité (`ICA`)

L’auteur propose de remplacer le prisme de couleur au-dessus des habitants par une icône, ou une mini-fiche : action en cours, ressources transportées et capacité. Décisions retenues ensuite : icône Lucide du poste en permanence, mini-fiche au survol ou à la sélection ; le portage attend une passe de règle.

Décisions consignées :

- plus de prisme 3D : pastille DOM ancrée, icône Lucide du poste, teinte de la couleur déjà lue au sol ;
- inactif, sommeil, mort, habitant caché dans sa hutte : pas d’icône ;
- survol ou sélection d’un habitant visible : une mini-fiche, nom et action en cours (`activity` et `intent`) ; les jauges restent dans `#hud-inspect` ;
- un inactif ou un habitant visible la nuit près du feu ouvre la mini-fiche sans icône permanente ;
- les pastilles laissent passer le pointeur ; le clic reste celui de `SEL` ;
- l’ancre suit la tête, plus basse pour un enfant ;
- le portage et la capacité individuelle restent hors de cette passe : la simulation ne les porte pas encore.

Consigné :

- plan : [gameplay/icones-activite.md](gameplay/icones-activite.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-icones-activite.md](gameplay/sprint-icones-activite.md) (`ICA-0` fait, `ICA-1` à `ICA-4` ouverts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` spécifiées, sprint prêt à lancer. Usure des chemins `TCH` spécifiée, sprint prêt à lancer. Icônes d’activité `ICA` spécifiées, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Livraison du sprint `OCH` et verrouillage de l’orbite caméra pendant la rotation d’un chantier

Livraison complète en TDD de `OCH-1` à `OCH-5` sur `feature/etape-2-gameplay`, suivie d’une vérification interactive sous `pnpm dev` qui a permis de corriger quatre subtilités d’intégration :

- **Simulation (`OCH-1`)** : `cancelConstruction` et `nextStructureId` dans `src/game/systems/buildings.ts`, commande `{ type: 'cancelSite'; siteId?: string }` dans le noyau, remboursement du bois et de la pierre réservés sans collision d’identifiant sur les poses suivantes ;
- **Modèle de brouillon et contrôleur (`OCH-2`)** : `BuildDraft.pinned`, `toggleBuildDraft`, `pinBuildDraft`, `yawTowards`, `pickDraftZone` et `createDraftController` (`dragging()`, fallbacks `R` / `Entrée` / `Échap`) ;
- **Rendu w3dts et HMR Vite (`OCH-3`)** : isolation des fantômes de `draft` (`HutDraftGhost`, `DryerDraftGhost`, `WarehouseDraftGhost`) vis-à-vis des fantômes de `site`, helper 3D procédural `draftHelper.ts` (anneau + tige + flèche d’entrée `+Z` + disque-poignée à normales `+Y`, surélevé au-dessus du périmètre en pente), et partage du store matériaux via `globalThis` (`src/mocup/blockout/materials.ts`) pour éviter le dédoublement de module sous HMR Vite 5 ;
- **HUD et précision du picking (`OCH-4`)** : extraction de `src/hud/draftHud.ts` et `src/hud/inspectHud.ts`, pastille `#hud-draft-actions` (`Valider` / `Annuler`) ancrée au-dessus du toit du fantôme afin de ne jamais masquer la flèche 3D au sol, bouton `Annuler` dans `#hud-build`, bouton `Annuler le chantier` dans `#hud-inspect`, sélection de tout chantier actif (`hut`, `dryer`, `warehouse`) sur son emprise et bissection millimétrique de `raycastValleyTerrain` dans `src/mocup/scene/valleyPick.ts` ;
- **Verrouillage de la caméra orbitale pendant l’orientation / le déplacement du chantier** : `InputManager` de `@naanouff/w3dts-core` écoutant `mousedown` / `mousemove` / `touchstart` en parallèle de `pointerdown`, le glissé sur le helper 3D faisait encore tourner `OrbitalCameraController`. Ajout de `setValleyCameraOrbitLocked` (`controller.leftMouseMode = locked ? null : 'rotate'`), interception `preventDefault()` + `stopImmediatePropagation()` sur `pointerdown` / `mousedown` / `touchstart`, et projection sans parallaxe de pente sur le plan horizontal du helper (`raycastHorizontalPlane`) ainsi que sur le volume écran du fantôme (`isClickInsideDraftBody`).

Validation : `pnpm check` vert, 91 fichiers / 401 tests Vitest verts, `pnpm build` vert, essai live sous `pnpm dev` validé.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` spécifiée, sprint prêt à lancer. Icônes d’activité `ICA` spécifiées, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Spécification et préparation du sprint de banque d’animation (`BAN`)

L’auteur dépose un rig Meshy de l’homme adulte, d’abord `Meshy_AI_Friendly_3D_Character_20261225_animate (1).glb`, puis `(2)` avec demi-tours, marches, courses et attentes. Décisions retenues ensuite : banque commune aux six corps, lecture dans la vallée, mapping bois = `Attack` et cueillette = `Collect_Object` / `Pull_Radish`, locomotion à états plutôt qu’un Animator Unity générique.

Décisions consignées :

- source `(2)`, même squelette de 56 os que les corps types ; le mesh Friendly ne remplace pas la DA ;
- runtime sans mesh ni texture, clips en place seulement ; root motion, arc, combo et charge hors lecture ;
- machine Wait / Turn / Locomote / Work, blend 1D selon la vitesse réelle, fondus ~`0,22–0,28 s` ;
- travail à l’arrêt : `Attack`, `Collect_Object`, `Pull_Radish` ; pierre, chasse, séchoir, construction restent en Wait ;
- `src/game/` inchangé ; tout le visuel reste dans w3dts.

Consigné :

- plan : [gameplay/banque-animation.md](gameplay/banque-animation.md) ;
- sprint prêt à lancer sur `feature/etape-2-gameplay` : [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md) (`BAN-0` fait, `BAN-1` à `BAN-5` ouverts).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` spécifiée, sprint prêt à lancer. Icônes d’activité `ICA` livrées. Banque d’animation `BAN` spécifiée, sprint prêt à lancer. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Livraison du sprint d’icônes d’activité (`ICA`)

Livraison en TDD de `ICA-1` à `ICA-4` sur `feature/etape-2-gameplay`. Le prisme 3D disparaît. Un travailleur visible porte l’icône Lucide du poste, teintée. Le survol ou la sélection ouvre une mini-fiche : nom et action en cours. `src/game/` reste inchangé. Le portage attend toujours une passe de règle.

Livré :

- vue : `activityMark` porte l’icône ; `selectAgentMarks` et `agentActionCopy` dans `src/gameView/agentMarks.ts` ; `JOB_ICONS` / `JOB_LABELS` extraits dans `src/gameView/jobLabels.ts` ;
- HUD : `#hud-agent-marks`, `src/hud/agentMarksHud.ts`, `mountain` dans le registre Lucide ;
- ancre : `src/mocup/scene/agentMarkAnchor.ts`, hauteur de tête selon l’échelle d’âge ;
- prismes : `src/mocup/blockout/activityMarks.ts` supprimé ; peinture branchée dans `src/main.ts` après `followColony`.

Essai live sous `pnpm dev` : plus de prisme ; pastilles des six postes au zoom camp et à la vue de gestion ; mini-fiche à la sélection et au survol, y compris un enfant inactif sans pastille permanente ; clic qui ouvre encore la fiche ; nuit sans pastille pour les habitants logés ; icône pierre du HUD peinte. La mini-fiche `Nuit · près du feu` reste couverte par le test : en session, les six habitants étaient logés. Chevauchement de pastilles au camp serré, hors règle.

Validation : `pnpm check` vert, 93 fichiers / 410 tests Vitest verts, `pnpm build` vert.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` spécifiée, sprint prêt à lancer. Icônes d’activité `ICA` livrées. Banque d’animation `BAN` spécifiée, sprint prêt à lancer. La vallée montre l’icône du poste à la place du repère de couleur. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Couche IK des mains dans le sprint `BAN`

L’auteur ajoute une couche IK sur les avatars, a minima pour tenir un outil : hache, panier.

Décisions consignées :

- IK après le clip et le regard ; `solveTwoBoneIk` puis conversion en rotations d’os ;
- bois : hache à deux mains ; cueillette : panier à une main ; enfants, nuit, inactifs, pierre, chasse, séchoir, construction : pas d’outil ;
- outils provisoires d’étape 2 ; le portage simulé reste hors règle ;
- ticket `BAN-5` ; la validation passe en `BAN-6`.

Consigné : [gameplay/banque-animation.md](gameplay/banque-animation.md), [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md).

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` spécifiée, sprint prêt à lancer. Icônes d’activité `ICA` livrées. Banque d’animation `BAN` spécifiée, sprint prêt à lancer, IK des mains comprise. La vallée montre l’icône du poste à la place du repère de couleur. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Livraison du sprint d’usure des chemins (`TCH`)

Livraison en TDD de `TCH-1` à `TCH-4` sur `feature/etape-2-gameplay`. Les six rubans `PATHS` disparaissent. Au chargement, le camp garde sa clairière. Un passage visible dépose de la terre plus sombre que le sol du camp, chasse brins et semis, et recule si plus personne ne passe. La pause fige dépôt et recul. x2 / x4 suivent l’horloge comme la marche. `src/game/` reste inchangé.

Livré :

- carte : `src/mocup/blockout/groundWear.ts`, grille `0,5 m` sur le disque navmesh `30 m`, dépôt `0,11 / m`, rayon `0,70 m`, recul `1/180` par seconde × rythme ;
- peinture : `pathMaskTexture` sur `ValleyGroundPBR` et `ValleyGrassPBR`, jumeau CPU dans `valleyGroundLook.ts` et `groundColor.ts` ;
- sync : `src/mocup/groundWearSystem.ts` à côté du piétinement d’herbe ; herbe et semis réécrits au franchissement du seuil ;
- flaques : semis plus sur d’anciens rubans, toujours sur la terre nue du camp.

Essai live sous `pnpm dev` : plus de rubans au chargement ; usure sous les trajets ; herbe absente des cellules usées ; pause figée ; x4 ; pluie sur la terre nue du camp.

Validation : `pnpm check` vert, 94 fichiers / 424 tests Vitest verts, `pnpm build` vert.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` livrée. Icônes d’activité `ICA` livrées. Banque d’animation `BAN` spécifiée, sprint prêt à lancer, IK des mains comprise. La vallée montre l’icône du poste à la place du repère de couleur. La terre d’usage suit les trajets des habitants. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Correctifs de l’analyse technique avant commit de `TCH`

L’auteur demande de suivre l’ordre du rapport : usure du sol, cinq bugs, maillage de navigation, identité des bâtiments. Livraison en TDD sur `feature/etape-2-gameplay`, sans commit.

- `P1` : matrices d’herbe et semis filtrés depuis un cache ; hystérésis `0,12` / `0,06` ; texture d’usure au plus toutes les `0,25 s` ; deux carrés d’herbe par image.
- `B1` : Rejouer sans graine en ouvre une nouvelle ; une graine explicite rejoue la même partie.
- `B2` : les ids de bâtiments ne sont plus réutilisés ; la scène replace un modèle dont l’id revient.
- `B3` : plusieurs chantiers restent ouverts, le plus ancien avance, chaque fantôme s’affiche, `buildingCompleted` part dès qu’un chantier se dresse.
- `B4` : une commande de vitesse ne relance plus le temps tant qu’un dilemme attend.
- `B5` : le navmesh ne bloque plus la troisième hutte de `CAMP.shelters` ; les obstacles viennent des huttes de `Colony`.
- `P2` : `navObstacleKey` ignore l’état site/standing ; la clé d’ouverture évite un second bake ; chaque sommet n’est testé qu’une fois ; le rebake suivant part dans le worker.
- `A1` : séchoir, entrepôt et chantier se sélectionnent et se contourent par id. Chaque chantier ouvert a son fantôme ; la fiche d’inspection suit l’id du bâtiment.

`P3` et `P4` restent consignés. `BAN` n’est pas commencé.

Validation : `pnpm check` vert, 94 fichiers / 443 tests Vitest verts. Essai live sous `pnpm dev` : vallée à ~95 FPS, clic sur la hutte 1 ouvre la fiche.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` livrée, avec le correctif d’usure du sol. Icônes d’activité `ICA` livrées. Banque d’animation `BAN` spécifiée, sprint prêt à lancer, IK des mains comprise. Les bugs `B1` à `B5`, le maillage `P2` et l’identité des bâtiments `A1` sont corrigés. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Livraison du sprint de banque d’animation (`BAN`)

Livraison en TDD de `BAN-1` à `BAN-6` sur `feature/etape-2-gameplay`, sans commit. Les six corps types restent les meshes. La banque Meshy est retargetée : marches, courses, virages, attentes, `Attack`, `Collect_Object`, `Pull_Radish`. La machine Wait / Turn / Locomote / Work mélange idle, marche et course, avec fondus. Un cueilleur affecté tient un panier ; un bûcheron affecté tient une hache. Enfants, nuit, inactifs et pierre n’ont pas d’outil. `src/game/` reste inchangé.

Livré :

- banque : source `documentation/mocup/models/friendly-3d-character-animate.glb`, runtime `public/models/anim-banque.glb` sans mesh ni texture, clips en place seulement ;
- retarget : `retargetClip` sur les six binds, virages sans rotation `Hips`, `Walking` natif conservé ;
- locomotion : `inhabitantLocomotion.ts`, blend 1D, fondu `0,25 s`, `Injured_Walk` sous santé 50 ;
- vue : `PersonView.health`, `workClipFor`, drive avec action et `kind` de gisement, prefetch de la banque ;
- pose : machine par habitant, mixer blend + fondu, pause figée ;
- IK et outils : os de bras mémorisés au spawn, `solveTwoBoneIk` après le regard, primitives provisoires parentées à la main.

Essai live sous `pnpm dev` : vallée à ~86–100 FPS ; six silhouettes des corps types ; cueilleur avec panier, enfants sans outil ; stocks de nourriture et de bois qui montent après affectation ; x4 puis pause figée ; clic hutte encore ouvert. `P3`, `P4` et `A2`–`A5` restent consignés.

Validation : `pnpm check` vert, 100 fichiers / 464 tests Vitest verts, `pnpm build` vert.

## État après ces échanges

Étape 2 ouverte. Saison jouable (`MGP-6` : rejouabilité encore faible). Architecture `MAS` livrée. Sélection `SEL` livrée. Modèle de données `MOD` livré. Placement libre et gisements `PLG` livrés. Correctif de performance `PFB` (dont instancing GPU des gisements) livré. Orientation sur la carte et annulation des chantiers `OCH` livrées. Usure des chemins `TCH` livrée, avec le correctif d’usure du sol. Icônes d’activité `ICA` livrées. Banque d’animation `BAN` livrée, IK des mains comprise. Les bugs `B1` à `B5`, le maillage `P2` et l’identité des bâtiments `A1` sont corrigés. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Relecture MGP-6 après BAN : la saison tient encore, trop contemplative

Une saison a été jouée dans la vallée après `TCH`, `ICA` et `BAN`. Quatre postes dès le départ, x4, séchoir posé en automne, séchage, chasse d’hiver, ration au coup de froid, bois plutôt que séchoir quand le frais est vide.

Bilan : printemps, six survivants, 0 ration, 3,4 bois, pas de naissance. Les enfants finissent faim 100 et santé 28. Même fin que le 27 décembre.

Constats :

- après l’affectation des quatre postes, la partie se regarde jusqu’au séchoir ;
- le frais reste autour du stock de départ, puis tombe à 0 en hiver ;
- la chasse d’hiver peut tirer 0, et le tas de nourriture ne se reconstitue pas ;
- la santé baisse sans changer le travail ;
- `BAN`, `ICA` et `TCH` rendent la vallée plus lisible, sans ajouter de décision.

Décisions :

- la boucle de saison tient encore ;
- la rejouabilité ne donne toujours pas envie de relancer ;
- le gameplay reste trop contemplatif ;
- l’étape 2 reste ouverte ;
- aucun système nouveau n’est codé sans choix de l’auteur.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Catalogue des animations des habitants

L’auteur demande la liste des clips, rangée par catégorie, puis sa consigne dans la documentation.

Consigne : [gameplay/catalogue-animations.md](gameplay/catalogue-animations.md). La source Meshy compte 35 clips. La banque runtime en garde 21, plus `Walking` natif. Quatorze clips de la source restent hors banque : `Walking` source, root motion, arc, combo, charge, et `Alert_Quick_Turn_Right`.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. Le catalogue des clips est dans [gameplay/catalogue-animations.md](gameplay/catalogue-animations.md). La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Panier et bras des cueilleurs

L’auteur montre un cueilleur dont le bras mouline pendant la marche, puis un bras cassé, et demande si le panier en est la cause.

Le panier est déjà parenté à la main droite. L’IK du bras droit visait ce panier : la cible fuyait avec la main, le bras se tendait sur le côté. Les deux bras du cueilleur restent ceux du clip. La hache garde l’IK de la main gauche vers la prise secondaire.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. Le panier ne pilote plus l’IK du bras droit. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Marche synchronisée avec le déplacement

L’auteur remarque que les habitants glissent : le corps avance sans que les pas suivent la même cadence.

La vitesse de nav reste la vérité de jeu. Chaque clip de locomotion joue à `vitesse au sol / (foulée d’auteur × échelle du corps)`. Idle et travail restent à cadence 1. La nav n’est pas recalée sur un clip.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. Les pas suivent la vitesse au sol. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Bras du bûcheron et marche lisible

L’auteur montre encore un bras cassé : bûcheron à l’arrêt, bras gauche plié contre le torse.

La hache est portée dès l’affectation, y compris en marche. L’IK de la main gauche visait la prise secondaire dès que la hache était visible, sur une pose de marche ou d’idle. Les transforms monde n’étaient pas rafraîchis entre l’épaule et l’avant-bras, donc la main n’atteignait pas la prise. Hors `Work`, les bras restent ceux du clip. En `Attack`, l’IK pose la main gauche après un rafraîchissement monde.

`Confident_Strut` plie les coudes au-delà de 100° et ramène les mains près de la poitrine. Il reste dans la banque, hors tirage de marche.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. Le bûcheron ne pose la main gauche sur la hache qu’en `Attack`. `Confident_Strut` n’est plus une marche. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Relecture des correctifs : navigation, contours, semis

L’auteur demande de vérifier les correctifs de l’analyse, puis de corriger les quatre défauts trouvés.

- maillage : le thread principal adopte celui du worker pour choisir ses destinations ; un constructeur ne vise plus le centre de son chantier ;
- maillage : chaque bake porte sa clé d’obstacles ; une réponse périmée est ignorée, y compris après une annulation ;
- contours : le contour suit le modèle affiché, du fantôme au bâtiment dressé ; la troisième hutte a enfin le sien ;
- semis : les fleurs et buissons usés se lisent dans la grille d’usure, sans recalculer l’aspect du sol.

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. Les quatre défauts de la relecture sont corrigés. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Camp organique, procédural sous DA

L’auteur aime la construction organique de Foundation et demande si elle est réaliste dans Tison. Tranche retenue ensuite : look de huttes distinctes, implantation hors grille, chemins nés des trajets, joueur qui pose encore chaque chantier. Plus tard : champs, reboisement, palissades, murets et murs procéduraux calés sur le terrain ; végétation et ressources qui suivent météo et saisons, sans perdre l’instancing GPU. Tout procédural conserve la DA actuelle. L’auteur demande aussi comment transformer les GLB déjà existants en graphes procéduraux, puis de consigner le plan.

Décisions consignées :

- Tison n’a besoin ni du moteur Hurricane, ni d’une zone d’habitat peinte ;
- `PLG`, `OCH` et `TCH` portent déjà le plan hors grille et les chemins d’usage ;
- la prochaine passe de look est `VAB` : variante déterministe parmi `r8-h1` `r8-h2` `r8-h3`, fantôme aligné, abris de départ inchangés ;
- `VAB` n’ajoute pas de décision de jeu ; `MGP-6` reste ouvert ;
- un GLB `r8` ne se convertit pas en générateur : on l’enveloppe en `MeshAsset` ; le cook identité part des buffers `parseHutGlb` puis `meshToGeometrySet`, pas de `loadGlbToGeometrySet` tant que la capture diverge ;
- `@naanouff/w3dts-gproc` n’entre pas dans le dépôt tant que le spike d’enveloppe n’est pas demandé ;
- le code `VAB` attend un go d’implémentation.

Consigné :

- plan parent : [gameplay/camp-organique.md](gameplay/camp-organique.md) ;
- plan `VAB` : [gameplay/variete-abris.md](gameplay/variete-abris.md) ;
- sprint prêt, code en attente : [gameplay/sprint-variete-abris.md](gameplay/sprint-variete-abris.md) (`VAB-0` fait, `VAB-1` à `VAB-3` ouverts).

## 2026-12-28 — Départ à deux, feu, puits et trajets

Remarques de jeu de l’auteur : agents bloqués ; à x4, pas le temps d’arriver au travail ; départ avec un homme et une femme, sans hutte ni feu ; feu constructible, en premier, en bois et pierre ; entrepôt pour augmenter les stocks ; puits pour l’eau ; agents répartis sur un même lieu ; ressources et ateliers sont-ils modulaires ?

Décisions consignées :

- départ, feu et puits suivent la demande ; les chiffres sont une proposition, à relire en jeu ;
- l’entrepôt existait déjà et garde ses règles ;
- la consommation du feu baisse, elle était calée sur six habitants ;
- les bâtiments, leurs modèles, leur sélection et les recettes d’atelier passent par des tables communes ;
- le camp reste à deux toute la saison, sans arrivée ni naissance avant le bilan : choix confirmé par l’auteur ;
- les abris de départ n’existent plus : `VAB` perd son exception `hut:0` et `hut:1`.

Consigné : [gameplay/depart-couple.md](gameplay/depart-couple.md).

## État après ces échanges

Étape 2 ouverte. Saison jouable. `MGP-6` : rejouabilité encore faible, gameplay trop contemplatif, y compris après `BAN`. Camp organique spécifié. `VAB` spécifié, code en attente. Départ à deux, feu constructible, puits et eau livrés, à relire. La vallée s’ouvre avec `pnpm dev`.

## 2026-12-28 — Feu de camp et portée de chaleur

L’auteur demande un meilleur rendu du feu : flammes, fumée, et portée de chaleur en dégradé sur le terrain à la sélection.

Livré :

- flamme : une carte face caméra, trois langues, quatre aplats du rouge au jaune clair, bord rongé par un bruit lent ;
- étincelles et fumée : particules w3dts ; un nœud `FireLife` transmet l’âge au shader, les volutes grossissent, s’effilochent et s’assombrissent la nuit ;
- chaleur : le sol et l’herbe peignent la portée du feu sélectionné, lue dans `heatSource` ; rien si le feu est éteint.

Relecture de l’auteur attendue.

## 2026-12-28 — Survie de l’hiver, journal de partie et réglages

L’auteur constate que les deux habitants meurent et que l’hiver semble infranchissable. Il demande une interface réorganisée, des réglages mieux intégrés, et un journal de partie à fournir pour l’équilibrage.

Constats et livraisons :

- cause : un buisson vidé gardait une miette et bloquait la cueillette vers le jour 7 ; corrigé et figé en test ;
- un repas incomplet soulage maintenant en proportion ;
- journal exportable, avec bilan quotidien et cause de chaque mort ;
- interface en une seule grille, réglages nommés et rangés en quatre sections.

Décision de l’auteur : un repas complet enlève 40 de faim au lieu de 25, un repas manqué se rattrape en deux jours. « Rationner » ne tue plus en simulation.

Ouvert : « Rationner » reste un peu moins bon que « Tenir ».

Consigné : [gameplay/journal-partie.md](gameplay/journal-partie.md). Relecture de l’auteur attendue.

## 2026-12-28 — Gibier, aliments, statistiques et ciel

L’auteur joue plusieurs parties et liste six constats : dormir au sol sans hutte, retirer les cercles au sol, revoir le ciel, rendre la chasse réelle avec du gibier, consulter des statistiques, donner à chaque aliment son apport.

Livré :

- lapins, chevreuils et sangliers vivent dans la vallée ; le chasseur suit, tire à l’arc, touche ou manque ;
- la nourriture fraîche se divise en viande, fruits, légumes et œufs, avec un apport et une perte propres ;
- panneau de statistiques, touche `T` ;
- sommeil au sol, cercles retirés, ciel couvert sous la pluie et la neige, étoiles fixes.

Les chiffres sont une proposition. Trouvé en chemin : la rampe de ciel de w3dts perd une retenue en flottant 16 bits, contourné côté jeu.

Consigné : [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md). Relecture de l’auteur attendue.

## 2026-12-28 — Outils, gestes, glace et vraies ressources

Six remarques de l’auteur après des parties : pas d’animation pour les constructions, outils à modéliser, rivière à geler en hiver, décors à remplacer par de vraies ressources, flaques à améliorer, chemins qui disparaissent trop vite.

Décisions :

- Chaque métier a son geste et son outil modélisé.
- Plus aucun arbre, buisson ou rocher décoratif. Un gué donne accès à l’autre rive, que le camp n’entame qu’après la sienne, sauf ordre du joueur.
- La rivière gèle tout l’hiver et se traverse à pied. Puiser l’eau reste inchangé, la question est ouverte.
- Un chemin bien marqué tient environ trois semaines au lieu de trois jours.

Détail : [gameplay/outils-glace-ressources.md](gameplay/outils-glace-ressources.md).

## 2026-12-28 — Locomotion, sommeil sur le dos, pluie et neige

Trois remarques de l’auteur : animations pas toujours jolies et machine de locomotion limitée, pluie et neige par paquets, sommeil sur le côté à remplacer par un sommeil sur le dos.

Décisions :

- La machine lit le mouvement réel du corps et gagne trois états : se coucher, dormir, se lever.
- Marche et course partagent une foulée commune. On trotte vers son poste, on flâne au camp, et chacun garde sa démarche.
- Le clip `Sleep_Normally` remplace la pose fabriquée sur le côté.
- Chaque goutte a sa place dans une chute sans fin, au lieu de naître et mourir avec les autres.

Détail : [gameplay/locomotion-sommeil-precipitations.md](gameplay/locomotion-sommeil-precipitations.md).

## 2026-12-28 — Saisons et végétation

Quatre propositions de l’auteur : passage d’une saison à l’autre, végétation aux quatre saisons, version d’hiver des rochers et des bâtiments, croissance et mort des plantes.

Décisions :

- Toute l’image suit des parts qui glissent avec le jour et l’heure. La neige au sol ne dépend plus du temps du jour.
- La neige se pose dans le matériau, sans dupliquer de modèle. Elle vaut pour tout bâtiment à venir.
- Les arbres poussent, meurent, sèchent et tombent. L’équilibre reste le même sur 40 parties simulées.
- Le printemps gagne la partie, mais l’image continue jusqu’à la vallée reverdie.

Trouvé en chemin : le modèle d’arbre d’hiver était décentré de 1,7 m, corrigé dans le fichier.

Détail : [gameplay/saisons-vegetation.md](gameplay/saisons-vegetation.md).

## 2026-12-28 — Animaux, pluie et rivière

Remarques de l’auteur : animaux à mieux animer, avec quatre modèles fournis ; éclaboussures au sol et sur les objets ; flaques qui suivent le terrain et se rejoignent ; eau plus proche d’une rivière. Puis, en cours de route : tracé moins anguleux, écume autour des nénuphars et des canards, reflet du ciel, rides sans effet pixélisé.

Décisions :

- Les modèles de l’auteur remplacent les assemblages. Le canard rejoint le gibier.
- Les flaques sont une seule nappe dont le niveau monte et descend.
- Une seule courbe décrit la rivière, partout : lit, berges, eau, chemins.
- L’eau reflète le ciel, calculé sur place. Arbres et berges restent hors du reflet.

Détail : [gameplay/animaux-pluie-riviere.md](gameplay/animaux-pluie-riviere.md).

## 2026-12-28 — Puits d’auteur

L’auteur fournit un puits rustique. Il remplace l’assemblage provisoire, à 2,2 m de haut pour tenir dans la même emprise. L’herbe ne pousse plus à l’intérieur de la margelle.

Détail : [gameplay/depart-couple.md](gameplay/depart-couple.md).

## 2026-12-29 — Moteur w3dts 0.0.39

Les huit paquets du moteur passent à leur dernière version. L’image doit rester celle d’avant : elle a été comparée à l’ancienne version, aux mêmes heures et au même cadrage.

Décisions :

- La lumière ambiante reste calculée sur un ciel de midi. Le nouveau moteur la fait suivre l’heure, et la nuit devenait trop sombre pour jouer.
- Trois shaders du moteur gardent nos retouches. Les autres sont repris tels quels.
- `pnpm check` vérifie que les shaders correspondent au moteur installé.

Détail : [mocup/moteur.md](mocup/moteur.md).

## 2026-12-29 — Finition de l’étape 2

Remarques de l’auteur : animaux sans sélection, ni repères, ni effet sur l’herbe et le sol ; écran de chargement et départ en pause ; réserves à mieux représenter ; vallée sans décor au départ ; quatre ouvrages à construire ; feu qui scintille.

Décisions :

- Les animaux passent par les mêmes outils que les habitants, avec une trace plafonnée bien plus bas.
- Une réserve montre ses pièces, au lieu d’un modèle qui grossit.
- « Sans décor » retire la terre nue de l’ancien camp et garde la nature.
- L’entrepôt est verrouillé, pas supprimé.
- Rejouer repart d’un sol vierge.

Détail : [gameplay/finition-etape-2.md](gameplay/finition-etape-2.md).

## 2026-12-29 — Rentrer dans la hutte

Remarque de l’auteur : la nuit, les habitants ne rentrent pas dans la hutte.

Constat : ils y allaient, mais trop lentement (vers 23 h depuis un arbre à 22 m), et s’effaçaient à plus d’un mètre de la porte.

Décisions :

- Le retour du soir se fait à 3,9 m/s au lieu de 2,4. L’aller au travail ne change pas.
- On passe la porte avant de disparaître.

Détail : [gameplay/locomotion-sommeil-precipitations.md](gameplay/locomotion-sommeil-precipitations.md).

## 2026-12-29 — Barre de construction et métiers

Demande de l’auteur : en bas, un menu de construction à icônes, par catégories ; les assignations se font depuis la fiche d’un atelier ou un panneau des métiers.

Décisions :

- La barre du bas ne sert plus qu’à construire : Logements, Ateliers, Stockages.
- Le panneau des métiers se tient à gauche, sous les habitants, et s’ouvre au départ.
- L’entrepôt reste verrouillé, mais visible : sans lui, Stockages serait vide.

Détail : [gameplay/barre-construction-metiers.md](gameplay/barre-construction-metiers.md).

## 2026-12-29 — Optimisation 4K

Demande de l’auteur : avant de clore l’étape 2, tenir 100 images par seconde en 4K avec l’herbe, simplifier l’affichage du navmesh, remettre le compteur d’images avec la mémoire.

Constat : 36 images par seconde en 4K. Le motif du sol se recalculait à chaque pixel, et le brouillard tournait par temps clair.

Décisions :

- L’image ne change pas : on ne touche ni à la densité de l’herbe, ni à la résolution.
- Ce qui ne bouge jamais se calcule une fois ; ce qui ne se voit pas ne se calcule pas.
- La vue de départ tient 100. Les vues rasantes et la neige restent entre 79 et 97.

Détail : [mocup/optimisation-4k.md](mocup/optimisation-4k.md).

## 2026-12-29 — Mémoire graphique et occlusion

Demande de l’auteur : réduire la mémoire graphique ; rendre l’occlusion moins sale.

Constat : les textures des modèles ne pèsent que 60 Mo sur 2 000. Le reste vient du rendu, dont les images étaient réservées deux fois.

Décisions :

- La vue du moteur qui ne sert pas ne réserve plus rien. Les contours tiennent en une passe. On descend à 1 223 Mo en 4K.
- Le bruit de l’occlusion suit un motif que le lissage annule.

Détail : [mocup/optimisation-4k.md](mocup/optimisation-4k.md).

## 2026-12-29 — Version, build et mise en ligne

Demande de l’auteur : donner un numéro de version et de build au jeu, et diffuser une version jouable sur Vercel.

Décisions :

- La version passe à 0.2.0, pour l’étape 2. Elle s’affiche au chargement et en bas des réglages.
- Le build se déduit de git : nombre de commits et identifiant du commit. Aucun compteur à tenir.
- La mise en ligne part de la machine de l’auteur. Un push ne déploie rien.

Détail : [diffusion.md](diffusion.md).

## 2026-12-29 — Rapport de saison, puis ouverture de l’étape 3

L’auteur a joué la graine `3194493506`, départ à deux, et atteint le printemps au jour 26. Awa et Tor finissent à 99 de santé. Stocks : nourriture 3,8 / 35, eau 0 / 12, bois 6,7 / 45, pierre 11,2 / 25. Pas de naissance.

Décisions de la relecture :

- le jeu fonctionne ;
- l’auteur a envie de relancer une autre partie ;
- le critère de passage de l’étape 2 tient : une saison se joue, et la boucle donne envie d’en lancer une autre.

Le 29 déc. 2026, l’auteur ouvre l’étape 3 et demande de préparer la branche, puis de consigner ce rapport.

Décisions :

- l’étape 2 est validée ;
- l’étape 3 commence : lore du lieu, de la première lignée, des ères et des événements ;
- le lore reste au service des parties, sans précéder la boucle ;
- branche `feature/etape-3-lore`, depuis `develop`.

Observations de la partie, sans ticket : eau à 0 dès le J5 ; feu éteint le J25 alors que 6,7 bois sont ensuite au stock ; « Tenir » au coup de froid.

Consigné : [gameplay/rapport-saison-3194493506.md](gameplay/rapport-saison-3194493506.md). Ouverture : [etape-3.md](etape-3.md).

## 2026-12-29 — Étape 3 recadrée : GDD

L’auteur demande que l’étape 3 rédige le game design document du jeu entier, lore compris.

Décisions consignées dans le GDD :

- un seul arbre des technologies, ouvert par le travail ;
- pas d’anachronie ; cadre Europe tempérée ;
- neuf ères ; carte qui grandit ; palier de population tenu, plus stocks pour l’ouvrage d’ouverture ;
- une dizaine d’heures ; années compressées après le premier printemps ;
- le premier printemps continue la partie ;
- population : naissances au printemps, et accueil de gens de passage ;
- commerce et écriture par contact méditerranéen, à la cité antique ;
- domestication longue et optionnelle ; achat dès le commerce ;
- cimetière au village, temple à la cité, église au Moyen Âge ;
- bien-être au Moyen Âge ;
- menaces : nature, pénurie, accidents, maladies ;
- institutions par lieux et événements, sans arbre de culture ;
- subtilités de chaîne, dont le chat qui protège le grain et baisse le risque de peste sans l’annuler ;
- fin solo : première colonie lunaire ;
- mode à deux nommé, sans règles : même carte, commerce, migrations.

Le lore proposé (la Combe, origine d’Awa et Tor) reste à relire.

## 2026-12-29 — GDD consigné

L’auteur demande de consigner le GDD dans la documentation.

Livrables : [gdd/README.md](gdd/README.md), [gdd/gdd.md](gdd/gdd.md). Spécification recadrée : [etape-3.md](etape-3.md).

## 2026-12-29 — Première relecture du GDD, saut de générations

L’auteur demande une première relecture du GDD. Constat : les durées de tenue totalisent 24 années jouées, alors que le jeu promet des millénaires et une lignée.

Décision : chaque passage d’ère saute plusieurs générations. Le joueur retrouve le lieu, les ruines et les descendants de la lignée. Les modalités restent des propositions, dans [gdd/gdd.md](gdd/gdd.md), section 10.

Points de la relecture encore ouverts :

- peu de choix exclusifs par ère ; crises sans arbitrage écrit ;
- époque moderne maigre, jeu à 600 habitants, sources manquantes.

## 2026-12-29 — Arbre des technologies réécrit

L’auteur demande de réécrire les tableaux de l’arbre, qui se bloquait aux passages d’ère. Les tableaux restent des propositions, à relire : [gdd/gdd.md](gdd/gdd.md), section 7.

- Colonnes : demande, s’ouvre quand, débloque.
- L’ouvrage d’ouverture est le dernier nœud de l’ère qui finit.
- Les gestes de la maquette sont connus au départ.
- Charbon passe à l’époque moderne. Le pas de tir vient après la centrale, dans l’âge spatial, et avant le satellite.
- L’ouvrage civique est une salle ou une place ; le mur reste à l’enceinte.
- Contact : un marchand passe. Commerce : un marchand s’installe.
- Imprimerie ou manufacture, vapeur ou rails : le joueur choisit l’ordre.

## 2026-12-29 — Incohérences du GDD, domestication en bonus d’ère

L’auteur demande de corriger les incohérences. Il garde la domestication comme achèvement bonus d’une ère, complexe à débloquer, pour ajouter du challenge.

- Domestication : bonus d’ère, jamais exigé par un passage. Tous les animaux restent accessibles à un bon joueur.
- Bêtes de la vallée à capturer ; bêtes sans ancêtre local apportées par des gens de passage ou un marchand. Étapes, effets et tableau : propositions.
- Poterie à la main connue au départ, comme les jarres de la maquette. La grande poterie s’ouvre au village.
- Accueil de gens de passage : figé, selon la décision déjà consignée.
- Cadrage aligné : une dizaine d’heures, plus de factions ni de schisme, un descendant du camp voit la fusée.

## 2026-12-29 — Bonus des quatre dernières ères

L’auteur demande un bonus d’ère, hors domestication, du Moyen Âge à l’âge spatial. Propositions : la cloche, le registre du ciel, la rivière vivante, le tison.

Décision : l’auteur retient les quatre. Ils sont figés dans [gdd/gdd.md](gdd/gdd.md), section 8. Reste ouvert : la tolérance du registre du ciel aux jours manqués.

## 2026-12-29 — Quatre voies vers la Lune

Idée de l’auteur : différencier l’évolution par la civilisation qui atteint la Lune. Steampunk, pétrole (carbonpunk), plasma (électric punk), atome (atompunk).

Décision : l’auteur retient les quatre voies, figées dans [gdd/gdd.md](gdd/gdd.md), section 8. Le choix est exclusif, à l’âge industriel. La règle « pas d’anachronie » reste stricte jusqu’à l’époque moderne comprise ; ensuite, une technique déjà connue peut aller plus loin que dans l’histoire réelle.

## 2026-12-29 — Protecteur de la nature

Idée de l’auteur : un achievement pour le joueur qui maîtrise la pollution, voire n’en génère pas. Décision : l’auteur retient l’achievement et ses deux rangs, vallée soignée et vallée intacte. Figé dans [gdd/gdd.md](gdd/gdd.md), section 10. L’équilibre entre les quatre voies se règle à l’étape 6.

## 2026-12-29 — Progression des crises

Décision de l’auteur : les crises touchent d’abord les conditions de survie, ensuite la santé et la prospérité, pour finir l’environnement. Figé dans [gdd/gdd.md](gdd/gdd.md), section 12. La répartition des neuf ères est une proposition. L’arbitrage de chaque crise reste à écrire.

## 2026-12-29 — Crises majeures écrites

L’auteur demande d’écrire les crises. Neuf crises, une par ère, chacune avec deux options, leur coût, leur trace et leurs suites.

Décision : l’auteur retient les neuf crises. Elles sont figées, avec leur répartition par ère, dans [gdd/gdd.md](gdd/gdd.md), section 12. Les chiffres viennent aux étapes 4 et 6. Deux liens attendent une source : fumées du métal et santé, berge nue et crue.

Le coup de froid joué dans la maquette ne change pas. « Le feu qui baisse » pourrait le remplacer un jour, car « Tenir » ne coûte rien aujourd’hui.

## 2026-12-29 — De deux à six cents habitants

L’auteur demande d’écrire comment on joue quand la population grandit. On affecte des personnes, puis des familles, puis des quartiers. La lignée d’Awa et Tor reste suivie par son nom.

Décision : l’auteur retient ce principe. Figé dans [gdd/gdd.md](gdd/gdd.md), section 13. Le nombre de silhouettes à l’écran se mesure à l’étape 4. Le passage de la personne à la famille est le premier point à essayer en blocking.

## 2026-12-29 — Schémas du GDD

L’auteur demande des schémas mermaid pour les arbres et les évolutions possibles. Ajoutés dans [gdd/gdd.md](gdd/gdd.md) : l’arbre de chaque ère, la suite des neuf ères, les quatre voies vers la Lune, les crises qui se répondent. En cas d’écart, les tableaux font foi.

## 2026-12-29 — Sources du GDD

L’auteur demande de chercher les sources manquantes. Ajoutées dans [gdd/gdd.md](gdd/gdd.md), section 16 : chien, peste, commerce et maladies, écriture, imprimerie, église, fumées du métal, berge nue, troupeau, drainage, cimetière, retour des poissons.

Les sources viennent de résumés de recherche, pas d’une lecture complète. Deux liens morts sont remplacés. Deux liens de jeu sont affaiblis dans le texte : garde du troupeau dès le début, cimetière et santé.

## 2026-12-29 — GDD validé, annexe des assets et systèmes

L’auteur valide le GDD. Arbre, saut de générations, domestication, lore et points légers sont figés. Restent à trancher en jouant : les chiffres, la tolérance du registre du ciel, l’équilibre des quatre voies.

L’auteur demande une annexe de tous les assets et systèmes nécessaires, avec ce qui existe dans la maquette. Livrable : [gdd/annexe-assets-systemes.md](gdd/annexe-assets-systemes.md), écrite depuis le code et `public/`.

## 2026-12-29 — Une vallée tirée d’une graine

L’auteur demande si la vallée peut naître d’une graine et servir à toutes les ères. Oui : la graine décrit toute la région au départ, et chaque ère en révèle une partie.

Décision : l’auteur retient ce principe et ses quatre règles. Toujours jouable, aucune voie d’énergie fermée, des indices tôt, la vallée actuelle gardée comme première partie. Figé dans [gdd/gdd.md](gdd/gdd.md), section 4.

La maquette ne change pas. À l’étape 4, le terrain passe par une seule description ; le générateur vient ensuite. L’écart permis entre deux vallées se tranche en jouant.

## 2026-12-29 — Illustrer le GDD

Avant de clore l’étape 3, l’auteur propose d’illustrer le GDD, avec des prompts, et d’exploiter la maquette.

Cinq captures d’une partie jouée illustrent le néolithique. Trente prompts couvrent le reste : lignée, ères, voies, crises, bonus, fin. Une vue de la maquette sans habitants sert de référence commune, pour garder la même vallée. Livrable : [gdd/prompts-illustrations.md](gdd/prompts-illustrations.md), à relire.

## 2026-12-29 — Références 2D des assets manquants

L’auteur fournit vingt et une références 2D : quatorze animaux, six plantes et un puits. Rangées dans [gdd/references-assets/](gdd/references-assets/README.md) et reliées à l’annexe. Lièvre, biche, sanglier, canard et puits ont déjà un modèle dans la maquette ; les autres restent à faire.

## 2026-12-29 — Potager et cultures par ère

Tomate et chou n’étaient pas dans le GDD. L’auteur accepte un potager, dès le village agricole, sans nœud de plus dans l’arbre. Figé dans [gdd/gdd.md](gdd/gdd.md), section 8.

Écart avec la proposition acceptée : les sources ne montrent pas de chou au village. Pois et lentilles ouvrent le potager ; le chou à feuilles passe à la cité antique. Chou pommé au Moyen Âge, tomate à l’époque moderne. Le maïs, fourni ensuite par l’auteur, va au champ à l’époque moderne.

## 2026-12-29 — Illustrations du GDD, lots 1 à 3

L’auteur fournit les quatorze images des lots 1 à 3 : lignée, sept ères, quatre voies. Toutes sont placées dans [gdd/gdd.md](gdd/gdd.md). La vallée se reconnaît d’une ère à l’autre.

Six images gardent un défaut d’époque ou de logique : `02`, `10`, `11`, `21`, `22`, `23`. Les retouches sont écrites dans [gdd/prompts-illustrations.md](gdd/prompts-illustrations.md). Une seconde version du village est écartée : chapeaux, roues, hache de métal et poules n’y ont pas leur place.

## 2026-12-29 — Illustrations du GDD, crises

L’auteur fournit six des neuf crises : sécheresse, crue, marchand, peste, incendie, dernier tir. Placées dans [gdd/gdd.md](gdd/gdd.md), section 12. À gauche la première option, à droite la seconde.

Retouches attendues : `31`, `35`, `36`. Pour l’incendie, deux versions reçues ; celle qui garde le cadre de la vallée est retenue. Restent à générer : `30`, `32`, `37`.

## 2026-12-29 — Illustrations du GDD, bonus et fin

L’auteur fournit les lots 5 et 6 : cinq images de bonus, la colonie lunaire, le dernier regard. Placées dans [gdd/gdd.md](gdd/gdd.md), sections 8, 9.9 et 10.

Retouches attendues : `42`, `50`, `51`. Au total, 27 images sur 30 sont reçues. Restent trois crises : `30`, `32`, `37`.

## 2026-12-29 — Illustrations du GDD, crises 30 et 37

L’auteur fournit « Le feu qui baisse » et « La vallée répond ». Placées dans [gdd/gdd.md](gdd/gdd.md), section 12. La capture d’hiver de la maquette reste à côté de la première.

Retouche attendue : `30`. Au total, 29 images sur 30 sont reçues. Reste la crise `32`, après la retouche de `11`.

## 2026-12-29 — Illustrations du GDD, premières retouches

Six images corrigées remplacent les anciennes : `02`, `10`, `21`, `22`, `23`, `30`. La retouche de `11` est écartée : elle montrait l’âge du fer. Son texte est réécrit, sans l’image `12` en exemple.

Restent sept retouches : `11`, `31`, `35`, `36`, `42`, `50`, `51`. Reste la crise `32`, après `11`.

## 2026-12-29 — Illustrations du GDD, montages

L’auteur n’a plus de crédits de génération. Les sept retouches restantes sont faites par montage, à partir des images déjà reçues : `11`, `31`, `35`, `36`, `42`, `50`, `51`. La crise `32` est montée de la même façon.

Les 30 illustrations sont en place. Défauts connus : la Terre de `50` montre l’Amérique, l’imprimerie de `42` reste en plein air. Détail : [gdd/prompts-illustrations.md](gdd/prompts-illustrations.md).

## 2026-12-29 — Liste de production des assets par ère

L’auteur demande la liste des assets à produire pour chaque ère. L’annexe les range par famille ; un document à part les range par ère : [gdd/assets-par-ere.md](gdd/assets-par-ere.md). Une ligne par asset : usage, type, nombre de pièces, mouvement, référence 2D, priorité, état.

Les 59 nœuds de l’arbre y sont, ainsi que les quatre voies, les traces de crise et les ruines. Nombres et priorités sont des propositions, à relire par l’auteur.

## 2026-12-29 — Prompts des références 2D manquantes

Décision de l’auteur : les assets manquants passeront par des références 3D, tirées de références 2D. Prompts écrits dans [gdd/prompts-references-assets.md](gdd/prompts-references-assets.md), un sujet par image, rangés par ère et par priorité : 350 images.

Proposition : essayer d’abord la suite 2D puis 3D sur trois sujets, puis la priorité 1 du néolithique et du village. La référence 3D guide le modèle du jeu, elle ne le remplace pas.

## 2026-12-29 — Quatre nouveaux animaux

L’auteur livre mouton, loup, poisson et poule, chacun avec un squelette et quatre clips. Ils sont préparés comme le gibier, par `scripts/prepare-author-models.py`. Le script lisse maintenant leurs facettes et tourne la poule et le poisson vers l’avant.

Les modèles sont prêts, mais hors scène : le jeu n’a encore ni pêche, ni élevage, ni menace. À reprendre : couleurs du poisson, clip d’attaque du loup, coq et poussin. Le mouton à toison attend l’âge des métaux ; le village garde besoin d’un mouton à poil court.

## 2026-12-29 — Aurochs et vache

L’auteur livre l’aurochs (reçu sous le nom `Taureau`) et la vache, avec le même squelette et quatre clips chacun. Préparés par `scripts/prepare-author-models.py`, prêts mais hors scène.

À reprendre dans Blender : quand les pattes arrière se plient, une pointe sort du jarret, nette sur la vache ; son pis s’étire dans la course. Restent à faire : le clip de charge de l’aurochs, le bœuf de trait et le veau.

## 2026-12-29 — Liste de développement des systèmes par ère

L’auteur demande pour les systèmes le même travail que pour les assets : [gdd/systemes-par-ere.md](gdd/systemes-par-ere.md). Une ligne par système : règle, usage, type (moteur, extension, contenu), dépendances, taille, priorité, état. Les 59 nœuds de l’arbre et tous les systèmes de l’annexe y sont.

Proposition : cinq lots pour l’étape 4, de la sauvegarde au premier saut de générations. Tailles et priorités à relire par l’auteur. Les corrections Blender de l’aurochs et de la vache attendent.

## 2026-12-29 — Arrière-train de la vache et de l’aurochs corrigé

Les deux défauts relevés à la réception sont corrigés dans `scripts/prepare-author-models.py`, sans retoucher les fichiers de l’auteur. Le pis de la vache suivait les pattes : il suit le bassin. Une part des pattes de l’aurochs suivait le bassin ou la queue : chaque patte suit ses os. Plus de pointe au jarret ni de pis étiré, dans les quatre clips.

Si l’auteur renvoie des modèles modifiés, relire les mesures de `HINDQUARTERS` avant de relancer le script.

## 2026-12-29 — Étape 3 close

L’auteur termine l’étape 3. Livrés : GDD illustré, annexe, listes des assets et des systèmes par ère, prompts des références manquantes. Six animaux sont prêts, hors scène.

Restent des propositions : tailles, priorités et nombres de pièces des deux listes, et les cinq premiers lots de l’étape 4. La branche `feature/etape-3-lore` part en pull request vers `develop`.

## 2026-12-29 — Étape 4 ouverte

La PR 12 est fusionnée dans `develop`. L’étape 4 s’ouvre sur `feature/etape-4-blocking`. Spécification : [etape-4.md](etape-4.md). Premier sprint : [blocking/sprint-partie-qui-dure.md](blocking/sprint-partie-qui-dure.md).

**Propositions**, à trancher par l’auteur : néolithique complet et premier saut, en cinq lots ; année de 24 jours après le premier printemps ; enfance de 2 années jouées, adolescence de 1, âge adulte de 7.

Constat : à deux, les enfants du camp sont frères et sœurs. L’accueil de gens de passage n’est pas un confort, il ouvre la deuxième génération.

## 2026-12-29 — Périmètre de l’étape 4 retenu, sauvegarde livrée

L’auteur retient les trois propositions : néolithique complet et premier saut ; année de 24 jours ; 2 années d’enfance, 1 d’adolescence, 7 d’âge adulte.

`PQD-0` : la partie s’enregistre à chaque fin de jour et à la fermeture, journal compris. Au retour, on reprend ou on recommence, avec une confirmation avant d’effacer. Une sauvegarde abîmée ou d’un autre format est refusée sans bloquer le jeu.

## 2026-12-29 — Les années continuent

`PQD-1` et `PQD-2` : le printemps n’arrête plus la partie. Il ouvre l’année suivante, nourrit le camp, et chaque hiver a son coup de froid. La première année n’a pas changé.

Constat de simulation : à deux, les hivers suivants sont plus doux que le premier. Un automne perdu tue encore. Les chiffres se rejugent après l’arrivée des enfants.

## 2026-12-29 — Des enfants naissent et grandissent

`PQD-3` et `PQD-4` : au printemps, un enfant naît au camp, grandit, prend un poste, vieillit et meurt. Son corps change avec son âge. Une ancienne sauvegarde est convertie.

Constat de simulation, 20 graines : première naissance entre l’an 4 et l’an 6, un à quatre enfants, lignée éteinte entre l’an 11 et l’an 19 tant que personne ne vient de dehors. Les hivers restent doux. Rien n’est changé aux chiffres avant la partie de l’auteur.

Il manque un corps d’ancien : il garde le corps adulte.

## 2026-12-29 — La fiche dit la famille

`PQD-5` : la fiche d’un habitant nomme ses parents, ses enfants, et dit s’il descend d’Awa et Tor. Un enfant mort reste nommé.

## 2026-12-29 — La vallée tient ses comptes

`PQD-6` : arbres coupés, pousses, arbres morts, bêtes tuées et revenues, comptés par année depuis le premier jour. Une ligne au journal en fin d’année, rien à l’écran. Le compte se garde avec la partie.

Constat de simulation : un petit camp n’use pas la vallée. Reste à fixer ce qu’elle peut absorber, puis à compter le sol et l’eau.

## 2026-12-29 — La fin est racontée

`PQD-7` : quand le camp s’arrête, un court texte dit combien de temps il a duré, qui y est né, qui est mort et de quoi, et qui reste. Le dernier survivant part avec une braise du foyer.

**Proposition** : les phrases, à relire par l’auteur. Le code du lot 1 est complet, sauf l’essai de foule (`PQD-F`). Reste la partie de l’auteur, `PQD-8`.

## 2026-12-29 — L’auteur a joué cinq années

`PQD-8` : environ une heure de jeu, personne n’est mort. La gestion des activités plaît beaucoup. Il manque de la récompense pour garder l’envie de continuer.

Décisions :

- L’entrepôt est rendu au joueur. Il attendait un déblocage qui n’existait pas.
- Les hivers suivants mordent : 3 jours de coup de froid à −12 °C.
- Le jeu dit pourquoi aucun enfant n’est né, et quand le séchoir n’a rien à sécher.
- Le lot 2 s’ouvre par la récompense : le travail ouvre Pierre polie et Peaux, et chaque printemps dresse le bilan de l’année.

**Propositions**, à juger en jouant : les seuils et les effets des deux savoirs.

Détail : [blocking/sprint-partie-qui-dure.md](blocking/sprint-partie-qui-dure.md#partie-de-lauteur), [blocking/sprint-arbre-passage.md](blocking/sprint-arbre-passage.md).

## 2026-12-29 — L’objectif de l’ère se suit à l’écran

`ARB-2` : 4 habitants tenus une année, avec leurs jauges. Sous 4, le compte repart de zéro. Une partie en cours garde les jours déjà tenus.

L’auteur demande une barre qui montre où l’on en est de l’année : elle est sous la saison, avec un trait à chaque saison.

Constat de simulation : une mort de soif pouvait être annoncée comme une mort de faim. Corrigé : la cause est ce qui explique la santé qui manque au moment de la mort.

## 2026-12-29 — Des gens de passage peuvent rester

L’auteur a joué jusqu’en l’an 9. L’hiver à −12 °C lui convient. Mais le quatrième habitant était hors d’atteinte, et les savoirs ne disaient pas comment ils s’ouvrent.

`ARB-5` : à sa demande, l’accueil est avancé du lot 3. Chaque été, à partir de l’an 2, une ou deux personnes demandent à rester. Il faut une place en hutte et 5 rations par personne. L’objectif dit ce qui manque maintenant, et chaque savoir dit quel travail l’ouvre.

Les chemins tracés par les pas se gardent avec la partie.

**Propositions**, à juger en jouant : le rythme des venues et les 5 rations.

## 2026-12-30 — Les peaux deviennent des tenues

`ARB-3` : première recette en plusieurs étapes. On chasse, on gratte au cadre à peaux, on coud, et chaque tenue finie va à la personne qui a le plus froid. Le savoir Peaux ne réchauffe donc plus tout le camp à lui seul : il ouvre ce travail.

Dans une partie en cours où Peaux était ouvert, chacun porte déjà une tenue.

L’auteur demande une barre de défilement propre à l’interface. Tous les panneaux qui défilent partagent la même.

**Propositions**, à juger en jouant : 3 peaux par tenue, 8 °C au froid.

Détail : [blocking/sprint-arbre-passage.md](blocking/sprint-arbre-passage.md#recettes--ce-qui-est-livré).

## 2026-12-30 — La vallée est décrite à un seul endroit

`ARB-4` : relief, rivière, gué, gisements, gibier et camp se lisent dans un seul fichier. Les shaders reçoivent cette description au chargement au lieu d’en garder une copie. Rien ne change à l’écran ni dans les parties enregistrées.

C’est ce qui permettra de tirer une vallée d’une graine (`SO-23`). Le lot 2 est livré.

Détail : [blocking/sprint-arbre-passage.md](blocking/sprint-arbre-passage.md#description-de-la-vallée--ce-qui-est-livré).

## 2026-12-30 — Le sprint du lot 3 est proposé

« La fin du néolithique » (`NEO`), en six paliers : pêche, graines et terre défrichée, champ et grenier, tenues, santé, départs. Rien n’est codé.

**Propositions**, à trancher par l’auteur : le grenier avant la santé, des graines contre un repas partagé, le plus fatigué qui se repose d’abord, des départs qui ne terminent jamais la partie.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md).

## 2026-12-30 — La pêche, premier palier du lot 3

L’auteur retient les quatre choix du sprint : le grenier avant la santé, des graines contre un repas partagé, le plus fatigué qui se repose d’abord, des départs qui ne terminent jamais la partie.

`NEO-1` : le savoir Pêche s’ouvre avec 8 os gardés et 6 journées à la berge. Il donne un métier et un sixième aliment, qui se gâte vite et se sèche. La barre du haut ne montre plus que les aliments et les peaux présents.

**Propositions**, à juger en jouant : les seuils et la prise par saison.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-1-pêche).

## 2026-12-30 — L’auteur a joué sept années

Jour 155, 12 habitants. Son journal montre qu’une journée pouvait compter double, que la soif arrivait sans alerte, et que deux messages donnaient une fausse cause. Les trois sont corrigés.

À sa demande : l’entrepôt est refermé, la Couture a son atelier à bâtir, on pêche à la canne avec un geste, et les tenues de peau se voient sur les corps.

Dans une partie en cours, il faut bâtir l’atelier pour coudre de nouveau.

**Proposition**, à juger en jouant : l’atelier à 10 bois et 3 journées.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#corrections-après-la-partie-de-lauteur).

## 2026-12-30 — Seconde passe sur la partie de l’auteur

À sa demande : l’entrepôt montre son stock contre ses murs et le détaille dans sa fiche, des poissons nagent dans la rivière, la caméra ne passe plus sous le sol et se conduit au clavier. La pluie ne fait plus d’à-coups. Le trou au front de l’adolescente est refermé.

Des habitants dormaient dehors, arrêtés contre leur hutte : ils entrent.

Essai de foule fait jusqu’à 100 habitants, environ 25 images par seconde en 4K. Les ouvrages posés coûtent peu, les habitants coûtent cher.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#seconde-passe).

## 2026-12-30 — Illustrations du GDD, plus aucun montage

L’auteur régénère huit images. Elles remplacent tous les montages : `11`, `31`, `32`, `35`, `36`, `42`, `50`, `51`. La Terre de `50` montre enfin l’Europe et l’Afrique.

Petits défauts connus, gardés : cheminée de pierre dans `11`, femme au livre absente de `42`. Détail : [gdd/prompts-illustrations.md](gdd/prompts-illustrations.md).

## 2026-12-30 — Chien, chat, cheval et chèvre

L’auteur livre quatre bêtes, chacune avec un squelette et quatre clips. Préparées par `scripts/prepare-author-models.py`, prêtes mais hors scène : le jeu n’a pas encore de domestication.

Les pattes arrière de la chèvre, du cheval et du chat se pliaient mal : une pointe au jarret, nette dans la course ou le sommeil. La correction de la vache et de l’aurochs s’étend à elles. Le chien n’en a pas besoin.

Restent à faire : chiots, chevreau, chatons, le petit cheval trapu de l’âge des métaux et le cheval attelé. Le chat est roux ; le tigré brun reste plus juste pour la cité.

## 2026-12-30 — Des graines et une terre, deuxième palier du lot 3

`NEO-2` : en été, un camp aux huttes pleines peut partager un repas de 5 rations contre un sac de graines. Ceux qu’on accueille en apportent aussi. Avec la Pierre polie, on ouvre une terre de 4 m de rayon en 6 journées. Les plantes dessous disparaissent pour de bon.

La simulation montre que l’endroit compte plus que le travail : défricher sur les buissons et les carottes proches du foyer coûte des vies. Le jeu dit donc ce qui va disparaître avant de valider. Il explique aussi tout refus d’emplacement.

**Propositions**, à juger en jouant : une seule terre par camp, à 26 m du foyer au plus.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-2-graines-et-terre-défrichée).

## 2026-12-30 — Références 2D du néolithique

L’auteur génère 34 des 39 images de référence du néolithique, terre labourée comprise : outils, peaux, pêche, grenier, graines, tenues, gens de passage. Rangées dans [gdd/references-assets/](gdd/references-assets/README.md#néolithique).

Le grenier et le poste de pêche montraient du métal : l’auteur les a corrigés. À reprendre avant la 3D : huit habitants n’ont pas les bras écartés. La consigne se contredisait : trois quarts dans le socle, de face dans le complément. Prompts réécrits en entier dans [gdd/prompts-neolithique.md](gdd/prompts-neolithique.md).

Cinq sols reçus aussi : labour, terre noircie, prairie humide, pavage, Lune. Ils se répètent sans couture visible.

Manquent : truite, puits du camp, biche adulte, canard femelle, chiot.

## 2026-12-30 — Passage en 3D du néolithique

Décision de l’auteur : plus de crédits 2D, on passe en 3D les images validées de ce qui manque au jeu. Quinze modèles pour Meshy, le grenier et le sac de graines d’abord. Les sujets trop fins se font par script. Les personnages attendent leur nouvelle pose.

Grenier et sac de graines reçus, lissés et allégés : 660 et 105 Ko pour le jeu. Ils sont prêts, hors scène : le grenier attend `NEO-3`.

Lot 2 reçu : six modèles. L’atelier de couture remplace la forme provisoire, dont le script est retiré. Il passe de 2,20 à 2,60 m : les têtes traversaient le toit. Les cinq autres sont prêts, hors scène.

Décision de l’auteur : un savoir acquis fait apparaître ses ateliers. C’est une récompense, le joueur est surpris. Pêche offre le poste de pêche, Peaux offre le cadre et l’atelier de couture. Ils ne coûtent plus rien et quittent le menu de construction.

- L’ouvrage se pose au premier endroit libre près de son coin du camp, et surgit avec un petit rebond.
- La carte du savoir nomme le cadeau. « Aller voir » y mène la caméra.
- Une partie en cours reçoit ses ateliers à la reprise. Un chantier déjà commencé se termine.
- Règle : [`gifts.ts`](../src/game/systems/gifts.ts).

Lots 3 et 4 reçus : sept modèles, les quinze sont là. Pierre polie offre le polissoir et met la hache polie dans la main des bûcherons. Le grattage a son grattoir. Un feuillu qui grandit a sa silhouette de jeune arbre. La grande hutte, la tombe et la couche du chien sont prêtes, hors scène : leur système n’existe pas encore.

Détail : [gdd/modeles-3d-neolithique.md](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Deux flous de caméra, et les pastilles sous l’interface

Remarques de l’auteur en jouant. En vue proche, ce qui est loin du point visé se floute ; dès 13 m de recul, tout reste net. Quand la caméra bouge, l’image laisse une courte traînée, la même à 30 et à 120 images par seconde. Les deux effets s’éteignent dans les réglages, et ne coûtent rien quand ils ne montrent rien.

Les pastilles des habitants passent sous tous les panneaux.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#troisième-passe).

## 2026-12-30 — Nuit dans la hutte, brume et écran d’accueil

Remarques de l’auteur en jouant. À minuit, qui a une place dans une hutte y dort, même s’il s’est attardé au travail. Une partie rouverte en pleine nuit ne pose plus personne dehors. Le blocage d’origine n’a pas été reproduit : la règle le couvre, sa cause reste à trouver.

La brume de nuit ne vire plus à l’orange. L’écran d’accueil a ses couleurs dès l’ouverture.

Détail : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#quatrième-passe).

## 2026-12-30 — Portée du feu, même éteint

L’auteur ne voit plus la zone du feu choisi. Seul un feu éteint reproduit le défaut : la règle du 28 décembre le voulait ainsi. Elle change : un feu éteint montre sa portée en bleu gris.

À la demande de l’auteur, un test de non-régression suit toute la chaîne, du clic à la couleur du sol : [heatZoneSelection.test.ts](../tests/heatZoneSelection.test.ts).

## 2026-12-30 — Poste de pêche dans la rivière

Le poste de pêche se dressait dans l’herbe, à quelques mètres de l’eau. Il se tient maintenant dans la rivière, au bord de la rive du camp. L’eau y a 32 cm de fond : le plateau reste au-dessus, même gelée. Les anciennes parties le voient se déplacer à la reprise.

## 2026-12-30 — Contour de la terre défrichée

La terre défrichée n’avait ni survol ni contour : elle n’a pas de modèle, et le contour suivait un modèle. Il suit maintenant le rond de sol de la parcelle. Des tests couvrent le survol, le choix, le chantier et la terre finie.

## 2026-12-30 — L’atelier de couture se bâtit

Équilibrage de l’auteur : le savoir Peaux offre le cadre à peaux, mais plus l’atelier de couture. Celui-ci passe dans les constructions, pour 10 bois et 3 journées, comme avant les cadeaux. Les parties qui l’ont déjà reçu le gardent.

Un ouvrage qui demande un savoir n’est plus montré grisé : il reste caché jusqu’à ce savoir, pour garder la surprise. La terre défrichée suit la même règle. Le panneau des savoirs dit comment ouvrir un savoir et où l’on en est, mais ne dit ce qu’il apporte qu’une fois ouvert.

## 2026-12-30 — Cadre à peaux et canne de l’auteur

Le lot 5 remplace deux formes provisoires. Le cadre à peaux a maintenant deux aspects : plein tant qu’il reste une peau brute au camp, vide sinon. On voit d’un coup d’œil s’il y a de quoi gratter. La canne garde la branche et l’hameçon de l’auteur ; sa ligne est refaite pour atteindre la rivière.

Restent provisoires les tenues de peau et les petits objets listés dans [modeles-3d-neolithique.md](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Images des formes provisoires

Treize images de l’auteur : hache de pierre, pic, maillet, arc, panier, jarre d’eau, baies, viande, nourriture séchée, peau brute, peau grattée, tenue pliée et nid. Toutes sont retenues. Elles forment les lots 7 à 9 du [passage en 3D](gdd/modeles-3d-neolithique.md). Restent treize images à générer : huit personnages et cinq images manquantes.

## 2026-12-30 — Outils et tenue d’hiver de l’auteur

Le lot 7 remplace les six derniers outils faits par script : hache, pic, maillet, arc, panier et jarre. La jarre sert aussi dans les réserves. `r8-o1-outils.glb` et son script disparaissent.

L’essai de tenue est réussi. La femme adulte porte en jeu la tenue d’hiver de l’auteur : manteau, pantalon et bottes suivent ses os sans se traverser. Elle garde son visage du jeu, et non la tête livrée avec la tenue. Les cinq autres corps gardent leur tenue provisoire.

Cinq images reçues : truite, puits du camp, biche adulte, canard femelle et chiot. Elles forment les lots 10 et 11 du [passage en 3D](gdd/modeles-3d-neolithique.md). Restent huit images à générer, toutes des personnages.

## 2026-12-30 — Bûche, pierre et bois travaillé

L’auteur juge faibles la bûche et la pierre des réserves. Deux images les remplacent et rejoignent le lot 8. Trois ajouts forment le lot 12 : bois de chauffage, poutre et planche grossières. L’auteur garde une seule ressource, le bois : ces pièces se voient près du feu et sur les chantiers, sans changer l’équilibrage. Détail : [passage en 3D](gdd/modeles-3d-neolithique.md).

Les cinq modèles arrivent, fidèles et légers. La bûche et la pierre remplacent les anciennes, la pierre passée au gris des rochers. Le bois fendu se pose derrière le feu et baisse avec la réserve. Les chantiers montrent poutres et planches, qui partent à mesure qu’ils avancent. L’herbe ne pousse pas au travers.

## 2026-12-30 — Vivres, peaux, nid et puits du camp

Huit modèles de l’auteur remplacent des formes provisoires : baies, cuissot, viande séchée, peau brute, peau grattée, tenue pliée, nid et puits du camp. Le puits à manivelle quitte le jeu. Dans les réserves, l’œuf reste fabriqué par script.

L’essai a montré un défaut plus ancien : à la reprise d’une partie, aucun ouvrage ne faisait obstacle avant le chantier suivant, et l’on puisait debout dans le puits. Corrigé : les ouvrages comptent dès la reprise. Détail : [passage en 3D](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Biche adulte, cane, truite et chiot

Quatre bêtes animées de l’auteur. La biche adulte prend la place du faon qui servait de biche ; le faon est gardé, hors scène. Une cane nage parmi les canards. La truite remplace le poisson aux couleurs tropicales, dans la rivière et dans le panier de pêche. Le chiot attend le système du chien. Tous les modèles dont l’image est prête sont reçus : restent les tenues de cinq corps, dont l’image est à refaire. Détail : [passage en 3D](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Huit personnages de face

Huit images de l’auteur, toutes retenues : femme et homme en été, homme en hiver, enfant, ancien, ancienne, voyageur et voyageuse. Bras écartés, mains vides, fond blanc. Les anciennes images des voyageurs restent, pour la hotte, le bâton et le sac. Plus aucune image ne manque au néolithique. Les lots 13 à 16 sont prêts : [passage en 3D](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Tenue d’hiver de l’homme et petits objets

Cinq modèles de l’auteur, tous en jeu. L’homme porte sa tenue d’hiver, avec son bonnet. Les adolescents reçoivent les tenues des adultes, resserrées sur leurs corps, sans crédit. Seuls les deux enfants gardent une tenue provisoire.

L’aiguille passe en main à la couture, la bobine se pose à l’atelier, la nasse au poste de pêche. Un feuillu commence par une pousse avant de devenir un jeune arbre. Trois défauts des modèles sont corrigés : un trou dans la nasse, la cuisse qui perçait le manteau, les cheveux qui dépassaient du bonnet. Restent sept personnages à passer en 3D : [passage en 3D](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Tenues d’hiver des enfants

L’auteur livre deux tenues, une pour le garçon et une pour la fille, déjà calées sur les corps du jeu. Elles entrent en scène sans retouche. Les six corps portent une tenue de l’auteur : les formes provisoires et leur script disparaissent. Restent six personnages à passer en 3D : ancien, ancienne, voyageur, voyageuse et deux tenues d’été.

## 2026-12-30 — Anciens et gens de passage

Quatre modèles de l’auteur, tous en jeu. L’ancien et l’ancienne ont leur corps : on voit enfin quelqu’un vieillir. Les adultes accueillis au camp gardent leurs habits de voyage jusqu’à recevoir une tenue de peau. Un essai en jeu montre les anciens et les voyageurs en marche. Restent à passer en 3D les deux tenues d’été, et plus tard la hotte, le bâton et le sac : [passage en 3D](gdd/modeles-3d-neolithique.md).

## 2026-12-30 — Tenues d’été

Les deux dernières tenues de l’auteur sont en jeu. Qui a une tenue de peau porte la tunique et les sandales en fin d’été, puis le manteau dès l’automne. Les adolescents et les anciens en profitent aussi ; les enfants gardent leur tunique toute l’année. La chaleur gagnée ne change pas. Tous les lots du [passage en 3D](gdd/modeles-3d-neolithique.md) sont reçus.

## 2026-12-30 — Prompts des dernières pièces

Pour finir le néolithique, il manque les charges des voyageurs, huit têtes et sept gestes. Les images existantes ne suffisent pas pour la 3D : les charges sont portées, les têtes sont à quatre par planche. Onze prompts d’images, les limites de triangles et sept descriptions de gestes sont dans [prompts-neolithique.md](gdd/prompts-neolithique.md).

Les images de la hotte, du bâton et du sac arrivent aussitôt, toutes retenues. Restent les huit têtes à générer.

## 2026-12-30 — Charges des voyageurs et quatre têtes

La hotte, le bâton et le sac de l’auteur sont en jeu, avec des bretelles et une bandoulière faites par script. Une personne accueillie les garde le jour de son arrivée, puis les pose dès qu’elle a un métier ou que la nuit tombe. Essai en jeu réussi, en marche et au travail.

Quatre images de têtes d’adultes arrivent, toutes retenues. Une seule passe d’abord en 3D, pour essayer le raccord au cou. Restent quatre têtes d’enfants et d’adolescents à générer : [prompts](gdd/prompts-neolithique.md).

## 2026-12-30 — Champ et grenier

L’auteur met les têtes de côté et ouvre `NEO-3`. On sème la terre défrichée avec le sac de graines, puis on bâtit le grenier sur poteaux. L’ère finit quand l’année à 4 habitants et le grenier sont faits, dans l’ordre que l’on veut. Une carte dit les années, les gens et les ouvrages, et la partie continue. Le jeu dit que le champ ne donne pas encore de récolte.

L’auteur voit des trous dans le plancher du grenier : des planches manquaient au modèle. Un script les ajoute et ferme aussi le pignon ouvert.

La simulation finit l’ère en l’an 4 dans 21 parties sur 24, plus tôt que le repère de l’an 5 à l’an 8. À juger en jouant : [détail](blocking/sprint-fin-neolithique.md#neo-3-champ-et-grenier).

## 2026-12-30 — Boîte à idées

L’auteur veut une boîte à idées pour ne rien perdre. Elle ouvre le [backlog](idees.md#boîte-à-idées), avec quatre premières idées : la déformation dans l’eau, un compositeur d’avatar, un studio de cut scenes sur le moteur du jeu, des langages inventés. Rien n’est encore trié. Pour l’eau, l’auteur précise : la déformation du fond, livrée le 2026-12-26, ne se voit pas. C’est un défaut à corriger.

## 2026-12-30 — Usure des tenues

`NEO-4` est livré. Une tenue de peau se porte 3 ans, puis il faut en coudre une autre. Une saison avant, la chemise passe au rouge et le journal prévient. La fiche dit combien de jours il reste. La tenue d’un mort revient au tas avec son usure et sert à quelqu’un d’autre.

La simulation compte environ 5 journées de travail en plus par an, sans mort ni habitant en moins. Détail : [`NEO-4`](blocking/sprint-fin-neolithique.md#neo-4-tenues-qui-se-voient-et-susent).

## 2026-12-30 — Le fond de la rivière ondule

La déformation livrée le 2026-12-26 ne se voyait pas, pour deux raisons. Le moteur glissait toute l’image d’un bloc et remettait 75 % d’image droite par-dessus. La transparence de l’eau laissait en plus voir le fond net derrière.

Seules les rides déplacent maintenant l’image, et plus aucune copie droite ne la couvre. Les galets se tordent de près et bougent à peine en vue de gestion. L’écart avec le moteur est signalé par « Tison » dans `pbr_master_node.wgsl`. Un léger reflet peut rester autour des plantes posées au bord de l’eau. À relire par l’auteur.

## 2026-12-30 — Scénario, un chapitre par ère

L’auteur dépose une idée : écrire le lore, l’histoire et le scénario du jeu. Il la développe aussitôt, elle ne reste pas dans la boîte. Il y aura un chapitre de scénario par ère, au service du jeu : situation, personnages, fil, crise, fin, récit du saut, scènes à montrer. Le scénario complète le GDD validé, sans rouvrir l’étape 3 ni toucher au code de l’étape 4.

Première passe retenue : le squelette des neuf chapitres, puis le néolithique en entier. Le plan est consigné dans [gdd/scenario.md](gdd/scenario.md).

L’auteur demande ensuite d’expliquer la situation et les personnages de départ. Le chapitre néolithique les propose : le groupe d’avant qui se partage après l’hiver, le tison porté par Awa, la Combe aperçue par Tor en chassant, les gens de passage, les enfants. L’auteur tranche aussitôt les quatre points ouverts :

- Awa et Tor sont les seuls survivants, jeunes adultes, d’un groupe d’une vallée de montagne, après un hiver trop rude. La section 5 du GDD est corrigée.
- Ils arrivent en tuniques, comme sur l’illustration, mais si usées qu’au début de la partie elles ont disparu. Le slip du départ reste.
- Tor ne connaissait pas la Combe : ils la trouvent par hasard.
- Les gens de passage ne viennent jamais du groupe d’avant.

L’auteur développe ensuite l’idée des langages inventés, qui quitte la boîte. Les personnages parlent une langue étrangère inventée pour le jeu. Elle évolue au fil des ères. On l’entend dans les cinématiques, on la lit en jeu avec sa traduction. Comme l’écriture n’arrive qu’à la cité antique, le texte d’avant est une transcription pour le joueur. Proposition : une langue mère, celle de la montagne, qui change à chaque saut, et quelques mots qui traversent toutes les ères. Chaque chapitre dira l’état de la langue. Détail : [gdd/scenario.md](gdd/scenario.md#la-langue).

L’intro étant posée, l’auteur demande le déroulé de la partie néolithique. Le chapitre 1 est écrit, en proposition. Il suit trois envies : survivre, ne pas rester seuls, rester. Le déroulé a six temps : le premier feu, le premier hiver, les années à deux, les inconnus de l’été, le feu qui baisse, le champ et le grenier. Le chapitre contient aussi la fin, le récit du saut avec ses deux variantes, la langue et huit scènes à montrer. Il s’appuie sur les règles déjà jouées, `PQD`, `ARB` et `NEO`, et n’en change aucune.

L’auteur demande de scénariser les savoirs et les objectifs. Proposition dans le chapitre 1 : les savoirs du départ sont la mémoire du groupe de la montagne. Les savoirs à ouvrir sont ce que la Combe enseigne, ou ce qu’il faut réapprendre : les Peaux étaient le savoir des anciens morts. Chaque carte de savoir et d’objectif reçoit une ligne de récit, dite dans la langue et traduite, avant son texte de règle. Rien n’est codé.

L’auteur garde le fond, mais pas la forme des textes : trop de poésie. Nouvelle règle : qui fait quoi, pourquoi, ce que cela change, en phrases simples. Son exemple : « Après avoir cassé sa dernière hache, Tor décide de créer une nouvelle hache, plus robuste, plus légère et plus efficace. » Les lignes de récit des savoirs et des objectifs, la crise et le récit du saut sont réécrits dans ce style.

L’auteur fixe le thème du chapitre néolithique : le passage du nomadisme à la sédentarité. Chaque chapitre aura désormais une rubrique Thème.

L’auteur confirme que l’intro sera une cut scene faite avec le moteur du jeu. Il propose aussi de petites scènes pour certains savoirs ou achievements, qui montrent comment on les découvre : la pêche, la culture des graines, la domestication. Le chapitre 1 propose cinq scènes : Pierre polie, Peaux, Pêche, Champ et grenier, Chien. Le choix final reste à l’auteur. Le studio de cut scenes reste dans la boîte à idées, avec ces premiers besoins.

L’auteur garde les scènes, mais trouve leurs descriptions convenues et niaises. Elles sont réécrites. Chaque découverte coûte quelque chose : la peau qui pourrit, les hameçons perdus, le loup qui vole le séchoir, les semis mal compris parce que l’inconnu ne parle pas la même langue. Chaque scène finit sur un résultat simple. La règle entre dans le style des textes.

L’auteur précise : la fabrication compte peu, c’est le pourquoi qui intéresse. L’événement déclencheur reste, mais ces savoirs sont des étapes de l’histoire humaine. Chaque scène dit maintenant ce que le pas change. Polir une hache prend des jours : on ne le fait que si on reste. Le vêtement cousu permet de vivre dans le froid. Le poisson revient chaque année, quand le gibier s’épuise. Le champ ne se déplace pas. Le chien est la première alliance avec un animal. Ensemble, les cinq scènes racontent le passage du nomadisme à la sédentarité.

## 2026-12-30 — Storyboard de l’intro

L’auteur veut écrire et illustrer le storyboard de chaque plan des séquences. J’écris les prompts, il génère les images avec Gemini. Il choisit de commencer par l’intro, en croquis au crayon noir et blanc.

Livré : [gdd/storyboard.md](gdd/storyboard.md). L’intro, « La descente », dure environ 70 secondes en dix plans : le camp de la montagne, le dernier foyer, partir, la descente, nourrir la braise, les tuniques usées, la Combe, « on s’arrête ici », l’arrivée, ce qu’il leur reste. Chaque plan dit ce qu’il raconte, et son prompt suit le socle croquis. La braise est la seule couleur. Le slip n’est pas montré : le dernier plan pose les tuniques déchirées au sol, sans les corps. Les autres séquences attendent que l’intro soit validée.

L’auteur fixe deux formats. L’intro est en plein écran et doit impressionner. Toutes les autres scènes passent dans une petite fenêtre incrustée sur le jeu, pour ne pas casser le gameplay. Proposition pour elles : trois à cinq plans, quinze secondes au plus, des cadrages serrés lisibles en petit.

L’auteur fait remarquer qu’un vrai storyboard demande les intentions de caméra, les déplacements et le jeu d’acteur. L’intro est reprise plan par plan, avec le cadrage, le mouvement de caméra, les déplacements, les didascalies, le son, la transition et l’intention. Le ton de jeu est retenu : personne ne pleure ni ne crie. Pendant toute la descente, ils vont de droite à gauche. Les croquis peuvent maintenant porter une ou deux flèches de mouvement. L’ordre de la fin change : les affaires posées au sol viennent en plan 9, et le plan 10 est une grue continue jusqu’à la vue de gestion, sans coupe.

L’auteur envoie dix croquis Gemini. Neuf sont retenus et rangés dans [gdd/storyboard/](gdd/storyboard/). `intro-01` est à refaire : il montre Awa et Tor, alors que le camp doit être vu sans personne. Sur toutes les images, Awa paraît bien plus jeune que Tor ; la cinématique devra montrer deux adultes du même âge.

`intro-01` refait sans personne, retenu. Les dix plans de l’intro ont leur croquis.

## 2026-12-30 — Studio de cut scenes

L’auteur ouvre le studio de cut scenes, une idée de la boîte. C’est un outil local, commité dans le dépôt, mais jamais publié avec le jeu. Il s’appuie sur les paquets editor de w3dts.

Plan consigné : [studio.md](studio.md). Le studio vit dans une seconde page, `studio.html`, hors du build. Son interface est en React, avec `w3dts-editor-ui`, et React n’entre pas dans le jeu. `w3dts-editor` apporte les gizmos, le picking et le frustum caméra. Le modèle de séquence est pur et testé, et le jeu pourra le lire plus tard. Les séquences sont des fichiers JSON dans `cinematics/`, écrits par le studio en dev.

L’auteur choisit de valider le studio sur l’intro entière, avec la caméra, Awa et Tor. La montagne n’existe pas dans le moteur : le plan ajoute cinq décors de l’intro en blocking. Le lecteur dans le jeu, les sous-titres, le son et l’export vidéo sont consignés pour plus tard. Rien n’est codé.

## 2026-12-30 — Studio de cut scenes, premier sprint

L’auteur demande de préparer le sprint et de l’implémenter sur la branche courante, `feature/etape-4-blocking`. Sprint : [sprint-studio.md](sprint-studio.md), tickets `STU`.

`STU-1` à `STU-6` sont livrés. `pnpm studio` ouvre le studio. L’intro s’y joue en entier, ses dix plans et ses 73 secondes, avec la vallée et cinq îlots de montagne posés loin d’elle, dans le même monde. On bascule entre la vue du plan et la vue libre. On pose une clé de caméra depuis la vue libre, on place Awa et Tor d’un clic au sol, on règle chaque clé à l’inspecteur. On annule, et on enregistre dans `cinematics/`. L’heure, la météo et la saison changent à chaque coupe. Les clés de l’intro sont un premier jet, à reprendre contre les croquis.

Deux choix de mise en œuvre. Chaque plan porte ses propres clés, pour que la coupe reste franche par construction. La vallée est peuplée d’une colonie vide et figée : la saison se voit, sans simulation.

Ce qui manque est consigné dans le sprint : les gizmos (`STU-7`), la neige sur les îlots, la profondeur de champ et l’eau du torrent.

## 2026-12-31 — Studio, commit demandé

L’auteur demande de committer le studio et de mettre la documentation à jour. Le plan dans [studio.md](studio.md) décrit maintenant ce qui est livré : le lancement, les raccourcis, le format des séquences, les limites. Les gizmos restent `STU-7`. L’index, le README racine, le scénario et le storyboard pointent vers le studio.

## 2026-12-31 — Analyse du studio

L’auteur demande un rapport des forces et faiblesses du studio : [studio-analyse.md](studio-analyse.md). La base est solide. Trois manques bloquent le tournage : la pose en pause peut être fausse, on ne peut pas ajouter de plan, et les clés ne se glissent pas dans la timeline. Quatre plans de l’intro sont à refaire. Les priorités proposées restent à trancher.

## 2026-12-31 — Composer la scène dans le studio

L’auteur veut composer la scène : déplacer, supprimer et ajouter des modèles 3D. C’est `STU-8`, passé avant les gizmos. Un panneau « Décor » propose les modèles du jeu et ceux déposés dans `public/models/`. On pose d’un clic, on déplace en glissant, on supprime avec Suppr. Les modèles s’enregistrent dans la séquence, par décor, et un modèle peut n’apparaître que dans un plan.

Trois défauts du rapport sont corrigés au passage : la pose en pause ne dépend plus de ce qui a été joué avant, changer le temps d’une clé garde la bonne sélection, et quitter sans enregistrer demande confirmation. L’intro elle-même n’est pas retouchée.

## 2026-12-31 — Trident et bibliothèque du studio

L’auteur demande le trident pour déplacer un modèle dans la vue, avec un mode qui suit la surface du terrain. Il renvoie à w3dts studio pour deux panneaux : Ressources pour la bibliothèque, Hierarchy pour le décor. C’est `STU-9`, livré.

« Suivre le terrain » est allumé au départ : le modèle garde sa hauteur au-dessus du sol. Éteint, il garde son altitude. La bibliothèque montre des vignettes, se cherche, et ses modèles se glissent dans la vue. Un `.glb` s’importe depuis le panneau. Le panneau Décor devient un arbre par catégorie, où l’on cadre et masque les modèles. L’auteur signale aussi que la barre de défilement n’est pas celle du design system : corrigé dans tout le studio. Le trident ne sert pas encore aux clés de caméra et d’acteur (`STU-7`).

## 2026-12-31 — Studio d’avatar

L’auteur sort de la boîte à idées le compositeur d’avatar, pour deux besoins : ne plus avoir de clones dans le jeu, et montrer des émotions dans les cut scenes. Il demande un studio d’avatar, comme celui des cut scenes, pour composer les personnages importants et tester leur visage. Il rappelle que les enfants ne peuvent pas avoir la taille des adolescents ni des adultes.

Terrain préparé : [avatar.md](avatar.md). En jeu, chaque habitant a sa peau, ses cheveux et sa taille, calculés depuis la colonie, sans toucher à la sauvegarde. L’écart de taille est de 5 % au plus, donc les âges ne se croisent jamais. `pnpm avatar` ouvre le studio.

Choix de mise en œuvre : le visage joue avec huit formes et deux os d’yeux, pas avec une IK stricte. Les têtes actuelles ont la bouche peinte. Un visage d’essai calculé permet de régler les expressions, mais une tête détaillée d’Awa reste à faire avant de tourner. La demande des têtes `N-14` le précise maintenant. Les cut scenes n’ont pas encore de clés d’expression.

## 2026-12-31 — Directeur photo du studio

L’auteur demande un panneau « Directeur photo » pour contrôler les effets, la colorimétrie de l’image finale, la composition des plans et la profondeur. C’est `STU-10`, livré : [studio.md](studio.md).

Chaque plan a son image : lumière, couleur, effets, flou, format. La mise au point des clés sert enfin : ce qui est loin d’elle est flou. Un acteur se cadre en deux clics, du gros plan à l’ensemble, au centre ou sur un tiers. L’image du jeu ne change pas. L’intro n’est pas étalonnée : ses plans restent neutres. Au passage, on a vu que le plan 2 démarre avec la caméra hors de la hutte, à reprendre avec le reste du plan.

## 2026-12-31 — Inventaire de l’intro

L’auteur demande l’inventaire des assets qui manquent pour la première cinématique : [assets-intro.md](gdd/assets-intro.md). Il manque onze modèles, sept effets du moteur, dix gestes et tout le son. Le panier du tison passe en premier : il est dans huit plans sur dix. Deux points restent à trancher : la coiffure d’Awa et la tenue au plan 10. L’auteur garde pour plus tard les avatars détaillés, leurs expressions, leurs IK et la synchronisation des lèvres.

## 2026-12-31 — Deux résolutions et des pièces à combiner

L’auteur veut deux résolutions pour les avatars : très détaillée pour les cut scenes, simple pour le jeu. Il accepte de regénérer visages et corps. Il ajoute deux demandes : des coupes de cheveux, des formes de visage, des barbes et des cicatrices, pour composer une infinité d’avatars ; et une bouche découpée, avec dents et langue, dans la version détaillée.

Choix : une seule base par personnage, dont sortent les deux versions, pour qu’elles se ressemblent. La base est un crâne nu, et cheveux et barbes se posent dessus. Les studios savent déjà charger un gros plan et le comparer à la version du jeu ; le jeu ne le télécharge jamais. Aucun modèle n’existe encore, et les pièces ne sont pas codées. Commande et prompts : [gdd/bases-gros-plan.md](gdd/bases-gros-plan.md). On commence par le crâne d’Awa seul, qui est la pièce risquée.

Les huit têtes `N-14`, d’un seul bloc, sont mises en pause avant leur passage en 3D : leurs images serviront de modèles de coupes et de barbes, si l’auteur est d’accord.

## 2026-12-31 — Prompts des modèles de l’intro

Pour les modèles de l’intro, l’auteur veut la même chose que pour le jeu : le prompt de l’illustration, puis le nombre de triangles à ne pas dépasser. C’est [prompts-intro.md](gdd/prompts-intro.md) : neuf modèles et onze images, de 3 000 triangles pour ce qui reste loin à 10 000 pour les tenues vues de près. Les têtes ont déjà leur commande, avec les bases détaillées, et la queue basse d’Awa y est retenue. On commence par le panier du tison.

## 2026-12-31 — Images de l’intro reçues

L’auteur a généré les onze images de l’intro. Elles sont rangées avec les autres [références](gdd/references-assets/README.md#intro). Le panier, le fagot, l’intérieur de hutte et la tunique d’Awa au sol peuvent passer en 3D. Quatre images de vêtements montrent de la peau là où il faut du cuir : une retouche suffit. La hutte effondrée tient trop debout et la falaise ressemble à des gradins : à refaire. Les textes à coller sont dans [prompts-intro.md](gdd/prompts-intro.md#images-reçues).

## 2026-12-31 — Images de l’intro corrigées

L’auteur a refait la hutte et la falaise avec des prompts réécrits, et retouché quatre vêtements. Les six images sont retenues : les neuf modèles hors têtes peuvent passer en 3D. La hutte est plus haute que prévu, 2,60 m pour 4 m de large. On commence par le panier du tison.

## 2026-12-31 — Sept modèles de l’intro posés

L’auteur a livré sept modèles : panier du tison, fagot, deux tuniques au sol, hutte effondrée, intérieur de hutte, falaise. Tous respectent leur limite de triangles. La tunique de Tor était gonflée : elle est aplatie. Ils sont dans la bibliothèque du studio et dans les décors de l’intro.

Trois défauts de tournage sont corrigés au passage : la caméra du plan 2 démarrait hors de la hutte, celles des plans 8, 9 et 10 étaient sous le sol, et Awa était prise dans le rocher au plan 5. Un test garde maintenant les caméras au-dessus du sol. Il manque encore la hache au plan 9, qui doit être couchée : le studio ne sait que tourner un modèle sur lui-même.

## 2026-12-31 — Awa et Tor en tenue usée

L’auteur a livré Awa et Tor habillés, en un seul bloc et sans squelette : 8 766 et 8 236 triangles, sous la limite de 10 000. Ils sont posés sur les os du jeu et jouent toute l’intro, à la place des corps en sous-vêtements. Tête et mains sont gardées, car elles ressemblent à l’illustration. Leurs visages ne bougent pas encore. Le jeu ne charge pas ces modèles.

Les plans 2 à 4, dans la neige, montrent aussi la tenue usée : la tenue d’hiver par plan reste à faire.

## 2026-12-31 — Morphologie et tenue dans le studio d’avatar

L’auteur propose de s’inspirer de son éditeur d’avatar w3dts, encore inachevé, pour les corps et les vêtements. Trois idées sont reprises maintenant : des formes nommées de −1 à 1, des vêtements qui suivent la morphologie, et des tenues proposées selon le corps. Le studio règle quatre formes du corps à tous les âges, quatre formes du visage pour les adultes, et la tenue de chacun. Rien n’est repris de ses modèles, qui viennent d’Adobe Fuse.

Deux idées attendent les nouvelles bases et sont ajoutées à leur commande : un emplacement par sorte de pièce, et un masque peint pour la peau cachée. Les bases devront donc partager le même dépliage. Le jeu et les cut scenes ne lisent pas encore ces réglages : [avatar.md](avatar.md#morphologie-et-tenue).

## 2026-12-31 — Heure et météo dans le studio

L’auteur demande des sapins à la place des feuillus au plan 1, des ombres de falaise correctes, et un panneau pour l’heure et la météo, avec des tempêtes.

- **Sapins.** Le camp de la montagne n’a plus que des sapins. Le plan 3 partage ce décor.
- **Ombres.** Le dos ouvert des falaises laissait passer le soleil : il est fermé. Dans les cut scenes, les ombres vont à 220 m au lieu de 104. Le jeu ne change pas.
- **Panneau « Heure et météo ».** Heure, météo et saison quittent l’inspecteur. Deux météos s’ajoutent : tempête de pluie et tempête de neige.
- **Deux défauts corrigés.** La pluie et la neige ne tombaient que dans la vallée, donc jamais aux plans 1 à 6. Le temps glissait en 7 s après une coupe et la brume avait un changement de retard ; tout est posé dès la première image.

## 2026-12-31 — Images des têtes détaillées reçues

L’auteur a livré douze images : les corps d’Awa et de Tor, de face et de dos, leurs crânes nus, de face et de profil, la queue basse d’Awa, les cheveux et la barbe de Tor. Toutes sont retenues. Le crâne d’Awa passe seul en 3D, pour essayer la méthode avant de payer les autres pièces. Sur les corps, les mains sont vues par la tranche : une main se génère à part, pour tous les adultes : [bases-gros-plan.md](gdd/bases-gros-plan.md#images-reçues).

## 2026-12-31 — Expressions et regards dans les cut scenes

`AVA-2` est livré. Dans le studio, un panneau « Jeu » règle l’expression et le regard d’Awa et de Tor, plan par plan. Un acteur regarde droit devant, la caméra, l’autre ou un point du décor, et sa tête accompagne ses yeux : [studio.md](studio.md#faire-jouer-les-acteurs---jeu-).

- **Le passage finit sur la clé.** Au premier essai il commençait à la clé : on réglait une expression sans la voir.
- **Les costumes gardent leur visage peint.** Seule leur tête tourne. Des têtes d’essai, en tenue d’hiver, montrent les expressions en attendant les têtes détaillées.
- **L’intro a un premier jeu.** Il suit les didascalies du storyboard, à tous les plans où l’on voit Awa et Tor, sauf le plan des pieds. À corriger par l’auteur.
- **Point ouvert, `intro-08`.** Tor se retourne vers Awa pour sa réplique, mais la caméra a déjà tourné vers la forêt : Awa est hors cadre et Tor de dos.

## 2026-12-31 — Les décors de l’intro suivent les croquis

L’auteur demande des environnements aussi proches que possible du storyboard. Les dix plans sont repris, décor et cadre ensemble.

- **Montagne.** Une vraie vallée en V, des contreforts de roche, des cimes au fond, une seule fumée. La hutte est fermée, des fourrures sont au sol, la braise éclaire Awa. Le torrent descend par chutes et le sentier le longe.
- **Forêt et chemin.** Un soleil couchant derrière le rocher, un grand arbre au premier plan. Une piste de terre sèche entre deux bandes d’herbe jaune.
- **Combe.** La vallée ne finit plus dans le vide : des bois et une colline l’entourent dans le studio seulement. Tor s’accroupit sur une grève de galets. La hache couchée rejoint les objets du plan 9.
- **Acteurs.** Awa et Tor sont assis ou accroupis là où le croquis le montre, avec les gestes déjà là. Les gestes propres à l’intro restent à faire.

Reste à trancher : au plan 10, Awa et Tor portent les tuniques qui sont aussi posées au sol. [Inventaire](gdd/assets-intro.md#à-trancher).

## 2026-12-31 — Awa et Tor détaillés avant les cut scenes

L’auteur juge dommage d’avancer dans la cut scene tant qu’Awa et Tor n’ont pas leur version détaillée. Le travail revient donc au studio d’avatar. Les étapes et les modèles à produire sont dans une [liste à cocher](gdd/todo-awa-tor-gros-plan.md). Le jeu de l’intro sera repris avec les vraies têtes.

## 2026-12-31 — Plan 1 : roche nette, plateforme et sapins

L’auteur voit des traces grises aux bords pixélisés sur les pentes. Il manque aussi la plateforme du premier plan, et les sapins ne sont pas placés comme sur le croquis.

- **Roche.** Les traces étaient de la roche peinte sur le sol, dont la grille est trop large pour un bord net. Le sol de la montagne n’est plus que neige. La roche vient des modèles de falaise, dont le pied est toujours enterré.
- **Plateforme.** Un replat enneigé à bord rocheux occupe le bas à gauche, avec un grand sapin et deux pierres.
- **Sapins.** Trois sapins en file derrière la plateforme, une pente de sapins à droite, le camp dégagé au milieu.
- **Cadre.** La grue descend tout droit, avec un champ un peu plus large.

## 2026-12-31 — Awa en gros plan

L’auteur livre la tête, le corps et les cheveux d’Awa, en quads. La méthode marche du premier coup : tête et corps ont le même cou, les lèvres et les paupières ont de vraies boucles. Awa joue les dix expressions dans le studio d’avatar, avec de vrais yeux, des dents et une langue.

- **Tout est refait par script.** Une nouvelle livraison de l’auteur repasse par la même commande : [avatar.md](avatar.md#fabriquer-un-gros-plan).
- **Les tenues du jeu lui vont.** Ses épaules descendent de 1,8 cm pour ne pas percer les manteaux.
- **Restent pour Awa :** l’avis de l’auteur, la main détaillée, la version du jeu tirée de la même base. Le jeu garde donc encore l’ancienne Awa, aux cheveux courts.

## 2026-12-31 — Awa : dents, paupières, reflet et mains

L’auteur regarde Awa de près. Il veut des dents en 3D, un contour des yeux plus propre, et un reflet donné par la lumière plutôt que peint. Il livre aussi la main, puis une deuxième version à la paume mieux peinte.

- **Le PBR brillant est pour les yeux seuls.** Tout le reste garde la direction artistique mate du jeu.
- **Une lumière d’œil, comme au cinéma.** À contre-jour, le soleil ne se reflète pas dans l’œil et le regard s’éteint. Le reflet vient donc du soleil ramené du côté de la caméra.
- **Paupières.** La ligne de coupe est lissée, et le blanc qui restait peint sur les paupières prend la couleur de la peau ou des cils voisins.
- **Mains.** Une seule main sert aux deux côtés. Les doigts suivent les os du jeu.
- **Restent pour Awa :** l’avis de l’auteur et la version du jeu tirée de la même base.

## 2026-12-31 — Awa : coin de l’œil et queue de cheval

L’auteur trouve le coin de l’œil et les cheveux à reprendre, et veut une queue de cheval animée, nouée d’une lanière de cuir.

- **Œil.** Le bourrelet des cils se décollait de l’œil côté nez et montrait un creux noir de profil. Il est plaqué sur l’œil, et le trait des cils s’affine vers le coin.
- **Cheveux.** Le côté droit du modèle était déchiré : le gauche sert pour les deux. L’oreille est dégagée, une mèche tombe juste devant. Les points noirs venaient du vide de la texture entre ses morceaux.
- **Queue de cheval.** Elle suit la tête avec du retard et se balance un peu au repos. Trois tours de cuir la nouent, et leurs deux bouts bougent avec elle.
- **Les cut scenes l’attendent encore.** Les costumes de l’intro gardent leur tête peinte jusqu’à l’étape 4 de la liste.

## 2026-12-31 — L’intro en noir et blanc, sauf le tison

En attendant les personnages détaillés, l’auteur fixe l’image de l’intro : tout est en noir et blanc, sauf le tison, qui est la couleur et la lumière. Au dernier plan, sa lumière se propage et colore tout l’écran.

- **Une vraie lumière, pas un cache.** La couleur se mesure depuis la braise, dans le décor : elle prend sur les mains, le visage et le sol proches, à toutes les distances de caméra.
- **Le panier porté luit.** Sans cela, les plans du voyage n’auraient aucune couleur. C’est encore le panier de cueillette, en attendant le geste à deux mains.
- **Le plan 10 rend la couleur.** Un bord de lumière dorée part du panier et avance de plus en plus vite. L’image finit aux couleurs du jeu, sans coupe.
- **Deux réglages au directeur photo :** la portée du tison et la durée de la propagation.

## 2026-12-31 — Tor en gros plan, et la nuque du manteau

L’auteur livre la tête, le corps, les cheveux et la barbe de Tor. Il signale aussi une déchirure à la nuque du manteau d’hiver d’Awa.

- **Tor passe par la même commande qu’Awa.** Ce qui change d’un visage à l’autre est un réglage : sourcils, menton, oreilles, bouche.
- **Barbe.** Elle suit la peau de la mâchoire et des joues, et laisse les lèvres libres.
- **Arrière des cheveux.** Le modèle était creux derrière. Des rangs de mèches le ferment jusqu’à la nuque.
- **Corps.** Ses jambes étaient trop en avant et ses bras trop hauts pour les tenues : ils prennent la place de ceux du jeu.
- **Manteau d’hiver des femmes.** À la nuque, le bourrelet de fourrure se traversait lui-même. L’ancienne coupe courte le cachait. `repair-winter-collar.py` le remet en rond.
- **Restent :** l’avis de l’auteur sur Tor, et les deux versions du jeu.

## 2026-12-31 — Le manteau de Tor, et l’IK comme prochaine étape

- **Poitrine.** Le manteau d’hiver donnait des seins à Tor. Ils étaient peints : deux ronds clairs entourés de plis, au-dessus d’une taille serrée. `repair-winter-chest.py` égalise la lumière du cuir et élargit la taille. L’adolescent avait le même défaut, il est corrigé aussi.
- **Deux versions trop différentes.** L’auteur le relève : en jeu, Awa et Tor portent encore les anciens corps, communs à tous les adultes. Proposition : leur donner leurs propres corps de jeu.
- **Studio d’avatar.** Il n’emploie pas les paquets `w3dts-editor` et `w3dts-editor-ui`, contrairement au studio de cut scenes. À corriger avant l’IK, qui a besoin de leurs poignées : `AVA-6`.
- **Prochaine grosse étape, décidée par l’auteur :** l’IK du regard, des mains et des jambes, `AVA-7` dans [avatar.md](avatar.md#lik-prochaine-étape).

## 2026-12-31 — Plans 1 à 4 : sols, tempête, vent et vallée

L’auteur relit les quatre premiers plans. Il manque des peaux et du grain au plan 2, du relief au plan 3. Au plan 4, la vue diffère du croquis, le chemin ne se lit pas, la cascade manque de vie et rien ne montre que les montagnes s’éloignent. Il demande ensuite une tempête de neige aux plans 1 et 3, une végétation animée, des empreintes de pas, et livre deux gestes Mixamo.

- **Plan 2.** Trois peaux à poils, terre battue, graviers. Awa a un genou à terre. La caméra finit un peu plus haut, pour garder son visage.
- **Plan 3.** Congères, pistes tassées, empreintes, herbe morte. Tor a la pose du croquis, un genou relevé.
- **Plan 4.** La caméra regarde vers l’amont et vers la vallée. Un sentier clair y descend jusqu’à un col. Les crêtes pâlissent avec la distance. Des embruns montent au pied des chutes.
- **Pourquoi l’horizon manquait.** La caméra coupait tout ce qui était à plus d’une centaine de mètres. Le studio voit maintenant jusqu’à 900 m.
- **Tempête.** Plus de flocons, couchés et rapides, et des voiles de neige au ras du sol. Au plan 1, la neige s’arrêtait plus bas que la caméra : on en voyait la limite. Elle commence maintenant au-dessus.
- **Vent.** Les arbres et l’herbe des décors bougent, et la tempête les secoue.

Restent au plan 2, sur le croquis : le panier tenu contre soi et le bâton dans le foyer. Ils attendent le geste à deux mains, `GES-01`.

## 2026-12-31 — Awa et Tor ont leur corps en jeu

L’auteur valide la proposition : Awa et Tor quittent les corps communs à tous les adultes.

- **Deux corps de plus,** `corps-awa` et `corps-tor`, à 4 000 triangles comme les autres. La même commande sort le gros plan et la version du jeu.
- **Qui les porte.** Awa et Tor adultes, d’après leur fiche du studio. Les autres adultes gardent les corps communs. Anciens, Awa et Tor prennent encore le corps commun des anciens.
- **Tenues.** Hiver, été et voyage leur vont sans retouche.
- **Dans la vallée.** Entre 50 et 53 images par seconde avec les deux.

## 2026-12-31 — Plan 4 : le tison faiblit

L’auteur veut voir au plan 4 que le tison perd en intensité : c’est ce qui explique la halte du plan 5.

- **Le tison a une force dans le temps.** Une piste « Tison » dans la timeline, un curseur au directeur photo. La lumière, la lueur et la couleur autour de lui baissent ensemble.
- **Plan 4.** Il brûle bien au départ, puis faiblit pendant la descente. De loin, le panier est trop petit pour que cela se lise. Awa s’arrête donc, la caméra s’approche, Tor se retourne. Le croquis les faisait sortir du cadre.
- **Plan 5.** Il commence aussi faible que le plan 4 finit. Deux souffles le font rougir sans résultat, le troisième le ranime.

## 2026-12-31 — Plan 2 : la hutte est habitée

L’auteur veut couvrir le sol de peaux et donner de la vie au fond : jarres, os, bois de chauffage près du feu.

- **Déjà posés, avec les modèles du jeu :** trois jarres, un tas d’os, trois fagots près du foyer, une hotte, une pile de peaux.
- **Sol.** Huit peaux faites par script au lieu de trois. La terre battue ne reste nue qu’autour du feu.
- **À générer :** trois peaux de sol, aurochs, cerf et mouton. Images et modèles sont arrivés le même jour : les huit peaux du sol sont maintenant ces modèles, aplatis, et le code des peaux par script est retiré. [Prompts et triangles](gdd/prompts-intro.md#peaux-du-sol-de-la-hutte).

## 2026-12-31 — Le feu brûle, le tison scintille

- **Foyer du plan 2 :** des flammes basses, un filet de fumée et quelques étincelles.
- **Tison :** sa lumière varie sans rythme régulier sur tous les plans. Plus il est faible, plus il vacille. La baisse du plan 4 et la reprise du plan 5 restent.

## 2026-12-31 — Le studio d’avatar entre dans la hutte

L’auteur trouve les proportions de Tor fausses. Il demande aussi une hutte à la place du plein air, avec un flou de portrait qui suit le cadrage.

- **Tor.** Son corps avait été affiné pour entrer dans les vêtements : épaules étroites, bras maigres, grosse tête. Il a maintenant des épaules et un torse plus larges, une taille plus fine, des bras et un cou plus forts. Ses tenues lui vont toujours.
- **Interface.** Le studio emploie les paquets de l’éditeur w3dts, comme le studio de cut scenes.
- **Regard.** Une cible se tire dans la vue : les yeux, la tête et le cou la suivent. C’est la première partie de l’IK. Suivent les mains et les jambes.
- **Hutte et flou.** Le décor est celui des cut scenes. Le fond est très flou sur un visage, plus léger en pied.

## 2026-12-31 — Les mains vont vers une cible

Deuxième partie de l’IK, dans le studio d’avatar.

- **Une cible par main,** à tirer dans la vue. La force passe du geste joué à la cible sans saut.
- **Coude et poignet.** Le coude tombe de lui-même et s’écarte à la demande. Le poignet plie, penche et tourne ; l’avant-bras prend la moitié du tour.
- **Limites.** Une cible trop loin tend le bras sans l’allonger. Les doigts gardent la pose du geste. Rien n’empêche encore une main de traverser le corps.
- **Suite.** Les jambes, puis les clés des cut scenes.

## 2026-12-31 — Plan 3 : seule Awa laisse des traces

- **Empreintes.** Elles couvraient tout le camp d’avance. Elles naissent maintenant sous les pas d’Awa, de la porte de la hutte jusqu’à Tor. Le plan 1 n’en montre plus : personne n’y marche.
- **Awa** part de la porte de la hutte, et non plus d’un mètre devant.
- **Tor** reste assis et ne marche pas, comme dans le storyboard. Il ne laisse aucune trace.
- **Sapins.** Aucun ne pousse plus dans une falaise, ni n’y passe ses branches. La règle vaut aussi pour le plan 4.

## 2026-12-31 — Les épaules de Tor et son manteau d’hiver

L’auteur trouve les épaules de Tor cassées, et sa tenue d’hiver toujours étrange : on dirait qu’il a des seins.

- **Épaules.** Elles avaient été creusées pour passer sous les bretelles de la tunique d’été. Bras baissés, ce creux se voyait. Elles sont rondes maintenant, l’aisselle aussi. La peau suit les os plus en douceur à l’épaule et au coude.
- **Tunique d’été.** La peau recouverte par une bretelle ne se dessine plus. Cela vaut pour tous les corps.
- **Triangles.** Le corps de Tor en gros plan en reçoit 3 000 de plus, soit 33 400 en tout. La version du jeu reste à 4 000.
- **Manteau.** Le cuir bombait de chaque côté, au-dessus d’une taille serrée, et les plis peints tournaient autour. `repair-winter-chest.py` repart du manteau d’origine : taille plus large, torse droit, cuir presque uni. L’adolescent suit. Aucun modèle n’est à refaire.

## 2026-12-31 — Plan 2 : le froid autour du feu

- **Brume.** Un air froid traîne au sol de la hutte et dérive. Le feu le repousse : il ne chauffe qu’un petit cercle.
- **Rayon de jour.** Il tombe du trou à fumée sur les peaux vides, à gauche. Le storyboard n’en parle pas : il y veut la braise pour seule lumière.
- **Chaleur.** L’image tremble au-dessus des flammes. Un feu qui faiblit fait moins trembler.
- **Réglages.** Deux curseurs dans le directeur photo, « Brume froide » et « Chaleur du feu », plan par plan.

## 2026-12-31 — Plan 3 : Tor bouge, Awa tient le panier à deux mains

L’auteur voit Tor figé, et Awa avec le mauvais panier dans une seule main.

- **Tor.** Son geste assis ne bougeait presque pas. Il respire, se frotte les mains, se penche, puis frissonne. À la fin du plan, il lève les yeux vers Awa.
- **Panier.** Awa porte le vrai panier du tison, contre elle, à deux mains. Les bras se plient par IK. Cela vaut pour tous les plans où elle le porte.
- **Lumière.** La braise éclaire d’un peu plus loin devant : elle ne brûle plus la poitrine d’Awa et on voit son visage.
- **Porte.** Awa traversait un montant de la hutte. Elle sort maintenant par le milieu, et ses traces la suivent.
- **Reste.** Le storyboard veut que Tor se lève à la fin. Il manque l’animation : passer d’assis au sol à debout.

## 2026-12-31 — La tête de Tor en version du jeu

L’auteur demande de corriger la version du jeu de Tor.

- **Oreilles.** Elles étaient taillées en facettes et portaient des traits sombres : la peinture prenait la couleur du crâne derrière elles. Elles gardent plus de triangles, et leur peau est repeinte (`clean_ears`).
- **Paupières.** Le tour des yeux garde plus de points, il est plus régulier.
- **Triangles.** Le total ne bouge pas : 4 000. Ils sont pris sous la barbe, où rien ne se voit.

## 2026-12-31 — Plan 3 : la brume à la place de la tempête

L’auteur revient sur sa demande : pas de tempête au plan 3. Il choisit la brume. Plus aucun flocon ne tombe, comme sur le croquis. Le plan 1 garde sa tempête.

## 2026-12-31 — Tor reprend la carrure de son modèle

L’auteur a donné ses os au corps de Tor et le trouve moins musclé : `Tor-corps-rigge` remplace `Tor-corps-quad`.

- **Carrure.** La forme est la même que celle du premier modèle. Les muscles venaient du script, qui élargissait le torse, les bras et le cou : ce réglage est retiré.
- **Os.** Le modèle a les 56 os du jeu, avec les mêmes noms. La peau suit les poids de l’auteur, sauf aux mains, qui sont un autre modèle. Le squelette du jeu reste : les gestes et les tenues en dépendent.
- **Tunique d’été.** Sous la bretelle, la peau suit le tissu pour ne pas le percer. Près du bord, il se cache un peu moins de peau, pour tous les corps.

## 2026-12-31 — Les jambes dans le studio d’avatar

Troisième étape de `AVA-7`, après le regard et les mains.

- **Une cible par pied**, dans l’onglet « Jambes ». Elle se tire dans la vue, comme celle des mains.
- **Réglages.** La force, le genou, la pointe et le sens du pied. Pointe baissée au sol, la cheville monte : le personnage se met sur la pointe.
- **Sol.** Le pied ne passe pas dessous et suit sa pente. Plus haut, il garde le sens que lui donne le geste.
- **Bassin.** Il descend quand la jambe est trop courte. L’autre pied reste où le geste l’a posé.
- **Limites.** Le bassin descend tout droit, il n’avance pas vers le pied. Les poses ne sont pas enregistrées.
- **Suite.** Les clés des cut scenes.

## 2026-12-31 — Awa et Tor en gros plan dans les cut scenes

L’auteur veut les versions gros plan par défaut.

- **Par défaut.** Les dix plans montrent Awa et Tor détaillés, avec leurs expressions et leurs yeux. Le teint, la morphologie et la tenue viennent du studio d’avatar.
- **Tenue.** Leur fiche n’en a pas encore : ils portent celle d’hiver.
- **Tenues usées.** Leur visage est peint. Elles restent dans le panneau « Jeu », pour comparer. L’usure est à refaire sur les nouvelles tenues.
- **Taches sur les visages.** Les décors sont loin du centre du monde, et la carte graphique y arrondit trop. Le shader calcule maintenant depuis la caméra. Le jeu en profite aussi.

## 2026-12-31 — Plan 4 : passer le ruisseau à deux

L’auteur trouve le décor trop loin du croquis. Il manque aussi le moment où Tor aide Awa à passer de pierre en pierre.

- **Décor.** Le sentier descend en S. Le torrent tombe par paliers entre des rochers. La neige est épaisse, avec un bord net. Au fond, chaque crête est plus pâle que la précédente et la dernière se perd dans la brume.
- **Traversée.** Tor passe le premier et tend la main. Awa glisse sur la dernière pierre : il la soutient par l’avant-bras. Elle garde les deux mains sur le panier.
- **Durée.** Le plan passe de 7 à 12 s, l’intro de 73 à 78 s.
- **Rochers.** Beaucoup flottaient au bord des chutes. Une pierre s’enfonce maintenant dans le sol, ou d’autres s’empilent dessous. Un test le vérifie.
- **Barbe et capuche.** La joue de Tor perçait sa barbe, et la queue de cheval d’Awa entrait dans sa capuche. La peau rentre sous la barbe ; les cheveux passent par-dessus le manteau.
- **Mains.** La main gauche d’Awa tenait le panier à l’envers. Celle de Tor se ferme maintenant sur la hache, et il porte le fagot sur le dos, comme sur le croquis.
- **Tête de Tor.** Il fixait une pierre et marchait dessus : sa tête basculait d’un coup. Une cible qui passe sous les pieds ou dans le dos est maintenant lâchée en douceur, dans tous les plans.
- **Reste.** Les sangles du fagot, visibles sur le croquis, n’ont pas de modèle.

## 2026-12-31 — Tous les décors en 0, 0, 0

L’auteur préfère une racine par décor, affichée ou cachée, à des îlots posés à des centaines de mètres.

- **Racines.** Chaque décor des cut scenes a son nœud, au centre du monde. Seul celui du plan se montre. La vallée du jeu a le sien : elle ne se voit que dans la combe.
- **Clés.** La caméra, les acteurs et les points regardés de l’intro sont décalés une fois. Les dix plans donnent la même image qu’avant.
- **Studio d’avatar.** Sa hutte est aussi au centre, et la vallée y est cachée.

## 2026-12-31 — Plan 3 : Tor se réchauffe les mains

L’auteur voit la tête de Tor trembler vers 5,5 s, et trouve le frottement des mains à améliorer.

- **Tête.** Le frisson secouait tout le dos, et la tête au bout. Il ne reste que dans les épaules, plus lent.
- **Mains.** Elles se séparaient sans avoir fini de frotter. Tor souffle maintenant dans ses mains, les frotte, les descend jointes, puis les sépare.

## 2026-12-31 — Préparer la parole

L’auteur demande de préparer le lipsync, sans coder. Les personnages parlent une langue qui n’existe pas et qui change au fil de la partie.

- **Principe proposé.** La bouche, la voix et le sous-titre sortent de la même phrase, écrite en sons. Quand un mot change, tout suit, et les scènes ne bougent pas.
- **Bouche.** Un os de mâchoire et un os de langue, plus une bouche ronde à la place de `mouthOpen`.
- **Voix.** L’auteur choisit une banque de syllabes, dites par une vraie personne et assemblées par le jeu. Un essai doit le confirmer.
- **À trancher.** La façon dont la langue évolue, sa couleur, et si deux parties peuvent avoir deux langues. Détail et tickets `PAR` : [lipsync.md](lipsync.md).

## 2026-12-31 — Plan 5 : nourrir la braise, et la pluie du plan 4

L’auteur trouve le plan 5 encore différent du croquis, avec de mauvais gestes. Il veut un peu de la couleur du soleil, et de la pluie au plan 4 pour expliquer que le tison faiblit.

- **Awa.** À genoux, le panier sur les cuisses. Elle souffle trois fois ; le dernier souffle ranime la braise.
- **Tor.** Un genou à terre, un fagot de brindilles dans une main. Il les donne une à une de l’autre.
- **Décor.** Le rocher est derrière Awa, le grand arbre à gauche, le couchant derrière Tor, la hache au premier plan. La caméra est plus près.
- **Soleil.** Un nouveau réglage, « Couleur du soleil », garde un peu d’or autour de lui.
- **Tenue.** Dans les plans d’été, 5 à 10, les manteaux et le bonnet font place aux tenues de voyage.
- **Pluie.** Le plan 4 est sous la pluie, un peu plus sombre.
- **Reste.** Les joues d’Awa ne se gonflent pas : le visage n’a pas cette forme.

## 2026-12-31 — Le panier tourné entre les mains d’Awa

L’auteur voit la main d’Awa traverser le panier du tison au plan 4.

- **Cause.** Le rabat de peau du panier pendait sur un flanc, là où la main se pose.
- **Panier.** Il est tourné d’un quart de tour, dans tous les plans où Awa le porte. Le rabat pend contre son ventre, et les mains tiennent l’osier.

## 2026-12-31 — Awa et Tor parlent, sans voix

L’auteur demande l’alphabet et le vocabulaire du néolithique, un traducteur depuis le français, un convertisseur en syllabes, et un panneau du studio d’avatar pour jouer le lipsync.

- **Langue.** Quatorze lettres, une petite grammaire, 381 lignes de vocabulaire : [gdd/langue.md](gdd/langue.md). Premier jet, à relire.
- **Mot absent.** Il est plié aux sons de la langue, et le studio le signale.
- **Bouche.** Awa et Tor ont un os de mâchoire et un os de langue. `mouthOpen` laisse sa place à `mouthRound`. Les expressions des cut scenes passent par l’os.
- **Studio d’avatar.** Panneau « Parole », sous la vue. Pas encore de voix, ni de piste dans les cut scenes.

## 2026-12-31 — Les mains de Tor

Au plan 5, l’auteur trouve la main de Tor mal attachée au bras, et ses doigts en saucisses.

- **Cause.** L’avant-bras de Tor était 3,5 cm trop en arrière de ses os. La main sortait de travers de la manche, et chaque doigt pliait avec l’os du voisin.
- **Modèle.** Le bras est recalé et chaque doigt suit ses propres os (`closeup_hands.py`). La prochaine fabrication du corps le refera.
- **Poing.** Les doigts se resserrent et le pouce se rabat. Tous les plans où une main se ferme en profitent.
- **Manche.** Dans les cut scenes, la peau du poignet continue dans la manche. On n’y voit plus un trou.
- **Brindilles.** Le fagot tient sous la paume.

## 2026-12-31 — Plan 6 : le chemin

L’auteur trouve que le chemin manque de détails, que la coupure avec les champs n’est pas nette, et que le point de vue n’est pas celui du croquis. Il veut une petite contre-plongée.

- **Bord.** Un petit talus de terre sombre sépare le chemin du champ. Une herbe courte et serrée pousse jusqu’au bord. La terre du champ est plus foncée : en noir et blanc, elle se confondait avec la poussière.
- **Sol.** Le chemin a un grain, des graviers et des pierres, plus serrés au pied du talus. Comme sur le croquis, il s’ouvre à gauche et l’herbe revient au premier plan à droite.
- **Caméra.** Elle est à 14 cm du sol, plus près, et regarde un peu vers le haut et vers la droite. Tor passe devant, Awa derrière lui, plus loin. Ils marchent deux fois moins vite, et le chemin reste vide à la fin.
- **Plan 5.** Le sol de la halte avait un mauvais réglage de maillage, corrigé au passage.
- **Reste.** La poussière sous les pas et les tuniques usées du croquis (`EFF-07`, tenues usées).

## 2026-12-31 — Plan 6 : les plantes et les cailloux

L’auteur veut des plantes plus variées au bord de la route, et des cailloux en relief.

- **Cailloux.** Ce sont de vrais modèles, de tailles et de clartés variées, en petits groupes. Avant, le moteur enfonçait chaque modèle de 4 cm : les petits cailloux étaient sous la terre. Ils sortent maintenant aux trois quarts, et portent une ombre. Le gravier peint est plus discret.
- **Plantes.** Des herbes en épi dépassent de l’herbe, comme sur le croquis. Des fleurs, des carottes sauvages et de jeunes pousses forment des bouquets près du talus, là où l’herbe s’écarte. Tout bouge au vent.
- **Fond.** L’auteur ne veut pas d’arbres : ils ne sont pas dans le storyboard. Les arbres, les buissons et la colline du fond sont partis. Derrière le chemin, il reste l’herbe et le ciel.
- **Écarté.** Le buisson, réduit à la taille d’une herbe, ressemblait à une pomme de pin.

## 2026-12-31 — La sonorité de la langue est validée

L’auteur valide la sonorité de la langue de la montagne. La suite est l’essai de voix : la [feuille d’enregistrement](essai-voix.md) est prête.

## 2026-12-31 — Une voix de synthèse à l’essai

L’auteur accepte d’essayer Piper avant d’enregistrer.

- **Studio d’avatar.** Le panneau « Parole » a une voix, sa hauteur et sa vitesse. Deux voix d’homme sont installées sur le poste, hors du dépôt.
- **Bouche.** Piper donne le moment de chaque son : les lèvres suivent la vraie voix.
- **Voix de Tor.** L’auteur garde « Homme 1 », hauteur 0,93, vitesse 0,80. Il y entend des toilettes : l’écho est retiré. Sur trois versions, il garde la plus sèche. Détail : [voix.md](voix.md).

## 2026-12-31 — Plan 7 : la plaine vue d’en haut

L’auteur précise l’idée du plan : Awa et Tor découvrent une plaine habitable depuis un point de vue en hauteur.

- **Avant.** Le plan était filmé dans la vallée du jeu, qui est plate. Awa et Tor étaient debout dans le pré, au niveau de la rivière, et sortaient du cadre à la fin.
- **Décor.** Le plan a son propre décor, `overlook` : une crête, 18 m au-dessus d’une grande plaine. Il reprend le croquis : la rivière et le gué, la source qui tombe des rochers à droite, la forêt sur l’autre rive, une colline au fond. Le pré, de ce côté de l’eau, reste ouvert : c’est là qu’on peut vivre.
- **Caméra.** Elle part derrière eux, à hauteur de tête. La crête cache encore le pied de la pente. Puis la grue monte et la plaine s’ouvre. Awa et Tor restent dans le cadre jusqu’au bout.
- **Jeu.** Tor s’arrête le premier. Awa fait un pas de plus. Tor montre la plaine du bras gauche : c’est un nouveau geste du studio, `Pointing_Ahead`. Awa se tourne vers lui, et l’on voit le tison.
- **Limite.** Ce décor ressemble à la vallée du jeu, mais ce n’est pas elle. Les plans 8 à 10 gardent la vraie vallée.

## 2026-12-31 — La voix d’Awa

L’auteur compare deux voix de femme et garde « Femme 1 », hauteur 1,05, vitesse 0,98, écho retiré au maximum. Awa parle donc plus vite que Tor. Au studio, chaque personnage a maintenant sa voix. Cette voix oblige à citer sa source au générique : [voix.md](voix.md).

## 2026-12-31 — Plan 7 : le chemin de la plaine

L’auteur trace le chemin sur l’image : il descend de la crête, passe la rivière et entre dans la forêt.

- **Bord.** Peint sur le sol, le chemin faisait des dents : les mailles y font plus d’un mètre. Il a maintenant son propre ruban, aux mailles fines : `roads` dans un décor.
- **Terre.** Comme au plan 6 : deux ornières, de l’herbe au milieu, un fossé, de l’herbe serrée et des pierres au bord. Le fossé s’efface par endroits, car un bord régulier faisait trottoir.
- **Gué.** Des pierres de gué ne suivaient pas le croquis. C’est un remblai de cailloux, un peu au-dessus de l’eau, avec de gros rochers des deux côtés. L’auteur le trouve trop chargé : il y a deux tiers de petites pierres en moins, et moins de rochers.
- **Autre rive.** Elle a de l’herbe, et l’ombre des sous-bois s’éteint en douceur.

## 2026-12-31 — Plan 8 : la grève aux galets

L’auteur trouve le plan trop loin du croquis. L’idée : Tor découvre ce que donne la rivière, des galets à tailler et des poissons, qu’il n’avait jamais vus en montagne.

- **Décor.** Le plan quitte la vallée du jeu pour un décor à lui, `riverbank`. Le bois est à gauche, la rivière s’enfonce au milieu, les sapins et l’arbre tombé sont en face. L’eau est claire : on voit les galets et sept truites.
- **Jeu.** Tor frappe deux fois, lève le galet et le regarde. Une truite saute, il l’oublie. La caméra glisse vers l’eau, une deuxième saute, puis elle revient. Le plan passe de 8 à 11 s, et l’intro de 78 à 81 s.
- **Geste.** L’auteur voit un bras cassé. La main restait à plat alors que le poignet montait près de l’épaule. L’avant-bras pivote maintenant autour du coude.
- **Reflet.** L’auteur propose le SSR. Le moteur n’en a que pour un sol verni, et il ignore l’eau transparente. Le studio a donc sa propre passe : voir [studio.md](studio.md).
- **Limite.** Tor ne boit plus dans sa main, comme le voulait le premier découpage.

## 2026-12-31 — Des habitants qui ne se ressemblent plus

L’auteur demande s’il y a de quoi composer une infinité d’avatars dans le jeu. Non : seuls la peau, les cheveux et la taille changeaient, et tous portaient la même tunique. Il ajoute la couleur des yeux.

- **Carrures.** Dix carrures avec leur visage, partagées entre tous. Une forme par personne aurait rempli la mémoire. Un enfant tient souvent d’un parent.
- **Tenues.** Elles suivent la carrure, dans huit teintes de peau de bête. Un premier essai bleuissait la fourrure blanche : le bleu ne passe plus devant.
- **Yeux.** De brun noir à bleu, hérités des parents. Le studio d’avatar a son réglage « Yeux ».
- **Mesure.** À 100 habitants, la vitesse ne change pas, et la carte garde 44 Mo de plus.
- **Reste.** Coiffures et barbes : il faut des modèles de l’auteur.

## 2026-12-31 — La commande des coiffures et des barbes

L’auteur demande la liste des pièces à produire. Elle est dans [todo-coiffures-barbes.md](gdd/todo-coiffures-barbes.md), à valider.

- **Contenu.** Six coupes et deux barbes, en plus des trois pièces d’Awa et de Tor. Le crâne rasé et la barbe de trois jours se peignent ici.
- **Ordre.** Un essai d’abord avec les pièces déjà reçues, sans rien payer. Puis une seule pièce neuve, puis les autres.
- **À trancher.** Les autres adultes prendraient la tête d’Awa et de Tor, avec un visage un peu différent.

## 2026-12-31 — Plan 9 : ce qu’il leur reste

L’auteur demande une plongée 3/4 haute centrée sur le tison, de voir les bras qui posent, et des échelles justes. Puis de l’herbe plus basse, des fleurs, et de vrais gestes de mains. Puis des têtes hors cadre et des bras qui ne se tordent pas.

- **Cadre.** La caméra est à 63 cm du sol. Le tison est au centre, la hache et le fagot en haut, les tuniques dans les coins du bas, comme sur le croquis. Le plan passe de 6 à 8 s.
- **Échelles.** Le panier posé mesurait 54 cm, et 28 dans les bras d’Awa. Il fait 28 cm partout. La hache mesure 60 cm.
- **Gestes.** `Laying_Load` pour Tor, `Laying_Basket` pour Awa. Une chose arrive penchée, touche par un bout, puis se couche. Le poignet garde presque le même angle, et les doigts s’ouvrent l’un après l’autre.
- **Bras seuls.** À genoux, les mains s’arrêtaient 15 à 20 cm au-dessus des objets : le corps suit maintenant ses bras. Tor est à quatre pattes, pour que ses genoux et sa jupe restent hors cadre. La vue du plan cache les têtes.
- **Herbe.** Rase partout, avec des pâquerettes, des pissenlits et des graviers. Une découpe sous les objets était laide : l’herbe y est couchée. Rien ne pousse à travers eux, un test le vérifie.

## 2026-12-31 — Plan 10 : le rond d’herbe rase

L’herbe rase du plan 9 dessinait un disque dans la prairie quand la caméra du plan 10 reculait.

- **Bord.** L’herbe rase et ses pâquerettes se raréfient peu à peu entre les hautes herbes, sur deux mètres de plus.
- **Distance.** Les petites plantes s’en vont quand la caméra s’éloigne (`closeUp` du décor). Tout est là jusqu’à 1,2 m, il n’en reste rien à 6 m. Celles du bord partent d’abord, un peu au hasard.

## 2026-12-31 — Essai : une coiffure pour chacun

L’auteur lance l’essai avec les pièces déjà reçues. Rien n’est à payer.

- **Fait.** En jeu, les adultes prennent le corps d’Awa ou de Tor au crâne nu. La graine tire leur coupe et leur barbe : queue, bataille, rasé, barbe, barbe de trois jours. Awa et Tor ne changent pas.
- **Appris.** Une coupe s’ajuste au crâne de l’autre sexe. Chaque pièce à venir sert donc deux fois.
- **Mesure.** À 100 habitants : 65 images par seconde au lieu de 68, et 18 Mo de plus sur la carte.
- **À trancher.** L’auteur doit dire si ces têtes remplacent les anciennes pour de bon.

## 2026-12-31 — L’intro à 60 images par seconde en 4K

L’auteur trouve l’intro conforme et demande une passe d’optimisation : 60 images par seconde au minimum sur sa machine (RTX 3070 Ti), en 4K. L’image ne doit pas changer.

- **Mesure.** Avant, en 2560×1440 et à l’arrêt sur une image, les plans 4 et 7 tombaient à 41 et 47. En lecture, le plan 4 tombait à 29. Après, en 3840×2160, le moment le plus lourd tient 69, et la lecture ne descend pas sous 70 de moyenne par plan.
- **Sol.** La neige, la terre et les pierres se calculaient trois fois par point, pour la pente. Tout se calcule maintenant d’un coup, et seulement pour ce qui se voit. Le sol se dessine après le reste : ce qui est caché ne coûte plus rien.
- **Faces cachées.** Les arbres, les buissons et les gros rochers sont des volumes fermés, mais leur fichier demandait de dessiner aussi l’intérieur. Le chargeur le voit et ne le fait plus. Le jeu y gagne aussi. Les modèles ouverts, comme les huttes, gardent leurs deux faces.
- **Forêts.** Seuls les arbres du cadre sont dessinés, les plus proches d’abord. Les petits ont moitié moins de triangles. Les points de couture restent en place : sans eux, un trait noir apparaissait sur les feuillages.
- **Brume.** Celle de la hutte se calcule à la moitié de la résolution, comme le brouillard du jeu. Elle a aussi moins de grain.
- **Lecture.** Le studio redessinait tous ses panneaux à chaque image. Seuls le chrono et le curseur suivent maintenant la lecture. Les panneaux se mettent à l’heure au changement de plan, à l’arrêt et avant chaque geste.
- **Gel.** L’image se figeait près de 0,3 s à l’entrée du plan 4 : la vallée recalculait les chemins de ses habitants, alors que le studio n’en a pas.
- **Limite.** À 70 images par seconde sur un écran à 100 Hz, une image reste affichée tantôt 10 ms, tantôt 20 ms. Il reste de rares à-coups isolés, de 40 à 55 ms.

## 2027-01-01 — Les nouvelles têtes remplacent les anciennes

L’auteur garde les têtes de l’essai pour de bon.

- **Fait.** Le studio d’avatar montre aussi les corps au crâne nu, avec une coiffure. Elle suit la morphologie réglée. Les cinématiques ne changent pas : elles ne filment qu’Awa et Tor.
- **Anciens corps adultes.** Plus personne ne les montre. Les fichiers restent : celui de l’homme donne l’attente qui respire, celui de la femme sert aux scripts et aux tests.
- **Ensuite, à la demande de l’auteur.** Le studio propose une liste « Coupe » et, pour les hommes, une liste « Barbe ». Le choix s’enregistre dans la fiche du personnage. Les pièces à venir s’y ajouteront.

## 2027-01-01 — Des chargements plus courts

L’auteur demande si les temps de chargement peuvent baisser. Mesures sur sa machine : environ 30 s pour le studio, 7 à 8 s pour le jeu publié, 14,6 s avec une connexion à 40 Mbit/s. L’image ne doit pas changer.

- **Sols des décors.** Ils se calculaient un par un, sur un seul cœur, pendant 17 s. Ils se calculent maintenant par bandes, sur six cœurs au plus, pendant que le moteur et les modèles se chargent (`groundCrew`, `groundWorker`). Les calculs répétés au même point ne se font plus qu’une fois (`remembered`).
- **Herbe de la vallée.** La couleur du sol se calculait quatre fois par brin. Une seule suffit : le semis prend 0,8 s au lieu de 2,8 s au banc d’essai. Un autre cœur n’est pas utile.
- **Modèles.** Le jeu publié les sert compressés, sans perte : 20 Mo à télécharger au lieu de 33. Le jeu les déplie à l’arrivée, quel que soit l’hébergeur (`packedModels`). Le serveur de dev les sert tels quels.
- **Résultat.** Le studio s’ouvre en 11 à 13 s. Le jeu publié s’ouvre en 4 à 6 s, et en 11,6 s à 40 Mbit/s.
- **Contrôle.** L’empreinte de chaque sol et de l’herbe est la même avant et après, au bit près.

## 2027-01-01 — Particules : recenser avant d’ouvrir le chantier

L’auteur veut des particules pour rendre les contacts avec le décor plus organiques : on ne sent ni la hache sur l’arbre, ni les pierres que Tor taille dans l’intro.

- **Recensement.** Les moments du jeu et les plans de l’intro sont classés par priorité dans [particules-impacts.md](gameplay/particules-impacts.md), avec une piste technique et un ordre de travail.
- **Décision.** On documente, rien n’est codé. Le chantier s’ouvrira le moment venu.
- **Tranché ensuite par l’auteur.** L’arbre tremble à chaque coup de hache, dès le premier lot. Un arbre épuisé tombe vraiment. Le pic garde ses étincelles.

## 2027-01-01 — Préparer le son

L’auteur ouvre la préparation du son, pour le jeu et les cinématiques. Il a les droits de deux banques, et aimerait un thème original.

- **Analyse.** 10 101 bruitages et 505 fichiers de musique. Très bons pour les pas, les outils et les ères suivantes, bons pour la météo. Il manque le souffle, le cuir, le feuillage, le cerf et une longue rivière.
- **Thème, en proposition.** Le tison devient deux notes, une quinte qui monte. Le même air change d’instruments à chaque ère. Une esquisse suit les plans 7 à 10 de l’intro.
- **Droits.** Le dépôt est public : les fichiers des banques n’y entrent pas.
- **Rien n’est branché.** Détail et lots `SON` : [son.md](son.md).

## 2027-01-01 — La photographie de l’intro

L’auteur ouvre une passe sur la qualité des plans : photographie, cadrage, jeu d’acteur. Les dix plans sont relus à côté de leur croquis. Première étape : la photographie. Ni les cadres, ni les gestes, ni les décors ne changent.

- **Le tison.** En plein jour, il teintait Awa presque de la tête aux pieds. Sa couleur reste maintenant autour du panier et des mains. Elle garde sa force au plan 2, dans la hutte, et au plan 5, quand le feu repart.
- **Les noirs.** Les plans trop pâles ont moins de lumière et plus de contraste. Le plan 1 devient une vraie tempête.
- **La mise au point.** Le flou, jusque-là éteint, sépare les personnages du fond, des plans 2 à 8. Il suit Awa aux plans 2 à 5. Il reste léger au plan 7 : un paysage trop flou ressemble à une maquette. Aucun flou aux plans 1, 9 et 10.
- **Le plan 10.** L’anneau de couleur ne brûle plus l’image au départ. Le contraste s’en va avec le gris : la fin retrouve l’image du jeu.
- **Le coût.** Le flou prenait 2 à 4 ms en 4K et faisait passer plusieurs plans sous 60 images par seconde. Il lit maintenant une petite image, préparée une fois : environ 1 ms. Mesuré sur trente instants, le plus lourd tient 63. Le jeu se sert du même flou.
- **Reste à faire.** Le cadrage (plans 1, 3, 7 et 10), le jeu (plans 2, 3 et 8), puis les finitions (plans 6 et 9).

## 2027-01-01 — Un thème qui traverse les ères

L’auteur a écouté l’esquisse : la mélodie va bien avec le vent, le feu et la survie.

- **Écran titre, décidé.** L’air commence avec les seuls instruments du néolithique. Chaque ère ajoute les siens, jusqu’à l’espace.
- **Intro, décidé.** La même mélodie illustre chaque plan, avec les seuls instruments du néolithique. Cela remplace le silence prévu avant le plan 7.
- **En jeu, décidé.** Même idée, avec les instruments de l’ère en cours. Les détails viendront plus tard.
- **Fait.** Deux maquettes, montées sur les dessins du projet : `ecran-titre` (3 min 02) et `intro` (1 min 39). À juger par l’auteur : [son.md](son.md).

## 2027-01-01 — Des adultes plus propres, de près comme de loin

L’auteur a montré des taches sur les oreilles des crânes rasés, et demandé des personnages de qualité production.

- **Oreilles et crâne.** Les cheveux ras étaient peints avant la réduction du modèle : le crâne déteignait sur l’oreille. Ils se peignent maintenant en dernier, et font le tour de l’oreille. Le crâne est rond, la ligne des cheveux est douce.
- **Gros plan pour tous les adultes.** Seuls Awa et Tor en avaient un. Les deux crânes nus ont maintenant le leur, avec un visage qui joue, des dents et une langue. Les coiffures et la barbe aussi. La barbe suit la mâchoire et le sourire.
- **En jeu.** La coupe en bataille et la barbe ont plus de triangles. Leurs trous noirs et leurs points blancs sont partis.
- **Vêtements.** Par l’emmanchure de la tunique d’été, on voyait au travers. L’intérieur se voit maintenant.
- **Reste à faire.** Les enfants, les adolescents et les anciens gardent leur tête d’un seul bloc. Les anciens sont plus réalistes que les autres, et l’adolescent a un œil laiteux. Il faut de nouveaux modèles de l’auteur.

## 2027-01-01 — Awa reste, Tor est à refaire

- **Décidé par l’auteur.** Awa est parfaite. Tor manque de charisme : il faut le refaire.
- **Pourquoi.** À côté d’Awa, il a de petits yeux et des traits presque réalistes. Il a aussi perdu la carrure et la barbe épaisse de la première illustration.
- **Prompts prêts** pour le nouveau Tor, puis les anciens, les adolescents et les enfants : [références des personnages](gdd/references-personnages.md). Une planche de quatre Tor vient d’abord, pour choisir avant de payer la 3D.
- **Proposé.** Le crâne actuel de Tor reste la base des autres hommes. Les anciens sont Awa et Tor âgés.

## 2027-01-01 — Le cadrage de l’intro

Deuxième étape de la passe de qualité : les cadres des plans 1, 3, 7 et 10. L’auteur demande que la lumière du feu sorte par la porte de la hutte au plan 1.

- **Plan 1.** La porte de la hutte d’Awa luit, et c’est la seule couleur du plan. Le décor le dit avec `doorways` : un feu caché, pour un seul plan. Au plan 3, Awa a pris la braise, la porte est noire. La caméra finit plus serrée, entre le rocher et les sapins. Trois sapins cachaient la hutte, ils sont écartés. La fumée est plus épaisse et plus sombre que la neige.
- **Plan 3.** La caméra part sur les huttes éteintes. Awa part du fond de sa hutte et passe la porte au moment où la caméra arrive. La hutte est un peu plus haute, car le linteau coupait sa tête.
- **Plan 7.** La caméra part à 40 cm du sol : la crête cache la plaine. On suit Awa et Tor contre le ciel, puis la caméra monte et la plaine se dévoile.
- **Plan 10.** Awa et Tor sont derrière le panier, au centre. Ils entrent par le haut du cadre, et ne sont plus coupés par son bord droit.
- **Reste à faire.** Le jeu (plans 2, 3 et 8), puis les finitions (plans 6 et 9).

## 2027-01-01 — De vrais instruments pour l’écran titre

- **Validé.** La musique de l’intro est parfaite : on n’y touche pas.
- **Demandé.** L’écran titre est magnifique, mais le son reste trop numérique. L’auteur veut des instruments plus purs, plus bruts.
- **Fait.** 838 enregistrements libres (CC0) téléchargés avec l’accord de l’auteur. L’écran titre est rejoué avec eux : même air, même ordre, même durée. Seul l’espace garde des synthétiseurs. L’ancienne version reste à côté, pour comparer : [son.md](son.md#les-fichiers).
- **Validé par l’auteur.** Ce son d’instruments est le bon pour l’écran titre.

## 2027-01-01 — Awa et Tor chantent

- **Idée de l’auteur, à l’essai.** Sur l’écran titre, Awa et Tor chantent à deux voix, dans leur langue : leur histoire, leur descendance, leur héritage.
- **Fait.** Un premier texte, une strophe par ère, calé sur la mélodie : [chanson.md](gdd/chanson.md). À relire par l’auteur.
- **Essai chanté.** Les voix du studio sont accordées syllabe par syllabe sur la mélodie. Le résultat sert à juger les mots, pas les voix. L’écran titre validé ne change pas.
- **Retenu par l’auteur.** « Ça fonctionne. » Voix voulues : Tor très basse, presque sauvage, style Geoff Castellucci. Awa dans le style de Louane. Ce sont des repères pour choisir des chanteurs.

## 2027-01-01 — Le jeu d’acteur de l’intro

Troisième étape de la passe de qualité : Awa et Tor racontent quelque chose dans les plans 2, 3 et 8. Aucun geste filmé ne convenait : le studio les joue lui-même, comme aux plans 5 et 9.

- **Plan 2.** Le panier est froid au début. Awa remue les braises, s’arrête pour regarder les peaux vides, puis sort une braise et la fait tomber dans le panier, qui s’allume. Le geste s’appelle `Gathering_Ember`. La caméra finit plus bas, sur le panier.
- **Plan 3.** Awa s’arrête et serre le panier contre elle (`Holding_Close`) : c’est son accord. Alors Tor se lève (`Standing_Up`), en poussant sur ses genoux. Ses pieds restent plantés dans la neige.
- **Plan 8.** Le pied de Tor était à 10 cm du sol. Il a maintenant un vrai genou à terre. Awa s’approche quand la truite saute, et finit en souriant, le panier contre elle. Tor regarde la rivière : tourné vers Awa, il cachait son visage.
- **Outil.** `legPlay.ts` pose le bassin et les pieds où l’on veut, par-dessus n’importe quel geste filmé.
- **Pas fait.** Au plan 2, Awa ne rabat pas la peau sur le panier : elle fait partie du modèle et ne bouge pas.
- **Reste à faire.** Les finitions (plans 6 et 9).

## 2027-01-01 — Les finitions de l’intro

Dernière étape de la passe de qualité : les plans 6 et 9.

- **Plan 6.** La caméra cadre plus bas : on voit surtout les bottes et le bas des habits. La semelle droite de Tor se décolle : elle pend quand le pied se lève, et le sol la referme (`solePlay.ts`). Chaque pas lève un peu de poussière, qui retombe dans le cadre vide (`dust.ts`). Le décor le demande avec `wornWay`.
- **Plan 9.** La main de Tor arrive avec la hache dès les premiers instants. Vue de tout près, la braise a moins de lueur : on voit les charbons au fond du panier. Sa lueur revient quand la caméra s’éloigne, au plan 10.
- **4K.** Le plan 8 était à la limite des 60 images par seconde. Le reflet dans l’eau se calcule en 32 pas au lieu de 56 : 0,7 ms de gagnées, sans différence visible.
- **Passe terminée.** Photographie, cadrage, jeu et finitions sont faits.

## 2027-01-01 — Une vraie voix de chant, gratuite

- **Demandé.** Des voix claires et naturelles, sans rien payer.
- **Écarté.** L’essai gratuit de Synthesizer V : il n’exporte pas le chant, et interdit l’usage commercial.
- **Fait.** CHiAKi, une voix de chant gratuite qui accepte les jeux vendus si on la cite. Elle chante Awa, et Tor après transformation : [chanson.md](gdd/chanson.md#lessai-chanté).
- **Jugé par l’auteur.** Awa est parfaite. Tor est trop nasillard.
- **Refait.** Tor prend le timbre d’une voix d’homme libre, celle de wik_wav (CC BY 4.0). On ne copie pas la voix d’un artiste sans son accord. L’auteur valide ce Tor.

## 2027-01-01 — La vie dans les plans 3, 4, 7 et 8

- **Plan 3.** La hutte d’Awa a un vrai sol : terre battue, gravier, peaux, un tas de peaux au fond, et un foyer qui meurt. La neige s’arrête au seuil. Le décor dit où est cette pièce (`room`) : ce qu’elle contient ne prend pas la neige, et les pas n’y marquent pas.
- **Plan 4.** Les gouttes éclatent sur le sol, l’eau et les pierres, avec l’effet de la vallée (`rained`). Elles suivent la météo du plan.
- **Plan 7.** Six aurochs, quatre chevaux sauvages, deux biches et un faon dans la plaine.
- **Plan 8.** Deux canards sur l’eau, au fond, et un lièvre à gauche, qui fait un bond.
- **Les bêtes.** Une liste par décor (`beasts`), lue dans le temps du plan : en pause ou en reculant, l’image reste la même.
- **4K.** Toute l’intro reste au-dessus de 60 images par seconde, carte libre : 63 au plus bas, au plan 8.

## 2027-01-01 — Le nouveau Tor est monté

L’auteur a livré les quatre pièces du Tor de son choix : tête, cheveux, barbe et corps riggé. Elles forment maintenant le Tor du jeu, du studio et de l’intro.

- **Retouches :** yeux un peu plus grands, oreille gauche dégagée, même brun pour la barbe et les cheveux.
- **Vérifié :** les tenues d’hiver, d’été et de voyage, la joie, la colère, une main et un pied levés, et les plans 3, 4, 7, 8 et 9 de l’intro.
- **L’ancien Tor** reste la base des autres hommes de la vallée, sous le nom `homme`.
- **Décidé ici :** Tor passe de 4 000 à 5 600 triangles dans le jeu. C’est le prix de ses cheveux épais et de sa barbe, et ce que porte déjà un homme du camp avec les mêmes pièces.

## 2027-01-01 — Le son dans le studio

- **Panneau « Sons ».** Importer, écouter et poser les fichiers de `public/sounds/`. La musique de l’intro y est, posée dès la première image.
- **Timeline.** Trois pistes : Musique, Ambiance, Bruitages. Un son se glisse, se raccourcit par ses bords et montre sa force. La timeline s’agrandit, pour caler un bruit.
- **Fichier.** Chaque plan peut avoir une liste `sounds`. Un son peut déborder sur les plans suivants.
- **Lecture.** Le son ne se coupe pas aux changements de plan : après une saccade, l’image le rattrape.
- **À surveiller.** Le dépôt est public : vérifier la licence d’un son de banque avant de le commiter.

## 2027-01-01 — La tenue de Tor

- **Le défaut.** Aux plans 3 et 4, Tor portait le manteau d’hiver et un bonnet, puis changeait d’habit au plan 5. Le studio choisissait la tenue selon la saison.
- **Plans 3 et 4.** Tor a sa tenue de voyage, tête nue, comme sur les croquis et dans la suite.
- **Studio.** La tenue se choisit par plan et par acteur, dans le panneau « Jeu ».

## 2027-01-01 — Les visages des anciens

L’auteur a livré les images des deux anciens. Les têtes, face et profil, sont prêtes pour la 3D ; le sourcil et l’œil du fond ont été effacés des profils.

Les cheveux et la barbe ont suivi, en pièces seules sur le mannequin gris. La tresse de l’ancienne est retouchée pour que la face et le dos s’accordent.

Les pièces 3D sont arrivées ensuite. L’ancienne et l’ancien sont montés comme le nouveau Tor, en gros plan et en version du jeu, sur les corps d’Awa et de Tor.

- Ils ont les émotions, la mâchoire et les yeux d’Awa et de Tor. La tresse se balance.
- Leurs cheveux, peints en brun, deviennent gris dans le script. Ce gris est un peu chaud : la lumière froide du jour rendait un gris pur tout bleu.
- Ils sont plus légers qu’avant dans le jeu : 4 369 et 5 599 triangles au lieu de 7 548 et 7 380.
- Au studio, une femme prend au départ la voix d’Awa, un homme celle de Tor.

Restent les adolescents et les enfants.

## 2027-01-01 — Les bruits, les voix et le mixage de l’intro

L’auteur demande les bruitages et les ambiances, puis le mixage, et se souvient de dialogues. Il y en a deux, dits par Tor, aux plans 3 et 8.

- **Voix.** Les deux phrases sont posées, avec la voix de synthèse déjà choisie. Nouvelle piste « Voix » : les lèvres et le sous-titre suivent la réplique. Au plan 3, Tor parle de 17 à 19 s, avant de se lever : la fin de sa phrase tombe dans le silence de la musique. Au plan 8, il parle après la deuxième truite, et finit quand la caméra revient sur lui.
- **Ambiances.** Une douzaine de fonds, de la tempête à la rivière. Les cigales se taisent net quand Tor s’arrête, au plan 7.
- **Bruitages.** Ils tombent sur les gestes : les instants viennent du code des animations. Pas, glissade, souffles sur la braise, semelle, galets, truites, objets posés.
- **Mixage.** La musique mène, sauf quand on parle : elle et l’ambiance baissent alors de moitié. Mesuré sur toute l’intro : −3,1 dB au plus fort, rien ne sature. 112 sons, joués à leur place dans Chrome.
- **Droits.** Les sons de la banque restent hors de Git. `scripts/prepare-sounds.py` les refait depuis `J:`.

**À juger à l’oreille par l’auteur :** le choix des prises et les volumes. Ils ont été réglés par la mesure, pas écoutés. Les souffles et les cigales sont calculés, donc provisoires. Le cuir et l’osier du plan 9 sont remplacés par de l’étoffe.

## 2027-01-01 — Le titre, les transitions et la voix de Tor

L’auteur trouve le reste du son parfait, et demande cinq choses. Il donne aussi une animation du logo, faite à part.

- **Galets du plan 8.** Ils duraient moins d’un dixième de seconde et tombaient sur une note. Chaque coup est maintenant fait de trois prises de pierre superposées. Mesuré : au moins 6 dB au-dessus du reste dans les graves et les médiums.
- **Voix de Tor.** Ses deux phrases ont la voix qui chante l’écran titre, quatre demi-tons plus bas. Le rythme ne change pas.
- **Sous-titres.** Ils restent 1,6 s après la voix. Celui du plan 8 déborde sur le plan 9.
- **Plan 10.** Il passe de 8 à 16 s, et l’intro de 83 à 91 s. C’est la fin du thème : la musique n’est plus coupée au milieu. Les couleurs gagnent l’image en 10 s, et le titre commence à 8 s.
- **Titre.** L’animation de l’auteur est reprise : pierres en cascade, feu qui prend, lettres tracées puis remplies, reflet, braises. Elle se joue sur les formes du logo officiel, avec des lettres crème. D’abord faite en SVG animé, elle divisait par deux les images par seconde en 4K. Elle se dessine maintenant avec des morceaux préparés d’avance, et ne coûte plus rien de mesurable.
- **Transitions.** Ouverture au noir ; noir bref avant le départ (plan 3) ; fondu enchaîné vers les plans 4, 5 et 8, où du temps passe ; blanc vers la crête (plan 7). Les autres restent des coupes, comme au storyboard.

**À juger par l’auteur :** les galets à l’oreille, la durée des passages et la place du titre.

## 2027-01-01 — L’export en film et en photo

L’auteur demande un studio photo et vidéo, pour sortir la séquence avec son audio, en 4K à 60 images par seconde au plus.

- **Panneau « Exporter ».** Film de toute la séquence ou du plan courant, photo de l’image courante, en 4K ou en Full HD, avec ou sans le titre et les sous-titres.
- **Image par image.** Rien n’est filmé à l’écran. Le moteur avance d’un soixantième de seconde, l’image est composée, puis encodée. Une machine lente ne saute donc aucune image.
- **MP4 seulement.** La carte graphique encode le H.264. Le WebM passerait par le processeur, trois à quatre fois plus lentement, sans rien apporter. Le fichier MP4 est écrit par le studio, sans paquet de plus.
- **Mesuré.** L’intro entière : 91 s, 5 460 images en 4K 60, 644 Mo, fabriquée en 4 min 38 s. Le fichier se relit sans erreur, le son tombe à l’échantillon près, à −17,4 LUFS et −1 dB au plus fort. Quand d’autres programmes occupent la carte graphique, c’est plus long : jusqu’à quatre fois sur un essai.

## 2027-01-01 — La documentation remise à jour

L’auteur demande de mettre à jour toutes les documentations. Les documents vivants ont été relus et comparés au code. Les sprints clos des étapes 1 et 2, le détail du GDD et les listes de prompts n’ont eu qu’un contrôle des liens et une recherche de mots périmés.

- **Ce qui avait vieilli.** Le son, la parole, les têtes et les effets de l’intro étaient encore notés « à faire » à plusieurs endroits. Les lots 2 et 3 de l’étape 4 étaient en retard dans la roadmap et l’index.
- **Ce qui reste pour l’intro** est maintenant réuni en tête de son [inventaire](gdd/assets-intro.md) : la buée, de vraies prises de souffle, et les éclats de pierre.
- **Nouveau au backlog.** Ajouter et déplacer des plans dans le studio : le manque relevé par l’[analyse](studio-analyse.md) est toujours là, et il bloque les scènes de découverte.
- **Liens.** Tous les liens internes sont contrôlés.

## 2027-01-01 — Le prochain chantier

L’auteur demande de préparer la fin du néolithique, l’entrée de l’intro dans le jeu et la refonte de l’accueil. Le plan est écrit, rien n’est codé : [blocking/sprint-ouverture.md](blocking/sprint-ouverture.md) (`OUV`), et `NEO-5` à `NEO-8` dans le [sprint du néolithique](blocking/sprint-fin-neolithique.md).

- **D’abord un essai.** Changer de projet vide le moteur, et la vallée met 5 s à revenir. L’intro doit donc se monter dans la vallée du jeu, puis s’en aller.
- **Le raccord manque.** L’intro finit un soir, le jeu commence un matin, avec une autre caméra. Proposition : une nuit défile entre les deux.
- **Décidé par l’auteur.** L’intro ne se joue que sur une nouvelle partie, jamais sur une reprise.
- **Accueil proposé.** Une braise à allumer d’un clic, le titre, la chanson, puis le menu.
- **Menu principal.** L’auteur veut la structure de celui d’Age of Empires IV, dans la DA de Tison : Multijoueur en gris, pas de défi du jour, les nouveautés deviennent les notes de version. Structure validée sur maquette : [menu-principal.html](mocup/accueil/menu-principal.html).
- **Fond du menu.** L’auteur préfère un artwork du néolithique, qui ne dévoile rien de la suite, à la vallée en direct. Image validée : [fond-menu.jpg](mocup/accueil/fond-menu.jpg), tirée de `01-awa-et-tor`.
- **Défaut trouvé dans le plan de la santé.** La fatigue telle qu’écrite aurait coupé de moitié le travail d’Awa et Tor dès le premier automne. Corrigé en proposition.
- **À régler par l’auteur.** La licence de la banque de sons, avant de mettre l’intro en ligne.

## 2027-01-01 — L’intro et les captures dans le README

Demande : inclure la vidéo dans le README, et refaire les captures ingame, trop anciennes.

- **La vidéo.** GitHub retire les lecteurs YouTube des README. Un extrait animé de 16 secondes, sans son, le remplace : il bouge tout seul, et un clic ouvre le film.
- **Les captures.** Les quinze vues sont refaites en 1600 × 900, sous les mêmes noms, et une seizième montre l’interface. Le village est composé par un script, pas joué : [mocup/ingame/](mocup/ingame/README.md).

## 2027-01-01 — Deux petites mélodies : savoir et objectif

L’auteur demande, à partir du thème, une petite mélodie pour un savoir débloqué et une autre pour un objectif accompli.

- **Savoir.** Les deux notes du tison, puis le début de l’air, qui reste ouvert sur le sol.
- **Objectif.** Le même départ, puis l’air monte et rentre sur le la, avec tout le camp.
- **Instruments.** Ceux du néolithique, enregistrés, comme sur l’écran titre. Le jeu ne les joue pas encore.

**Validées par l’auteur** à l’écoute. Détails : [son.md](son.md#deux-signatures--savoir-et-objectif).

## 2027-01-01 — L’intro se monte dans le jeu, et s’en va

L’auteur lance le chantier. Premier pas, l’essai technique `OUV-0` : **réussi**, donc un seul projet, sans coupe entre l’intro et la partie.

- **Mesuré en 4K.** Les dix plans dépassent 60 images par seconde en moyenne. Après l’intro, la mémoire graphique revient à 1,2 % près.
- **Contrainte trouvée.** Le montage bloque l’image une seconde : il se fera derrière l’écran de chargement.
- **Défaut du moteur, à corriger dans w3dts.** Il garde une trace de toute forme déjà dessinée. Contourné ici.

Chiffres et détails : [sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-0-essai-technique).

## 2027-01-01 — La fatigue, premier temps de la santé

- **Livré.** À partir de l’an 2, travailler fatigue. Chaque nuit, le jeu fait tourner : ceux qui restent sans métier sont les plus fatigués.
- **Chiffres baissés.** Simulés, ceux du plan perdaient les 24 parties d’un joueur qui ignore la fatigue. Une journée coûte + 5 au lieu de + 6, et l’épuisé rend un tiers de moins au lieu de la moitié.
- **À surveiller.** Un joueur simulé qui envoie peu de gens à la nourriture perd quatre fois plus d’habitants qu’avant. L’auteur juge en jouant.

Chiffres et détails : [sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-5-santé-complète).

## 2027-01-01 — Particules : le plan suit les dernières livraisons

L’auteur demande de mettre à jour le plan des [particules](gameplay/particules-impacts.md). Toujours rien de codé.

- **Intro dans le jeu.** Ses éclats se branchent dans la scène que le studio et le jeu partagent, et s’en vont avec elle. Le plan 4 a très peu de marge : ses effets se mesurent avant d’être gardés.
- **Chute de l’arbre.** Trois règles retirent un arbre, pas une : la récolte, le défrichage et la vieillesse. La même chute sert aux trois.
- **Plan 9.** Les instants de contact sont corrigés d’après le code.
- **Fatigue.** Sans effet sur le plan : le geste garde sa vitesse.

## 2027-01-01 — Les repas variés, deuxième temps de la santé

- **Livré.** À partir de l’an 2, le camp qui mange trois aliments en 6 jours guérit plus vite. Avec un seul, la santé ne remonte plus.
- **Un seul aliment ne tue pas.** Il compense juste la faim de la journée. Sans cela, un joueur simulé qui ne rapporte qu’un aliment perdait 252 habitants sur 24 parties, contre 10.

Chiffres et détails : [sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-5-santé-complète).

## 2027-01-01 — Les maladies et le soin, troisième temps de la santé

- **Livré.** Fièvre, mal de ventre et langueur, à partir de l’an 2. Un malade reste couché près du feu. Le métier Soin s’ouvre au premier malade.
- **Le poste n’est pas perdu.** Si personne ne peut le reprendre, le malade le retrouve guéri.
- **Mesuré.** Un joueur ordinaire perd 1 partie sur 24. Un camp bien tenu n’y perd presque rien.

`NEO-5` est codé en entier. L’auteur le juge en jouant. Chiffres et détails : [sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-5-santé-complète).

## 2027-01-01 — Les départs

- **Livré.** Un adulte dont la santé reste sous 40 pendant 6 jours pense à partir, et s’en va 3 jours plus tard. Jamais Awa, Tor, ni le parent d’un enfant.
- **Règle corrigée.** Un jour où la santé remonte ne compte pas. Telle qu’écrite, la règle faisait partir des gens déjà en train de guérir, quoi que fasse le joueur.
- **Mesuré.** Aucun départ dans un camp bien tenu, et aucune partie perdue de plus.

`NEO-5` et `NEO-6` attendent que l’auteur joue. Détails : [sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-6-départs).

## 2027-01-01 — L’intro se joue dans le jeu

- `OUV-1` est livré : le lecteur de séquence sort du studio, qui relit le même. Détail et mesures : [sprint-ouverture.md](blocking/sprint-ouverture.md).
- Le jeu ne lance pas encore l’intro de lui-même. Elle s’essaie avec `?intro` à la fin de l’adresse.
- Une scène interrompue rend au joueur la vue et le ciel qu’il avait.

## 2027-01-01 — L’accueil, l’intro et la partie s’enchaînent

- `OUV-2` est livré. Le jeu s’ouvre toujours sur l’accueil. Une nouvelle partie joue l’intro, une reprise jamais. `?intro` n’existe plus.
- L’ancienne partie ne s’efface qu’à l’ouverture de la nouvelle.
- « Passer » est avancé d’`OUV-4`, car un téléchargement bloqué retenait le joueur.
- L’accueil garde son ancien aspect : sa refonte est `OUV-3`. Détail : [sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-2-enchaînement).

## 2027-01-01 — Le nouvel accueil

- `OUV-3` est livré, à juger par l’auteur. Une braise rougit pendant le chargement, le joueur souffle, le titre s’allume et la chanson commence. Le menu paraît sur l’image d’Awa et Tor.
- La chanson chantée se joue une fois par visite, puis le feu et le vent. C’est un choix par défaut, l’auteur peut préférer la version sans voix.
- La sauvegarde garde les moments forts : format 16. Une ancienne partie se reprend, son récit part de la reprise.
- Les touches de la partie se taisent derrière l’accueil et l’intro. Détail : [sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-3-écran-daccueil).

## 2027-01-01 — Une nuit passe entre l’intro et la partie

- `OUV-4` est livré, à juger par l’auteur. Le soir tombe, « Jour 1 » s’écrit dans le noir, l’aube se lève sur la vue du jeu.
- L’intro se prépare pendant que le joueur est au menu, sauf s’il a une partie enregistrée.
- Passer l’intro pendant la tempête ne laisse plus la neige tomber sur la partie. Détail : [sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-4-lintro-au-début-dune-partie).

## 2027-01-01 — Les volumes et les sous-titres

- `OUV-5` est livré : son, quatre volumes et sous-titres, les mêmes commandes sur l’accueil et dans la partie. Détail : [sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-5-réglages-et-crédits).
- À régler dans `OUV-6` : les bruits achetés sont hors du dépôt, donc absents d’une copie neuve du projet.

## 2027-01-01 — Analyse du moteur et du jeu, sprint de correction

Demande : analyser w3dts et Tison, chercher les problèmes, proposer des corrections et des optimisations ; puis consigner l’analyse et préparer un sprint.

- L’analyse est écrite : [analyse-moteur-jeu.md](analyse-moteur-jeu.md). Lecture du code seulement, rien n’a été chronométré. Chaque constat dit s’il a été relu.
- Base saine : typage propre, 1 750 tests verts.
- Quatre bugs : la pause qui gèle après le bouton puis Espace, le `Logger` du moteur muet sur les erreurs fatales, le rendu arrêté par une seule exception, les particules au pas fixe de 1/60 s.
- Un risque pour les longues parties : le journal entier se réécrit dans le stockage à chaque entrée, sans plafond.
- Le coût par image vient surtout de travail refait sans changement : un compteur global de transformations dans le moteur, la scène et le HUD recalculés à chaque image dans le jeu.
- Le sprint `COR` est proposé, pas commencé : [sprint-corrections.md](sprint-corrections.md). Neuf tickets dans le jeu, onze demandes pour le dépôt de w3dts.
- À trancher par l’auteur : ouvrir le sprint, le plafond du journal à 30 jours, le sort d’un remboursement dans un stock plein, les gros plans en 2048², l’ouverture des demandes au moteur.
- Reporté, dans les [idées](idees.md) : renommer `src/mocup`, pas de temps fixe, KTX2 et géométrie compressée, lint.

## 2027-01-01 — La crise de l’ère : le feu qui baisse

- `NEO-7` est livré, à juger par l’auteur. Une fois par partie, en plein coup de froid, le bois manque : abattre la berge, ou se serrer dans une seule hutte. Le prix s’affiche avant le choix, la trace reste.
- **Réglage.** Abattre la berge coûte 15 de froid et 20 de fatigue par personne. À 25 de froid, le choix tuait dans les jours suivants.
- **Ajout à la spécification.** Dans la hutte, l’eau baisse aussi, pas seulement les vivres : la question le dit.
- La partie garde la crise, le choix et le jour. Aucun nouveau format de sauvegarde. Détail : [sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-7-le-feu-qui-baisse).

## 2027-01-01 — Les finitions du Néolithique

- `NEO-8` est livré, à juger par l’auteur : tiges du champ au fil des saisons, sac de graines au camp, souches sur la terre défrichée, gens de passage qui arrivent et repartent à pied, lignes de récit sur les cartes.
- **Changement de règle.** La question des visiteurs se pose à midi, quand ils sont au feu, et non plus à minuit.
- **Écart au plan.** Aucun modèle de céréale n’était reçu : les tiges sont une forme provisoire, à remplacer par `V-01`.
- Aucun nouveau format de sauvegarde. Détail : [sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md#neo-8-finitions-de-lère).

## 2027-01-01 — Poids, droits et version 0.4.0

- `OUV-6` est livré. Le jeu est prêt en 0.4.0, pas encore en ligne.
- **Une reprise ne télécharge rien de l’intro** : 22,4 Mo, contre 37 pour une nouvelle partie.
- **Droits des bruits.** L’auteur a acheté la banque dans un lot Unity de Humble Bundle. Le contrat permet un jeu, pas des fichiers à prendre un par un. Les bruits voyagent donc groupés dans le jeu publié.
- **Décisions de l’auteur.** Compte Meshy Pro : rien à citer dans les crédits. Le fichier Mixamo d’origine reste dans le dépôt public.
- Détail : [sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-6-poids-droits-mise-en-ligne).

## 2027-01-02 — Le sprint de corrections

- `COR-0` à `COR-8` sont codés, à juger par l’auteur. Détail et écarts : [sprint-corrections.md](sprint-corrections.md#ce-qui-a-été-livré).
- **Démarrage.** Le jeu n’attend plus que les modèles de sa partie : 11,9 Mo au lieu de 20,8. Les autres arrivent en fond.
- **Sauvegarde au format 17** : le coup de froid n’y est plus deux fois. Une partie au format 16 se reprend.
- **Journal.** Ordres et alertes de plus de 30 jours s’effacent ; les bilans et les moments forts restent.
- À trancher par l’auteur : le surplus d’un chantier annulé dans un stock plein (aujourd’hui perdu, et dit), et les gros plans en 2048².
- Non mesuré : le gain en images par seconde.

## État après ces échanges

Étapes 1, 2 et 3 validées. Étape 4 ouverte. Lot 1 joué par l’auteur, essai de foule fait jusqu’à 100 habitants. Lot 2 livré : savoirs ouverts par le travail, bilan de l’année, palier de 4 habitants, accueil de gens de passage, peaux cousues en tenues. La vallée est décrite à un seul endroit. Lot 3 ouvert : la pêche, les graines, la terre défrichée, le champ et le grenier sont livrés, les tenues se voient et s’usent. L’ère a une fin. La santé complète, les départs et la crise de l’ère sont livrés. L’auteur les juge en jouant. Le nouvel écran d’accueil et le raccord de l’intro avec le jeu sont livrés, avec les volumes et les sous-titres ; les finitions de l’ère aussi. La version 0.4.0 est prête ; restent la partie d’essai de l’auteur et la mise en ligne. La vallée s’ouvre avec `pnpm dev`, le studio de cut scenes avec `pnpm studio`, le studio d’avatar avec `pnpm avatar`. L’intro est montée en entier dans le studio, avec ses sons et son titre, et s’exporte en film 4K. Une nouvelle partie la joue avant de s’ouvrir.
