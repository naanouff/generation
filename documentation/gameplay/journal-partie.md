# Journal de partie, survie de l’hiver et réglages

**Statut :** livré, à relire en jeu  
**Étape :** 2 — maquette gameplay  
**Date :** 2026-12-28  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Dossier :** [README.md](README.md)

## Demande

Réorganiser l’interface et y intégrer les réglages. Tenir un journal de tout ce qui se passe, à fournir pour l’équilibrage. Comprendre pourquoi les deux habitants meurent avant la fin de l’hiver.

## Pourquoi l’hiver tuait

Un buisson vidé gardait une fraction infime de baie, de l’ordre de 10⁻¹³. Il restait donc récoltable, et le plus proche du camp : le cueilleur y retournait sans fin et ne rapportait plus rien. La cueillette s’arrêtait vers le jour 7, avec 99 rations sur 122 encore dans la vallée. Le stock fondait en automne, et la faim tuait entre les jours 24 et 26.

Corrigé : un gisement vidé tombe à 0 et le cueilleur passe au suivant.

Second défaut corrigé : un repas incomplet mangeait la nourriture sans rien soulager. La faim redescend maintenant en proportion de la part mangée, comme la soif.

Règle changée par l’auteur : un repas complet enlève 40 de faim au lieu de 25. La faim monte toujours de 25 par jour, donc un repas manqué se rattrape en deux jours.

## Mesure

Joueurs simulés, terrain plat. 100 graines avant les correctifs, 40 après, repas à 40 compris.

| Joueur | Avant | Après |
| ------ | ----- | ----- |
| Attentif, petits stocks | 70 % | 98 % |
| Attentif, gros stocks | 67 % | 100 % |
| Attentif, gros stocks, choisit Rationner | 66 % | 100 % |
| Une décision par jour | 79 % | 100 % |
| Une décision par jour, choisit Rationner | 73 % | 100 % |
| Une décision tous les deux jours | 66 % | 100 % |
| Sans puits | 67 % | 100 % |

## Reste à trancher

- « Rationner » ne tue plus, mais laisse encore un peu moins de santé que « Tenir » chez les joueurs simulés : 67 contre 75, et 72 contre 74.
- Un joueur simulé qui couvre les besoins gagne presque toujours : la difficulté est à juger en jeu.

## Journal

- Bouton dans la barre du haut, touche `J`. Le plus récent est en tête.
- Contenu : ordres, ordres refusés avec leur raison, chantiers terminés, saisons, événements, seuils franchis, feu éteint, morts avec leur cause, bilan de chaque jour.
- Bilan du jour : chaque stock avec ce qui l’a fait bouger ; chaque habitant avec ses heures par poste, sa santé perdue par cause et sa température ressentie.
- Copier ou télécharger en texte. La graine y figure.
- La partie précédente reste lisible après Rejouer ou un rechargement de page.

La simulation annonce ses mouvements de stock (`stockMoved`) et compte la santé perdue par cause (`Person.toll`). `src/gameView/journal.ts` en tire le texte, sans DOM ni règle de jeu.

## Interface

- Une seule grille : barre du haut, habitants à gauche, colonne de droite, barre du bas. Rien ne se chevauche.
- Barre du bas : postes et constructions, côte à côte.
- Colonne de droite : la fiche de la sélection, puis les réglages ou le journal, jamais les deux.
- Réglages, touche `H` : Caméra, Ambiance, Graphismes, Mise au point. Une section ouverte à la fois, chaque commande porte son nom. Fermés au premier lancement.
- Caméra au clavier : `ZQSD` ou les flèches pour se déplacer, `A` et `E` pour tourner, `Début` pour revenir au camp. Les touches suivent leur place : `WASD`, `Q` et `E` sur un clavier anglais.
- Une jauge au-delà de 50, ou une santé à 50 et moins, passe en rouge.
- Infobulle maison, encre sur parchemin inversée, au survol et au focus clavier : `data-tip` sur l’élément, `src/hud/tooltip.ts`. Elle remplace le `title` du navigateur.
- L’écran de fin dit de quoi chacun est mort et ouvre le journal.
