# Sprint — La partie qui dure (`PQD`)

**Statut :** `PQD-0` à `PQD-8` faits, essai de foule `PQD-F` fait jusqu’à 100 habitants  
**Date :** 2026-12-29  
**Branche :** `feature/etape-4-blocking`  
**Étape :** 4, lot 1

Spécification : [../etape-4.md](../etape-4.md).  
Systèmes : [../gdd/systemes-par-ere.md](../gdd/systemes-par-ere.md) — `SO-10`, `SO-11`, `SO-12`, `SO-22`, `SN-10`, `SN-11`, `SN-12`.

En cas de divergence : [../gdd/gdd.md](../gdd/gdd.md) > [../etape-4.md](../etape-4.md) > ce sprint > le code.

## Objectif

Le printemps n’arrête plus la partie. Le camp vit plusieurs années, des enfants naissent et grandissent, et la partie se reprend après avoir fermé le navigateur.

Critère de sortie :

- on joue trois années d’affilée sans écran de fin ;
- on ferme l’onglet, on reprend : même jour, mêmes gens, même suite ;
- un enfant né au camp est devenu adulte et travaille ;
- la première saison se joue comme avant, jour pour jour ;
- toute la suite Vitest, `pnpm check` et `pnpm build` passent.

## Paliers

Dans cet ordre. Chaque palier laisse le jeu jouable.

| Palier | Contenu | Fini quand |
| ------ | ------- | ---------- |
| `PQD-0` Sauvegarde, **livré** | Une partie enregistrée à chaque fin de jour et à la fermeture. Numéro de format. Journal compris. Reprendre ou Nouvelle partie au lancement | Une partie rechargée donne la même suite qu’une partie jamais fermée |
| `PQD-1` Calendrier, **livré** | Année et saison calculées à un seul endroit, pour les règles et pour l’image. Première année inchangée, puis 24 jours par an | Aucun autre fichier ne compare un jour à une date de saison |
| `PQD-2` Années qui continuent, **livré** | Le printemps ouvre l’année suivante. Cueillette de printemps, baies et nids qui reviennent, vieux arbres qui meurent chaque année, coup de froid retiré chaque hiver | Trois années passent, l’hiver reste dangereux, le printemps nourrit |
| `PQD-3` Naissances et âges, **livré** | Un enfant entre au camp au printemps. Il grandit, travaille, vieillit, meurt | Un enfant du camp prend un poste |
| `PQD-4` Corps à l’écran, **livré** | Un corps apparaît à la naissance et change avec l’âge. Fin de la liste fixe du chargement | Sept habitants sont visibles, chacun à son âge |
| `PQD-5` Lignée, **livré** | Parents connus, descendance d’Awa et Tor sur la fiche. Pas d’enfant entre parents proches | La fiche d’un enfant nomme ses parents |
| `PQD-6` Compte de la vallée, **livré** | Arbres coupés et repoussés, bêtes tuées et revenues, comptés dès le premier jour. Rien à l’écran, une ligne au journal en fin d’année | Le compte survit à une sauvegarde |
| `PQD-7` Fin racontée, **livré** | Famine ou lignée éteinte : un court texte dit ce qui s’est passé, avec les noms | Aucune fin n’affiche « gagné » au printemps |
| `PQD-8` Partie de l’auteur, **jouée** | Trois années jouées, notes au journal | L’auteur a envie d’une quatrième |

**À côté, `PQD-F` Essai de foule.** 40, puis 300 silhouettes qui marchent, dans une page de test. Relever images par seconde, mémoire et temps de calcul des trajets. Aucun code de jeu n’en dépend.

**Où il en est.** Fait dans le jeu même, à 25, 50 et 100 habitants : [mesures](sprint-fin-neolithique.md#seconde-passe). À 100, environ 25 images par seconde en 4K. 300 n’est pas essayé : les corps actuels ne le permettront pas, il faudra des silhouettes allégées au loin.

## Chiffres de départ

Année et âges **figés** ; le reste en **proposition**. À mettre dans `src/game/balance.ts`. L’étape 6 les règle.

| Règle | Valeur |
| ----- | ------ |
| Première année | 5 jours de fin d’été, 10 d’automne, 10 d’hiver, comme la maquette |
| Années suivantes | Printemps, été, automne, hiver : 6 jours chacun |
| Cueillette de printemps | 2 par jour, entre l’hiver (0) et l’automne (3) |
| Coup de froid | Un par hiver, 3 jours. −10 °C la première année, −12 °C ensuite. Il tombe entre le 2e et le 4e jour des hivers suivants |
| Feu de printemps | 2 bois par jour, comme l’automne |
| Naissances | Une au plus par couple et par printemps. 2 adultes, 15 rations et une place libre, comme aujourd’hui |
| Enfant, adolescent, adulte | 2, 1 et 7 années jouées |
| Ancien | Travaille comme un adolescent, meurt après 2 à 4 années jouées |
| Échec | Moins de 2 survivants, comme aujourd’hui |

Awa et Tor commencent adultes, dans leur première année d’adulte.

## Années : ce qui est livré

- [`clock.ts`](../../src/game/clock.ts) est le seul fichier qui traduit un jour en année et en saison. `seasonLook.ts`, le coup de froid et la mort des arbres le lisent.
- Première année inchangée : même état chaque jour, sur 10 graines jouées avant et après.
- Une année s’ouvre au printemps. Le coup de froid de l’hiver à venir est tiré ce jour-là, et la question se repose.
- Au printemps : carottes et nids. En été : baies. En automne : baies et champignons.
- Le dégel suit les jours de la partie. Il ne se joue plus tout seul en 14 secondes.
- L’écran dit la saison et l’année : « Printemps, an 2 ».
- L’écran « gagné » du printemps est retiré.
- Le format de sauvegarde reste à 1 : une partie de la première année se poursuit.

**Simulation, 40 graines, cinq années, un joueur qui couvre les besoins :** aucune partie perdue.

| Fin de l’hiver | Vivres | Bois | Santé la plus basse |
| -------------- | ------ | ---- | ------------------- |
| An 1 | 3,8 | 2,9 | 36 |
| An 2 | 11,3 | 25 | 71 |
| An 3 | 16,6 | 25 | 100 |
| An 5 | 22,1 | 26 | 100 |

**À surveiller.** Sur 20 graines, un camp qui ne fait rien de tout l’automne et de l’hiver est perdu à chaque fois. S’il ne s’arrête que l’hiver, il survit toujours. À deux, un hiver de 6 jours pèse donc moins que le premier. Les enfants mangeront ce surplus : à rejuger après `PQD-3`, avant de toucher aux chiffres.

## Naissances, âges et corps : ce qui est livré

- Tout se joue au premier jour du printemps : chacun prend un an, les plus vieux meurent, puis les enfants naissent. Règles : [`lineage.ts`](../../src/game/systems/lineage.ts).
- Un couple, c’est une femme et un homme adultes. Jamais un parent et son enfant, ni un frère et une sœur.
- L’enfant garde ses parents dans l’état de la partie.
- Un adolescent prend un poste. Un ancien travaille comme lui et ne fait plus d’enfant.
- La mort de vieillesse met la partie en pause, comme les autres morts. Le journal donne la cause.
- Chaque vivant porte le corps de son âge. Le nouveau-né apparaît près de sa mère. Qui grandit change de corps sur place.
- Les six corps se préparent au chargement. Image la plus longue pendant le passage au printemps, avec une naissance : 59 ms.
- **L’ancien gardait le corps adulte**, faute de modèle. Depuis le 30 déc. 2026, il a le sien.
- `SAVE_FORMAT` passe à 2. Une partie au format 1 est convertie.

Contrôlé dans le jeu : une naissance, une adolescente au travail, une mort de vieillesse, et sept habitants à l’écran. Ces sept-là viennent d’une sauvegarde préparée à la main.

**Simulation, 20 graines, un joueur qui couvre les besoins et bâtit des huttes.** Personne ne meurt de faim, de soif ni de froid.

| Fin de l’hiver | Habitants, en moyenne | Dont enfants | Vivres | Santé la plus basse |
| -------------- | --------------------- | ------------ | ------ | ------------------- |
| An 1 | 2 | 0 | 2,8 | 97 |
| An 3 | 2,4 | 0,4 | 11,3 | 100 |
| An 5 | 3,5 | 1,1 | 10,4 | 100 |
| An 8 | 4,3 | 0 | 16,7 | 100 |
| An 12 | 2,6 | 0 | 15,2 | 100 |

- La première naissance arrive entre l’an 4 et l’an 6. Il faut 15 rations au premier jour du printemps, et l’hiver vide la réserve.
- Awa et Tor ont un à quatre enfants. Ils meurent entre l’an 10 et l’an 12.
- Leurs enfants sont frères et sœurs. Sans gens de passage, la lignée s’éteint entre l’an 11 et l’an 19. L’accueil est au lot 3.
- Les hivers restent doux, même avec des enfants à nourrir. Tranché après `PQD-8` : [voir plus bas](#partie-de-lauteur).

## Lignée : ce qui est livré

La fiche d’un habitant ajoute jusqu’à trois lignes, si elles ont un sens :

- ses parents : « Fille d’Awa et de Tor » ;
- ses premiers ancêtres, à partir des petits-enfants : « Descend d’Awa et de Tor ». Seul l’ancêtre réel est nommé ;
- ses enfants, morts compris : « Enfants : Sira, Nia (morte) ».

Le journal écrit les naissances avec les mêmes mots. Le format de sauvegarde ne change pas.

Contrôlé dans le jeu avec trois générations, venues d’une sauvegarde préparée à la main. Sans accueil, une vraie partie s’arrête à la deuxième.

## Compte de la vallée : ce qui est livré

- Cinq nombres par année, depuis le premier jour : arbres coupés, nouvelles pousses, arbres morts de vieillesse, bêtes tuées, bêtes revenues. Code : [`valleyTally.ts`](../../src/game/systems/valleyTally.ts).
- Un arbre compte quand il tombe, pas pendant la coupe. Le bois mort, les carottes et les champignons ne comptent pas.
- Un test vérifie que ces nombres expliquent chaque arbre et chaque bête après deux années.
- Rien à l’écran. Le journal écrit une ligne en fin d’année : « Vallée, an 2 : 5 arbres coupés, 10 nouvelles pousses, 3 morts de vieillesse ; 2 bêtes tuées, 2 revenues ».
- `SAVE_FORMAT` passe à 3. Une partie plus ancienne se poursuit, mais son compte part de la reprise : le passé reste inconnu.

**Simulation, 20 graines, huit années, un joueur qui couvre les besoins.** Moyennes par année ; 46 arbres vivants et 12 bêtes au départ.

| Année | Coupés | Pousses | Morts | Arbres vivants à la fin | Bêtes tuées | Revenues |
| ----- | ------ | ------- | ----- | ----------------------- | ----------- | -------- |
| An 1 | 4,9 | 2,5 | 4,7 | 40 | 4,1 | 1,1 |
| An 3 | 8,3 | 11,9 | 4,3 | 41 | 3,5 | 4,3 |
| An 5 | 5,5 | 10,1 | 4,5 | 42 | 4,0 | 4,0 |
| An 8 | 5,0 | 9,9 | 3,9 | 42 | 5,5 | 6,5 |

Un petit camp n’use pas la vallée : la forêt reste stable dès l’an 2. Le seuil que la vallée peut absorber n’est pas fixé. Il viendra avec un camp plus grand.

## Fin racontée : ce qui est livré

L’écran de fin raconte la partie. Code : [`ending.ts`](../../src/gameView/ending.ts). Le journal garde le même texte.

- **Un titre**, d’après la dernière mort : « La faim a vidé le camp », « L’eau a manqué », « Le froid a gagné », « La chaleur a gagné », « La lignée s’éteint ».
- **La durée et les enfants :** « Le camp d’Awa et de Tor a duré 16 ans. Deux enfants y sont nés : Sira et Bran. »
- **Pourquoi la lignée s’arrête**, si tous les enfants sont frères et sœurs.
- **Les morts**, par cause, avec la saison et l’année.
- **Qui reste :** « Bran reste seul. Il prend une braise du foyer et part chercher d’autres gens. »

Les phrases sont une **proposition**, à relire par l’auteur. Le jour de chaque mort est noté dans l’état : `SAVE_FORMAT` passe à 4. Une partie plus ancienne se poursuit, sans la date de ses premiers morts.

Contrôlé dans le jeu : une famine en hiver, une lignée éteinte, puis « Rejouer ». Les deux venaient de sauvegardes préparées à la main.

L’exode n’existe pas encore : il attend les départs (`SN-14`).

## Partie de l’auteur

Graine 3267540616, cinq années et un jour, environ une heure de jeu hors pauses. Personne n’est mort. L’auteur veut continuer.

| Retour | Constat | Décision |
| ------ | ------- | -------- |
| L’hiver n’est plus dangereux si les ressources sont bien gérées | Même mal préparé, le deuxième hiver laisse 96 de santé | Coups de froid suivants : 3 jours et −12 °C |
| Première naissance vers l’an 4 | Runa naît au premier jour de l’an 5. Au printemps de l’an 6, la hutte était pleine, et rien ne le disait | Le seuil de 15 rations reste. Le jeu dit ce qui a manqué |
| Attend de débloquer l’entrepôt | Il était fermé dans le code, sans condition | Ouvert : 18 bois, 8 pierre |
| Il manque de la récompense | — | Le lot 2 commence par les savoirs |

Autre constat : quatre jours au séchoir pour rien, avec seulement des œufs. Le panneau des métiers et le bilan du jour le disent.

**Simulation, 24 graines, un joueur ordinaire**, santé la plus basse de l’hiver, médiane puis pire partie. Personne ne meurt.

| Coup de froid, 3 jours | An 2 | An 3 | An 5 |
| ---------------------- | ---- | ---- | ---- |
| −10 °C | 67, 45 | 92, 85 | 95, 88 |
| **−12 °C, retenu** | 52, 31 | 80, 53 | 94, 74 |
| −14 °C | 39, 7 | 55, 5 | 93, 46 |

Allonger le froid sans le durcir ne change presque rien.

## Sauvegarde

- Une seule partie enregistrée, dans le navigateur. Une nouvelle partie demande confirmation avant de l’effacer.
- Le fichier porte un numéro de format. Un format plus ancien est converti, ou refusé avec un message clair. Il n’est jamais lu de travers.
- La lecture vérifie ce qu’elle reçoit. Une sauvegarde abîmée n’empêche pas de lancer une nouvelle partie.
- La partie reprend en pause, comme au départ.
- L’usure des chemins n’est pas enregistrée : elle se refait en marchant.
- Exporter une partie dans un fichier : plus tard.
- Une partie finie s’efface d’elle-même. Son journal reste lisible.
- Si le navigateur refuse d’écrire, une alerte le dit dans le journal.
- À la reprise, chacun repart du camp et rejoint sa place quand le temps reprend. La place exacte n’est pas enregistrée.

Code : `src/gameView/savedGame.ts`, `src/hud/resumeChoice.ts`. `SAVE_FORMAT` vaut 6 depuis la [cause des morts](sprint-arbre-passage.md#cause-des-morts--corrigé). Les formats 1 à 5 sont convertis. Un palier qui ajoute un champ à l’état l’augmente, et décide de convertir ou de refuser.

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- a saved and restored colony steps to the same state as the original ;
- a save from an unknown format is refused, and a new game still starts ;
- the first year keeps its current season for every day from 1 to 25 ;
- spring follows winter, and the year counter goes up once per year ;
- gathering yields food in spring, and berry bushes refill each year ;
- each winter draws its own cold snap day, and the same seed replays them ;
- some old trees die in every year, not only the first ;
- a spring birth adds a living child with two known parents ;
- a child becomes an adolescent, then an adult who can take a job ;
- siblings never have a child together ;
- the valley tally counts felled trees and game from day one ;
- a colony below two survivors is lost, and spring never ends the game.

Hors TDD : corps à l’écran et image des saisons, contrôlés dans `pnpm dev`.

## Risques

- **Famine de la deuxième année.** Un enfant mange sans travailler. Simulé sur 20 graines : aucune famine quand le joueur couvre les besoins.
- **Peu de place à bâtir.** Le nombre de huttes n’est pas limité, mais la clairière l’est. Vérifier qu’un camp de sept habitants s’y loge.
- **Journal trop long.** Mesuré sans les ordres du joueur : environ 21 Ko par année jouée, 130 Ko après cinq ans, 450 Ko après dix-sept. Le navigateur accepte d’ordinaire quelques Mo. Pas de limite pour l’instant.
- **Corps créés en cours de partie.** Le chargement d’un modèle peut figer une image. Les six corps se préparent au chargement.

## Hors sprint

Arbre des technologies, passage d’ère, accueil, départs, vêtements, maladies, pêche, défrichage, crise à deux options. Ils viennent aux lots 2 à 4.
