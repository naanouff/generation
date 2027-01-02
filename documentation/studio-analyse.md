# Analyse du studio de cut scenes

**Date :** 2026-12-31  
**Version étudiée :** commit `7fd6058`, `STU-1` à `STU-6` livrés  
**Méthode :** lecture du code et de la doc, puis essai dans le navigateur, à raison d’une image par plan pour les plans 1 à 9. Le plan 10 est jugé sur ses valeurs seulement.

Le studio : [studio.md](studio.md). Son sprint : [sprint-studio.md](sprint-studio.md).

> **Depuis ce rapport, le 2026-12-31.** `STU-8` corrige les faiblesses 1, 4, 5 et 6, et permet d’ajouter, déplacer et supprimer des modèles 3D. Les priorités 1 et 2 sont faites, la 7 l’est pour les objets posés, pas pour la fumée ni la braise. Le reste du texte décrit la version étudiée.
>
> **Au 2027-01-01.** Les tenues, la fumée, la braise, les visages, les regards, le son, les voix, les sous-titres et les passages entre plans sont faits, et les dix plans ont été repris. De ce rapport, il reste surtout : ajouter ou déplacer un plan et glisser une clé dans la timeline (priorité 6), et le trident sur les clés (priorité 8).

## Verdict

**La base est solide, l’outil n’est pas encore prêt pour tourner l’intro.** Le modèle, la lecture et l’enregistrement sont propres. Mais l’image en pause peut montrer une fausse pose, et l’on ne peut ni ajouter un plan ni déplacer une clé à la souris.

L’intro enregistrée est un brouillon : quatre plans sur dix sont à recadrer. Une bonne part de l’écart avec les croquis se comble sans nouvel asset : les tenues et les gestes existent déjà dans le jeu, le studio ne s’en sert pas.

Le studio **met en scène** des gestes existants. Il ne **crée** pas d’animation : on ne pose pas un bras, une main ou un visage.

## Forces

| Force | Ce qui le montre |
| ----- | ---------------- |
| Le vrai moteur, en temps réel | Même vallée, même lumière et mêmes corps que le jeu. 100 images par seconde sur les cinq plans mesurés, sur la machine de l’auteur |
| Un modèle séparé de l’affichage | La séquence et son calcul ne dépendent ni de w3dts ni de React. Le jeu pourra les relire |
| Des coupes franches par construction | Chaque plan porte ses clés : rien ne glisse d’un plan au suivant |
| Un enregistrement sûr | Le fichier est vérifié avant l’écriture. Enregistrer sans rien changer ne modifie pas son contenu, et la page ne se recharge pas |
| Un historique fiable | Annuler, rétablir, et un point qui signale le travail non enregistré |
| Le croquis à côté de l’image | L’écart avec le storyboard se voit tout de suite |
| Des tests ciblés | 61 tests sur le modèle, l’enregistrement et l’intro |
| Rien dans le jeu publié | La page reste hors du build, un test le garantit |

## Faiblesses

### Bloquantes pour tourner

1. **En pause, la pose d’un acteur peut être fausse.** Elle dépend de ce qu’on a joué avant, pas seulement du temps. Au plan 5, au même instant, Awa et Tor paraissent marcher si l’on vient du plan 6, alors qu’ils sont immobiles. Mesure : 3 % des pixels changent, contre 0 % sans lecture entre les deux. On ne peut donc pas régler un geste à l’image près. Cause : [actors.ts](../src/cinematic/stage/actors.ts) met le mélangeur à l’arrêt en pause, et le fondu de 0,3 s ne se termine jamais. En lecture, ce fondu déborde aussi sur le début du plan suivant.
2. **On ne peut pas monter.** Aucun bouton pour ajouter, supprimer, dupliquer ou déplacer un plan, ni pour créer une séquence. Il faut écrire le JSON à la main. C’est bloquant pour les scènes de découverte.
3. **Les clés ne se déplacent pas dans la timeline.** On tape leur temps dans l’inspecteur. Il n’y a ni zoom, ni copier-coller, ni sélection multiple.

### Gênantes

4. **Changer le temps d’une clé peut en sélectionner une autre.** Vérifié au plan 3 : la clé 0 s passe à 6 s, et l’inspecteur montre celle de 4 s. La saisie suivante modifie la mauvaise clé.
5. **Quitter la page perd le travail sans avertir.** Aucune sauvegarde automatique non plus.
6. **Un acteur qui se déplace joue toujours la marche.** Le clip choisi est ignoré : la course ou la marche blessée ne servent à rien.
7. **Rien ne signale un placement impossible.** La caméra peut passer sous le sol. Un acteur posé sur un rocher se retrouve dedans.
8. **Le clavier ne bouge pas la vue libre**, alors que le sprint l’annonce. Seule la souris marche.
9. **La mise au point est trompeuse.** La doc dit qu’il n’y a pas de flou. Il y en a un, celui du jeu, de près, calé sur la distance de la cible. Le réglage « Mise au point » n’a aucun effet.
10. **Raccourcir un plan écrase ses clés.** Celles qui dépassent se retrouvent toutes à la fin, au même temps.

### Limites de mise en scène

- Seulement deux acteurs, Awa et Tor, et deux objets, le panier et la hache.
- Aucun objet posé au sol, aucune braise, aucune fumée. Les plans 1, 2, 5 et 9 en ont besoin.
- Pas de regard, d’expression, ni de contact entre une main et un objet.
- Ni son, ni voix, ni sous-titres, ni noir entre deux plans. Le plan 2 demande un noir.
- Météo, saisons et transitions s’affichent en anglais dans l’inspecteur.

## L’intro, plan par plan

| Plan | État | Constat |
| ---- | ---- | ------- |
| 1 | Brouillon | Le camp se lit. Ni fumée, ni neige qui tombe, ni crêtes dans le cadre à mi-plan |
| 2 | **À refaire** | Awa debout cache le foyer, la tête hors cadre. Il y a de la neige sur le foyer et les peaux, dans la hutte |
| 3 | Brouillon | Cadre lisible. Tor est debout, le croquis le montre assis |
| 4 | **À refaire** | À mi-plan, les sapins cachent les deux acteurs. Le torrent n’a pas d’eau |
| 5 | Brouillon | Awa est debout, à moitié dans le rocher. Le croquis la montre assise |
| 6 | Bon cadre | Il manque les tuniques et les bottes |
| 7 | Brouillon | La vallée se découvre. À 4 s, les acteurs sont minuscules et confondus avec les arbres |
| 8 | **À refaire** | Caméra sous le sol pendant tout le plan : on voit le ciel |
| 9 | **À refaire** | Même défaut. Les objets à montrer n’existent pas |
| 10 | À corriger | La caméra part 50 cm sous le sol, puis remonte |

**Plans 8 à 10.** Le sol de la Combe est à environ 3 m de haut. Les caméras y sont placées à 2,6 m, 1,8 m et 2,5 m, comme si le sol était à zéro. Le test de l’intro vérifie qu’une caméra existe, pas qu’elle est au-dessus du sol.

## Ce qui existe déjà et ne sert pas

- **Les gestes.** L’inspecteur propose 26 clips pour Awa, dont `Kneel`, `Sit_Ground` et `Collect_Object`. Toutes les clés de l’intro utilisent le même, `Short_Breathe_and_Look_Around`. S’agenouiller ou s’asseoir aux plans 2, 3 et 5 ne demande que des réglages.
- **Les tenues.** Le jeu a des tenues d’été, de peau et de voyage pour les deux adultes. Dans le studio, ils traversent la neige en sous-vêtements, contre la consigne du storyboard.

## Priorités proposées

| Ordre | Travail | Pourquoi | Taille |
| ----- | ------- | -------- | ------ |
| 1 | Pose calculée depuis le temps du plan | Sans elle, on règle à l’aveugle | Moyen |
| 2 | Sélection stable, avertissement avant de quitter | On ne perd plus de travail | Petit |
| 3 | Alerte et test « caméra au-dessus du sol » | Attrape les défauts des plans 8 à 10 | Petit |
| 4 | Tenue réglable par plan et par acteur | Le plus gros gain visuel, les modèles sont là | Petit à moyen |
| 5 | Reprendre l’intro avec les gestes existants | Juger l’outil sur un vrai tournage | Moyen |
| 6 | Clés glissées dans la timeline, plans à ajouter et déplacer | Nécessaire pour les autres scènes | Moyen |
| 7 | Objets posés, fumée, braise | Le fil de l’histoire est la braise | Moyen |
| 8 | Gizmos `STU-7` | Confort : cadrer en vue libre marche déjà | Petit |

Les gizmos sont la seule suite prévue au sprint. **Avis :** les faire passer après les points 1 à 6.

## Non vérifié

- La fluidité sur une machine plus modeste.
- Le format `pip` : aucune séquence ne l’utilise.
- Le plan 10 à l’image, et les plans en lecture continue.
