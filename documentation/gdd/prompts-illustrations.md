# Prompts — illustrations du GDD

**Statut :** 29 images sur 30 reçues et placées, treize retouches attendues ; reste la crise `32`  
**Date :** 29 déc. 2026  
**GDD :** [gdd.md](gdd.md)

La maquette illustre déjà le néolithique : cinq [captures](#ce-que-la-maquette-montre-déjà) entrent telles quelles dans le GDD. Les 30 prompts couvrent ce qu’elle ne montre pas. Ces images aident à voir le jeu. Ce ne sont pas des assets.

## Ce que la maquette montre déjà

Partie jouée le 29 déc. 2026, version 0.2.0, sans interface.

| Capture | Contenu | Place dans le GDD |
| ------- | ------- | ----------------- |
| [11-depart.jpg](../mocup/ingame/11-depart.jpg) | Awa et Tor au premier matin, sans hutte ni feu | Section 3 |
| [12-chantier.jpg](../mocup/ingame/12-chantier.jpg) | Le feu brûle, la hutte se construit | Section 6 |
| [13-automne.jpg](../mocup/ingame/13-automne.jpg) | La vallée en automne | Section 4 |
| [14-nuit-automne.jpg](../mocup/ingame/14-nuit-automne.jpg) | Nuit d’automne, tout le monde dort | Section 9.1 |
| [15-hiver.jpg](../mocup/ingame/15-hiver.jpg) | Neige et rivière gelée | Section 12 |

## Image de référence

![Vallée de référence](illustrations/reference-vallee.jpg)

[reference-vallee.jpg](illustrations/reference-vallee.jpg) vient de la capture `11-depart`. Les deux habitants sont effacés, car ils n’ont pas encore de vêtements et un générateur pourrait les recopier. Elle donne le style, la caméra et le lieu.

Ne pas joindre les captures `01` à `09` : elles montrent des enfants sans vêtements, et un générateur peut les refuser.

## Mode d’emploi

1. Joindre les images indiquées sous le titre du prompt.
2. Coller le **socle commun**, puis le **cadre de la vallée** si le prompt le demande, puis le prompt.
3. Générer une image à la fois. Dans le lot 2, suivre l’ordre : chaque ère part de l’image retenue pour l’ère d’avant.
4. Joindre toujours la référence en plus, sinon le lieu dérive peu à peu.
5. Vérifier le point noté sous chaque prompt. Un anachronisme suffit à écarter l’image.
6. Ranger l’image retenue dans [illustrations/](illustrations/), sous le nom du prompt, en `.jpg`.

Si le texte ou l’interface apparaissent quand même, relancer avec : « Même image, sans aucun texte ni interface. »

Si un diptyque se mélange, générer les deux panneaux séparément, avec la même image jointe.

## Socle commun

À coller en tête de chaque prompt :

```text
Image d’un jeu vidéo 3D stylisé, de type gestion de colonie. Pas une photo, pas du photoréalisme, pas une peinture.
Garde le style de l’image jointe : volumes doux et ronds, surfaces lisses, matériaux mats, feuillages en boules simples, herbe en touffes, couleurs franches et claires.
Personnages stylisés, tête un peu grande, visage simple. Ils sont toujours entièrement vêtus, selon leur époque. Le métier se lit à la silhouette et à l’outil.
Décor lisible : peu d’objets, chacun utile. Lumière simple, ombres nettes, pas de flou.
Format paysage 16:9.
Aucun texte, aucune lettre, aucun chiffre, aucune interface, aucun logo, aucun filigrane.
```

## Cadre de la vallée

À ajouter après le socle quand le prompt porte la mention **avec le cadre** :

```text
Garde la vallée de l’image jointe : même caméra 3/4, même rivière qui descend de la source de rochers en haut à droite vers la gauche, même gué, même forêt sur l’autre rive, même colline au fond.
Seuls changent les bâtiments, les champs, les gens et la saison. Le premier foyer de pierres reste au centre, à droite du gué.
```

## Images reçues

Vingt-neuf images de l’auteur, le 29 déc. 2026. Le style tient, et la vallée se reconnaît du village à la fusée. Toutes sont placées dans le GDD.

| Image | État | Remarque |
| ----- | ---- | -------- |
| `01-awa-et-tor` | Retenue | — |
| `02-saut-de-generations` | À retoucher | Néolithique : marmite et pointe de lance en métal, deux hommes au lieu du couple |
| `03-trois-vallees` | Retenue | Trait plus dessiné que les autres, sans gêne |
| `10-village` | À retoucher | Faucille et marmite en métal, cheminée de pierre |
| `11-metaux` | À retoucher | Caméra plus haute, colline du fond absente, tonneaux cerclés |
| `12-fer` | Retenue | Une cheminée de pierre en trop, à droite |
| `13-cite` | Retenue | Blé déjà mûr au printemps |
| `14-moyen-age` | Retenue | — |
| `15-moderne` | Retenue | Lunette très grande : lisible, gardée |
| `16-industriel` | Retenue | Eau encore claire près de l’usine |
| `20-voie-vapeur` | Retenue | — |
| `21-voie-petrole` | À retoucher | Un camion roule sur la voie ferrée et tire des wagons |
| `22-voie-plasma` | À retoucher | Réservoirs et camion-citerne de la voie du pétrole |
| `23-voie-atome` | À retoucher | Réservoirs et camion-citerne de la voie du pétrole |
| `30-crise-feu` | À retoucher | À droite, la berge du camp est nue : on ne voit pas les arbres épargnés. Bras et jambes nus dans le grand froid |
| `31-crise-secheresse` | À retoucher | Houes, faucille et marmite en métal, venues de l’image `10` |
| `33-crise-crue` | Retenue | — |
| `34-crise-marchand` | Retenue | — |
| `35-crise-peste` | À retoucher | À gauche, rien ne montre le bourg fermé : pas de porte, la roue tourne, la forge travaille |
| `36-crise-incendie` | À retoucher | À gauche, la carrière a pris la place de la cascade |
| `37-crise-vallee` | Retenue | Le train des familles n’a pas de locomotive : petit détail, gardé |
| `38-crise-dernier-tir` | Retenue | Pont, église et cadrage différents des autres. À refaire seulement si la gêne se voit |
| `40-domestication` | Retenue | — |
| `41-cloche` | Retenue | — |
| `42-registre-du-ciel` | À retoucher | Blé et légumes verts sous la neige, imprimerie en plein air la nuit. La femme au livre manque |
| `43-riviere-vivante` | Retenue | — |
| `44-tison` | Retenue | — |
| `50-colonie-lunaire` | À retoucher | L’arbre est planté dehors, sans air. La Terre montre l’Amérique |
| `51-dernier-regard` | À retoucher | Repères de viseur sur la vitre, moulins à vent, vallée différente de la nôtre |

### Retouches

Joindre l’image à corriger, puis coller le texte. Sans le socle ni le cadre : l’image les porte déjà. L’image corrigée remplace l’ancienne, sous le même nom.

`02-saut-de-generations`

```text
Modifie seulement le panneau de gauche. Garde tout le reste identique.
Remplace la personne accroupie près du feu par une femme adulte aux longs cheveux bruns, en tunique de peaux.
Remplace la marmite et son trépied par une jarre de terre cuite posée au bord des braises.
La lance de l’homme a une petite pointe de silex taillé, liée au manche. Aucun métal.
```

`10-village`

```text
Garde l’image identique, sauf trois détails.
La personne dans le blé tient une petite faucille de bois, au tranchant fait d’éclats de silex. Aucune lame de métal.
Au-dessus du feu, enlève la marmite et le trépied. Pose une jarre de terre cuite au bord des braises.
Enlève la cheminée de pierre de la maison en bas à droite. La fumée sort du toit de chaume.
```

`11-metaux`, avec [`10`](illustrations/10-village.jpg) et [`12`](illustrations/12-fer.jpg) jointes pour la caméra :

```text
Refais la première image avec exactement la caméra et le cadrage des deux autres : ciel visible, colline au fond, double cascade en haut à droite, même forêt, même gué.
Garde les maisons, les champs, le tertre d’herbe, la fouille de roche, le petit four, les moules et les traces de poteaux.
Remplace les tonneaux par des jarres de terre cuite.
```

`21-voie-petrole`

```text
Garde l’image identique, sauf un détail.
En bas à gauche, enlève le camion bleu posé sur la voie ferrée. Mets à sa place une petite locomotive diesel arrondie, sur les rails, qui tire les wagons-citernes.
```

`22-voie-plasma` et `23-voie-atome`

```text
Garde l’image identique, sauf à droite.
Enlève les quatre grands réservoirs ronds colorés et le camion-citerne près de l’église. Mets de l’herbe, quelques arbres et le muret à leur place.
Enlève aussi le tas de charbon en bas à gauche.
```

`30-crise-feu`

```text
Garde l’image identique, sauf deux détails.
Dans le panneau droit, cinq arbres enneigés se dressent sur la berge du camp, exactement là où le panneau gauche montre des souches.
Dans le panneau gauche, les deux adultes portent des capes, des jambières et des bottes de peaux. Leur hache a une lame de pierre polie.
```

`31-crise-secheresse`

```text
Garde l’image identique, sauf les outils et la marmite.
Dans le panneau gauche, les houes sont entièrement en bois, ou en bois avec une pointe de pierre. La faucille est en bois, au tranchant d’éclats de silex. Aucune lame de métal.
Dans les deux panneaux, enlève la marmite et le trépied au-dessus du feu. Pose une jarre de terre cuite au bord des braises. Enlève la cheminée de pierre de la maison de droite.
```

`35-crise-peste`

```text
Modifie seulement le panneau de gauche. Garde le panneau de droite identique.
Une barrière de bois fermée barre le pont de pierre. Les portes et les volets des maisons sont clos.
La roue du moulin est arrêtée : elle ne projette pas d’eau. Le feu de la forge est éteint.
Les étals du marché sont vides, sous leur toile. Aucun habitant dehors, sauf une personne qui pose des fleurs au cimetière.
```

`36-crise-incendie`

```text
Modifie seulement le panneau de gauche. Garde le panneau de droite identique.
Remets la double cascade et les rochers en haut à droite, exactement comme dans le panneau de droite.
Déplace la carrière de pierre claire sur la colline boisée, à gauche de la cascade, là où le panneau de droite montre les souches.
```

`42-registre-du-ciel`

```text
Garde l’image identique, sauf quatre détails.
En bas à gauche, le champ de blé devient un champ nu sous la neige. Dans les jardins, les légumes verts disparaissent sous la neige.
En bas au centre, l’atelier d’imprimerie est vide et rangé, sans personne ni feuilles qui sèchent.
À la fenêtre éclairée de la maison sur la colline, on voit une femme penchée sur un grand livre ouvert.
```

`50-colonie-lunaire`

```text
Garde l’image identique, sauf trois détails.
Les habitants et le jeune arbre sont à l’intérieur de la serre, visibles à travers le verre. Dehors, aucune plante et aucune terre brune. Ils sont quatre.
La Terre montre l’Europe et l’Afrique.
Aucune inscription sur les combinaisons.
```

`51-dernier-regard`, avec [`21`](illustrations/21-voie-petrole.jpg) jointe en plus :

```text
Garde la première image : même diptyque, même fenêtre ronde, même silhouette de dos.
Enlève tous les traits et repères dessinés sur la vitre et autour : une simple fenêtre, pas un viseur.
Dans la vitre de gauche, montre la vallée de la seconde image : même rivière, double cascade, pont, église, moulin à eau, pas de tir. Forêt dense, eau claire.
Dans la vitre de droite, exactement la même vallée et la même ville, avec une cicatrice brune autour du pas de tir et une forêt clairsemée.
Aucun moulin à vent.
```

## Suite

Reste une crise : `32`. Attendre la retouche de `11` : elle en part.

## Liste

| Image | Sujet | Section du GDD |
| ----- | ----- | -------------- |
| `01-awa-et-tor` | Awa et Tor arrivent avec le tison | 5 |
| `02-saut-de-generations` | Le même foyer à travers les siècles | 10 |
| `03-trois-vallees` | Trois vallées, trois graines | 4 |
| `10-village` | Village agricole | 9.2 |
| `11-metaux` | Âge des métaux | 9.3 |
| `12-fer` | Âge du fer | 9.4 |
| `13-cite` | Cité antique | 9.5 |
| `14-moyen-age` | Moyen Âge | 9.6 |
| `15-moderne` | Époque moderne | 9.7 |
| `16-industriel` | Âge industriel | 9.8 |
| `20-voie-vapeur` | Voie de la vapeur | 8 |
| `21-voie-petrole` | Voie du pétrole | 8 |
| `22-voie-plasma` | Voie du plasma | 8 |
| `23-voie-atome` | Voie de l’atome | 8 |
| `30-crise-feu` | Le feu qui baisse | 12 |
| `31-crise-secheresse` | La sécheresse de printemps | 12 |
| `32-crise-fumees` | Les fumées du four | 12 |
| `33-crise-crue` | La crue | 12 |
| `34-crise-marchand` | Le marchand malade | 12 |
| `35-crise-peste` | La peste | 12 |
| `36-crise-incendie` | L’incendie de l’atelier | 12 |
| `37-crise-vallee` | La vallée répond | 12 |
| `38-crise-dernier-tir` | Le dernier tir | 12 |
| `40-domestication` | Les bêtes, une ère après l’autre | 8 |
| `41-cloche` | La cloche | 8 |
| `42-registre-du-ciel` | Le registre du ciel | 8 |
| `43-riviere-vivante` | La rivière vivante | 8 |
| `44-tison` | Le tison | 8 |
| `50-colonie-lunaire` | La première colonie | 9.9 |
| `51-dernier-regard` | Le dernier regard sur la vallée | 10 |

## Lot 1 — Ouverture et lignée

### `01-awa-et-tor` — Awa et Tor arrivent avec le tison

Joindre : [référence](illustrations/reference-vallee.jpg), [03-planche-personnages.jpg](../mocup/illustrations/03-planche-personnages.jpg).

```text
Vue de gestion 3/4, un peu plus proche du sol que l’image jointe. Même rivière, même forêt, même source de rochers.
Fin d’un jour froid de fin d’été. Un homme et une femme adultes arrivent à pied dans la vallée vide. Ils portent des tuniques et des bottes de peaux.
La femme tient contre elle un petit panier garni d’argile, d’où rougeoie un tison. C’est le seul point chaud de l’image.
L’homme porte un fagot et une hache de pierre taillée, à manche de bois.
Aucune hutte, aucun feu, aucun autre habitant. On sent un départ, pas une conquête.
```

À vérifier : le tison est le point le plus lumineux ; aucun métal.

### `02-saut-de-generations` — Le même foyer à travers les siècles

Joindre : [référence](illustrations/reference-vallee.jpg), [14-nuit-automne.jpg](../mocup/ingame/14-nuit-automne.jpg).

```text
Triptyque horizontal, trois panneaux de même taille, exactement le même cadrage : le même cercle de pierres, le même méandre, la même forêt derrière.
Panneau gauche : camp néolithique, le foyer brûle, une hutte ronde de roseaux, deux adultes en tuniques de peaux.
Panneau centre : bourg médiéval, le foyer est éteint et moussu, gardé derrière une clôture basse. Des maisons à pans de bois autour. Une famille passe.
Panneau droit : âge spatial, le même foyer est restauré au milieu d’une place. Une fusée monte au loin. Une personne âgée et un enfant regardent le ciel.
Le foyer est au même endroit dans les trois panneaux. Aucun texte, aucune flèche.
```

À vérifier : le foyer ne bouge pas d’un panneau à l’autre.

### `03-trois-vallees` — Trois vallées, trois graines

Joindre : [référence](illustrations/reference-vallee.jpg).

```text
Triptyque horizontal, trois vallées différentes, même style, même angle de caméra 3/4, même lumière de jour. Aucun habitant, aucun bâtiment.
Panneau gauche : rivière large et lente, prairie ouverte, forêt de feuillus loin de l’eau.
Panneau centre : rivière étroite qui tombe d’un ressaut de roche, collines serrées, sapins.
Panneau droit : rivière en deux grands méandres, prairie humide, affleurement de roche verdâtre sur une pente.
Chaque vallée garde une rive plate près d’un gué, où un camp pourrait s’installer. Aucun texte.
```

À vérifier : chaque vallée a un gué et une rive plate.

## Lot 2 — La vallée ère par ère

### `10-village` — Village agricole

Joindre : [référence](illustrations/reference-vallee.jpg). **Avec le cadre.**

```text
La même vallée au temps des premiers paysans, au début de l’été.
Une douzaine d’habitants en tuniques de lin et de peaux.
Une longue maison de bois et de torchis au toit de chaume, deux petites maisons, un grenier de bois posé sur des poteaux.
Un champ de blé doré, défriché près de la rivière. Une personne coupe des épis avec une faucille de pierre. Une autre moud du grain à genoux sur une pierre plate.
De grandes jarres de terre cuite. Le foyer de pierre du premier camp brûle encore au centre.
Aucun métal, aucune charrue, aucune roue, aucun moulin.
```

À vérifier : ni métal, ni charrue, ni roue.

### `11-metaux` — Âge des métaux

Joindre : [référence](illustrations/reference-vallee.jpg), image [`10`](illustrations/10-village.jpg). **Avec le cadre.**

```text
La même vallée, quelques siècles après le village.
Une vingtaine d’habitants. Maisons de bois et de chaume plus nombreuses, champs plus larges.
Un peu à l’écart, un petit four de terre fume. Un artisan verse du bronze liquide orange dans un moule de pierre. À côté, des haches de cuivre et de bronze et un tas de minerai vert.
Sur une pente, une petite fouille de roche à ciel ouvert.
Un tertre d’herbe pour les morts. L’ancienne longue maison n’est plus qu’une trace de poteaux dans l’herbe.
Les outils de pierre restent les plus nombreux. Aucun fer, aucune brique, aucune fenêtre vitrée.
```

À vérifier : le bronze est rare, la pierre domine.

### `12-fer` — Âge du fer

Joindre : [référence](illustrations/reference-vallee.jpg), image [`11`](illustrations/11-metaux.jpg). **Avec le cadre.**

```text
La même vallée à l’âge du fer, en automne.
Une quarantaine d’habitants, dont une douzaine visibles. Grandes maisons de bois aux toits de chaume, serrées sur la partie haute.
Autour d’elles, une enceinte : un fossé, un talus de terre, un mur de pierre et de bois, une porte simple.
Une forge ouverte : enclume de fer, braises, un forgeron et son aide.
La rivière longe l’enceinte. Le petit four de bronze d’autrefois est en ruine.
Aucun soldat, aucune bataille, aucun château, aucune pierre de taille.
```

À vérifier : enceinte de protection, pas de guerre.

### `13-cite` — Cité antique

Joindre : [référence](illustrations/reference-vallee.jpg), image [`12`](illustrations/12-fer.jpg). **Avec le cadre.**

```text
La même vallée au temps de la cité antique, en Europe tempérée, au printemps.
Une petite ville claire : maisons basses de pierre et de bois, toits de tuiles rouges.
Une route pavée traverse la vallée et passe la rivière sur un pont de pierre.
Une place avec une salle commune. Un petit temple simple. Un canal de pierre amène l’eau depuis la source.
Un marchand décharge des amphores d’une charrette tirée par un bœuf. Un scribe tient une tablette de cire, sans écriture visible.
L’ancien mur de l’âge du fer se voit encore, à moitié mangé par l’herbe.
Petite ville de campagne. Aucune église, aucun colisée, aucune armée.
```

À vérifier : petite ville, pas Rome ; aucune église.

### `14-moyen-age` — Moyen Âge

Joindre : [référence](illustrations/reference-vallee.jpg), image [`13`](illustrations/13-cite.jpg). **Avec le cadre.**

```text
La même vallée au Moyen Âge, un matin d’automne.
Un bourg de maisons à pans de bois et de pierre, un petit marché, des ateliers ouverts.
Au bord de la rivière, un moulin à eau dont la grande roue de bois tourne.
Une petite église de pierre avec un clocher, et un cimetière clos de murs bas.
Autour, trois grands champs : un doré, un vert, un laissé en repos.
Les gens portent des tuniques et des capuches de laine de couleur.
Des restes de la voie antique et du temple servent de murets. Aucun château, aucun chevalier.
```

À vérifier : la roue touche l’eau ; un champ sur trois est au repos.

### `15-moderne` — Époque moderne

Joindre : [référence](illustrations/reference-vallee.jpg), image [`14`](illustrations/14-moyen-age.jpg). **Avec le cadre.**

```text
La même vallée au dix-huitième siècle, en été.
Le bourg a grandi : maisons de pierre à étages, faubourgs, routes de terre droites.
Un atelier d’imprimerie aux portes ouvertes : une presse de bois, des feuilles qui sèchent sur des cordes, sans texte lisible.
Une longue manufacture aux nombreuses fenêtres.
Sur la colline, une petite maison d’observation avec une lunette tournée vers le ciel.
Plus loin, l’entrée d’une mine de charbon et son treuil de bois.
Le moulin, l’église et le vieux tertre sont toujours là. Aucune cheminée d’usine, aucun train.
```

À vérifier : ni usine, ni train.

### `16-industriel` — Âge industriel

Joindre : [référence](illustrations/reference-vallee.jpg), image [`15`](illustrations/15-moderne.jpg). **Avec le cadre.**

```text
La même vallée au dix-neuvième siècle, avant le choix d’une grande énergie.
Une usine de brique, une première haute cheminée, une petite locomotive à vapeur sur une voie qui longe la rivière.
Des rangées de maisons ouvrières, une gare simple, une école.
La fumée monte d’un seul côté. L’eau est un peu brunie près de l’usine. La forêt a reculé.
En face, l’église, le moulin et le bourg de pierre restent colorés et habités.
La scène reste lumineuse. La vallée paraît forte, mais fatiguée. Aucune voiture, aucun avion.
```

À vérifier : on voit le prix payé, sans décor lugubre.

## Lot 3 — Les quatre voies

### `20-voie-vapeur` — Voie de la vapeur

Joindre : [référence](illustrations/reference-vallee.jpg), image [`16`](illustrations/16-industriel.jpg). **Avec le cadre.**

```text
La même vallée à l’âge spatial, dans une histoire imaginaire où la vapeur a tout construit.
Chaudières de laiton, longs tuyaux de cuivre, grands engrenages, serres chauffées à la vapeur.
Sur la colline, un canon géant de fer et de laiton, incliné vers la Lune visible en plein jour. Une petite capsule ronde attend devant sa bouche.
Des wagons de charbon, des réservoirs d’eau. Beaucoup de vapeur blanche, un peu de fumée grise.
Le bourg, l’église et le vieux moulin sont encore là.
```

À vérifier : le canon vise la Lune et domine l’image.

### `21-voie-petrole` — Voie du pétrole

Joindre : [référence](illustrations/reference-vallee.jpg), image [`16`](illustrations/16-industriel.jpg). **Avec le cadre.**

```text
La même vallée à l’âge spatial, dans une histoire où le pétrole a tout construit.
Derricks de métal, réservoirs ronds colorés, routes lisses, camions aux formes arrondies des années cinquante.
Sur un pas de tir, une haute fusée élancée à carburant liquide, entourée d’une tour de métal rouge.
Une fine nappe irisée sur un bras de la rivière rappelle le prix de cette énergie.
Le bourg, l’église et le vieux moulin sont encore là. Aucune marque, aucun logo.
```

À vérifier : une nappe discrète, sans désastre.

### `22-voie-plasma` — Voie du plasma

Joindre : [référence](illustrations/reference-vallee.jpg), image [`16`](illustrations/16-industriel.jpg). **Avec le cadre.**

```text
La même vallée à l’âge spatial, au crépuscule, dans une histoire imaginaire où l’électricité et le plasma ont tout construit.
Un barrage ferme le haut de la rivière. Des pylônes élégants, de grandes bobines de cuivre et de verre, des arcs de lumière violette et bleue.
Une longue rampe électrique monte le long de la colline vers le ciel. Un petit vaisseau blanc y est posé.
Des fenêtres chaudes dans le bourg. Une eau claire, mais un lit de rivière plus étroit sous le barrage.
Le bourg, l’église et le vieux moulin sont encore là.
```

À vérifier : la rampe se lit comme un lanceur, pas comme un pont.

### `23-voie-atome` — Voie de l’atome

Joindre : [référence](illustrations/reference-vallee.jpg), image [`16`](illustrations/16-industriel.jpg). **Avec le cadre.**

```text
La même vallée à l’âge spatial, dans une histoire où l’atome a tout construit, avec les formes optimistes des années cinquante.
Un réacteur sous un dôme blanc, deux tours de refroidissement claires, des bâtiments ronds aux couleurs pastel.
Un pas de tir avec une fusée argentée aux ailerons arrondis.
Au bout de la vallée, une petite zone clôturée où l’herbe a poussé seule.
Le bourg, l’église et le vieux moulin sont encore là. Aucune explosion, aucun symbole, aucune arme.
```

À vérifier : aucune bombe, aucun champignon.

## Lot 4 — Les neuf crises

### `30-crise-feu` — Le feu qui baisse

Joindre : [14-nuit-automne.jpg](../mocup/ingame/14-nuit-automne.jpg), [15-hiver.jpg](../mocup/ingame/15-hiver.jpg).

```text
Diptyque, nuit d’hiver au camp néolithique, neige, rivière gelée. Même cadrage dans les deux panneaux.
Panneau gauche : deux adultes en tuniques et capes de peaux abattent un arbre de la berge à la hache de pierre. Le feu est haut. Des souches claires bordent la rivière.
Panneau droit : la berge est encore boisée. Une seule grande hutte est éclairée de l’intérieur, le feu dehors est très bas. Les réserves de nourriture sont presque vides.
```

À vérifier : souches à gauche, berge boisée à droite.

### `31-crise-secheresse` — La sécheresse de printemps

Joindre : image [`10`](illustrations/10-village.jpg).

```text
Diptyque, village agricole sous un ciel blanc de chaleur. Même cadrage.
Panneau gauche : des villageois creusent à la houe de bois une rigole, de la rivière au champ. Le blé reverdit, la rivière est basse.
Panneau droit : le champ jauni est laissé au repos. Des villageois partent vers la forêt avec paniers et arcs, sur un sentier neuf.
Aucun outil de métal.
```

À vérifier : outils de bois et de pierre.

### `32-crise-fumees` — Les fumées du four

Joindre : image [`11`](illustrations/11-metaux.jpg).

```text
Diptyque, village de l’âge du bronze. Même cadrage.
Panneau gauche : le four est rebâti loin des maisons, sur une butte au vent. Des porteurs font un long trajet. L’air du village est clair.
Panneau droit : le four reste entre les maisons, la terre est noire autour. Des artisans fatigués se relaient, l’un tousse dans son bras.
```

À vérifier : la distance du four se lit au premier regard.

### `33-crise-crue` — La crue

Joindre : image [`12`](illustrations/12-fer.jpg).

```text
Diptyque, village de l’âge du fer, rivière brune et très haute sous la pluie. Même cadrage.
Panneau gauche : les habitants renforcent le mur en digue avec pierres et troncs. Les maisons sont au sec, les champs de l’autre rive sont sous l’eau.
Panneau droit : les maisons basses sont vides et inondées. Les habitants montent vers la hauteur avec leurs affaires. L’eau s’étale en prairie humide.
Personne n’est blessé ni emporté.
```

À vérifier : tendu, sans victime montrée.

### `34-crise-marchand` — Le marchand malade

Joindre : image [`13`](illustrations/13-cite.jpg).

```text
Diptyque, cité antique, entrée de la route pavée. Même cadrage.
Panneau gauche : une porte de bois ferme la route près d’une borne de pierre. Dehors, un marchand assis près de sa charrette, l’air fiévreux. Dedans, la ville continue.
Panneau droit : dans une maison ouverte et claire, des habitants soignent le marchand couché, avec de l’eau et des couvertures. Ses marchandises sont déchargées sur la place.
```

À vérifier : le marchand reste digne dans les deux cas.

### `35-crise-peste` — La peste

Joindre : image [`14`](illustrations/14-moyen-age.jpg).

```text
Diptyque, bourg médiéval sous un ciel bas. Même cadrage.
Panneau gauche : les portes du bourg sont fermées, les rues sont vides, la roue du moulin est arrêtée. Un cimetière clos près de l’église, des fleurs posées.
Panneau droit : des familles s’éloignent vers des hameaux neufs, dans des clairières de la forêt. Les champs sont tenus.
Aucun corps, aucun masque à bec.
```

À vérifier : aucun corps, aucun masque à bec.

### `36-crise-incendie` — L’incendie de l’atelier

Joindre : image [`15`](illustrations/15-moderne.jpg).

```text
Diptyque, bourg du dix-huitième siècle, après l’incendie d’un atelier. Même cadrage.
Panneau gauche : des maçons rebâtissent la rue en pierre, lentement. Une carrière profonde s’ouvre dans la colline. Des familles attendent sous des toiles.
Panneau droit : la rue est déjà rebâtie en bois neuf, l’atelier travaille. La colline derrière est déboisée, couverte de souches.
```

À vérifier : la carrière à gauche, la colline nue à droite.

### `37-crise-vallee` — La vallée répond

Joindre : image [`16`](illustrations/16-industriel.jpg).

```text
Diptyque, vallée industrielle. Même cadrage.
Panneau gauche : l’usine tourne au ralenti. Des bassins filtrent l’eau, de jeunes arbres sont plantés sur une friche qui reverdit. Quelques familles partent en train.
Panneau droit : l’usine tourne à plein, la ville grandit. Au bout de la vallée, une terre grise et clôturée, sans arbres, visible de partout.
```

À vérifier : la terre morte se voit de loin.

### `38-crise-dernier-tir` — Le dernier tir

Joindre : image de la voie retenue, [`21`](illustrations/21-voie-petrole.jpg) par défaut.

```text
Diptyque, âge spatial. Même cadrage.
Panneau gauche : la fusée décolle. Le vent pousse un nuage brun vers les champs et les maisons. Une clairière brûlée entoure le pas de tir.
Panneau droit : la fusée attend, plus loin, sur un pas de tir déplacé. La vallée est verte. Des habitants regardent le ciel, quelques-uns s’en vont avec des valises.
```

À vérifier : le vent se lit dans la fumée.

## Lot 5 — Les bonus d’ère

### `40-domestication` — Les bêtes, une ère après l’autre

Joindre : [01-vallee-jour.jpg](../mocup/illustrations/01-vallee-jour.jpg).

```text
Planche de cinq petites scènes côte à côte, même échelle, même lumière de jour, fond d’herbe simple.
1) Un adulte en tunique de peaux tend de la nourriture à un jeune loup attaché près d’une hutte.
2) Un enclos de branches avec deux moutons, une chèvre et leur petit.
3) Un cheval brun trapu apprend à tirer un traîneau de bois.
4) Des poules et des poussins devant une maison de bois.
5) Un chat assis sur un sac de grain, à la porte d’un grenier de pierre.
Les bêtes sont calmes et vivantes. Aucun texte, aucun numéro.
```

À vérifier : cinq scènes, aucun chiffre.

### `41-cloche` — La cloche

Joindre : image [`14`](illustrations/14-moyen-age.jpg).

```text
Bourg médiéval, au crépuscule. Dans une fosse creusée près de l’église, un maître fondeur et ses aides coulent du bronze orange dans un moule de terre.
Les habitants regardent, à distance. Le clocher vide attend derrière eux.
Le métal en fusion éclaire les visages. Un moment grave et heureux.
```

À vérifier : le clocher est encore vide.

### `42-registre-du-ciel` — Le registre du ciel

Joindre : image [`15`](illustrations/15-moderne.jpg).

```text
Nuit d’hiver claire, époque moderne. Une petite maison sur la colline au-dessus du bourg enneigé.
À la fenêtre éclairée, une femme note ses relevés dans un grand livre, sans écriture lisible. Dehors, une lunette de laiton, une girouette, un pluviomètre.
La pleine Lune domine la vallée. C’est le premier regard du lieu vers elle.
```

À vérifier : la Lune est le second sujet.

### `43-riviere-vivante` — La rivière vivante

Joindre : image [`16`](illustrations/16-industriel.jpg).

```text
Âge industriel, matin clair. Au premier plan, une rivière transparente avec des poissons, des iris et des joncs. Un enfant et une personne âgée, habillés, pêchent depuis la berge.
Derrière, des bassins de sable filtrent l’eau. Plus loin, l’usine de brique travaille, sa cheminée fume un peu.
L’eau claire et l’usine tiennent dans la même image.
```

À vérifier : l’usine est en marche.

### `44-tison` — Le tison

Joindre : [14-nuit-automne.jpg](../mocup/ingame/14-nuit-automne.jpg), image [`02`](illustrations/02-saut-de-generations.jpg).

```text
Gros plan calme, âge spatial. Deux mains gantées d’une combinaison blanche posent un morceau de charbon noir dans une petite boîte de verre.
À l’arrière-plan, le vieux cercle de pierres du premier foyer de la vallée, restauré. Au loin, la silhouette d’un lanceur à l’aube.
Seule couleur chaude : une lueur orange sur le verre.
```

À vérifier : un charbon éteint, pas une flamme.

## Lot 6 — La fin

### `50-colonie-lunaire` — La première colonie

Joindre : image de la voie retenue : [`20`](illustrations/20-voie-vapeur.jpg), [`21`](illustrations/21-voie-petrole.jpg), [`22`](illustrations/22-voie-plasma.jpg), [`23`](illustrations/23-voie-atome.jpg).

```text
Surface de la Lune, ciel noir. Quelques modules ronds et une serre éclairée, pleine de plantes vertes.
Quatre habitants en combinaisons colorées, simples et lisibles, plantent un jeune arbre dans la serre.
Au-dessus de l’horizon gris, la Terre bleue.
Petite, fragile, accueillante : un nouveau camp, comme le premier. Aucun drapeau, aucun logo.
```

À vérifier : ressemble à un camp, pas à une base militaire.

### `51-dernier-regard` — Le dernier regard sur la vallée

Joindre : [référence](illustrations/reference-vallee.jpg), image [`50`](illustrations/50-colonie-lunaire.jpg).

```text
Diptyque. Une même fenêtre ronde de la colonie lunaire, vue de l’intérieur, avec la silhouette d’un habitant de dos. Dans la vitre, une vue très agrandie de la vallée, comme dans une longue-vue.
Panneau gauche : une vallée verte, une rivière claire, une forêt dense autour d’une ville colorée.
Panneau droit : la même vallée, avec une cicatrice brune et une forêt clairsemée.
Même cadrage, même silhouette. Seule la vallée change.
```

À vérifier : la différence tient à la vallée seule.
