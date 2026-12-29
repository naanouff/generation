# Sprint — Banque d’animation et locomotion des habitants (`BAN`)

**Statut :** livré  
**Date :** 2026-12-28  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [banque-animation.md](banque-animation.md).  
Navmesh habitants : [../mocup/navmesh-habitants.md](../mocup/navmesh-habitants.md).  
Modèles : [../mocup/models/README.md](../mocup/models/README.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [banque-animation.md](banque-animation.md) > ce sprint > le code.

## Objectif

Poser une banque de clips Meshy retargetable sur les six corps types, une locomotion à états avec mélange idle / marche / course et fondus, et une couche IK minimale pour tenir hache ou panier. Marche, virage, attente et travail se lisent sans pop. La saison jouable ne régresse pas. Les meshes d’habitants restent les six corps.

Critère de sortie :

- la banque runtime contient les clips joués, sans mesh Friendly, sans clips à root motion ;
- les six corps jouent marche, course, virage et attentes retargetés ; `Walking` natif reste une variante ;
- un cueilleur arrêté joue `Pull_Radish` ou `Collect_Object` selon le gisement ; un bûcheron arrêté joue `Attack` ;
- pierre, chasse, séchoir et construction arrêtés restent en Wait ;
- départ, arrêt, virage et changement d’allure se fondent ; x1 → x4 traverse marche puis course ;
- une allure reste stable pendant un trajet ; les attentes s’enchaînent ;
- un bûcheron affecté tient une hache ; la main gauche ne prend la prise secondaire qu’en `Attack` à l’arrêt ; un cueilleur affecté tient un panier ; enfants, nuit et inactifs n’ont pas d’outil ;
- pause figée ; x2 / x4 suivent l’horloge comme aujourd’hui ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*`, aucun fichier ne dépasse ~500 lignes, et `pnpm check`, Vitest, `pnpm build` et une session `pnpm dev` valident le flux.

## Socle

Pas de nouvelle dépendance npm. Tout affichage 3D de la vallée reste sur `@naanouff/w3dts-*`. La simulation dans `src/game/` reste inchangée. Aucun chiffre de `balance.ts` ne bouge. Les six GLB `corps-*` restent les meshes joués.

Fichiers prévus :

```text
documentation/mocup/models/friendly-3d-character-animate.glb
public/models/anim-banque.glb
src/mocup/blockout/skinnedGlb.ts
src/mocup/blockout/retargetIdleClip.ts
src/mocup/blockout/inhabitantModels.ts
src/mocup/blockout/inhabitantLocomotion.ts
src/mocup/blockout/inhabitantIk.ts
src/mocup/blockout/inhabitantTools.ts
src/mocup/blockout/inhabitantLook.ts
src/mocup/blockout/modelPrefetch.ts
src/gameView/colonyView.ts
src/gameView/inhabitantClip.ts
src/gameView/applyValleyPresentation.ts
src/mocup/navRuntime.ts
src/mocup/navPoseSystem.ts
src/mocup/scene/colonySceneAdapter.ts
tests/animBanque.test.ts
tests/inhabitantModel.test.ts
tests/inhabitantLocomotion.test.ts
tests/inhabitantIk.test.ts
tests/inhabitantTools.test.ts
tests/gameView/inhabitantClip.test.ts
tests/gameView/colonyView.test.ts
tests/modelPrefetch.test.ts
tests/modelBudget.test.ts
```

`retargetIdleClip.ts` peut être renommé si le retarget générique l’exige ; le contrat de test de l’idle reste. `navPoseSystem.ts` extrait l’applicateur de pose s’il gonfle.

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- the runtime animation bank keeps the played clips, has no Friendly mesh, and omits root-motion clips ;
- retargeting `Attack` or `Collect_Object` follows the idle contract, including onto a child bind, and turn clips drop hip yaw ;
- the locomotion machine moves Wait → Turn → Locomote → Work → Wait from heading, translation, and work gesture ;
- blend weights are idle at rest, walk near `1.3 m/s`, run near `5.2 m/s`, and sum to 1 between thresholds ;
- a state or clip change crossfades, instead of jumping to weight 1 in one frame ;
- a stopped gatherer on carrots plays `Pull_Radish`, on berries `Collect_Object` ; a stopped woodcutter plays `Attack` ; translation leaves Work for Locomote ;
- a walk variant stays stable for one trip ; a child may draw `Skip_Forward` ; a female body may draw `Walking_Woman` ; health below 50 draws `Injured_Walk` ;
- stone, hunting, drying, and building at rest stay in Wait ;
- the five non-male runtime bodies still keep `Walking` ; the bank does not enter the `corps-*` texture budget ;
- two-bone IK reaches a hand target, stops at full extension when the target is too far, and leaves the other arm on the clip when only one hand holds the basket ;
- an assigned woodcutter shows an axe, an assigned gatherer shows a basket, and a child, a night sleeper, or an idle inhabitant shows no tool.

Hors TDD : lecture des fondus, des virages, du passage x1 / x4, des gestes de travail et des outils en main en direct sous `pnpm dev` en `BAN-6`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **BAN-0** | Consigne plan, sprint, index, roadmap, idées, journal | — | ✅ |
| **BAN-1** | TDD banque : source, GLB runtime sans mesh, parse clips + nœuds | BAN-0 | ✅ |
| **BAN-2** | TDD retarget générique et assemblage des clips sur les six corps | BAN-1 | ✅ |
| **BAN-3** | TDD machine Wait / Turn / Locomote / Work, blend 1D, fondus | BAN-2 | ✅ |
| **BAN-4** | TDD vue et pose : mapping travail, drive, prefetch, lecture dans la vallée | BAN-3 | ✅ |
| **BAN-5** | TDD IK des mains et outils provisoires : hache, panier, masquage | BAN-4 | ✅ |
| **BAN-6** | Non-régression (`check`, Vitest, `build`), essai live sous `pnpm dev` et bilan documentaire | BAN-5 | ✅ |

## Détail

### BAN-0 — Consigne

- [x] Plan de banque et de locomotion : [banque-animation.md](banque-animation.md)
- [x] Ce sprint : `sprint-banque-animation.md`, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Mise à jour de [README.md](README.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md), [../journal.md](../journal.md) et [../mocup/models/README.md](../mocup/models/README.md)

### BAN-1 — Banque runtime

- [x] Copier la source `(2)` vers `documentation/mocup/models/friendly-3d-character-animate.glb`.
- [x] Extraire `public/models/anim-banque.glb` sans mesh ni texture, clips joués seulement.
- [x] Écrire `tests/animBanque.test.ts` : clips joués présents, clips à root motion absents, pas de mesh Friendly.
- [x] Ajouter la lecture clips + nœuds à côté de `parseSkinnedGlb`, sans exiger de mesh.

### BAN-2 — Retarget et assemblage

- [x] Étendre `tests/inhabitantModel.test.ts` : retarget d’un clip de travail sur une bind enfant ; virage sans rotation `Hips` ; assemblage `Walking` natif + clips banque sur les six corps.
- [x] Généraliser le retarget. Brancher le chargement unique de la banque dans `inhabitantModels.ts`.
- [x] Garder `tests/modelBudget.test.ts` : les cinq corps hors homme adulte gardent `Walking`.

### BAN-3 — Machine, blend, fondus

- [x] Écrire `tests/inhabitantLocomotion.test.ts` : transitions d’états, poids idle / marche / course, somme à 1, fondu, variante stable, `Injured_Walk` sous santé 50.
- [x] Créer `src/mocup/blockout/inhabitantLocomotion.ts`, sans import w3dts.

### BAN-4 — Vue, drive, pose

- [x] Écrire `tests/gameView/inhabitantClip.test.ts` : carotte → `Pull_Radish`, baies → `Collect_Object`, bois → `Attack`, pierre / chasse / construction → Wait.
- [x] Étendre `tests/gameView/colonyView.test.ts` (`health` sur `PersonView`) et `tests/modelPrefetch.test.ts` (`/models/anim-banque.glb`).
- [x] Étendre `PersonView`, `InhabitantDrive` et `applyValleyPresentation` pour l’action et le `kind` de gisement.
- [x] Brancher `navPoseSystem.ts` : une machine par habitant, blend + fondu, pause figée.

### BAN-5 — IK et outils provisoires

- [x] Écrire `tests/inhabitantIk.test.ts` : cible atteinte, extension max si trop loin, panier à une main.
- [x] Écrire `tests/inhabitantTools.test.ts` : hache pour le bois, panier pour la cueillette, rien pour enfant / nuit / inactif / pierre.
- [x] Créer `inhabitantIk.ts` : `solveTwoBoneIk` puis rotations d’os, après le regard.
- [x] Créer `inhabitantTools.ts` : hache provisoire en primitives w3dts, panier `r8-s4` réduit ou primitive, parenté à la main.
- [x] Mémoriser les os de bras au spawn, comme `neck` et `Head`.

### BAN-6 — Validation et essai live

- [x] Lancer `pnpm check`, la suite Vitest complète et `pnpm build`.
- [x] Tester dans `pnpm dev` : marches distinctes, virages fondus, départ / arrêt, x1 puis x4, cueillette et bois à l’arrêt, hache et panier en main, attentes, pause. Les six silhouettes restent celles des corps types.
- [x] Mettre à jour ce sprint, [banque-animation.md](banque-animation.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md), [../journal.md](../journal.md) et [../mocup/models/README.md](../mocup/models/README.md).

## Hors sprint

- Animator générique, layers, masks, root motion.
- Synchroniser le cycle de pas entre deux variantes de marche.
- Recaler la vitesse de nav sur la cadence réelle de chaque clip.
- Changer les meshes d’habitants. Portage simulé de stocks.
- IK des pieds, des doigts, outils hors hache et panier.
- ICA est livré. TCH reste son sprint.

## Ordre d’exécution

1. `BAN-0`, consigne documentaire. Fait.
2. `BAN-1`, banque runtime en TDD.
3. `BAN-2`, retarget et assemblage en TDD.
4. `BAN-3`, machine, blend et fondus en TDD.
5. `BAN-4`, vue, drive et pose en TDD.
6. `BAN-5`, IK des mains et outils provisoires en TDD.
7. `BAN-6`, non-régression, essai live sous `pnpm dev` et bilan. Fait.
