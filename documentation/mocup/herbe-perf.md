# Herbe — plan d’amélioration performance

Le champ dense tenait dans la maquette. Il coûtait trop : mesh unique, 1,30 million de sommets, 107 Mo, 1,54 s de construction CPU. En vue de gestion, le p95 passait de 10 ms à 20 ms.

Les paliers 1 à 3 sont posés : touffe instanciée, cases, LOD selon le zoom. Le palier 4 n’a pas été nécessaire.

Cible de look : prairie dense, brins de la couleur de l’herbe peinte, plus longs là où cette peinture est plus sombre. Plan du sol : [details-sol.md](details-sol.md).  
Sprint : [sprint-herbe-perf.md](sprint-herbe-perf.md).

Mesure de départ, 25 décembre 2026, vue de gestion, canvas 836 × 1239 : 83 images/s avec herbe, tas JS 164 Mo contre 73 Mo sans herbe.

## Ce que le plan garde

- Même règle de hauteur : `grassReliefHeight`.
- Pas de brin sur la terre du village, les chemins, les berges ni l’eau.
- Heightfield inchangé. Relief de tache gardé.
- w3dts uniquement. Pas de nouveau paquet.
- Herbe sans ombre portée, comme aujourd’hui.

## Contrainte de caméra

La vue de gestion voit toute la vallée. Distance par défaut 24, maximum 42, monde 80 m. Au zoom camp, la distance descend à 8.

Un jeu à la Zelda coupe l’herbe loin du joueur. Ici, trop couper au loin vide la prairie dans la vue que l’auteur relit. Le LOD suit donc le zoom :

- zoom camp : pleine densité près du camp, collines lointaines plus légères ;
- vue de gestion et vue large : le tapis reste lisible sur toute la prairie visible.

## Méthode

Quatre paliers, dans cet ordre. On ne passe au suivant que si le look tient.

```mermaid
flowchart LR
  contrat[grassReliefHeight]
  touffe[TouffeUnique]
  cases[CasesVallee]
  lod[LodSelonZoom]
  sol[PeintureDuSol]
  contrat --> touffe
  touffe --> cases
  cases --> lod
  lod --> sol
```

### 1. Touffe instanciée

Une seule touffe, quelques brins. w3dts la répète avec `InstancedMeshComponent`.

Chaque instance porte position, lacet, échelle verticale selon la hauteur, couleur de l’herbe locale. `instanceColorBuffer` sert à ça.

Gain visé : mémoire et chargement. Le nombre de triangles baisse peu tant que la densité reste la même. C’est le premier palier, le plus sûr pour la maquette.

### 2. Cases et hors-champ

La vallée se découpe en cases. Chaque case a son lot d’instances, un rayon, un ancrage.

Une case hors frustum ne se dessine pas. Au zoom camp, une partie de la vallée sort du cadre : c’est là que ce palier paie.

### 3. LOD selon le zoom

Deux couches au plus :

- près : touffe actuelle, densité actuelle ;
- loin : moins d’instances, ou touffe plus simple.

`cullDistance`, `instancedCullWhenDistGte` et `instancedCullWhenDistLt` existent déjà sur le composant instancié.

Les distances se règlent dans le navigateur. En vue de gestion, la prairie lointaine garde des brins, ou au minimum la peinture olive du sol, sans trou.

### 4. Densité utile

Seulement si le look reste celui d’un champ dense : touffes un peu plus larges, un peu moins nombreuses. L’œil lit le tapis, le GPU dessine moins de triangles.

Ce palier attend la relecture du look après les paliers 1 à 3.

## Mesure de sortie

Même protocole qu’au départ : vue de gestion, jour, avec et sans le coût herbe.

Le palier tient si :

- la prairie reste dense, plus haute sur l’herbe sombre ;
- le village, les chemins, les berges et l’eau restent dégagés ;
- la construction CPU et la mémoire des meshes baissent nettement après le palier 1 ;
- le p95 de frame se rapproche de la scène sans herbe, surtout au zoom camp après les cases.

## Écarté pour cette passe

- package `@naanouff/w3dts-vegetation` ;
- placement GPU compute ;
- imposteurs peints, textures d’herbe ;
- fleurs, assets finaux ;
- étape 2.

Le vent est ensuite posé dans le vertex shader du champ instancié.
