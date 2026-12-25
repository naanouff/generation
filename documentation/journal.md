# Journal des échanges — Génération

Mémoire des décisions. Les idées encore ouvertes sont dans [idees.md](idees.md). L’ordre de travail est dans la [roadmap](roadmap.md).

## 2026-12-25 — Initiation

Ambition posée : jeu de gestion où une tribu néolithique devient une civilisation intergalactique.

Première demande : définir le jeu à l’échelle macro — gameplay, inspirations, direction artistique.

Le dépôt était vide.

## 2026-12-25 — Choix de boucle et de support

Décisions :

- Boucle dominante : **colony sim** — peuplade, bâtiments, chaînes de production, événements.
- Support : **jeu web**.

Écartées pour le cœur du jeu : 4X civilisation, changement d’échelle façon Spore comme boucle principale.

## 2026-12-25 — Échelle et direction artistique

Décisions :

- Une **seule implantation** qui grandit : camp néolithique, mégapole, puis cité orbitale.
- Direction artistique : **proposition à faire**, adaptée au web et à un colony sim sur des millénaires.

Proposition retenue ensuite : 3D stylisée, lisible, PBR simple, lumière qui change d’époque. Vue de gestion 3/4.

## 2026-12-25 — Contrainte w3dts

Décision : tout rendu 3D passe par **w3dts**.

Conséquences consignées :

- WebGPU requis.
- Pas d’autre runtime 3D.
- La maquette DA se fait en scène w3dts.
- Simulation, UI 2D et sauvegarde restent hors moteur.

## 2026-12-25 — Phasage et cap personnel

Décision : six étapes, dans cet ordre.

1. Définition, spécification, maquette DA
2. Définition, spécification, maquette gameplay des fonctions de base et de la boucle
3. Scénario et lore
4. Développement en blocking
5. Assets 3D / 2D
6. Tests et équilibrage

Cap personnel : c’est le jeu ultime de l’auteur. Le critère de réussite est le plaisir de jouer.

## 2026-12-25 — Documentation du dépôt

Décision : consigner le plan dans `documentation/`, avec README racine et roadmap.

Livré :

- [README.md](../README.md)
- [cadrage.md](cadrage.md)
- [roadmap.md](roadmap.md)
- [README.md](README.md) de documentation

## 2026-12-25 — Règles de dépôt et mémoire

Décisions :

- Mêmes règles que les dépôts produits w3dts : gitflow, tests, TDD, YAGNI, SOLID, DRY, KISS.
- Consigner tous les échanges.
- Prioriser les idées.
- Respecter les six étapes déjà définies.

Livré : [CONTRIBUTING.md](../CONTRIBUTING.md), règles Cursor, workflows gitflow, ce journal, le backlog d’idées.

## État après ces échanges

Étape 1 en cours. Définition macro consignée. Prochaine production de l’étape : spécification, puis maquette DA.
