# Sprint — Sélection dans la vallée (`SEL`)

**Statut :** livré (`SEL-0` à `SEL-4`)  
**Date :** 2026-12-27  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [selection.md](selection.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).  
Architecture : [architecture-systemes.md](architecture-systemes.md).  
Sprint maquette gameplay : [sprint-maquette-gameplay.md](sprint-maquette-gameplay.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [selection.md](selection.md) > ce sprint > le code.

## Objectif

Rendre le camp cliquable : sélectionner un habitant, un bâtiment ou un poste, lire sa fiche, et lancer l’action déjà connue. La saison jouable ne régresse pas. L’affectation reste par nombre.

Critère de sortie :

- un clic dans la vallée sélectionne une cible visible, ou désélectionne le sol ;
- la fiche montre l’état projeté, sans calcul métier dans le DOM ;
- un emplacement constructible lance le chantier ; un poste accepte `+` / `−` ;
- un habitant caché la nuit se sélectionne par sa hutte ;
- chaque poste a une marque au sol cliquable ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*` ;
- les tests existants restent verts ;
- une saison se joue dans `pnpm dev` comme avant, avec la sélection en plus.

## Socle

Pas de nouvelle dépendance npm. Tout rendu 3D reste sur `@naanouff/w3dts-*`. La sélection n’entre pas dans `Colony`. Aucun chiffre de `balance.ts` ne bouge.

Fichiers prévus :

```text
src/gameView/selection.ts
src/hud/gameHud.ts
src/mocup/scene/valleyPick.ts
src/mocup/scene/selectionMark.ts
src/mocup/ValleyProject.ts
src/main.ts
index.html
tests/gameView/selection.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `selectTarget` maps a living visible inhabitant, a standing hut, a job post, and an empty build plot, and ignores a dead inhabitant ;
- a housed inhabitant hidden at night is not a pick target, and the hut remains selectable ;
- `selectInspectView` projects agent gauges, building places or site progress, and post assignment without a DOM ;
- inspect actions reuse `assign` and `build`, and a locked or blocked drying post cannot increment.

Hors TDD : rayon GPU, marques de poste, surbrillance, essai live dans `pnpm dev`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **SEL-0** | Consigne plan, sprint, spec, index, journal, idées | — | ✅ |
| **SEL-1** | Cibles et fiche pure `src/gameView/selection.ts`, en TDD | SEL-0 | ✅ |
| **SEL-2** | Panneau HUD de fiche et actions `assign` / `build` | SEL-1 | ✅ |
| **SEL-3** | Picking w3dts, marques de poste, clic / orbite, surbrillance | SEL-1 | ✅ |
| **SEL-4** | Non-régression, session navigateur, bilan | SEL-2, SEL-3 | ✅ |

## Détail

### SEL-0 — Consigne

- [x] Plan : [selection.md](selection.md)
- [x] Ce sprint, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Spec d’étape 2, index, journal, idées

### SEL-1 — Cibles et fiche

- [x] Écrire `tests/gameView/selection.test.ts`.
- [x] Implémenter `SelectionTarget`, `selectableTargets(colony, view)` et `selectInspectView(colony, target)`.
- [x] Couvrir habitant visible, mort ignoré, hutte de nuit, emplacement vide, chantier, feu, poste ouvert, poste fermé, poste bloqué.

### SEL-2 — Panneau de fiche

- [x] Ajouter `#hud-inspect` dans `index.html`, même peau Tailwind / Lucide.
- [x] Afficher la fiche et brancher `assign` / `build` / ouvrir le poste.
- [x] Garder le HUD des postes et le menu chantier.
- [x] `gameHud.ts` lit la fiche projetée. Il ne recalcule ni gain, ni coût, ni chaleur.

### SEL-3 — Picking et marques

- [x] Poser une marque au sol à chaque `jobPostPoint`, visible et cliquable.
- [x] `valleyPick.ts` : rayon depuis le canvas, seuil clic / orbite, entité ou marque → cible.
- [x] `selectionMark.ts` : marques de poste. Le contour de silhouette vit dans `selectionOutline.ts`.
- [x] Le contour de sélection et le contour de survol mesurent un pixel d’écran, indépendamment du zoom.
- [x] Relier `ValleyProject` et `main.ts` : clic → sélection → fiche. Clic sol → désélection.
- [x] Une hutte se sélectionne sur tout son corps visible, y compris le toit.
- [x] Un habitant caché la nuit n’est pas pickable ; sa hutte l’est.

### SEL-4 — Non-régression

- [x] `pnpm test` et `pnpm build`.
- [x] Session `pnpm dev` : habitant, hutte, feu, poste, emplacement, chantier, nuit en hutte, désélection, orbite sans sélection.
- [x] Vérifier que le HUD bas et le menu chantier marchent encore.
- [x] Journal et état du sprint.

## Hors sprint

- Tas de bois et de nourriture.
- Affectation nominative.
- Placement libre, sauvegarde, étape 3.
- Nouveaux chiffres d’équilibrage.

## Ordre d’exécution

1. `SEL-0`, consigne. Fait.
2. `SEL-1`, cibles et fiche en TDD. Fait.
3. `SEL-2` et `SEL-3`, HUD et picking. Fait.
4. `SEL-4`, validation. Fait.
