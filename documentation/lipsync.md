# Faire parler les personnages — préparation

**Statut :** proposition du 31 déc. 2026, à relire par l’auteur. La voix est choisie : une banque de syllabes, à confirmer par un essai. La langue, le traducteur et la bouche sont livrés dans le studio d’avatar. Restent la voix et les cut scenes.  
**Tickets :** `PAR-1` à `PAR-8`, plus bas  
**Voir aussi :** [la langue](gdd/scenario.md#la-langue), [le contrat du visage](avatar.md#le-contrat-du-visage), [le studio de cut scenes](studio.md)

**But :** les lèvres suivent une langue inventée. Cette langue change au fil de la partie, sans refaire les scènes.

## L’idée centrale

**Le lipsync ne part pas du son. Il part des mots.**

D’habitude, un outil écoute un enregistrement et devine la bouche. Ici, cela marche mal :

- ces outils sont faits pour des langues qui existent ;
- à chaque changement de la langue, il faudrait réenregistrer et refaire les bouches.

Nous écrivons la langue. Nous connaissons donc les sons de chaque phrase. Une seule phrase, écrite en sons, donne tout le reste :

```mermaid
flowchart LR
  Scene["Clé de parole : qui, quand, quelle phrase"] --> Phrase["Phrase : une suite de mots"]
  Partie["État de la langue dans la partie"] --> Sons
  Phrase --> Sons["Suite de sons, avec leur durée"]
  Sons --> Bouche["Bouche"]
  Sons --> Voix["Voix"]
  Sons --> Texte["Sous-titre et traduction"]
```

Si un mot change, la bouche, la voix et le sous-titre changent ensemble.

## Ce qui est livré

Dans le studio d’avatar, panneau « Parole » : on écrit en français, on appuie sur « Faire parler », et Awa ou Tor le dit, avec une voix d’essai ou en silence. On voit la phrase dans la langue, mot à mot, puis ses syllabes. Celle qui se dit s’allume. On règle l’articulation et la vitesse, et on peut jouer en boucle.

| Étape | Fichier |
| ----- | ------- |
| Alphabet et syllabes | `src/language/alphabet.ts` |
| Vocabulaire du néolithique | `src/language/neolithic.ts`, à lire dans [la langue](gdd/langue.md) |
| Français vers la langue | `src/language/translate.ts` |
| Texte de la langue vers les sons et leur durée | `src/language/speech.ts` |
| Sons vers la bouche | `src/avatar/mouth.ts` |
| Voix de synthèse, à l’essai | `scripts/speak.py`, expliqué dans [la voix](voix.md) |
| Panneau | `src/avatarStudio/panels/SpeechPanel.tsx` |

**Limites du traducteur.** Il lit mot à mot, avec des règles simples. Il est fait pour des phrases courtes. Une tournure compliquée ou un mot français à double sens peut donner un résultat faux : la ligne mot à mot sert à le voir.

## Ce qui existait avant

| Sujet | État |
| ----- | ---- |
| Bouche d’Awa et de Tor | Découpée, avec dents et langue, en gros plan seulement |
| Formes du visage | Huit, le plafond du moteur par maillage. Toutes prises. Trois touchent la bouche : `mouthOpen`, `smile`, `frown` |
| Mâchoire | Pas d’os. `mouthOpen` déplace les points de la peau, des dents du bas et de la langue |
| Clés de visage | Expression, force et regard, relus à chaque instant : on peut reculer dans la timeline |
| Son | Aucun, ni dans le jeu, ni dans le studio, ni dans les paquets w3dts employés |
| Lexique, grammaire | Rien d’écrit |
| Phrases à dire | Deux dans l’intro, dites par Tor, plans 3 et 8 |

**Déjà figé** dans le scénario : dans les cinématiques, on entend la langue. Dans le jeu, on la lit, avec sa traduction. Le lipsync ne sert donc qu’aux cut scenes. Les habitants de la vallée n’en ont pas besoin.

## 1. La langue

### Choisir ses sons pour les lèvres

La langue est à nous : autant choisir des sons qui se lisent sur une bouche.

Proposition pour la langue de la montagne :

- **Voyelles :** `a`, `e`, `i`, `o`, `u`. Cinq bouches faciles à distinguer.
- **Consonnes :** `m`, `p`, `t`, `k`, `n`, `l`, `r`, `s`, et `w`, sans lequel Awa n’aurait pas de nom. `m` et `p` ferment les lèvres : ce sont elles qui rendent le lipsync crédible.
- **Ni `f` ni `v` au départ.** Ils demandent une forme de plus, la lèvre sous les dents. Ils peuvent arriver des ères plus tard, quand `p` devient `f` : ce changement a eu lieu dans de vraies langues.
- **Syllabes simples :** une consonne puis une voyelle, parfois un `n`, un `l` ou un `r` à la fin.

### Comment elle évolue

Deux mouvements différents :

| Mouvement | Quand | Exemple |
| --------- | ----- | ------- |
| **Les mots** arrivent ou se perdent | Pendant une ère, sur un événement de la partie | Un savoir s’ouvre, des inconnus sont accueillis, un marchand passe |
| **Les sons** glissent | Au saut de générations seulement | `k` devient `g` entre deux voyelles, partout à la fois |

Au sein d’une génération, la prononciation ne bouge pas : personne ne change d’accent en un hiver. En revanche, le vocabulaire grandit tous les ans.

**On n’écrit pas neuf dictionnaires.** On écrit les mots de la langue mère, puis quelques règles de son par saut. Le jeu en tire les mots de chaque ère. Exemple inventé, pour montrer le principe :

| Ère | Règle du saut | « tison » | « feu » |
| --- | ------------- | --------- | ------- |
| Néolithique | — | `tukali` | `pauma` |
| Âge des métaux | `k` devient `g` entre deux voyelles | `tugali` | `pauma` |
| Cité antique | `p` au début devient `f` | `tugali` | `fauma` |
| Moyen Âge | la voyelle finale tombe | `tugal` | `faum` |
| Époque moderne | `au` devient `o` | `tugal` | `fom` |

« Tison » se reconnaît d’un bout à l’autre, comme le veut le scénario. « Feu » change trop : pour les quelques mots qui traversent le jeu, l’auteur relit le résultat et peut écarter une règle.

### Deux parties, deux langues

Les mots venus d’un événement dépendent de la partie. Deux joueurs n’auront donc pas tout à fait la même langue. L’état se recalcule depuis ce que la partie sait déjà : l’ère, les savoirs ouverts, les gens accueillis. Il ne reste à ranger dans la sauvegarde que ce qu’elle ne garde pas encore.

L’intro est à part. Elle passe avant la partie : elle est toujours dans la langue de la montagne.

### Ce qu’on écrit

- **Un lexique :** pour chaque mot, sa forme mère, son sens, ce qui le fait arriver, ce qui le fait disparaître.
- **Des règles de son** par saut, dans l’ordre.
- **Des phrases :** une suite de mots du lexique, et leur traduction en français.
- **Une grammaire minuscule :** l’ordre des mots et la négation. Pas de conjugaison.

Les sous-titres se lisent comme ils se prononcent. L’écriture propre à la langue n’arrive qu’à la cité antique, comme prévu.

## 2. La bouche

### Deux os et une forme changée

**Livré.** Le plafond de huit formes est atteint, sans toucher au moteur :

- **Un os `Jaw`** ouvre la mâchoire. Il entraîne la lèvre du bas, les dents du bas, la langue et la barbe de Tor. Un os tourne mieux qu’une forme et corrige aussi la lumière sur le menton.
- **Un os `Tongue`** lève la pointe de la langue pour `t`, `n`, `l`.
- **La forme `mouthOpen` laisse sa place à `mouthRound`**, la bouche ronde de `o` et `u`. Les expressions qui ouvraient la bouche, la surprise et l’inquiétude, passent par l’os.

Ces deux os se rangent après ceux du jeu, comme les yeux et la queue de cheval. Les gestes et les tenues ne changent donc pas. La version du jeu n’en a pas besoin.

**Si ces huit formes ne suffisent pas :** couper la tête en deux maillages, haut et bas du visage. Chacun a ses huit formes. Le prix est une jointure à garder invisible et un dessin de plus. À ne faire que si l’essai le demande.

### Des sons aux bouches

Sept bouches suffisent pour la langue mère :

| Bouche | Sons | Mâchoire | Lèvres | Langue |
| ------ | ---- | -------- | ------ | ------ |
| Repos | silence | presque fermée | — | — |
| Fermée | `m`, `p` | fermée | jointes | — |
| Grande ouverte | `a` | très ouverte | — | basse |
| Étirée | `e`, `i` | peu ouverte | coins tirés, avec un peu de `smile` | — |
| Ronde | `o`, `u`, `w` | `o` mi-ouverte, `u` presque fermée | `mouthRound` | — |
| Pointe | `t`, `n`, `l`, `r`, `s` | peu ouverte | celles de la voyelle voisine | levée, à peine pour `s` |
| Fond | `k` | mi-ouverte | celles de la voyelle voisine | — |

Une huitième, la lèvre sous les dents, viendra avec `f` et `v`. Il faudra lui trouver une place : c’est le moment où couper la tête en deux peut devenir utile.

### Ce qui fait vrai

- **Les sons se mêlent.** La bouche prépare la voyelle pendant la consonne : dans `tu`, les lèvres sont déjà rondes sur le `t`.
- **`m` et `p` ferment toujours,** même dans une phrase rapide. C’est la faute que l’œil voit d’abord.
- **La bouche est un peu en avance sur le son,** de quelques centièmes de seconde. À régler à l’œil.
- **On n’articule pas tout.** À voix basse, la bouche bouge moins. Une clé de parole porte donc une force, comme une expression.
- **L’émotion reste.** Sourcils, paupières et regard ne changent pas. Seuls `smile`, `frown` et la mâchoire cèdent une part à la parole.
- **Le corps suit.** Une phrase commence par une inspiration, et la tête accentue un mot ou deux.

Comme pour le visage, la bouche se calcule depuis l’instant de la scène. En pause ou en reculant, l’image est la même.

## 3. La voix

**Choix pour Tor, 31 déc. 2026.** Après écoute, l’auteur garde une voix de synthèse, solution D : [la voix de synthèse](voix.md). La banque de syllabes ci-dessous reste une solution de secours si la langue doit changer en direct.

**Choix de l’auteur, 31 déc. 2026 :** la banque de syllabes, solution B, à confirmer par l’essai `PAR-4`. Elle laisse la langue évoluer librement.

| Solution | Suit la langue ? | Son | Travail pour l’auteur |
| -------- | ---------------- | --- | --------------------- |
| **A. Phrases enregistrées** par un comédien | Non. Chaque variante est une prise de plus | Le meilleur | À chaque phrase et à chaque ère |
| **B. Banque de syllabes** dites par une vraie personne, assemblées par le jeu | Oui | Un peu haché, chantant | Une séance par voix |
| **C. Voix de synthèse** faite en direct par le navigateur | Oui | Robotique | Aucun |
| **D. Voix de synthèse** préparée à l’avance par un logiciel | En partie : il faut prévoir toutes les variantes | Variable. À essayer sur des mots qui n’existent pas | Peu |

La solution A reste possible pour quelques phrases fortes, comme les deux de l’intro, qui ne changent jamais.

- Neuf consonnes et cinq voyelles donnent 45 syllabes, plus les cinq voyelles seules et les trois finales. C’est un peu plus de 50 prises courtes par voix.
- Le jeu change la hauteur, la durée et la force de chaque syllabe : la phrase monte, descend, chuchote.
- Le moment exact de chaque son est connu. Les lèvres tombent donc juste sans rien analyser.
- Quelques voix suffisent : une femme, un homme. Les enfants et les anciens en sont tirés, à vérifier à l’oreille.
- Si une ère apporte un son nouveau, on ajoute ses prises.

**Le risque :** une voix hachée peut faire rire, alors que l’intro est grave. Il faut l’essayer avant de s’engager. C’est l’objet de `PAR-4`.

Avec une phrase enregistrée, solution A, les durées ne sont plus calculées. On pose alors les débuts de syllabe à la main sur la prise, dans le studio. Pour deux phrases, c’est rapide.

Le navigateur ne joue aucun son avant un premier clic. Le jeu devra lancer l’intro après un bouton, par exemple « Nouvelle partie ».

## 4. Dans les studios

- **Studio d’avatar, un onglet « Parole ».** On tape une phrase, on choisit l’ère, la force et la vitesse. Le personnage la dit, en boucle ou image par image. C’est là que se règlent les bouches.
- **Studio de cut scenes, une piste « Parole » par acteur.** Une clé porte le moment, la phrase, la force et la vitesse. Un bloc sur la timeline montre sa durée. Une phrase qui dépasse la fin du plan est signalée.
- **Sous-titres :** la phrase dans la langue, et sa traduction dessous. Ils sortent de la même clé.
- **Choix de l’ère,** pour entendre la même scène dans une autre langue.

La séquence ne garde que le nom de la phrase, jamais son texte. C’est ce qui permet à la langue de changer sans toucher aux scènes.

## Tickets, dans l’ordre

Une étape ne commence que si la précédente est validée.

| Ticket | Contenu | Validé quand |
| ------ | ------- | ------------ |
| `PAR-1` | **Validé.** **Les sons et un mini-lexique.** Les deux phrases de Tor, écrites dans la langue, avec une dizaine de mots | L’auteur les lit à voix haute et les aime |
| `PAR-2` | **Livré, à relire.** **La bouche de Tor,** dans Blender : os `Jaw` et `Tongue`, forme `mouthRound`, barbe qui suit | Les sept bouches se distinguent sans étiquette, sans trou ni dent qui perce, et les dix expressions sont intactes |
| `PAR-3` | **Livré, à relire.** **Le calcul des sons et de la bouche, sans voix.** Onglet « Parole » du studio d’avatar | Tor dit ses deux phrases en silence et on y croit |
| `PAR-4` | **Livré pour Tor, en synthèse :** [voix.md](voix.md). Reste la voix d’Awa. L’essai prévu au départ, si besoin : [feuille d’enregistrement](essai-voix.md). **L’essai de la banque.** Les seules syllabes des deux phrases de Tor, dites par une vraie personne et assemblées. À côté, une prise entière pour comparer | L’auteur l’entend sur l’intro et confirme la banque, ou revient sur son choix |
| `PAR-5` | **Livré, à relire.** **La bouche d’Awa,** même méthode | Comme pour Tor |
| `PAR-6` | **Les cut scenes :** piste de parole, sous-titres, son | L’intro se joue avec ses deux phrases |
| `PAR-7` | **La langue qui change :** règles de son, mots liés aux événements, choix de l’ère | La même scène se joue dans deux ères, sans être touchée |
| `PAR-8` | **Les autres personnages :** inconnus, enfants, descendants des ères suivantes | Au cas par cas, selon les scènes écrites |

Tor passe avant Awa : il est le seul à parler dans l’intro, et sa barbe est le cas difficile.

`PAR-1` à `PAR-3` ne demandent ni comédien ni micro. S’ils ratent, on n’a rien payé.

**Tests prévus,** avant le code :

- une phrase donne toujours les mêmes sons pour le même état de la langue ;
- `m` et `p` ferment la bouche, à toutes les vitesses ;
- la bouche est au repos avant et après la phrase ;
- les règles s’appliquent dans l’ordre, et un mot protégé ne bouge pas ;
- chaque phrase du jeu n’emploie que des mots connus à ce moment de la partie.

## À surveiller

- **Plan 3 :** Tor parle de trois quarts dos. Sa bouche se verra peu : la phrase tient surtout à la voix et au dos.
- **Plan 8 :** la phrase est longue pour un plan de 8 secondes, et la caméra s’éloigne du visage de Tor pendant la seconde moitié. Il faudra peut-être allonger le plan ou retarder la caméra. Awa est aussi hors cadre à ce moment, point [déjà relevé](gdd/todo-awa-tor-gros-plan.md#étape-4--retour-dans-les-cut-scenes).
- **Autres visages :** seuls Awa et Tor ont une bouche ouverte. Les inconnus, la première naissance et chaque ère suivante auront besoin des leurs. Mieux vaut fixer la bouche avant de commander d’autres têtes.
- **Poids :** les sons se téléchargent avec le jeu. La taille d’une banque est à mesurer dans `PAR-4`.

## À décider par l’auteur

1. **L’évolution :** les mots pendant une ère, les sons au saut seulement. D’accord ?
2. **Deux joueurs, deux langues :** veut-on que les événements de la partie changent les mots, ou la même langue pour tous ?
