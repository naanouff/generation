# Flaques — pluie sur la terre nue

La maquette DA est validée. Les essais météo mouillent déjà le sol et font tomber la pluie sur la vallée. L’auteur demande si des flaques peuvent apparaître pendant la pluie.

Ce travail sert la relecture du lieu. La maquette reste hors boucle de jeu, hors simulation d’eau, hors HUD.

![Pluie et flaques sur la terre nue](ingame/07-pluie-flaques.jpg)

Sprint : [sprint-flaques-pluie.md](sprint-flaques-pluie.md).  
Sol : [details-sol.md](details-sol.md).  
Atelier : [atelier-ui.md](atelier-ui.md).

## Décision

L’essai partait du décalque w3dts. La passe `02b_Decals` n’écrit que l’albédo. Une texture cyan, ou des taches blanches de ciel, se lit comme de la neige.

Choix retenus :

- essai dans la maquette, seulement pendant **Pluie** ;
- flaques uniquement sur la **terre nue** : village, chemins, berges ;
- l’herbe reste en place ;
- look d’eau PBR : albédo sombre, roughness basse, IOR d’eau, reflet du ciel par l’IBL.

Le `layerMask` du décalque est déclaré sur `DecalComponent`. Le système et le shader de `0.0.38` ne le lisent pas. Un masque de layer, s’il existait, empêcherait seulement de peindre les brins : le sol resterait caché dessous. Pour lire une flaque dans la prairie, il faudrait ouvrir des trouées d’herbe. L’auteur écarte cette voie. Les flaques restent sur la terre déjà nue.

Les flaques sont des meshes d’eau transparents, un peu au-dessus du heightfield. Le master PBR échantillonne le ciel selon la roughness. Le shader de flaque pose seulement la forme organique, l’albédo sombre, l’opacité et une ride légère. Aucune tache blanche n’est peinte.

```mermaid
flowchart LR
  rain[MeteoPluie]
  sites[SitesTerreNue]
  mesh[MeshEauPBR]
  ibl[CielIBL]
  rain --> sites
  sites --> mesh
  ibl --> mesh
```

## Ce que le plan garde

- Sol mouillé actuel : `weatherWet` sur le heightfield et l’herbe.
- Champ d’herbe dense, absent de la terre.
- Essais Clair, Pluie, Brouillard, Neige.
- w3dts uniquement. Pas de nouveau paquet. Pas de React.
- Maquette non jouable.

## Branchement moteur

Le graphe [`ValleyPuddlePBR.json`](../../public/shader-graphs/ValleyPuddlePBR.json) alimente un matériau PBR transparent, comme l’eau de rivière.

- Enregistrer `valley_puddle_look`, `valley_puddle_opacity`, `valley_puddle_normal`.
- Charger le graphe dans `ValleyProject`, avant de semer les flaques.
- Roughness autour de `0.04`, IOR `1.33`, albédo sombre.

Le jeu consomme le moteur. On ne réécrit pas le paquet w3dts.

## Sites et spawn

Module `rainPuddles.ts` :

- petit semis déterministe, lisible en vue de gestion, environ une dizaine de flaques ;
- un point n’entre que s’il est sur la terre nue déjà peinte, via les masques de `valleyGroundLook.ts` : village, chemin ou berge ;
- hors sites : herbe, eau de rivière, foyer, emprises de huttes ;
- chaque mesh un peu au-dessus du heightfield ;
- chaque flaque porte une graine : le shader tire une silhouette propre, pas n fois la même tache ;
- shader procédural : forme organique, eau sombre, masque d’opacité. Le reflet vient du PBR ;
- un petit relief de normale suit le bord de la flaque.

`applyWeather` allume les flaques seulement si `weatherLook(...).precip === 'rain'`. Clair, brouillard et neige les éteignent. Le sol mouillé actuel reste.

## Fichiers

```text
src/mocup/ValleyProject.ts
src/mocup/blockout/rainPuddles.ts
src/mocup/blockout/valleyGroundLook.ts
src/mocup/blockout/materials.ts
src/mocup/blockout/pbrGraph.ts
src/mocup/blockout/valleyPuddleFunctions.ts
public/shader-graphs/ValleyPuddlePBR.json
public/shaders/shared/valley_puddle_functions.wgsl
tests/rainPuddles.test.ts
tests/weather.test.ts
```

`rainPuddles.ts` porte le semis, le spawn et la visibilité. `valleyGroundLook.ts` reste la source de la terre nue. `ValleyProject` orchestre la météo et le graphe d’eau.

## TDD

Tests d’abord, en anglais, sans GPU :

- chaque site est sur terre nue, hors herbe, hors rivière ;
- le semis est stable ;
- les flaques ne sont visibles que sous la pluie ;
- le graphe est PBR, roughness basse, albédo sombre, IOR d’eau, sans couleur de neige ;
- chaque site a une graine unique, stable, et le shader s’en sert pour la silhouette ;
- le shader calcule un relief de bord, et le graphe passe la graine depuis la couleur de sommet ;
- la pluie reste le seul mode à précipitation `rain`.

Hors TDD : dosage visuel de la taille, de l’opacité et du nombre de flaques. Cette lecture se fait dans le navigateur.

Pas de test GPU.

## Mesure de sortie

Ouvrir `pnpm dev`. Atelier → Pluie, vue de gestion puis zoom camp.

La passe tient si :

- les flaques se lisent comme de l’eau, pas comme de la neige ;
- le ciel se reflète via la roughness PBR ;
- les flaques restent sur la terre du village, les chemins et les berges ;
- l’herbe, le temps clair, le brouillard et la neige restent sans flaque ;
- le sol mouillé actuel tient toujours ;
- on a encore envie de poser les yeux sur le lieu.

## Écarté pour cette passe

- flaques dans l’herbe, trouées d’herbe ;
- masque de layer moteur ;
- eau animée, rides de gouttes ;
- boue simulée, accumulation, séchage ;
- assets d’étape 5 ;
- étape 2.

## Reprise du 2026-12-28

Bords lisses, terre mouillée autour, ronds de pluie, remplissage et séchage progressifs : [../gameplay/outils-glace-ressources.md](../gameplay/outils-glace-ressources.md).

Depuis, une seule nappe épouse le terrain et les flaques se rejoignent sous une longue pluie. Le semis et les meshes plats décrits plus haut n’existent plus : [../gameplay/animaux-pluie-riviere.md](../gameplay/animaux-pluie-riviere.md).
