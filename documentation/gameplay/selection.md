# Sélection dans la vallée

**Statut :** livré (`SEL-0` à `SEL-4`)  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-selection.md](sprint-selection.md)  
**Architecture :** [architecture-systemes.md](architecture-systemes.md)  
**Dossier :** [README.md](README.md)

La saison se joue, et `MGP-6` dit que la boucle reste trop contemplative. La vallée est cliquable : un habitant, un bâtiment, un poste ou un gisement se sélectionne, montre sa fiche, et propose l’action déjà connue du camp.

## Décisions

- Une seule cible à la fois.
- Cibles : habitants, bâtiments, postes de travail, gisements.
- La fiche s’ouvre, et l’action du camp se fait depuis cette fiche.
- L’affectation reste par nombre de personnes par poste. Sélectionner Awa ne l’envoie pas nommément à un poste.
- Les tas de bois et de nourriture restent lisibles dans la barre du haut. Leur sélection attend une passe suivante.
- La sélection est un état d’interface. Elle n’entre pas dans `Colony`.
- Le picking 3D reste dans w3dts. `src/game/` continue d’ignorer le moteur.
- Les postes n’ont pas encore de corps visible. Cette passe pose une marque au sol, cliquable, au point de chaque poste.
- La cible sélectionnée porte un contour doré autour de sa silhouette. Le survol teinte l’objet et pose un contour clair. Un objet déjà sélectionné garde le contour de sélection.
- Un feu allumé et sélectionné peint sa portée de chaleur sur le sol et l’herbe, en dégradé du jaune au violet. Un trait marque chaque quart de la portée, un bord net marque sa fin. Un feu éteint ne peint rien.
- Le contour mesure un pixel d’écran. Sa largeur reste la même au zoom camp et à la vue de gestion.
- Une hutte se sélectionne sur tout son corps visible, toit compris. Un habitant devant la hutte reste prioritaire s’il est plus proche du clic.

## Cibles

| Id | Famille | Quand elle existe | Fiche | Action |
| -- | ------- | ----------------- | ----- | ------ |
| `agent:<id>` | Habitant | vivant et visible | nom, âge, faim, froid, santé, température ressentie, poste, activité | s’il a un poste, ouvrir ce poste |
| `hut:0` `hut:1` … | Bâtiment | hutte debout | places, occupants, chaleur de hutte | aucune |
| `dryer` `dryer:0` … | Bâtiment | chaque séchoir debout, par son id | poste débloqué | aucune |
| `warehouse:0` … | Bâtiment | chaque entrepôt debout, par son id | capacité, coût | aucune |
| id du chantier (`hut:2`, `dryer:0`…) | Bâtiment | chaque chantier ouvert, par son id | type, avancement, bois déjà réservé | aucune ; la fiche lit l’avancement |
| `fire` | Bâtiment | toujours | bois du jour, rayon de chaleur | aucune |
| `post:<job>` | Poste | poste débloqué, ou encore fermé pour le séchoir | personnes affectées, gain estimé, bloqué ou fermé | `+` / `−` comme dans le HUD |
| `node:<kind>:<index>` | Gisement | gisement encore sélectionnable | restant / max, contrat de repousse | **Cibler en priorité** |

Un habitant logé, caché dans sa hutte la nuit, se sélectionne par la hutte. Un mort n’est plus une cible. Un poste encore fermé se lit et refuse l’affectation. Un poste bloqué par le coup de froid se lit et refuse l’ajout.

Un clic sur le sol vide désélectionne. Un glisser de caméra ne sélectionne pas. Le seuil clic / orbite se juge en pixels de déplacement du pointeur. Le picking d’une hutte ou d’un gisement suit le volume projeté, pas un petit rayon autour de son centre.

## Commandes

La fiche réutilise les commandes déjà là : `assign`, `build`. Aucune règle nouvelle dans `balance.ts`. Le HUD bas et le menu chantier restent utilisables.

La projection `selectInspectView(colony, target)` vit dans `src/gameView/`. Elle lit `selectHudView` et les définitions de bâtiments. Le DOM n’estime ni rendement, ni coût, ni chaleur.

## Architecture

- `src/gameView/selection.ts` — ids de cible, existence d’une cible, fiche pure.
- `src/gameView/selectionOutline.ts` — silhouette à contourner, survol distinct de la sélection.
- `src/hud/gameHud.ts` — panneau de fiche, actions, sélection courante hors `Colony`.
- `src/gameView/heatZone.ts` — portée de chaleur du feu sélectionné, lue dans la définition du bâtiment.
- `src/mocup/scene/valleyPick.ts` — rayon canvas, seuil clic / orbite, entité ou marque → cible.
- `src/mocup/scene/selectionMark.ts` — marques de poste.
- `src/mocup/scene/selectionOutline.ts` — proxies de silhouette pour le masque de contour.
- `src/main.ts` — clic → cible → fiche ; survol → highlight.

`ValleyProject` reste l’orchestrateur. Il expose le pick, le survol et le contour, sans règle de jeu.

## Hors passe

- Sélection des tas de stock.
- Sélection multiple, rectangle, ordres individuels.
- Nouveaux bâtiments, nouveaux postes, santé détaillée.
