# Orientation sur la carte et annulation des chantiers

**Statut :** livré  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-orientation-chantier.md](sprint-orientation-chantier.md)  
**Placement et gisements :** [placement-gisements.md](placement-gisements.md)  
**Sélection :** [selection.md](selection.md)  
**Dossier :** [README.md](README.md)

Le sprint `PLG` a rendu les huttes, le séchoir et l’entrepôt posables librement au sol, mais l’interaction repose encore sur un premier clic qui dépense immédiatement les ressources et sur des raccourcis clavier invisibles (`R` pour tourner par pas de `45°`, `Échap` ou clic droit pour quitter). De plus, une fois un chantier ouvert, le joueur ne peut plus l’annuler ni récupérer les matériaux réservés. Cette passe pose un helper 3D directement sur la carte avec validation et annulation explicites à la souris, ainsi que l’annulation d’une construction sélectionnée (avant pose comme sur un chantier actif), en gardant le clavier uniquement comme fallback.

## Constat dans le code actuel

1. **Pose immédiate sans étape d’orientation à la souris.** Dans `src/main.ts` (`bindValleySelection`), le premier clic valide au sol pendant un `draft` envoie aussitôt `{ type: 'build', kind, x, z, yaw }`. Le joueur ne peut ni poser le bâtiment puis tourner sa façade à la souris, ni confirmer visuellement l’emplacement avant de payer.
2. **Rotation cachée derrière `R`.** `src/gameView/buildPlacement.ts` ne propose que `rotateBuildYaw` (`+π / 4` via la touche `R`), sans repère 3D de porte/façade au sol ni poignée interactive dans la scène.
3. **Aucune annulation visible à l’écran.** Dans `#hud-build` (`src/hud/gameHud.ts`), cliquer un bâtiment n’affiche ni état actif (`aria-pressed`), ni bouton `Annuler`. Et dans `#hud-inspect` (`src/gameView/selection.ts`, `src/hud/gameHud.ts`), sélectionner un chantier actif (`kind: 'site'`) affiche l’avancement et le bois réservé sans aucune action d’annulation.
4. **Pas de commande `cancelSite` et risque de collision d’identifiants.** `src/game/systems/buildings.ts` ne fournit pas d’annulation de chantier avec remboursement des ressources réservées (`wood`, `stone`), et calcule l’identifiant `${kind}:${serial}` via `.filter(...).length` — ce qui entrerait en collision avec une structure existante si un chantier intermédiaire était annulé après l’ouverture d’un suivant.
5. **Fantômes partagés entre `site` et `draft`.** Dans `src/mocup/blockout/campGhost.ts`, `HutGhost`, `DryerGhost` et `WarehouseGhost` servent à la fois à `setSite` et à `setDraft` : prévisualiser une nouvelle hutte pendant qu’une hutte est déjà en chantier détournerait le fantôme du chantier en cours.

## Décisions

- **Tout est faisable à la souris sur la carte et dans le HUD ; le clavier reste un fallback.** `R` (`+45°`), `Entrée` (valider) et `Échap` (annuler le brouillon ou refermer la sélection) restent actifs, mais chaque action dispose d’un contrôle visible.
- **Pose en deux temps : placer puis orienter / valider.** Sélectionner un bâtiment dans `#hud-build` ouvre un brouillon mobile (`pinned: false`) qui suit le curseur au sol. Un clic au sol épingle le brouillon (`pinned: true`) à `(x, z)` sans débiter les stocks, affiche le helper 3D complet et ouvre la pastille `Valider` / `Annuler` ancrée au bâtiment.
- **Helper 3D 100 % w3dts aligné sur l’entrée réelle.** L’anneau d’emprise, la flèche directionnelle et la poignée avant sont des maillages procéduraux w3dts (`Mesh`, `Material`, `SceneNode`), orientés sur `(sin(yaw), cos(yaw))` comme `entrancePoint` (`src/game/systems/placement.ts`) et les portes des GLB `r8`.
- **Orbite caméra préservée et verrouillée pendant le glissé du chantier.** En mode épinglé, glisser la poignée/l’anneau fait tourner `draft.yaw` en continu dans le plan exact du helper (`raycastHorizontalPlane`) et glisser le corps du fantôme déplace `(x, z)` en verrouillant `OrbitalCameraController.leftMouseMode = null` (`setValleyCameraOrbitLocked`) et en interceptant `pointerdown` / `mousedown` / `touchstart`, tandis qu’un glissé en dehors du helper laisse `OrbitalCameraController` tourner la caméra normalement autour du chantier.
- **Annulation avant et après lancement du chantier.** Tant qu’une construction est sélectionnée pour la pose (`draft`), un bouton `Annuler` est disponible dans `#hud-build` et sur la pastille carte (`Échap` / clic droit en fallback). Quand un chantier déjà posé (`state === 'site'`) est sélectionné dans la vallée, `#hud-inspect` propose `Annuler le chantier` (`{ type: 'cancelSite' }`), qui retire le chantier et rembourse les matériaux réservés dans la limite des capacités de stockage (`Échap` refermant la sélection en fallback).
- **Isolation moteur préservée.** `src/game/` reste pur, déterministe et sans import `@naanouff/w3dts-*`.

## Vue d’ensemble

```mermaid
flowchart TD
  SelectBuild["Clic batiment dans #hud-build"] --> MovingDraft["Draft mobile: fantome + fleche 3D suivent le sol"]
  MovingDraft -->|"Clic sol"| PinnedDraft["Draft epingle: Helper 3D + Valider / Annuler sur carte"]
  MovingDraft -->|"Bouton Annuler / re-clic / clic droit / Echap"| CancelDraft["Fin du draft (aucun cout)"]
  PinnedDraft -->|"Glisser anneau ou poignee 3D (ou R)"| RotateYaw["Rotation continue de draft.yaw"]
  RotateYaw --> PinnedDraft
  PinnedDraft -->|"Glisser fantome ou clic autre point sol"| MoveDraft["Repositionnement (x, z) en gardant yaw"]
  MoveDraft --> PinnedDraft
  PinnedDraft -->|"Bouton Valider (ou Entree) si valide"| CommitSite["Commande build(kind, x, z, yaw)"]
  PinnedDraft -->|"Bouton Annuler / clic droit / Echap"| CancelDraft
  CommitSite --> SelectSite["Selection d'un chantier actif (site)"]
  SelectSite -->|"Bouton Annuler le chantier"| CancelSiteCmd["Commande cancelSite -> remboursement bois et pierre"]
```

## 1. Simulation pure : annulation de chantier et identifiants monotones

Dans `src/game/systems/buildings.ts` (réexporté par `src/game/construction.ts`) :

- `cancelConstruction(colony: Colony, siteId?: string): Colony` recherche la structure `state === 'site'` ciblée (`siteId` si fourni, sinon le premier chantier actif). Si elle existe :
  - retire cette instance de `colony.structures` ;
  - rembourse chaque ressource de `def.constructible.cost` (`wood`, `stone`) via `addStock` (borné par la capacité courante) ;
  - resynchronise les affectations si plus aucun chantier n’est ouvert ou laisse les bâtisseurs basculer sur un éventuel autre chantier ouvert.
- `nextStructureId(structures, kind)` calcule le plus grand index numérique déjà attribué parmi `${kind}:<n>` et renvoie `${kind}:${max + 1}`, évitant toute collision d’identifiant après l’annulation d’un chantier.
- Dans `src/game/kernel/system.ts` et `src/game/kernel/runner.ts`, `GameCommand` accepte `{ type: 'cancelSite'; siteId?: string }` et délègue à `cancelConstruction`.

## 2. Brouillon épinglé et contrôleur d’interaction (`src/gameView/`)

Dans `src/gameView/buildPlacement.ts` :

- `BuildDraft` porte `{ kind: string; x: number; z: number; yaw: number; pinned: boolean }`.
- `toggleBuildDraft(current, kind)` ouvre un brouillon non épinglé (`pinned: false`) ou l’annule (`null`) si le joueur reclique sur le bâtiment déjà actif.
- `pinBuildDraft(draft, point)` fige `(x, z)` et passe `pinned` à `true`.
- `yawTowards(origin, target)` retourne `Math.atan2(target.x - origin.x, target.z - origin.z)`, alignant l’entrée du bâtiment vers le pointeur au sol.
- `draftHelperRadius(kind)` lit `footprintRadius` de l’archétype (`structureDef(kind)`) et place l’anneau d’orientation à `footprintRadius + 0.65 m`.
- `pickDraftZone(draft, ground)` classe un point au sol en :
  - `'rotate'` sur la couronne de l’anneau et la poignée avant ;
  - `'move'` à l’intérieur de l’emprise du bâtiment ;
  - `'outside'` au-delà du helper.

Un contrôleur dédié `src/gameView/draftController.ts` isole la logique pointeur/clavier hors de `src/main.ts` :

- Tant que `draft.pinned` est `false`, `pointermove` déplace `(x, z)` au sol et un clic gauche épingle le brouillon (`pinBuildDraft`).
- Quand `draft.pinned` est `true` :
  - `pointerdown` en phase capture intercepte `'rotate'` ou `'move'` (`event.stopPropagation()` + `setPointerCapture`) pour orienter en continu (`yawTowards`) ou glisser `(x, z)` sans faire orbiter `OrbitalCameraController` ;
  - un clic court (`isClickGesture`) sur `'outside'` déplace le brouillon épinglé vers ce nouveau point en conservant `draft.yaw`, tandis qu’un glissé sur `'outside'` laisse orbiter la caméra.
- Fallbacks clavier : `R` (`rotateBuildYaw`), `Entrée` (`build` si `pinned && valid`), `Échap` (annule `draft` en priorité, sinon désélectionne la cible courante).

## 3. Helper 3D w3dts et isolation des fantômes (`src/mocup/`)

- **Isolation des fantômes (`src/mocup/blockout/campGhost.ts`)** : trois fantômes dédiés au brouillon (`HutDraftGhost`, `DryerDraftGhost`, `WarehouseDraftGhost`) sont séparés des trois fantômes de chantier (`HutGhost`, `DryerGhost`, `WarehouseGhost`), en réutilisant les buffers GLB déjà mis en cache par `fetchModelBuffer`. Ouvrir un `draft` de hutte pendant qu’une hutte se construit ne masque ni ne déplace plus le chantier actif.
- **Helper 3D (`src/mocup/blockout/draftHelper.ts`)** :
  - construit en pur w3dts (`Mesh`, `Material`, `SceneNode`, `castShadow = false`) un anneau plat au rayon unitaire, une flèche frontale `+Z` marquant le seuil d’entrée et un disque-poignée sur l’avant de l’anneau ;
  - positionné à `(draft.x, sampleValleyHeight + 0.12, draft.z)`, tourné de `draft.yaw` et mis à l’échelle selon `draftHelperRadius(draft.kind)` ;
  - teinté en ocre doré / vert doux quand `draft.valid` vaut `true`, et en terre cuite rouge quand `draft.valid` vaut `false` ;
  - masqué (`visible = false`, `HiddenComponent` stable) dès que `draft` vaut `null`, sans churn ECS sur les images stables.
- **Projection écran (`src/mocup/ValleyProject.ts`)** : `projectDraftAnchor(canvas)` projette le bord avant/bas du helper via `cameraViewProjection` + `projectWorldToScreen` (`src/mocup/scene/valleyPick.ts`) pour ancrer la pastille d’actions 2D.

## 4. HUD : pastille sur carte, `#hud-build` et `#hud-inspect`

- **Icônes (`src/hud/icons.ts`)** : ajout de `Check` (`check`) aux côtés de `X` (`x`) et `RotateCcw` (`rotate-ccw`).
- **Pastille d’actions sur la carte (`index.html`, `src/hud/gameHud.ts`)** :
  - `#hud-draft-actions` s’affiche uniquement quand `draft?.pinned === true` aux coordonnées retournées par `projectDraftAnchor` (bornées dans l’écran) ;
  - bouton `Valider` (`check`, désactivé si `!draft.valid` ou `!canStartConstruction`) qui déclenche `{ type: 'build', kind, x, z, yaw }` et referme le `draft` ;
  - bouton `Annuler` (`x`) qui referme le `draft`.
- **Menu de construction (`#hud-build`)** :
  - le bouton du bâtiment en cours de pose reçoit `aria-pressed="true"` (un second clic l’annule) ;
  - un bouton `Annuler` explicite apparaît dans `#hud-build` tant qu’un `draft` est ouvert.
- **Fiche d’inspection d’un chantier (`src/gameView/selection.ts`, `src/hud/gameHud.ts`)** :
  - `InspectView` de `kind: 'site'` expose `siteId`, `woodReserved` et `stoneReserved` ;
  - `paintInspect` affiche la pierre réservée lorsqu’elle est non nulle (entrepôt) et ajoute le bouton `Annuler le chantier` (`x`), qui envoie `{ type: 'cancelSite', siteId }` et vide la sélection.
