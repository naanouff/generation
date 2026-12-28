# Sprint — Icônes d’activité au-dessus des habitants (`ICA`)

**Statut :** livré  
**Date :** 2026-12-28  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [icones-activite.md](icones-activite.md).  
Sélection : [selection.md](selection.md).  
Modèle de données : [modele-donnees.md](modele-donnees.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [icones-activite.md](icones-activite.md) > ce sprint > le code.

## Objectif

Remplacer le prisme de couleur au-dessus des travailleurs par l’icône Lucide du poste, et ouvrir une mini-fiche au survol ou à la sélection : nom et action en cours. La saison jouable ne régresse pas. Le portage de ressources reste hors sprint.

Critère de sortie :

- plus de prisme 3D au-dessus des habitants ;
- un travailleur visible porte l’icône de son poste, teintée de la couleur déjà lue au sol, au zoom camp et à la vue de gestion ;
- inactif, sommeil, mort, habitant caché dans sa hutte : pas d’icône ;
- le survol ou la sélection d’un habitant visible montre une seule mini-fiche : nom et action en cours ;
- un inactif ou un habitant visible la nuit près du feu ouvre la mini-fiche sans icône permanente ;
- les pastilles laissent passer le pointeur ; le clic reste celui de `SEL` ;
- l’ancre suit la tête, plus basse pour un enfant ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*`, aucun fichier ne dépasse ~500 lignes, et `pnpm check`, Vitest, `pnpm build` et une session `pnpm dev` valident le flux.

## Socle

Pas de nouvelle dépendance npm. Les pastilles sont du DOM ancré. Tout affichage 3D de la vallée reste sur `@naanouff/w3dts-*`. La simulation dans `src/game/` reste inchangée. Aucun chiffre de `balance.ts` ne bouge.

Fichiers :

```text
src/gameView/activityMarks.ts
src/gameView/agentMarks.ts
src/gameView/jobLabels.ts
src/mocup/scene/agentMarkAnchor.ts
src/mocup/scene/valleyPick.ts
src/mocup/scene/valleyWorldBuilder.ts
src/mocup/scene/colonySceneAdapter.ts
src/mocup/ValleyProject.ts
src/hud/icons.ts
src/hud/gameHud.ts
src/hud/inspectHud.ts
src/hud/agentMarksHud.ts
src/main.ts
index.html
tests/gameView/activityMarks.test.ts
tests/gameView/agentMarks.test.ts
tests/gameView/valleyPick.test.ts
tests/hud/agentMarksHud.test.ts
```

`src/mocup/blockout/activityMarks.ts` a disparu en `ICA-3`.

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `activityMark` gives each job a distinct Lucide icon and colour, and returns `null` for `idle`, `sleep`, and `hidden` ;
- `selectAgentMarks` shows a chip for a visible worker, hides chips for a hidden, dead, or hut-sheltered person, and opens a name-and-action card on hover or selection, including for a visible idle person without a permanent chip ;
- action copy reads gathering, wood, or stone toward a node ; building toward a site ; hunting or drying at the post ; idle at camp ; visible night sleep by the fire ;
- the screen anchor hides a chip behind the camera or outside the canvas, and places a child lower than an adult ;
- agent mark HUD chips use `pointer-events: none`, keep a single mini-card, and prefer a selected inhabitant over a different hovered one.

Hors TDD : lecture des icônes au zoom camp et à la vue de gestion, chevauchement éventuel des pastilles, vérifiés en direct sous `pnpm dev` en `ICA-4`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **ICA-0** | Consigne plan, sprint, index, roadmap, idées, journal | — | ✅ |
| **ICA-1** | TDD vue : icône et couleur de poste, liste des pastilles, texte d’action | ICA-0 | ✅ |
| **ICA-2** | TDD HUD et ancre : pastilles DOM, mini-fiche, `mountain`, projection de la tête | ICA-1 | ✅ |
| **ICA-3** | Retirer les prismes 3D et brancher la peinture chaque image | ICA-2 | ✅ |
| **ICA-4** | Non-régression (`check`, Vitest, `build`), essai live sous `pnpm dev` et bilan documentaire | ICA-3 | ✅ |

## Détail

### ICA-0 — Consigne

- [x] Plan de lisibilité et d’architecture : [icones-activite.md](icones-activite.md)
- [x] Ce sprint : `sprint-icones-activite.md`, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Mise à jour de [README.md](README.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md)

### ICA-1 — Vue : icône, pastilles, action

- [x] Réécrire d’abord `tests/gameView/activityMarks.test.ts` : chaque job a une icône Lucide et une couleur distincte ; `idle` / `sleep` / `hidden` n’ont pas d’icône. Les marques au sol gardent la couleur.
- [x] Écrire `tests/gameView/agentMarks.test.ts` (pastille d’un travailleur visible ; rien si caché, mort, ou nuit en hutte ; mini-fiche au survol d’un inactif ; une seule fiche, sélection prioritaire ; textes d’action gisement / chantier / poste / camp / nuit).
- [x] Étendre `src/gameView/activityMarks.ts` (`icon` en plus de `color`).
- [x] Créer `src/gameView/agentMarks.ts`. Extraire icônes et libellés de poste si `gameHud.ts` et `inspectHud.ts` doivent les partager.

### ICA-2 — HUD, ancre, icône pierre

- [x] Écrire `tests/hud/agentMarksHud.test.ts` (`pointer-events: none`, pastille icône, mini-fiche nom + action, une seule fiche).
- [x] Étendre `tests/gameView/valleyPick.test.ts` ou un test d’ancre dédié : hors champ ou derrière la caméra → masqué ; enfant plus bas qu’un adulte.
- [x] Ajouter `mountain` dans `src/hud/icons.ts`.
- [x] Poser `#hud-agent-marks` dans `index.html` et créer `src/hud/agentMarksHud.ts`.
- [x] Projeter la tête depuis le transform (échelle d’âge) via `projectWorldToScreen`.

### ICA-3 — Retrait des prismes et câblage

- [x] Retirer `spawnActivityMarks` / `syncActivityMarks` de `valleyWorldBuilder.ts`, `colonySceneAdapter.ts` et `ValleyProject.ts`.
- [x] Supprimer `src/mocup/blockout/activityMarks.ts`.
- [x] Dans `src/main.ts`, après `followColony`, projeter les ancres et peindre `#hud-agent-marks`, comme l’ancre du brouillon.
- [x] Brancher survol et sélection déjà tenus par `SEL`. `gameHud.ts` et `ValleyProject.ts` n’accueillent pas la peinture.

### ICA-4 — Validation et essai live

- [x] Lancer `pnpm check`, la suite Vitest complète et `pnpm build`.
- [x] Tester dans `pnpm dev` : plus de prisme ; icônes des six postes au zoom camp et à la vue de gestion ; enfant plus bas ; survol et sélection ; inactif ; nuit en hutte et près du feu ; clic qui sélectionne encore l’habitant ; icône pierre du HUD.
- [x] Mettre à jour ce sprint, [icones-activite.md](icones-activite.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md). La vallée montre alors l’icône à la place du repère de couleur.

Essai live du 2026-12-28 : plus de prisme ; pastilles `leaf`, `crosshair`, `axe`, `mountain`, `wind`, `hammer` au zoom camp et à la vue de gestion ; mini-fiche Nia `Pierre · vers le gisement` à la sélection, Sami enfant `Camp · au camp` au survol sans pastille permanente ; clic qui ouvre encore `#hud-inspect` ; nuit 19:31 sans pastille, habitants logés dans les huttes ; icône pierre du HUD peinte. La mini-fiche `Nuit · près du feu` reste couverte par le test de copie d’action : en session, les six habitants étaient logés. Chevauchement de pastilles au camp serré, hors règle.

## Hors sprint

- Portage, capacité individuelle, stocks en main.
- Jauges de besoins sur la mini-fiche.
- Icônes sur les bâtiments, les postes ou les gisements.
- Assets d’icônes d’étape 5.
- Sprints `OCH` et `TCH` : cette passe ne touche ni la pose de chantier ni l’usure du sol.

## Ordre d’exécution

1. `ICA-0`, consigne documentaire. Fait.
2. `ICA-1`, vue pure en TDD. Fait.
3. `ICA-2`, HUD, ancre et icône pierre en TDD. Fait.
4. `ICA-3`, retrait des prismes et câblage. Fait.
5. `ICA-4`, non-régression, essai live sous `pnpm dev` et bilan. Fait.
