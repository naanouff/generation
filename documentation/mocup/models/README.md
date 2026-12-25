# Modèles — tests d’aide à la décision

Fichiers 3D reçus pour juger une piste. Les GLB `r8` qui remplacent le blocking sont dans la maquette. Les habitants restent en capsules. Les autres GLB `r8` attendent.

## Blocking `r8` dans la maquette

- [r8-h1-hutte-gauche.glb](r8-h1-hutte-gauche.glb) — abri gauche, peau au flanc ;
- [r8-h2-hutte-fond.glb](r8-h2-hutte-fond.glb) — abri du fond, treillis ;
- [r8-h3-hutte-droite.glb](r8-h3-hutte-droite.glb) — abri droit, peau sur le toit ;
- [r8-f1-foyer.glb](r8-f1-foyer.glb) — foyer, sans flammes ;
- [r8-s2-tas-buches.glb](r8-s2-tas-buches.glb) — tas de bûches ;
- [r8-s4-paniers.glb](r8-s4-paniers.glb) — paniers ;
- [r8-v1-arbre.glb](r8-v1-arbre.glb) — arbre, mesh partagé ;
- [r8-r1-gros-bloc.glb](r8-r1-gros-bloc.glb) — bloc, mesh partagé.

Le chargeur applique la rotation du nœud glTF, pose chaque mesh au sol, et garde la texture. Les huttes s’enfoncent de 8 cm. Copies runtime : `public/models/`. La flamme et la fumée du foyer brûlent en particules, hors mesh.

Cible peinte : [../illustrations/README.md](../illustrations/README.md).  
Budget runtime : [../illustrations/runtime/README.md](../illustrations/runtime/README.md).  
Maquette : [../README.md](../README.md).

## Test Meshy — homme adulte

[caveman_adult_male.glb](caveman_adult_male.glb) — essai Meshy, homme adulte néolithique.

Faits techniques :

- GLB d’environ 7,1 Mo, exporté depuis Blender ;
- un mesh, environ 2 047 sommets et 2 093 triangles ;
- texture PNG 2048 ;
- rig de 38 os, pose en T ;
- neuf clips : `Walking`, `Running`, `Casual_Walk`, `coupe_arbre_hache`, `Heavy_Hammer_Swing`, `Long_Breathe_and_Look_Around`, `Short_Breathe_and_Look_Around`, `Sitting_Answering_Questions`, `Sleep_Normally`.

Lecture :

- la silhouette clay est chibi : tête large, barbe, fourrures, bottes. Elle se lit comme un habitant, plus clairement que les capsules de la maquette ;
- la texture reste cartoon : yeux lisibles, volumes simples. Elle s’éloigne de l’ultra-réalisme ;
- la palette est sombre et la fourrure lourde, loin de la planche [03](../illustrations/03-planche-personnages.jpg) et de [r5](../illustrations/runtime/r5-personnages.jpg) ;
- le métier ne se lit pas : pose en T, mains en moufles, aucun outil de camp.

## Verdict

Le test montre que Meshy peut sortir une silhouette d’habitant, plus proche de l’esprit Nintendo que les capsules.

Ce fichier reste hors maquette. Les habitants gardent les capsules actuelles. Les assets 3D d’habitants arrivent à l’étape 5.

Raisons :

- trop sombre et trop fourré pour la DA colorée ;
- métier peu lisible en vue de gestion ;
- fichier trop lourd pour quatre à six habitants, surtout à cause de la texture 2048 ;
- rig et animations hors besoin de l’étape 1.

`MDA-9` et `MDS-3` restent la relecture en cours.
