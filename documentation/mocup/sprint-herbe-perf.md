# Sprint — Herbe performance (`MHP`)

**Statut :** instancing, cases et LOD posés, relecture auteur  
**Date :** 2026-12-25  
**Branche :** `feature/etape-1-mocup`  
**Étape :** 1

Plan : [herbe-perf.md](herbe-perf.md).  
Sol : [details-sol.md](details-sol.md).  
Sprint sol : [sprint-details-sol.md](sprint-details-sol.md).

En cas de divergence : [../etape-1.md](../etape-1.md) > [herbe-perf.md](herbe-perf.md) > ce sprint > le code.

## Objectif

Garder le champ d’herbe dense de la maquette, et baisser son coût. Toujours sans texture peinte, sans package végétation.

Critère de sortie : en vue de gestion, la prairie reste un tapis, de la couleur de l’herbe peinte, plus long sur l’herbe sombre. Le chargement et la mémoire baissent. Au zoom camp, les cases hors-champ ne se dessinent plus.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre. Pas de nouveau paquet.

`InstancedMeshComponent` est déjà dans `@naanouff/w3dts-core` `0.0.38` : buffer d’instances, couleur d’instance, `cullDistance`, LOD par distance.

Fichiers prévus :

```text
src/mocup/blockout/grassRelief.ts
src/mocup/blockout/grassMesh.ts
src/mocup/blockout/grassField.ts
src/mocup/blockout/valley.ts
src/mocup/ValleyProject.ts
tests/grassRelief.test.ts
tests/grassField.test.ts
```

`grassMesh.ts` devient la touffe unique. Le champ instancié vit à côté.

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- une touffe de hauteur nulle n’entre pas dans le champ ;
- une touffe sombre est plus haute qu’une touffe claire ;
- le village, un chemin et la rivière n’ont pas d’instance ;
- une case ne contient que ses propres touffes ;
- au zoom camp, une case lointaine prend la couche loin ;
- en vue de gestion, la prairie visible reste en couche près, ou garde un tapis lisible.

Hors TDD : largeur visuelle d’une touffe, distances exactes de LOD, chaleur de la couleur. Ces lectures se font dans le navigateur.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MHP-0** | Consigne plan, sprint, index | — | ✅ |
| **MHP-1** | Touffe unique instanciée, hauteur et couleur par instance | MHP-0 | ✅ |
| **MHP-2** | Cases de vallée, hors-champ non dessiné | MHP-1 | ✅ |
| **MHP-3** | LOD selon le zoom, tapis tenu en vue de gestion | MHP-2 | ✅ |
| **MHP-4** | Densité utile, seulement si le look l’exige | MHP-3 | non requis |
| **MHP-5** | Mesure et relecture navigateur | MHP-3 | auteur |

## Détail

### MHP-0 — Consigne

- [x] Plan d’amélioration
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### MHP-1 — Instancing

- [x] Une touffe, mesh unique.
- [x] Instances : position, lacet, échelle verticale, couleur.
- [x] Plus de mesh unique de 1,30 million de sommets.
- [x] Même contrat `grassReliefHeight`.

### MHP-2 — Cases

- [x] Découpe de la vallée en cases.
- [x] Rayon et ancrage par case.
- [x] Case hors frustum non dessinée.

### MHP-3 — LOD

- [x] Couche près et couche loin.
- [x] Distances réglées dans le navigateur.
- [x] Vue de gestion : prairie visible encore dense.
- [x] Zoom camp : collines lointaines plus légères.

### MHP-4 — Densité utile

- [x] Non requis : le look tient après les paliers 1 à 3.

### MHP-5 — Relecture

Ouvrir la maquette jour, vue large puis zoom camp. Remesurer le même protocole.

La passe tient si :

- la prairie reste dense, de la couleur de l’herbe peinte, plus longue sur l’herbe sombre ;
- village, chemins, berges et eau restent dégagés ;
- le chargement et la mémoire des meshes baissent ;
- le p95 de frame se rapproche de la scène sans herbe.

L’auteur tranche le look. `MDS-3` et `MDA-9` restent la relecture d’ensemble.

## Hors sprint

- Vent.
- Package `@naanouff/w3dts-vegetation`.
- Compute GPU.
- Fleurs, assets finaux.
- Étape 2.

## Ordre d’exécution

1. MHP-1, instancing.
2. MHP-2, cases.
3. MHP-3, LOD.
4. MHP-4, seulement si besoin.
5. MHP-5, mesure et relecture.

On s’arrête à MHP-5. Pas d’étape 2 dans ce sprint.
