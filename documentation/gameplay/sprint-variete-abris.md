# Sprint — Variété d’abris (`VAB`)

**Statut :** prêt à lancer, code en attente  
**Date :** 2026-12-28  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [variete-abris.md](variete-abris.md).  
Plan parent : [camp-organique.md](camp-organique.md).  
Placement et gisements : [placement-gisements.md](placement-gisements.md).  
Orientation des chantiers : [orientation-chantier.md](orientation-chantier.md).  
Sélection : [selection.md](selection.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [camp-organique.md](camp-organique.md) > [variete-abris.md](variete-abris.md) > ce sprint > le code.

Le code `VAB` attend un go d’implémentation. Ce sprint ne s’ouvre pas tout seul.

## Objectif

Donner à chaque hutte posée une des trois silhouettes `r8` déjà validées, de façon stable, et montrer cette même silhouette dès le fantôme.

Critère de sortie :

- une hutte construite n’est plus toujours `r8-h2` ;
- le fantôme de draft et le fantôme de chantier montrent la même hutte que le bâtiment fini ;
- `hut:0` reste `r8-h1`, `hut:1` reste `r8-h3` ;
- une même graine et un même id redonnent la même variante ;
- la porte de nuit continue de suivre `yaw` ;
- la capture reste dans la DA `r8` ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*`, aucun fichier ne dépasse ~500 lignes, et `pnpm check`, Vitest, `pnpm build` et une session `pnpm dev` valident le flux.

## Socle

Pas de nouvelle dépendance npm. Pas de `@naanouff/w3dts-gproc` dans cette passe. Tout affichage 3D passe exclusivement par `@naanouff/w3dts-*`. La simulation dans `src/game/` reste pure et déterministe.

Fichiers prévus :

```text
src/game/model/campPreset.ts
src/game/systems/buildings.ts
src/game/colony.ts
src/mocup/blockout/hutModels.ts
src/mocup/blockout/campGhost.ts
src/mocup/scene/dynamicStructures.ts
src/gameView/hutStay.ts
src/gameView/selection.ts
tests/game/construction.test.ts
tests/hutModel.test.ts
tests/gameView/siteGhost.test.ts
tests/gameView/hutStay.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- a newly placed hut receives a deterministic shelter variant from the colony seed and the structure id, and the same seed plus id always yields the same `r8-h1` / `r8-h2` / `r8-h3` ;
- starting huts stay `hut:0` → `r8-h1` and `hut:1` → `r8-h3` ; dryer and warehouse keep a single model ;
- assigning a hut variant does not consume or reshuffle other colony randomness already used by hunt or the cold snap ;
- the draft ghost, the site ghost, and the finished hut load the same shelter model for that instance ;
- night door entry still follows hut `yaw` after the variant is applied.

Hors TDD : lecture des trois silhouettes dans le camp, fantôme aligné, en direct sous `pnpm dev` en `VAB-3`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **VAB-0** | Consigne plan, sprint, index, roadmap, idées, journal | — | ✅ |
| **VAB-1** | TDD simulation : variante déterministe sur l’instance de hutte, abris de départ figés | VAB-0 | ouvert |
| **VAB-2** | TDD présentation : fantômes, structures dynamiques, picking et porte alignés sur la variante | VAB-1 | ouvert |
| **VAB-3** | Non-régression (`check`, Vitest, `build`), essai live sous `pnpm dev` et bilan documentaire | VAB-2 | ouvert |

## Détail

### VAB-0 — Consigne

- [x] Plan parent : [camp-organique.md](camp-organique.md)
- [x] Plan de passe : [variete-abris.md](variete-abris.md)
- [x] Ce sprint : `sprint-variete-abris.md`, prêt à lancer sur `feature/etape-2-gameplay` après go d’implémentation
- [x] Mise à jour de [README.md](README.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md)

### VAB-1 — Simulation : variante déterministe

- [ ] Étendre `tests/game/construction.test.ts` : variante stable, trois silhouettes possibles, `hut:0` / `hut:1` figées, séchoir et entrepôt sans variante, hasard de colonie inchangé.
- [ ] Porter la variante sur `StructureInstance` dans `src/game/model/campPreset.ts`.
- [ ] Fixer la variante à la pose d’une hutte dans `src/game/systems/buildings.ts`, à partir de la graine et de l’id.

### VAB-2 — Présentation : fantôme, bâtiment, sélection

- [ ] Étendre `tests/hutModel.test.ts` et les tests de fantôme / porte : même modèle du draft au bâtiment fini, porte toujours sur `yaw`.
- [ ] Résoudre la variante vers l’URL `r8` dans `src/mocup/blockout/hutModels.ts`.
- [ ] Charger cette variante dans `src/mocup/scene/dynamicStructures.ts` et `src/mocup/blockout/campGhost.ts`.
- [ ] Faire lire le modèle affiché au picking, aux contours et à la sélection.

### VAB-3 — Validation et essai live

- [ ] Lancer `pnpm check`, la suite Vitest complète et `pnpm build`.
- [ ] Tester dans `pnpm dev` : poser plusieurs huttes, voir des silhouettes distinctes, fantôme identique au bâtiment fini, `hut:0` et `hut:1` inchangées, nuit et porte, sélection.
- [ ] Mettre à jour ce sprint, [variete-abris.md](variete-abris.md), [camp-organique.md](camp-organique.md), [../README.md](../README.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md).

## Hors sprint

- Enveloppe gproc d’un GLB `r8`.
- Nouvelle hutte Meshy, props, échelle, emprise non circulaire.
- Champs, reboisement, palissades, végétation de saison.
- Toute règle qui viserait `MGP-6`.
