# Sprint — Maquette DA (`MDA`)

**Statut :** validé  
**Date :** 2026-12-25  
**Branche :** `feature/etape-1-mocup`  
**Étape :** 1

Spécification : [../etape-1.md](../etape-1.md).  
Dossier des maquettes : [README.md](README.md).  
Cible peinte : [illustrations/](illustrations/README.md).  
Budget : B lissé, [illustrations/runtime/](illustrations/runtime/README.md).

![Cible peinte](illustrations/01-vallee-jour.jpg)

![Budget B : densité](illustrations/runtime/r2-niveau-b-jour.jpg)

![Lissage r8, densité écartée](illustrations/runtime/r8-relance-b-lisse.jpg)

Fiches isolées de `r8` : [illustrations/assets-r8/](illustrations/assets-r8/README.md). Le blocking du camp, des arbres et des rochers porte les GLB `r8`. Les six habitants portent les six corps types. Ils jouent l’idle de respiration. Les adolescents et les enfants sont réduits.

![Fiche r8 : hutte](illustrations/assets-r8/r8-h1-hutte-gauche.png)

![Fiche r8 : foyer](illustrations/assets-r8/r8-f1-foyer.png)

En cas de divergence : [../etape-1.md](../etape-1.md) > ce sprint > le code.

## Objectif

Montrer, dans une page web w3dts, la vallée néolithique, le camp, la lumière et la caméra de gestion.

La maquette n’est pas jouable. Volumes, terrain et lumière suffisent.

Critère de sortie : l’auteur a envie de poser les yeux sur le lieu et d’y jouer plus tard.

## Méthode validée

Blockout dans w3dts :

- vallée et rivière : `@naanouff/w3dts-terrain` ;
- arbres, camp, habitants : primitives lisses assemblées, puis GLB `r8` pour le blocking du camp, des arbres et des rochers ;
- matériaux : couleurs mates, textures sur les GLB `r8` ;
- jour et nuit : soleil, ciel, feu.

Hors méthode, hors GLB `r8` demandés pour le blocking : Blender, Meshy, avatars, package végétation réaliste, assets finaux.

## Socle technique

Premier code du dépôt. Page Vite + TypeScript, canvas plein écran.

Paquets prévus, versions alignées sur les produits w3dts déjà publiés :

- `@naanouff/w3dts-core` `0.0.38`
- `@naanouff/w3dts-terrain` `0.0.28`
- `@naanouff/w3dts-logger` `0.0.23`
- `@naanouff/w3dts-input` `0.0.22`
- `@naanouff/w3dts-particles` `0.1.5`

Outils : pnpm, Vite, Vitest. WebGPU requis.

Pas de React pour cette maquette. Un bouton Jour / Nuit suffit.

## Découpage des fichiers

Un fichier n’assemble pas toute la scène.

```text
index.html
package.json
src/main.ts
src/mocup/ValleyProject.ts
src/mocup/palette.ts
src/mocup/layout.ts
src/mocup/blockout/valley.ts
src/mocup/blockout/trees.ts
src/mocup/blockout/camp.ts
src/mocup/blockout/inhabitants.ts
src/mocup/lighting.ts
src/mocup/camera.ts
tests/
```

`ValleyProject` orchestre. Chaque module a une raison de changer.

## TDD

Hors TDD : placement purement visuel, couleurs jugées à l’œil, assets sans comportement.

Sous TDD, tests en anglais, d’abord rouges :

- palette néolithique : verts, terre, ciel, feu ;
- budget camp : 2 ou 3 abris, 4 à 6 habitants ;
- caméra : zoom borné, orbite limitée, pas de première personne ;
- jour / nuit : le feu devient le point chaud la nuit, le reste baisse sans devenir gris.

Pas de test GPU. La lecture visuelle se fait dans le navigateur.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MDA-0** | Consigne méthode, sprint, index | — | ✅ |
| **MDA-1** | Socle Vite + canvas w3dts, message si WebGPU manque | MDA-0 | ✅ |
| **MDA-2** | Palette et contrat jour / nuit | MDA-1 | ✅ |
| **MDA-3** | Caméra de gestion 3/4, zoom, orbite limitée | MDA-1 | ✅ |
| **MDA-4** | Vallée : relief, rivière, clairière, bois, pierre | MDA-2, MDA-3 | ✅ |
| **MDA-5** | Arbres et rochers lisses, densité B | MDA-4 | ✅ |
| **MDA-6** | Camp : feu, abris, stocks | MDA-4 | ✅ |
| **MDA-7** | Quatre à six habitants stylisés | MDA-6 | ✅ |
| **MDA-8** | Bascule Jour / Nuit | MDA-2, MDA-6 | ✅ |
| **MDA-9** | Relecture navigateur, jour et nuit, contre les critères d’étape 1 | MDA-5, MDA-7, MDA-8 | ✅ |

## Détail

### MDA-0 — Consigne

- [x] Méthode de blockout validée
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### MDA-1 — Socle

- Page web qui ouvre un canvas w3dts.
- Si WebGPU manque, un message clair, pas un écran noir.
- `pnpm dev` lance la maquette.
- Scripts : `dev`, `build`, `check`, `test`.

### MDA-2 — Palette et lumière

- Constantes de palette : verts francs, terre chaude, ciel clair, feu orange.
- Jour : soleil lisible, ombres simples.
- Nuit : le feu porte la scène.
- HBAO pour le contact au sol.
- Tests du contrat jour / nuit, sans rendu GPU. Le graphe de la maquette porte les ombres et le HBAO.

### MDA-3 — Caméra

- Vue de gestion 3/4 au-dessus de la vallée.
- Zoom du camp entier jusqu’aux abris.
- Orbite limitée.
- Pas de première personne.
- Tests des bornes de zoom et d’orbite.
- L’isométrie orthographique reste une option si la 3/4 perd en lisibilité. Elle n’entre pas dans ce sprint.

### MDA-4 — Vallée

- Terrain w3dts : fond de vallée, pentes, point haut pour la vue.
- Une rivière.
- Clairière du camp, bois, pierre.
- Couleurs de sol lisibles, sans texture peinte.

### MDA-5 — Arbres et rochers

- Arbres : feuillu `r8-v1` et sapin `r8-v8`, meshes partagés.
- Petite forêt mixte, budget B. Densité de `r8` écartée.
- Position, rotation et échelle variées.
- Quelques rochers : modèle `r8-r1`, pose variée.
- Pas de brins d’herbe, pas de fleurs.

### MDA-6 — Camp

- Feu central : foyer `r8-f1`, flamme et fumée en particules w3dts, hors mesh.
- Deux ou trois abris simples. Dans la maquette : modèles `r8-h1`, `r8-h2`, `r8-h3`.
- Stocks visibles : tas `r8-s2`, paniers `r8-s4`.
- Lumière ponctuelle du feu, utile surtout la nuit.

### MDA-7 — Habitants

- Quatre à six silhouettes.
- Corps, tête, vêtements colorés, un outil.
- Métiers lisibles de loin : cueilleur, porteur de bois, personne au feu, chasseur.
- Dans la maquette : les six corps types. Le camp montre un de chaque. Ils jouent `Short_Breathe_and_Look_Around`, retargeté depuis l’homme adulte. Les adolescents et les enfants sont réduits.
- Volumes habitables. Pas de bâtons, pas d’ultra-réalisme.

### MDA-8 — Jour / Nuit

- Un bouton, sans HUD de production.
- Le basculement change vraiment l’envie de regarder.
- En plus du bouton, la skybox suit un cycle automatique.

### MDA-9 — Relecture

Ouvrir la maquette dans le navigateur, jour puis nuit, vue large puis zoom camp.

La maquette passe si :

- on reconnaît une vallée habitée ;
- le camp se lit en vue de gestion ;
- on sent un petit groupe qui pourrait grandir ;
- le lieu est coloré et simple, esprit Nintendo ;
- on reconnaît la cible, au budget B lissé ;
- le jour et la nuit changent l’envie de regarder ;
- on a envie d’y poser les yeux et d’y jouer plus tard.

L’auteur a validé `MDA-9`. L’étape 2 n’est pas commencée.

## Hors sprint

- Boucle jouable, UI de gestion, lore.
- Ères suivantes.
- Assets 3D / 2D finaux.
- Package `@naanouff/w3dts-vegetation`.
- Navmesh, agents, physique de colonie. Le sprint [NMH](sprint-navmesh-habitants.md) ouvre ensuite le navmesh et les agents pour un déplacement aléatoire de relecture. La physique de colonie reste hors étape.
- Équilibrage.

## Ordre d’exécution

1. MDA-1, pour voir le canvas.
2. MDA-2 et MDA-3, contrats testés.
3. MDA-4, le lieu.
4. MDA-5 et MDA-6, décor et camp.
5. MDA-7, les gens.
6. MDA-8, la nuit.
7. MDA-9, relecture auteur.

On s’arrête à MDA-9. Pas d’étape 2 dans ce sprint.
