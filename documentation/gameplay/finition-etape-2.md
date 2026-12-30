# Finition de l’étape 2 : animaux, réserves, départ

**Statut :** livré, à relire en jeu  
**Étape :** 2 — maquette gameplay  
**Date :** 2026-12-29  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Dossier :** [README.md](README.md)

## Demande

Retours de l’auteur pour finaliser l’étape 2 : les animaux se sélectionnent, montrent leurs repères et marquent le sol ; les réserves se lisent mieux ; la partie s’ouvre après un écran de chargement, en pause, dans une vallée sans camp ; le menu de construction se limite à quatre ouvrages ; le feu scintille.

## Animaux

| Sujet | Règle |
| ----- | ----- |
| Sélection | Survol et clic comme pour un habitant, avec le même contour. La fiche dit l’allure, la viande donnée, la chasse en cours et le nombre de fuites. |
| Repères | Emprise, chemin et champ de vision suivent les réglages déjà là pour les habitants. Le champ de vision est propre à chaque espèce. |
| Herbe | Elle se couche sous leurs pas, plus ou moins selon la taille. Douze marcheurs à la fois, les plus proches de la caméra. |
| Traces | Seules, elles restent plus faibles que celles d’un habitant : au plus 0,14 pour un lièvre ou un canard, 0,2 pour une biche, 0,25 pour un sanglier, contre 1. |

Le champ de vision est un repère d’affichage : la règle de fuite n’a pas changé.

## Réserves

Ce qu’on voit au sol est ce qu’il reste, pièce par pièce.

| Réserve | Lecture |
| ------- | ------- |
| Bois | Une bûche par bois, en pile triangulaire. |
| Pierre | Un bloc par pierre, en étages. |
| Feu | Un morceau fendu pour trois bois du camp, douze au plus. |
| Chantier | Poutres et planches, de moins en moins à mesure qu’il avance. |
| Eau | Une jarre pour deux d’eau. |
| Nourriture | Un panier par aliment, jusqu’à dix pièces dedans, puis un autre panier. |

Les quantités sont arrondies vers le haut. Le stock d’un entrepôt ou d’un puits ne s’ajoute pas à ces tas.

Les pièces sont dans `r8-s10-reserves.glb`, produit par [`scripts/build-stock-models.py`](../../scripts/build-stock-models.py). Bûche, pierre, bois de chauffage, poutre et planche sont des modèles de l’auteur ; panier, jarre et carotte sont découpés dans les siens. Fruits, œuf, viande et viande séchée sont des formes provisoires.

La réserve d’eau s’est écartée de la nourriture, pour qu’on passe entre les deux.

## Départ

- Plus de terre nue héritée de l’ancien camp : l’herbe couvre tout, puis les chemins apparaissent avec les pas.
- Restent la nature (arbres, buissons, rochers, fleurs, cailloux, plantes de berge) et les quatre réserves de départ.
- L’herbe s’arrête sous chaque ouvrage et chaque réserve.
- Le menu propose feu de camp, hutte, puits et séchoir. L’entrepôt était verrouillé ; il est au menu depuis [la partie de l’auteur](../blocking/sprint-partie-qui-dure.md#partie-de-lauteur).
- Les flaques suivent les chemins du moment : la nappe est refaite quand la pluie commence.
- Rejouer efface chemins et flaques de la partie précédente.

## Chargement et pause

L’écran de chargement reste jusqu’à ce que les modèles soient arrivés, la vallée posée et quinze images de suite affichées sans à-coup. Une machine lente attend au plus 150 images.

La partie s’ouvre en pause, au lancement comme avec Rejouer. Un bouton sous la barre du haut le rappelle et relance le temps, comme la touche Espace.

## Feu

L’éclat varie d’un dixième au plus, sans rythme repérable. Il continue en pause, comme les flammes.
