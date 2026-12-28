# Gibier, aliments, statistiques et ciel

**Statut :** livré, à relire en jeu  
**Étape :** 2 — maquette gameplay  
**Date :** 2026-12-28  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Dossier :** [README.md](README.md)

## Demande

Six constats de l’auteur, après plusieurs parties : dormir au sol sans hutte ; retirer les cercles de couleur au sol ; revoir le ciel ; rendre la chasse réelle, avec du gibier ; consulter des statistiques en jeu ; donner à chaque aliment son propre apport.

## Aliments

| Aliment | Faim par unité | Se gâte | Source |
| ------- | -------------- | ------- | ------ |
| Viande | −72 | 8 % / jour | chasse |
| Œufs | −52 | 2 % / jour | nids, fin d’été et automne |
| Légumes | −40 | 3 % / jour | carottes, champignons |
| Séché | −40 | jamais | séchoir |
| Fruits | −28 | 5 % / jour | baies |

- Un adulte a besoin d’une ration par jour, soit 40 de faim. Il mange donc 0,6 viande ou 1,4 fruit pour le même effet.
- Le repas prend d’abord ce qui se gâte le plus vite, puis complète.
- Le séchoir prend viande, puis fruits, puis légumes. Il conserve le nombre de rations.
- Le garde-manger se partage : 35 unités au départ, tous aliments confondus. La viande y nourrit le plus par place.
- Quatre nids rendent chacun un demi-œuf par jour en saison, trois au plus.

## Chasse

| Gibier | Têtes | Viande | Piste, un adulte | Réussite | Retour |
| ------ | ----- | ------ | ---------------- | -------- | ------ |
| Lièvre | 4 | 1 | 0,35 jour | 70 % | 3 jours |
| Canard | 3 | 1 | 0,4 jour | 60 % | 4 jours |
| Biche | 3 | 4 | 1,2 jour | 75 % | 8 jours |
| Sanglier | 2 | 6 | 1,8 jour | 80 % | 12 jours |

- Le chasseur suit une bête, s’en approche, bande son arc, tire. Touchée, elle tombe et la viande entre au stock. Manquée, elle fuit et il en suit une autre.
- En hiver, la piste est une fois et demie plus longue.
- Une vallée vidée ne rapporte plus rien jusqu’au retour du gibier.
- Sans place au garde-manger, personne ne tire.
- Le tirage suit la graine : même partie, même chasse, à toute vitesse d’horloge.

Règles : `src/game/model/animals.ts`, `src/game/systems/hunting.ts`, `src/game/systems/wildlife.ts`. Modèles animés : [animaux-pluie-riviere.md](animaux-pluie-riviere.md).

## Statistiques

Bouton dans la barre du haut, touche `T`. Le panneau partage la colonne de droite avec le journal et les réglages, un seul à la fois.

- Nourriture en rations, bois, eau, pierre : entrée et sortie moyennes sur sept jours, réserve en jours.
- Une colonne par jour sur quatorze jours : ce qui entre monte, ce qui sort descend. Le survol donne le détail par cause.
- Deux tableaux repliés : par aliment, et jour par jour.

`src/gameView/stats.ts` calcule à partir du journal, sans DOM. Le bois et la pierre d’un chantier comptent maintenant comme sorties.

## Nuit et sol

- Sans hutte, chacun se couche au sol près du feu, sur le dos ([locomotion-sommeil-precipitations.md](locomotion-sommeil-precipitations.md)).
- Les cercles de poste ont disparu. Un poste se sélectionne depuis la fiche d’un habitant.

## Ciel

- Étoiles : disques fixes d’au moins un pixel. Elles ne scintillent plus.
- Quelques nuages par beau temps ; ciel couvert sous la pluie et la neige, sans étoiles ni couchant doré.
- La rampe de couleur de w3dts perd une retenue en flottant 16 bits, ce qui barrait le ciel d’une bande violette. `rampStops` dans `src/mocup/sky.ts` contourne ce défaut du moteur.

## Mesure

Joueurs simulés, terrain plat, 40 graines chacun. Sept profils sur huit gagnent 40 fois sur 40. Celui qui ne vit que de chasse gagne 38 fois : la faim le tue vers le jour 25.

## Reste à trancher

- Un joueur attentif gagne toujours. Le gibier ajoute un choix, pas encore de difficulté.
- Manger varié n’a pas d’effet sur la santé.
