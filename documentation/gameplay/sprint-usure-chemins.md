# Sprint — Usure des chemins par les habitants (`TCH`)

**Statut :** livré  
**Date :** 2026-12-28  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [usure-chemins.md](usure-chemins.md).  
Détails de sol : [../mocup/details-sol.md](../mocup/details-sol.md).  
Navmesh habitants : [../mocup/navmesh-habitants.md](../mocup/navmesh-habitants.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [usure-chemins.md](usure-chemins.md) > ce sprint > le code.

## Objectif

Relier le dessin de la terre aux trajets réellement empruntés par les habitants : retirer les chemins peints figés, déposer une usure live qui s’efface quand plus personne ne passe, et faire reculer l’herbe sur les passages.

Critère de sortie :

- au chargement, aucun chemin `PATHS` n’est peint ; la clairière du camp reste en terre ;
- un trajet répété des habitants devient terre usée, plus sombre que le sol du camp, et chasse brins et semis ;
- sans passage, l’usure recule et l’herbe peut revenir ; la pause fige dépôt et recul ;
- x2 / x4 accélèrent dépôt et recul comme la marche ;
- hors du disque navmesh `30 m`, l’usure reste nulle ;
- le look DA tient : taches, bord franc ~`10 cm`, pas de mesh de chemin ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*`, aucun fichier ne dépasse ~500 lignes, et `pnpm check`, Vitest, `pnpm build` et une session `pnpm dev` valident le flux.

## Socle

Pas de nouvelle dépendance npm. Tout affichage 3D passe exclusivement par `@naanouff/w3dts-*`. La simulation dans `src/game/` reste inchangée.

Fichiers prévus :

```text
src/mocup/blockout/groundWear.ts
src/mocup/blockout/valleyGroundLook.ts
src/mocup/blockout/groundColor.ts
src/mocup/blockout/valleyGroundFunctions.ts
src/mocup/blockout/materials.ts
src/mocup/blockout/grassField.ts
src/mocup/blockout/meadowScatter.ts
src/mocup/blockout/rainPuddles.ts
src/mocup/navPoseSystem.ts
src/mocup/navRuntime.ts
public/shaders/shared/valley_ground_functions.wgsl
public/shader-graphs/ValleyGroundPBR.json
public/shader-graphs/ValleyGrassPBR.json
tests/groundWear.test.ts
tests/groundColor.test.ts
tests/valleyGroundLook.test.ts
tests/valleyGroundGraph.test.ts
tests/grassField.test.ts
tests/grassRelief.test.ts
tests/rainPuddles.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- repeated walks deposit wear along the travelled segment, saturate at `1`, and leave cells outside the `30 m` nav disk at `0` ;
- unused wear recedes over game time, pause freezes deposit and decay, and x2 / x4 scale both with the clock ;
- worn ground paints darker earth than the camp floor, blocks grass and meadow scatter, and can hold a puddle on bare earth ;
- grass chunks and scatter batches rewrite only when wear crosses the grass threshold, including blades returning after decay ;
- `ValleyGroundPBR` and `ValleyGrassPBR` expose `pathMaskTexture`, and the CPU look samples the same wear field.

Hors TDD : lecture des taches, du bord de chemin et du retour d’herbe en direct sous `pnpm dev` en `TCH-4`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **TCH-0** | Consigne plan, sprint, index, roadmap, idées, journal | — | ✅ |
| **TCH-1** | TDD carte d’usure : dépôt le long du pas, saturation, recul hors pause, échantillon bilinéaire | TCH-0 | ✅ |
| **TCH-2** | TDD peinture : retirer `PATHS`, brancher `pathMaskTexture` sur le look WGSL et le jumeau CPU | TCH-1 | ✅ |
| **TCH-3** | TDD sync : tamponner les agents visibles, uploader la texture, réécrire herbe et semis touchés | TCH-2 | ✅ |
| **TCH-4** | Non-régression (`check`, Vitest, `build`), essai live sous `pnpm dev` et bilan documentaire | TCH-3 | ✅ |

## Détail

### TCH-0 — Consigne

- [x] Plan d’usure et d’architecture : [usure-chemins.md](usure-chemins.md)
- [x] Ce sprint : `sprint-usure-chemins.md`, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Mise à jour de [README.md](README.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md), [../journal.md](../journal.md) et [../mocup/details-sol.md](../mocup/details-sol.md)

### TCH-1 — Carte d’usure

- [x] Écrire `tests/groundWear.test.ts` (dépôt le long d’un segment, saturation, recul hors pause, pause figée, hors disque navmesh, échantillon bilinéaire, échelle x2 / x4).
- [x] Implémenter `src/mocup/blockout/groundWear.ts`.

### TCH-2 — Peinture du sol

- [x] Réécrire d’abord `tests/groundColor.test.ts`, `tests/valleyGroundLook.test.ts`, `tests/grassRelief.test.ts` et `tests/rainPuddles.test.ts` : plus d’assertion sur `PATHS` ; herbe encore absente de la clairière, des berges et de l’eau ; un passage usé peint la terre et chasse l’herbe.
- [x] Étendre `tests/valleyGroundGraph.test.ts` (`pathMaskTexture` sur les deux graphes).
- [x] Retirer `valley_path_dist` / `PATHS` de `valley_ground_functions.wgsl`, `valleyGroundLook.ts` et `groundColor.ts`.
- [x] Ajouter `pathMaskTexture` aux graphes, passer l’usure à `valley_ground_look` / `valley_ground_normal`, brancher les matériaux.

### TCH-3 — Sync habitants, herbe et semis

- [x] Étendre `tests/grassField.test.ts` (chunks réécrits seulement au franchissement du seuil, brins qui reviennent après recul).
- [x] Brancher le système nav à côté de `createGrassTrampleSystem` : tamponner les agents visibles, reculer hors pause, uploader `pathMaskTexture`, réécrire les chunks d’herbe et le semis touchés.
- [x] Faire lire l’usure à `valleyGroundBlocksGrass` et `valleyGroundHoldsPuddle` ; retirer le semis de flaques sur `PATHS`.

### TCH-4 — Validation et essai live

- [x] Lancer `pnpm check`, la suite Vitest complète et `pnpm build`.
- [x] Tester dans `pnpm dev` : pas de chemin au chargement, terre qui apparaît sous les trajets, herbe qui recule puis revient, pause, x4, pluie sur la terre nue.
- [x] Mettre à jour ce sprint, [usure-chemins.md](usure-chemins.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md), [../journal.md](../journal.md) et [../mocup/details-sol.md](../mocup/details-sol.md).

Essai live du 2026-12-28 : au chargement, clairière du camp en terre, prairie d’herbe, plus de rubans figés. Après marche, l’usure CPU se dépose sous les pas (jusqu’à ~`0,40` sur un trajet de travail, ~`0,80` au camp) ; le jumeau CPU peint une terre plus sombre que le sol du camp et chasse l’herbe (`grassReliefHeight` à `0`). Le zoom camp montre des taches d’usure plus sombres dans la clairière. Pause : horloge figée à `12:25` / jour 9, usure inchangée. x4 a servi pour les allers-retours. Sous Pluie, les douze flaques restent sur la terre nue du camp. Validation : `pnpm check` vert, 94 fichiers / 424 tests Vitest verts, `pnpm build` vert.

## Hors sprint

- Coût de marche, préférence d’itinéraire ou navmesh modifié par l’usure.
- Chemins dessinés par le joueur.
- Respawn live des flaques sur les nouveaux sentiers.
- Usure hors du disque navmesh `30 m`.

## Ordre d’exécution

1. `TCH-0`, consigne documentaire. Fait.
2. `TCH-1`, carte d’usure en TDD. Fait.
3. `TCH-2`, peinture du sol en TDD. Fait.
4. `TCH-3`, sync habitants, herbe et semis en TDD. Fait.
5. `TCH-4`, non-régression, essai live sous `pnpm dev` et bilan. Fait.
