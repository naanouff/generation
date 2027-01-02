# Sprint — L’arbre et le passage (`ARB`)

**Statut :** livré, `ARB-0` à `ARB-5`  
**Date :** 2026-12-30  
**Branche :** `feature/etape-4-blocking`  
**Étape :** 4, lot 2

Spécification : [../etape-4.md](../etape-4.md).  
Systèmes : [../gdd/systemes-par-ere.md](../gdd/systemes-par-ere.md) — `SO-13`, `SO-14`, `SO-15`, `SN-09`, `SN-20`.

## Pourquoi maintenant

L’auteur a joué cinq années ([sprint-partie-qui-dure.md](sprint-partie-qui-dure.md#partie-de-lauteur)). La gestion des activités lui plaît. Il manque de la **récompense** pour continuer. L’arbre du GDD y répond : un savoir s’ouvre par le travail.

## Paliers

| Palier | Contenu | État |
| ------ | ------- | ---- |
| `ARB-0` Savoirs par le travail | Travail compté, ouverture, effet, panneau avec jauges, carte à l’ouverture. Deux nœuds : Pierre polie, Peaux | **Livré** |
| `ARB-1` Bilan de l’année | Une carte au printemps : années tenues, récolte et record, naissances ou ce qui a manqué | **Livré** |
| `ARB-2` Palier de l’ère | 4 habitants tenus une année, montrés à l’écran, repris s’ils retombent. Barre de l’année sous la saison | **Livré** |
| `ARB-5` Accueil de gens de passage | Chaque été, une ou deux personnes demandent à rester. Avancé du lot 3 à la demande de l’auteur | **Livré** |
| `ARB-3` Recettes en plusieurs étapes | `SN-20` : chasser, gratter, coudre, porter | **Livré** |
| `ARB-4` Description unique de la vallée | `SO-13` : relief, rivière, gué, gisements, gibier et camp lus au même endroit, shaders compris | **Livré** |

Tous les paliers sont livrés. La suite est le lot 3.

## Savoirs : ce qui est livré

Chiffres en **proposition**, dans [`balance.ts`](../../src/game/balance.ts).

| Nœud | S’ouvre quand | Effet |
| ---- | ------------- | ----- |
| Pierre polie | 120 bois coupés et 20 pierres taillées | 25 % de bois et de pierre en plus par journée |
| Peaux | 12 peaux gardées. Lièvre, biche et sanglier en donnent une, le canard aucune | Le cadre à peaux, le Grattage et la Couture ([détail](#recettes--ce-qui-est-livré)) |

- Règles : [`knowledge.ts`](../../src/game/systems/knowledge.ts). Panneau **Savoirs**, touche `K`.
- Le panneau dit quel métier fait avancer un savoir. Une fois ouvert, il dit par quel travail et quel jour.
- Quand tout est ouvert, le panneau dit que la suite n’est pas encore dans cette version. Rien à l’écran ne doit faire attendre ce qui n’existe pas.
- Pêche, Chien et Champ et grenier n’y figurent pas : ils demandent le lot 3.
- `SAVE_FORMAT` passe à 5. Une partie plus ancienne garde le mérite du travail déjà fait, lu dans son journal. Chaque bête tuée y compte alors pour une peau.

**Simulation, 12 graines, huit années.** Pierre polie s’ouvre en l’an 2. Peaux s’ouvre entre l’an 2 et l’an 6, selon la part de chasse.

## Bilan de l’année : ce qui est livré

- La carte paraît au premier jour du printemps, sans arrêter le temps. Elle reste jusqu’à « Continuer ».
- Sans naissance, elle dit pourquoi : vivres, place ou couple. Le journal le dit aussi.
- Code : [`news.ts`](../../src/gameView/news.ts).

Contrôlé dans le jeu avec une sauvegarde préparée : deux savoirs ouverts, jauges en cours, bilan de l’an 3, entrepôt debout.

## Palier de l’ère : ce qui est livré

- **Règle** : 4 habitants, enfants compris, pendant 24 jours de suite. Sous 4, le compte repart de zéro. Une fois tenu, il reste acquis. **Proposition** pour ce dernier point.
- Le panneau, renommé **Objectif**, montre les habitants, les jours tenus, et ce qu’il faut pour une naissance.
- Une carte et une ligne au journal disent quand le compte commence, retombe et est tenu.
- Le compte se lit dans les naissances et les morts ([`milestone.ts`](../../src/game/systems/milestone.ts)). Rien ne s’ajoute à la sauvegarde pour lui, et une partie en cours garde ses jours déjà tenus. Un nouveau venu compte depuis son jour d’arrivée.
- L’ouvrage d’ouverture et le passage au village ne sont pas là. Le panneau le dit.

**Simulation, 16 graines, un joueur ordinaire** : dans 14 parties, le compte commence entre l’an 5 et l’an 7 et il est tenu un an plus tard. Les deux autres se perdent avant une naissance.

## Accueil : ce qui est livré

L’auteur, en l’an 9, ne pouvait plus avoir de quatrième habitant. Sa seule hutte était pleine aux printemps des ans 6 et 7. Ensuite, Awa et Tor étaient trop âgés, et leur fille n’avait personne à épouser. L’objectif était hors d’atteinte, et rien ne le disait.

Chiffres en **proposition**, dans [`balance.ts`](../../src/game/balance.ts).

- **Venue** : une fois par an, en été, à partir de l’an 2. Le temps s’arrête et le jeu demande : accueillir, ou laisser partir.
- **Condition** : une place en hutte et 5 rations par personne. Sinon, « Accueillir » est grisé et la question dit ce qui manque.
- **Qui vient** : un adulte sans parenté avec le camp, parfois un couple s’il y a de quoi les prendre. Une personne seule est du sexe qui manque au camp.
- **Objectif** : l’aide dit ce qui manque maintenant. Une hutte d’abord, puis les nouveaux venus et les naissances.
- Règles : [`visitors.ts`](../../src/game/systems/visitors.ts). La question passe par le mécanisme du coup de froid.
- Une partie en cours reçoit ses premiers visiteurs l’été suivant, sans conversion.
- Les graines et les bêtes qu’ils laissent (`SN-13`) attendent l’agriculture et l’élevage.

**Simulation, un joueur ordinaire qui accueille.** Avec une hutte, le camp ne dépasse jamais 3 habitants (6 graines). Avec 2 huttes, l’objectif est tenu en l’an 4 et les 6 parties durent encore en l’an 16. Avec 4 huttes, il est tenu en l’an 4 aussi, mais 2 parties sur 6 se perdent en l’an 10. L’objectif vient donc plus vite qu’avant l’accueil : à juger en jouant.

Contrôlé dans le jeu : deux personnes accueillies, puis une refusée faute de place.

## Recettes : ce qui est livré

Une matière passe par plusieurs mains avant de servir. Chiffres en **proposition**, dans [`balance.ts`](../../src/game/balance.ts).

| Étape | Où | Par journée |
| ----- | -- | ----------- |
| Chasse | Dans la vallée | Lièvre, biche et sanglier donnent une peau brute |
| Grattage | Cadre à peaux : un seul au camp, offert par le savoir Peaux | 3 peaux brutes deviennent 3 peaux grattées |
| Couture | À l’atelier de couture ([ajouté au lot 3](sprint-fin-neolithique.md#corrections-après-la-partie-de-lauteur)) | 1,5 peau grattée devient une demi-tenue |

- **Coût** : 3 peaux par tenue. Les 12 peaux qui ouvrent le savoir en font donc 4.
- **Porter** : le soir, une tenue finie va à la personne qui a le plus froid et n’en a pas. Le journal le dit.
- **Effet** : 8 °C de plus au froid, pour elle seule, sans jamais donner chaud. Le savoir Peaux ne réchauffe plus tout le camp à lui seul.
- **À l’écran** : trois comptes en haut, un tas au camp, une chemise à côté du nom de qui est vêtu. Un poste sans matière le dit.
- Règles : [`production.ts`](../../src/game/systems/production.ts) pour toutes les recettes, [`clothing.ts`](../../src/game/systems/clothing.ts) pour les tenues.
- **Ajouté au lot 3** : les tenues se voient, s’usent, et leur chaleur suit la matière ([`NEO-4`](sprint-fin-neolithique.md#neo-4-tenues-qui-se-voient-et-susent)). Le cadre et le tas sont des formes provisoires.
- `SAVE_FORMAT` passe à 7. Si Peaux était ouvert, chaque vivant porte déjà une tenue. Les peaux qui restent vont au tas.

**Simulation, 8 graines, douze années.** Quatre parties se perdent avant que Peaux s’ouvre. Dans les quatre autres, le savoir s’ouvre en l’an 2 ou 3, la première tenue est portée en l’an 3, et tous sont vêtus à la fin. La santé perdue au froid y est quatre fois plus faible que sans aucune tenue. L’objectif est tenu en l’an 4 dans les deux cas.

Contrôlé dans le jeu avec deux sauvegardes préparées, dont une au format 6.

## Description de la vallée : ce qui est livré

Rien ne change en jouant. Avant, le tracé de la rivière était recopié dans deux shaders, et le camp décrit deux fois. Changer la vallée demandait de retoucher chaque copie.

- **Un seul endroit** : [`valley.ts`](../../src/game/model/valley.ts). Il porte l’étendue, le relief et ses graines, la rivière, le gué, le camp, les gisements et le gibier.
- **Shaders** : le jeu écrit la description en tête des shaders du sol et de l’eau quand il les charge ([`valleyShader.ts`](../../src/mocup/blockout/valleyShader.ts)). La courbe de la rivière n’y est plus écrite qu’une fois, dans `valley_river.wgsl`.
- **Règle à garder** : la rivière coule toujours vers les z croissants. Les shaders lisent son lit d’après z. Un test le vérifie.
- **Pas encore** : le camp reste au centre de la vallée, et une partie n’a pas le choix de sa vallée. Tirer une vallée d’une graine est `SO-23`.

Contrôlé par une empreinte prise avant et après : relief, rivière, gué, chemins, gisements, gibier et camp sont identiques. À l’écran, l’ancienne et la nouvelle version donnent la même image. Les parties enregistrées ne changent pas.

## Barre de défilement

Demandée par l’auteur : la barre du navigateur couvrait la fin des lignes. Tous les panneaux qui défilent partagent maintenant une barre fine, aux couleurs du parchemin, qui a sa propre place. C’est la classe `hud-scroll` de [`style.css`](../../src/style.css), à reprendre pour tout nouveau panneau. Le panneau Objectif défile aussi quand la place manque.

## Chemins gardés

Signalé par l’auteur : les chemins tracés par les pas s’effaçaient à chaque reprise. L’usure du sol se range maintenant avec la partie, pour environ 20 Ko. Une partie rangée sans eux reprend dans l’herbe. Contrôlé dans le jeu.

## Barre de l’année

Demandée par l’auteur. Sous la saison et l’année, une barre se remplit d’un printemps au suivant, avec un trait à chaque saison. La première année est plus courte et n’a pas de printemps ; la barre s’y adapte.

## Cause des morts : corrigé

Le jeu annonçait la cause qui avait pris le plus de santé depuis le début. La petite faim de chaque jour finissait par l’emporter : une mort de soif devenait une mort de faim. Il retient maintenant ce qui explique la santé qui **manque encore** ; guérir l’efface. Le journal, les alertes de santé et la fin racontée s’en servent.

`SAVE_FORMAT` passe à 6. Dans une ancienne partie, la santé qui manque est partagée selon les pertes passées ; les morts d’avant gardent leur cause annoncée.
