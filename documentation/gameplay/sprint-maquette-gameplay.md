# Sprint — Maquette gameplay (`MGP`)

**Statut :** `MGP-1` à `MGP-6` posés. Saison jouable. Envie de relancer. Rapport : [rapport-saison-3194493506.md](rapport-saison-3194493506.md)  
**Date :** 2026-12-26  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Spécification : [../etape-2.md](../etape-2.md).  
Dossier : [README.md](README.md).  
Vallée de l’étape 1 : [../mocup/README.md](../mocup/README.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > ce sprint > le code.

## Objectif

Faire jouer une partie dans la vallée w3dts : affecter les postes, produire, construire une hutte ou un séchoir, tenir le coup de froid, atteindre le printemps.

Graphismes provisoires acceptés. Pas de sauvegarde. Pas de placement libre.

Critère de sortie : une saison se joue, et la boucle donne envie d’en lancer une autre.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre. Pas de nouveau paquet 3D. Pas de React. Pas d’autre runtime 3D. Le HUD peut utiliser Tailwind et Lucide.

La simulation est en TypeScript pur. Aucun fichier de `src/game/` n’importe `@naanouff/w3dts-*`. L’adaptateur `src/gameView/` lit l’état et pilote la scène. Le HUD en DOM lit l’état et envoie des commandes.

`ValleyProject.ts` fait déjà plus de 600 lignes. On n’y ajoute que de petits points d’entrée : cible d’un habitant, niveau de stock, chantier. Pas de logique de jeu.

`navRuntime.ts` choisit aujourd’hui une destination au hasard. On ajoute une source d’intention : aller au poste, revenir au feu, ou flâner.

Fichiers prévus :

```text
src/game/balance.ts
src/game/clock.ts
src/game/rng.ts
src/game/colony.ts
src/game/needs.ts
src/game/production.ts
src/game/construction.ts
src/game/coldSnap.ts
src/game/step.ts
src/hud/gameHud.ts
src/gameView/colonyView.ts
src/main.ts
src/mocup/ValleyProject.ts
src/mocup/navRuntime.ts
tests/game/clock.test.ts
tests/game/needs.test.ts
tests/game/production.test.ts
tests/game/construction.test.ts
tests/game/coldSnap.test.ts
tests/game/colony.test.ts
tests/gameView/colonyView.test.ts
```

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- a game day lasts 60 seconds at speed 1, and pause stops the clock ;
- the calendar runs 5 late-summer days, 10 autumn days, 10 winter days, and spring starts on day 26 ;
- an adult eats 1 ration a day, a child 0.6, and hunger rises when the stock is empty ;
- hunger above 50 halves work yield, and health falls when hunger or cold stays high ;
- the fire burns 2 wood in summer, 3 in autumn, 6 in winter, and twice that during the cold snap ;
- fresh food loses 3 percent a day, dried food does not, and people eat fresh food first ;
- gathering yields 4 in summer, 3 in autumn, and 0 in winter, scaled by assigned workers and yield ;
- hunting yield is seeded, so the same seed gives the same hunt ;
- a dryer turns 4 fresh rations into 4 dried ones, and only after the dryer exists ;
- a hut costs 15 wood and 4 build points, a dryer 10 wood and 3 points, and the wood is reserved when the site opens ;
- the cold snap is announced one day ahead, lasts 3 days, and rationing cuts intake to 0.6 while hunger rises ;
- the colony fails below 2 survivors, and wins by reaching spring ;
- a birth happens at the spring report only with 2 living adults, 15 rations, and a free hut place ;
- `src/game` modules do not import `@naanouff/w3dts-*`.

Hors TDD : placement du HUD, lecture visuelle des stocks, rythme senti dans le navigateur. Ces lectures se font en jouant.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MGP-0** | Consigne spécification, sprint, index, branche | — | ✅ |
| **MGP-1** | Relecture de la spécification, chiffres figés dans `balance` | MGP-0 | ✅ chiffres de la spec, plus reprise de faim et de froid |
| **MGP-2** | Contrats testés : horloge, saisons, état de colonie, graine | MGP-1 | ✅ |
| **MGP-3** | Règles testées : besoins, production, construction, coup de froid, fin de partie | MGP-2 | ✅ |
| **MGP-4** | HUD DOM : stocks, postes, habitants, construction, événement, bilan, vitesses | MGP-3 | ✅ |
| **MGP-5** | Vallée : intention des habitants, stocks, chantiers, ciel et météo de saison | MGP-3 | ✅ |
| **MGP-6** | Relecture d’une partie jouée, notes et ajustements | MGP-4, MGP-5 | saison ok ; rejouabilité encore faible, gameplay trop contemplatif |

## Détail

### MGP-0 — Consigne

- [x] Spécification d’étape 2
- [x] Ce sprint et le dossier gameplay
- [x] Index, roadmap, journal, idées, branche `feature/etape-2-gameplay`
- [x] Relecture : l’auteur demande d’implémenter le sprint. Les chiffres de la spec sont figés.

### MGP-1 — Relecture

L’auteur relit [../etape-2.md](../etape-2.md). Les chiffres retenus entrent dans `src/game/balance.ts`. Aucun code de boucle avant cette relecture.

### MGP-2 — Contrats

- [x] Horloge, pause, vitesses, calendrier des 25 jours, printemps au jour 26.
- [x] État initial : six habitants nommés, 20 rations fraîches, 25 bois, 2 huttes, pas de séchoir.
- [x] RNG à graine. Même graine, même partie.
- [x] `step` avance la colonie sans toucher la scène.

### MGP-3 — Règles

- [x] Faim, froid, santé, mort, rendement réduit.
- [x] Consommation, péremption du frais, repas sur le frais d’abord.
- [x] Production par poste, selon la saison et le nombre affecté.
- [x] Chantiers : hutte et séchoir, bois réservé, points de bâtisseurs.
- [x] Coup de froid, choix rationner ou tenir.
- [x] Échec sous 2 survivants, victoire au printemps, naissance au bilan.

### MGP-4 — HUD

- [x] Barre du haut : saison, jour, heure, température extérieure, vitesse, stocks.
- [x] Postes avec plus et moins, effectif, gain du jour estimé.
- [x] Panneau des habitants.
- [x] Menu de construction.
- [x] Fenêtre du coup de froid, bilan, Rejouer.
- [x] Pause automatique à l’événement et à un décès.
- [x] Atelier de relecture toujours masquable, hors de ce HUD.

### MGP-5 — Vallée

- [x] Le jour, un habitant affecté va au point de sortie de son poste, sur le pad. Un repère de couleur dit le poste.
- [x] La nuit, un habitant logé rentre dans sa hutte et disparaît ; le matin il ressort de cette hutte. Sans place, il revient au feu.
- [x] Les tas de bois et de nourriture suivent le stock.
- [x] Un chantier montre le fantôme du bâtiment, à taille réelle. Un masque monte du bas vers le haut avec l’avancement, puis le GLB `r8` reste.
- [x] La pause fige les habitants et la pluie ou la neige.
- [x] À x4, un habitant logé a le temps de rentrer dans sa hutte avant le matin.
- [x] L’animation des habitants suit la vitesse de l’horloge.
- [x] Un habitant mort quitte la scène.
- [x] L’horloge du ciel et la météo suivent la saison. La neige et le brouillard couvrent le coup de froid.

### MGP-6 — Relecture

Jouer une partie jusqu’au printemps, ou jusqu’à l’échec.

La passe tient si :

- une saison se joue ;
- affecter, produire et construire se lisent sans tableur ;
- le coup de froid force un choix ;
- le bilan se comprend ;
- on a envie de relancer une partie.

Relecture du 2026-12-27 :

- sans intervention, la lignée meurt ;
- une saison se joue jusqu’au bilan de printemps ;
- la rejouabilité ne donne pas encore envie de relancer ;
- le gameplay reste trop contemplatif.

Relecture du 2026-12-28, départ à deux, graine 3194493506 :

- le jeu fonctionne ;
- printemps atteint, Awa et Tor à 99 de santé ;
- l’auteur a envie de relancer une autre partie.

Le critère de passage tient. Rapport : [rapport-saison-3194493506.md](rapport-saison-3194493506.md).

## Hors sprint

- Sauvegarde d’une partie.
- Liens familiaux.
- Territoire : champs, bois, pierre, placement libre.
- Pêche, peaux, métiers nommés au-delà des postes.
- Lore, ères, assets finaux.
- Blocking gris de l’étape 4.

## Ordre d’exécution

1. MGP-0, consigne. Fait.
2. MGP-1, chiffres figés. Fait.
3. MGP-2, puis MGP-3, les contrats et les règles. Fait.
4. MGP-4 et MGP-5, le HUD et la vallée. Fait.
5. MGP-6, partie jouée. Saison ok. Envie de relancer. Fait.
