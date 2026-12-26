# Étape 2 — Spécification

**Statut :** ouverte, spécification consignée, relecture auteur due (`MGP-0`)  
**Cadrage :** [cadrage.md](cadrage.md)  
**Roadmap :** [roadmap.md](roadmap.md)  
**Sprint :** [gameplay/sprint-maquette-gameplay.md](gameplay/sprint-maquette-gameplay.md)  
**Dossier :** [gameplay/](gameplay/README.md)

La maquette DA de l’étape 1 est validée. Cette spécification dit quelles règles de jeu la maquette gameplay doit faire sentir. Les chiffres sont une proposition. Une fois la relecture faite, ils vivent dans un seul fichier de réglages, `src/game/balance.ts`.

![Maquette w3dts : zoom camp](mocup/ingame/03-camp-jour.jpg)

La partie se joue dans cette vallée. Captures de l’étape 1 : [mocup/ingame/](mocup/ingame/README.md).

## Objectif

Spécifier les fonctions de base et la boucle, puis en faire une maquette jouable.

Le joueur affecte, produit, construit, et tient le camp de la fin de l’été jusqu’au premier jour du printemps. Une partie dure environ 20 à 30 minutes. La boucle doit donner envie d’en lancer une autre.

La simulation est en TypeScript, déterministe, testée. Aucun fichier de `src/game/` n’importe un paquet `@naanouff/w3dts-*`. L’affichage 3D reste dans w3dts, via un adaptateur.

## Décisions déjà prises

- La maquette se joue dans la vallée w3dts existante, avec un HUD en DOM. Les graphismes provisoires sont acceptés.
- Une partie va de la fin de l’été au premier jour du printemps.
- La sauvegarde, les liens familiaux et le territoire organisé restent des idées. Elles n’entrent pas dans cette maquette.

## Temps et pause

- Un jour de jeu dure 60 secondes à vitesse x1. Vitesses : pause, x1, x2, x4. Raccourcis : Espace, 1, 2, 3.
- Calendrier : 5 jours de fin d’été, 10 jours d’automne, 10 jours d’hiver. La partie se gagne au jour 26, le premier jour du printemps.
- Le travail se fait de 7 h à 19 h. La nuit, les habitants reviennent au feu.
- L’horloge du ciel suit l’horloge de jeu. La météo suit la saison : neige en hiver, pluie possible en automne.
- Le jeu se met en pause tout seul à l’annonce d’un événement et à un décès.

## Population

Les six habitants actuels de la maquette, chacun avec un nom : deux adultes, deux adolescents, deux enfants.

- Attributs : nom, classe d’âge, santé, faim, froid. Chaque jauge va de 0 à 100.
- Rendement au travail : adulte 1, adolescent 0,75. Les enfants ne travaillent pas.
- Croissance au bilan de printemps : une naissance si la colonie a au moins 2 adultes vivants, au moins 15 rations en stock, et une place libre dans les huttes. C’est la promesse « plus de monde ».

## Besoins

**Faim.** Chaque jour, un adulte ou un adolescent mange 1 ration, un enfant 0,6. Sans ration, la faim monte de 25 par jour. Au-delà de 50, le rendement est divisé par deux. À 100, la santé perd 20 par jour.

**Froid.** Le feu brûle du bois chaque jour : 2 en été, 3 en automne, 6 en hiver. Si le feu s’éteint en automne ou en hiver, le froid monte de 30 par jour. Un habitant sans place en hutte a froid deux fois plus vite. Au-delà de 50, la santé perd 10 par jour.

La faim et le froid redescendent quand le besoin est couvert. La santé remonte de 5 par jour si les deux sont sous 30.

Un habitant meurt quand sa santé tombe à 0.

- **Échec :** moins de 2 survivants. La lignée s’arrête.
- **Victoire :** atteindre le printemps, puis voir l’écran de bilan.

## Stocks et production

Trois stocks : nourriture fraîche, nourriture séchée, bois.

La nourriture fraîche perd 3 % par jour. La nourriture séchée ne se perd pas. On mange d’abord le frais.

L’affectation se fait par nombre de personnes par poste, et non personne par personne. Les inactifs restent au camp.

Postes, en unités par travailleur et par jour de rendement 1 :

| Poste | Rendement |
| ----- | --------- |
| Cueillette | 4 en été, 3 en automne, 0 en hiver |
| Chasse | en moyenne 3, tirage de 0 à 6 ; 2 en moyenne en hiver |
| Bois | 5 ; 3 sous la neige |
| Séchoir | transforme 4 rations fraîches en 4 séchées, une fois le séchoir construit |
| Construction | 1 point de chantier |

## Construction

Les bâtiments se posent sur des emplacements fixes du camp. Pas de placement libre.

- **Hutte :** 3 places. Coûte 15 bois et 4 points de chantier. La partie commence avec 2 huttes debout et un troisième emplacement vide.
- **Séchoir :** coûte 10 bois et 3 points. Il débloque le poste de séchage. C’est la tension d’automne.

Un chantier réserve son bois au lancement, puis avance avec les points des bâtisseurs.

Départ de partie : 20 rations fraîches, 25 bois, pas de séchoir.

## Un événement : le coup de froid

Il tombe une seule fois, entre les jours 18 et 23. Le jour est tiré avec une graine. Il est annoncé un jour avant.

Il dure 3 jours : le bois du feu est multiplié par 2, la chasse est impossible, la neige et le brouillard couvrent la vallée.

À l’annonce, le joueur choisit :

- **Rationner :** la consommation passe à 0,6, la faim monte de 10 par jour pendant l’événement ;
- **Tenir :** rien ne change.

## HUD

- Barre du haut : saison, jour, heure, vitesse, les trois stocks.
- Bas de l’écran : les postes, avec des boutons plus et moins, le nombre de personnes affectées, et le gain du jour estimé.
- Panneau des habitants : nom, âge, faim, froid, santé, poste actuel.
- Menu de construction : Hutte, Séchoir, avec leur coût.
- Fenêtre d’événement. Écran de bilan : survivants, stocks, naissance. Bouton Rejouer.
- L’atelier de relecture reste séparé et masquable.

Le HUD lit l’état et envoie des commandes : affecter, construire, choisir, régler la vitesse. Il ne calcule aucune règle.

## Ce que la vallée montre

- Le jour, un habitant affecté marche vers le point de sortie de son poste, au bord du pad du navmesh, puis travaille sur place. Le trajet hors du pad reste abstrait.
- La nuit, les habitants reviennent au feu.
- Les tas de bois et de nourriture changent d’échelle avec le stock.
- Un chantier est un marqueur provisoire qui monte. Le GLB `r8` du bâtiment apparaît une fois le bâtiment fini.
- Un habitant mort disparaît de la scène.

## Critères de validation

La maquette est bonne si :

- une saison se joue, de la fin de l’été au premier jour du printemps ;
- on voit le groupe travailler, manger, avoir froid, et parfois perdre quelqu’un ;
- le coup de froid oblige un choix lisible ;
- une hutte ou un séchoir construit se voit dans le camp ;
- le bilan de printemps peut montrer une naissance ;
- la boucle donne envie d’en lancer une autre.

## Hors spécification

Sauvegarde, liens familiaux, territoire à organiser, ères, lore, assets finaux, équilibrage fin. Le blocking gris des systèmes reste l’étape 4. Les assets finaux restent l’étape 5.
