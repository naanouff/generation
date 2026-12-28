# Sprint — Orientation sur la carte et annulation des chantiers (`OCH`)

**Statut :** livré  
**Date :** 2026-12-28  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [orientation-chantier.md](orientation-chantier.md).  
Placement et gisements : [placement-gisements.md](placement-gisements.md).  
Sélection : [selection.md](selection.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [orientation-chantier.md](orientation-chantier.md) > ce sprint > le code.

## Objectif

Remplacer la pose immédiate au clic et la rotation cachée derrière `R` par un helper 3D d’orientation directement manipulable sur la carte avec validation et annulation explicites, et permettre d’annuler une construction sélectionnée (brouillon en cours de pose ou chantier actif dans la vallée) avec `Échap` en fallback.

Critère de sortie :

- cliquer un bâtiment dans `#hud-build` ouvre un brouillon annulable via un bouton visible (`#hud-build` et carte) ou `Échap` / clic droit en fallback ;
- un clic au sol épingle le fantôme sans payer immédiatement, affiche le helper 3D w3dts (anneau d’emprise + flèche de porte + poignée) et la pastille `Valider` / `Annuler` ancrée sur la carte ;
- glisser la poignée / l’anneau 3D fait tourner continûment `draft.yaw` sans faire tourner la caméra orbitale (`R` reste actif par pas de `45°`), et glisser le fantôme ou cliquer ailleurs permet d’ajuster `(x, z)` ;
- sélectionner un chantier actif (`site`) offre un bouton `Annuler le chantier` dans `#hud-inspect` qui retire le chantier et rembourse bois et pierre réservés, sans collision d’identifiant sur les poses suivantes ;
- les fantômes de `draft` sont isolés des fantômes de `site` (poser une 2e hutte ne perturbe pas un chantier de hutte déjà ouvert) ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*`, aucun fichier ne dépasse ~500 lignes, et `pnpm check`, Vitest, `pnpm build` et une session `pnpm dev` valident le flux complet.

## Socle

Pas de nouvelle dépendance npm. Tout affichage 3D (anneau, flèche d’entrée, poignée, fantômes) passe exclusivement par `@naanouff/w3dts-*`. La simulation dans `src/game/` reste pure et déterministe.

Fichiers prévus :

```text
src/game/systems/buildings.ts
src/game/construction.ts
src/game/kernel/system.ts
src/game/kernel/runner.ts
src/gameView/buildPlacement.ts
src/gameView/draftController.ts
src/gameView/selection.ts
src/gameView/applyValleyPresentation.ts
src/mocup/blockout/campGhost.ts
src/mocup/blockout/draftHelper.ts
src/mocup/scene/valleyWorldBuilder.ts
src/mocup/scene/colonySceneAdapter.ts
src/mocup/ValleyProject.ts
src/hud/icons.ts
src/hud/gameHud.ts
src/main.ts
index.html
tests/game/construction.test.ts
tests/gameView/buildPlacement.test.ts
tests/gameView/draftController.test.ts
tests/mocup/draftHelper.test.ts
tests/hud/gameHud.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `cancelConstruction` removes the targeted `'site'` structure, refunds reserved `wood` and `stone` within storage capacity, leaves `'standing'` structures untouched, and `startConstruction` assigns collision-free IDs after a cancellation ;
- `toggleBuildDraft`, `pinBuildDraft`, `yawTowards`, and `pickDraftZone` transition cleanly between moving draft, pinned draft, 3D ring rotation, footprint drag, and cancellation ;
- `draftController` captures pointer drags on `'rotate'` and `'move'` zones without propagating to camera orbit, leaves outside drags free for camera orbit, and preserves `R`, `Enter`, and `Escape` fallbacks ;
- `spawnDraftHelper` updates pose, radius scale, validity tint, and hidden state without ECS generation churn when idle, while `spawnCampGhosts` keeps active `'site'` ghosts visible when previewing a `'draft'` of the same building kind ;
- `mountGameHud` renders active/cancel controls in `#hud-build`, map-anchored `Valider` / `Annuler` buttons for a pinned draft, and `Annuler le chantier` (`cancelSite`) when inspecting an active construction site.

Hors TDD : ressenti caméra et ergonomie visuelle du glissé 3D vérifiés en direct sous `pnpm dev` en `OCH-5`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **OCH-0** | Consigne plan, sprint, index, roadmap, idées, journal | — | ✅ |
| **OCH-1** | TDD simulation : `cancelConstruction`, commande `cancelSite` et identifiants sans collision | OCH-0 | ✅ |
| **OCH-2** | TDD placement et `draftController` : brouillon épinglé, rotation continue, capture pointeur et fallbacks clavier | OCH-0 | ✅ |
| **OCH-3** | TDD rendu w3dts : `draftHelper.ts` (anneau + flèche d’entrée + poignée 3D) et séparation des fantômes `draft` / `site` | OCH-2 | ✅ |
| **OCH-4** | TDD HUD et câblage : pastille carte `Valider` / `Annuler`, annulation dans `#hud-build` et `Annuler le chantier` dans `#hud-inspect` | OCH-1, OCH-2, OCH-3 | ✅ |
| **OCH-5** | Non-régression (`check`, Vitest, `build`), essai live sous `pnpm dev` et bilan documentaire | OCH-4 | ✅ |

## Détail

### OCH-0 — Consigne

- [x] Plan d’interaction et d’architecture : [orientation-chantier.md](orientation-chantier.md)
- [x] Ce sprint : `sprint-orientation-chantier.md`, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Mise à jour de [README.md](README.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md)

### OCH-1 — Simulation : `cancelConstruction` et `cancelSite`

- [x] Étendre `tests/game/construction.test.ts` (annulation d’une hutte et d’un entrepôt en chantier, remboursement bois + pierre, préservation des bâtiments `standing`, absence de collision d’ID après annulation puis nouvelle pose).
- [x] Implémenter `cancelConstruction` et `nextStructureId` dans `src/game/systems/buildings.ts` (réexporté dans `src/game/construction.ts`).
- [x] Ajouter `{ type: 'cancelSite'; siteId?: string }` dans `src/game/kernel/system.ts` et `src/game/kernel/runner.ts`.

### OCH-2 — Brouillon épinglé et contrôleur d’interaction

- [x] Écrire `tests/gameView/buildPlacement.test.ts` et `tests/gameView/draftController.test.ts`.
- [x] Étendre `src/gameView/buildPlacement.ts` (`pinned`, `toggleBuildDraft`, `pinBuildDraft`, `yawTowards`, `draftHelperRadius`, `draftAnchorHeight`, `pickDraftZone`).
- [x] Créer `src/gameView/draftController.ts` pour gérer le cycle `moving -> pinned`, le glissé sur l’anneau 3D (`'rotate'`) et l’emprise (`'move'`) en verrouillant `OrbitalCameraController.leftMouseMode = null` (`setValleyCameraOrbitLocked`) et en interceptant `pointerdown` / `mousedown` / `touchstart`, le repositionnement au clic hors helper sans bloquer l’orbite caméra au glissé, et les fallbacks `R` / `Entrée` / `Échap`.

### OCH-3 — Helper 3D w3dts et isolation des fantômes

- [x] Écrire `tests/mocup/draftHelper.test.ts` (maillage anneau + flèche + poignée orientés vers `+Y`, élévation au-dessus du périmètre en pente, orientation `yaw`, teinte valide/invalide, visibilité sans churn ECS, isolation `site` vs `draft` pour un même `kind`) et `tests/materials.test.ts` (partage du store matériaux via `globalThis` sous HMR Vite 5).
- [x] Séparer les fantômes de `draft` et de `site` dans `src/mocup/blockout/campGhost.ts`.
- [x] Créer `src/mocup/blockout/draftHelper.ts` et le brancher dans `valleyWorldBuilder.ts`, `colonySceneAdapter.ts`, `applyValleyPresentation.ts` et `ValleyProject.ts` (avec `projectDraftAnchor` au-dessus du toit et `raycastDraftPlane` sans parallaxe de pente).

### OCH-4 — HUD : pastille carte, `#hud-build` et `#hud-inspect`

- [x] Étendre `tests/hud/gameHud.test.ts` et `tests/gameView/selection.test.ts` (`siteId`, `stoneReserved`, `Annuler le chantier`, état actif + `Annuler` dans `#hud-build`, pastille `#hud-draft-actions` positionnée au-dessus du toit avec `Valider` / `Annuler`).
- [x] Ajouter l’icône `check` dans `src/hud/icons.ts` et `#hud-draft-actions` dans `index.html`, extraire `src/hud/draftHud.ts` et `src/hud/inspectHud.ts` pour garder `src/hud/gameHud.ts` sous 430 lignes.
- [x] Mettre à jour `src/gameView/selection.ts`, `src/hud/gameHud.ts` et le câblage de `src/main.ts`.

### OCH-5 — Validation et essai live

- [x] Lancer `pnpm check`, la suite Vitest complète (91 fichiers, 401 tests) et `pnpm build`.
- [x] Tester dans `pnpm dev` : sélection d’un bâtiment et annulation depuis `#hud-build`, pose au sol au centimètre près (bissection du rayon terrain dans `valleyPick.ts`), rotation fluide via le helper 3D sans aucune rotation parasite de la caméra (`leftMouseMode = null` + capture `mousedown`/`pointerdown`), orbite caméra hors helper, validation, annulation sur carte, sélection et annulation d’un chantier actif avec remboursement, et fallbacks `R` / `Entrée` / `Échap`.
- [x] Mettre à jour ce sprint, [orientation-chantier.md](orientation-chantier.md), [../README.md](../README.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md).

## Hors sprint

- Modification des coûts ou des points de chantier dans `src/game/balance.ts`.
- Démolition d’un bâtiment déjà terminé (`state === 'standing'`).
- Grille magnétique ou chemins construits manuellement.

## Ordre d’exécution

1. `OCH-0`, consigne documentaire. Fait.
2. `OCH-1` et `OCH-2`, indépendants, chacun en TDD.
3. `OCH-3`, helper 3D w3dts et isolation des fantômes en TDD.
4. `OCH-4`, HUD et câblage complet en TDD.
5. `OCH-5`, non-régression, essai live sous `pnpm dev` et bilan.
