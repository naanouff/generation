# Sprint — Flaques de pluie (`MFP`)

**Statut :** `MFP-1` à `MFP-3` posés, relecture auteur `MFP-4`  
**Date :** 2026-12-26  
**Branche :** `feature/etape-1-atelier-ui`  
**Étape :** 1

Plan : [flaques-pluie.md](flaques-pluie.md).  
Spécification : [../etape-1.md](../etape-1.md).  
Dossier des maquettes : [README.md](README.md).  
Sol : [details-sol.md](details-sol.md).  
Atelier : [atelier-ui.md](atelier-ui.md).

En cas de divergence : [../etape-1.md](../etape-1.md) > [flaques-pluie.md](flaques-pluie.md) > ce sprint > le code.

## Objectif

Pendant la pluie, poser des flaques d’eau PBR sur la terre nue du camp, des chemins et des berges. L’herbe reste intacte. Le reflet vient de la roughness et du ciel, pas d’une tache peinte.

La maquette reste non jouable. Pas de simulation d’eau, pas de HUD.

Critère de sortie : en vue de gestion et au zoom camp, sous Pluie, on lit de l’eau sur la terre. Clair, brouillard, neige et prairie restent sans flaque.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre. Pas de nouveau paquet. Pas de React.

L’eau de rivière est déjà un PBR transparent. Les flaques réutilisent ce chemin : graphe PBR, albédo sombre, roughness basse, IOR d’eau.

Fichiers prévus :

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

`rainPuddles.ts` porte le semis, le spawn et la visibilité. Les masques de terre nue restent dans `valleyGroundLook.ts`.

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- chaque site de flaque est sur terre nue : village, chemin ou berge ;
- aucun site dans l’herbe, dans l’eau, au foyer ou sous une hutte ;
- le semis est déterministe ;
- les flaques ne sont visibles que si la précipitation est `rain` ;
- le matériau est PBR, roughness basse, albédo sombre, IOR d’eau ;
- le shader ne peint pas une couleur de neige ;
- chaque flaque a une graine unique, et le bord porte un relief de normale ;
- la pluie reste le seul mode à précipitation `rain`.

Hors TDD : taille, opacité, nombre de flaques, lecture Nintendo de l’eau. Ces lectures se font dans le navigateur.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MFP-0** | Consigne plan, sprint, index | — | ✅ |
| **MFP-1** | Contrats testés : sites, visibilité, eau PBR | MFP-0 | ✅ |
| **MFP-2** | Brancher le graphe `ValleyPuddlePBR` | MFP-1 | ✅ |
| **MFP-3** | Semer les flaques sur la terre nue, liées à Pluie | MFP-2 | ✅ |
| **MFP-4** | Relecture navigateur, vue de gestion et zoom camp | MFP-3 | auteur |

## Détail

### MFP-0 — Consigne

- [x] Plan des flaques de pluie
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### MFP-1 — Contrats

- [x] Sites sur terre nue, hors herbe, hors rivière, hors foyer, hors huttes.
- [x] Semis stable.
- [x] Visibilité seulement sous Pluie.
- [x] Matériau PBR : roughness basse, albédo sombre, IOR `1.33`.

### MFP-2 — Branchement

- [x] Fonctions `valley_puddle_*` enregistrées.
- [x] Graphe `ValleyPuddlePBR` chargé dans `ValleyProject`.
- [x] Matériau transparent PBR, comme l’eau de rivière.
- [x] Paquet w3dts inchangé.

### MFP-3 — Flaques

- [x] Semis d’environ une dizaine de meshes d’eau sur village, chemins et berges.
- [x] Shader procédural : forme organique, albédo sombre, masque d’opacité. Pas de tache blanche.
- [x] Graine par flaque : silhouette unique, stable d’un rechargement à l’autre.
- [x] Relief de normale sur le bord de la flaque.
- [x] Meshes un peu au-dessus du heightfield.
- [x] `applyWeather` allume les flaques sous Pluie, les éteint sinon.
- [x] `weatherWet` actuel conservé.

### MFP-4 — Relecture

Ouvrir la maquette dans le navigateur. Atelier → Pluie, puis Clair, Brouillard, Neige. Vue de gestion puis zoom camp.

La passe tient si :

- les flaques se lisent comme de l’eau, avec le reflet du ciel via la roughness ;
- les flaques se lisent sur la terre du village, les chemins et les berges ;
- l’herbe reste sans flaque et sans trouée ;
- Clair, Brouillard et Neige n’en montrent aucune ;
- le sol mouillé actuel tient toujours ;
- on a encore envie de poser les yeux sur le lieu.

L’auteur tranche `MFP-4`. L’étape 2 attend d’être ouverte.

## Hors sprint

- Flaques dans l’herbe, trouées d’herbe.
- Masque de layer moteur.
- Eau animée, rides de gouttes.
- Boue simulée, accumulation, séchage.
- Assets d’étape 5.
- Étape 2.

## Ordre d’exécution

1. MFP-1, les contrats.
2. MFP-2, le graphe PBR.
3. MFP-3, le semis et la météo.
4. MFP-4, relecture auteur.

On s’arrête à MFP-4. Pas d’étape 2 dans ce sprint.
