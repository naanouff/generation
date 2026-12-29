# Sprint — Optimisation (`MOP`)

**Statut :** `MOP-0` à `MOP-5` et `MOP-7` validés ; `MOP-6` abandonné  
**Date :** 2026-12-26  
**Branche :** `feature/etape-1-5-optimisation`  
**Étape :** 1.5, correctif de l’étape 1

Plan : [optimisation.md](optimisation.md).  
Captures de référence : [ingame/](ingame/README.md).

En cas de divergence : [../etape-1.md](../etape-1.md) > [optimisation.md](optimisation.md) > ce sprint > le code.

## Objectif

Baisser le poids, la VRAM et le temps de chargement de la maquette DA validée, sans changer son look.

Critère de sortie : les captures se reconnaissent, les textures restent nettes au zoom camp, les habitants marchent et respirent. Les octets des GLB et la VRAM des textures baissent nettement. Le p95 de frame ne monte pas.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre. Pas de nouveau paquet npm. La passe de textures se fait dans Blender, via le MCP Blender.

Fichiers prévus :

```text
src/mocup/blockout/glbTexture.ts
src/mocup/blockout/uploadGlbTexture.ts
src/mocup/blockout/modelPrefetch.ts
src/mocup/blockout/hutGlb.ts
src/mocup/blockout/skinnedGlb.ts
src/mocup/blockout/propModels.ts
src/mocup/blockout/hutModels.ts
src/mocup/blockout/inhabitantModels.ts
src/mocup/ValleyProject.ts
public/models/*.glb
tests/modelBudget.test.ts
tests/hutModel.test.ts
tests/inhabitantModel.test.ts
tests/modelPrefetch.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- each runtime model texture stays within its tier, as WebP ;
- an optimised model keeps the triangle count and bounds of its source ;
- the adult male keeps `Walking` and `Short_Breathe_and_Look_Around` ;
- a GLB with `EXT_texture_webp` yields its image bytes and mime type ;
- all camp models are fetched before the first one is awaited.

Les deux tests de `MOP-6` ne s’écrivent pas : le palier est abandonné.

Hors TDD : qualité WebP, netteté au zoom camp, mesures navigateur.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MOP-0** | Consigne plan, sprint, index, branche | — | ✅ |
| **MOP-1** | Mesure de départ | MOP-0 | ✅ |
| **MOP-2** | Test de budget des GLB runtime | MOP-0 | ✅ |
| **MOP-3** | Lecture WebP, envoi de texture partagé | MOP-2 | ✅ |
| **MOP-4** | Passe Blender : paliers, WebP, clips inutiles retirés | MOP-3 | ✅ |
| **MOP-5** | Chargement parallèle des GLB | MOP-0 | ✅ |
| **MOP-6** | Coût par image : ciel, lumière, panneau | MOP-1 | abandonné |
| **MOP-7** | Mesure de sortie et relecture | MOP-4, MOP-5, MOP-6 | ✅ |

## Détail

### MOP-0 — Consigne

- [x] Plan : [optimisation.md](optimisation.md)
- [x] Ce sprint
- [x] Index documentation, maquettes, roadmap, journal, idées
- [x] Branche `feature/etape-1-5-optimisation`

### MOP-1 — Mesure de départ

- [x] Vue de gestion, jour : FPS, p95 de frame, draws.
- [x] Zoom camp, jour : FPS, p95 de frame.
- [x] Tas JS, octets transférés, temps jusqu’à la première image.
- [x] Profil CPU de quelques secondes, pour `MOP-6`.
- [x] Tableau de [optimisation.md](optimisation.md) rempli.

### MOP-2 — Test de budget

- [x] Palier par modèle : 1024 ou 512.
- [x] Image WebP.
- [x] Triangles et bornes identiques à la source de `documentation/mocup/models/`.
- [x] Clips requis présents.
- [x] Le test échoue sur les GLB actuels.

### MOP-3 — Lecture WebP

- [x] `hutGlb` et `skinnedGlb` lisent `EXT_texture_webp`.
- [x] `texturePng` devient `textureImage`, avec son type mime.
- [x] Une seule fonction d’envoi de texture pour les props, les huttes et les habitants.
- [x] Les PNG actuels se chargent encore.

### MOP-4 — Passe Blender

- [x] 1024 : `r8-h1`, `r8-h2`, `r8-h3`, `r8-f1`, `r8-v1`, `r8-v8`, `r8-l4`, `r8-l5`, six `corps-*`.
- [x] 512 : `r8-s2`, `r8-s4`, `r8-r1`, `r8-r2`, `r8-l3`, `r8-v2`, `r8-v4`, `r8-v5`, `r8-v6`, `r8-v7`.
- [x] Export WebP, qualité 85 environ.
- [x] Cinq corps : seul `Walking` reste. L’homme adulte garde ses clips.
- [x] Originaux 2048 inchangés dans `documentation/mocup/models/`.
- [x] `MOP-2` passe.

### MOP-5 — Chargement parallèle

- [x] Tous les GLB partent ensemble au début de la scène.
- [x] Ordre de spawn inchangé.

### MOP-6 — Coût par image

- [ ] Ciel et lumière recalculés seulement quand l’heure a assez avancé.
- [ ] Panneau : pas d’écriture DOM sans changement affiché.
- [x] Abandonné si le profil ne montre pas de gain.

### MOP-7 — Relecture

Ouvrir la maquette jour, vue de gestion puis zoom camp. Remesurer le même protocole.

Mesure faite. L’auteur a validé la relecture. La [PR #5](https://github.com/naanouff/generation/pull/5) est fusionnée dans `develop`.

La passe tient si :

- les captures se reconnaissent, textures nettes au zoom camp ;
- les habitants marchent et respirent ;
- octets et VRAM des textures baissent nettement ;
- le chargement raccourcit, le p95 ne monte pas ;
- lint et tests passent.

Constat de mesure : les GLB passent de 88,5 Mo à 3,96 Mo. Le dernier fichier arrive en 0,7 s. Le compteur FPS apparaît encore vers 5 s, comme au départ : le reste de la scène domine. Le p95 reste à 10,1 ms quand le GPU est libre. `tsc` et les 225 tests passent. Pas d’outil de lint dans le dépôt.

## Hors sprint

- Modification du moteur w3dts.
- KTX2 / BC7, meshopt, Draco.
- Shaders et carte d’ombres, sauf si la mesure les désigne.
- Fichiers non suivis `public/graphs/StandardLitGraph.json.backup` et `documentation/mocup/models/hûte001.glb` : à trancher par l’auteur.
- Étape 2.

## Ordre d’exécution

1. MOP-1, mesure.
2. MOP-2, test de budget.
3. MOP-3, lecture WebP.
4. MOP-4, passe Blender.
5. MOP-5, chargement parallèle.
6. MOP-6, coût par image.
7. MOP-7, mesure et relecture.

On s’arrête à MOP-7. Pas d’étape 2 dans ce sprint.
