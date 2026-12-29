# Locomotion, sommeil sur le dos, pluie et neige

**Statut :** livré, à relire en jeu  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Clips :** [catalogue-animations.md](catalogue-animations.md)  
**Dossier :** [README.md](README.md)

Trois remarques de parties jouées : des animations pas toujours jolies et une machine à états limitée, une pluie et une neige qui tombent par paquets, un sommeil sur le côté qui ne marche pas.

## Ce qui clochait

- **Pas accélérés.** On allait travailler à 2,4 m/s avec des clips de marche filmés vers 0,8 m/s, donc joués trois fois trop vite.
- **Jambes croisées.** Marche et course se mélangeaient sans être au même moment de la foulée.
- **Fondus.** Chaque image repartait du mélange précédent : la durée dépendait de la fréquence d’affichage.
- **Pivots inversés.** Le clip « tourner à gauche » servait à tourner à droite.
- **Virages.** Au moindre angle, l’habitant s’arrêtait, pivotait, puis repartait.
- **Précipitations.** Toutes les gouttes naissaient à la même image et mouraient ensemble.

## Machine à états

```mermaid
stateDiagram-v2
  [*] --> Attente
  Attente --> Pivot: le corps tourne
  Attente --> Marche: le corps avance
  Pivot --> Marche
  Marche --> Attente: arrêt
  Marche --> Travail: arrivé au poste
  Travail --> Marche
  Attente --> Coucher: arrivé, heure de dormir
  Coucher --> Sommeil: à genoux, puis assis
  Sommeil --> Lever: réveil
  Lever --> Attente: assis, puis à genoux
  Lever --> Marche
```

- La machine lit la **vitesse et la rotation réelles** du corps, pas une intention. Des seuils différents à l’entrée et à la sortie évitent les hésitations.
- Tant qu’un habitant est couché ou se lève, il ne se déplace pas.
- **Foulée commune.** Tous les clips de marche et de course partagent le même moment d’appui. Les pieds suivent le sol, à la taille de chaque corps.
- **Fondus.** À chaque nouvelle pose, l’écart avec l’image affichée se résorbe pendant que le nouveau clip joue déjà.
- **Élan.** Départ en 0,45 s, freinage sur le dernier mètre, virages arrondis jusqu’à environ 70°.
- Le regard et la seconde main sur le manche rejoignent leur place en douceur.

## Allures

| Situation | Vitesse | Clips |
| --- | --- | --- |
| Flâner au camp | 1,04 m/s | `Casual_Walk`, `Walking`, `Walking_Woman`, `Skip_Forward` pour les enfants |
| Aller à un poste | 2,4 m/s | `Running`, `Run_02`, `Run_03` |
| Rentrer le soir | 3,9 m/s | les mêmes |
| Santé sous 50 | 65 % de l’allure | `Walking` et `Injured_Walk` mélangés |

Chacun garde sa démarche toute la partie. En vitesse x4, les jambes plafonnent à 2,6 foulées par seconde : les pieds glissent un peu.

`Proud_Strut`, `Confident_Strut` et `run_fast_5_inplace` sortent de la banque.

## Sommeil

Un habitant logé va jusqu’à la porte de sa hutte, la passe, et ne disparaît qu’à l’intérieur. Depuis un gisement à 30 m, il est rentré vers 22 h.

`Sleep_Normally`, du personnage `caveman_adult_male.glb`, remplace la pose fabriquée sur le côté : sur le dos, mains sur le ventre, pieds vers le feu. La hauteur est calée pour chaque corps. On se met à genoux, on s’assoit, puis on s’allonge. Les yeux restent ouverts : les modèles n’ont pas de paupières animées.

## Pluie et neige

[`precipitationNode.ts`](../../src/mocup/blockout/precipitationNode.ts) donne à chaque goutte sa place dans la colonne d’air. Elle y tourne sans fin et change d’endroit à chaque tour : la densité reste la même partout, dès la première image.

- Pluie : 9 000 traits fins, 13 m/s.
- Neige : 9 000 flocons ronds, 1,5 m/s, avec balancement et vent.
- Une goutte trop près de la caméra s’efface. Pluie et neige s’assombrissent la nuit.
