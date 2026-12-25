# Modèles — tests d’aide à la décision

Fichiers 3D reçus pour juger une piste. Ce ne sont pas des assets du jeu, ni des habitants de la maquette.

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

Ce fichier reste hors maquette. L’étape 1 garde le blockout w3dts, les primitives lisses, et les capsules actuelles. Les assets 3D arrivent à l’étape 5.

Raisons :

- trop sombre et trop fourré pour la DA colorée ;
- métier peu lisible en vue de gestion ;
- fichier trop lourd pour quatre à six habitants, surtout à cause de la texture 2048 ;
- rig et animations hors besoin de l’étape 1.

`MDA-9` et `MDS-3` restent la relecture en cours.
