# Prompts Gemini — niveau de détail 3D temps réel web

Étape 1. Ces images servent à voir jusqu’où baisser la cible DA pour un jeu 3D navigateur. Elles ne sont pas des assets du jeu.

Cible acceptée : [illustrations/](illustrations/README.md), surtout `01`, `02`, `03`, `05`.  
Prompts de la cible : [prompts-gemini-da.md](prompts-gemini-da.md).

## Mode d’emploi

1. Si Gemini accepte une image, joindre `illustrations/01-vallee-jour.jpg` comme référence de composition et de palette.
2. Coller le **socle runtime**, puis un prompt.
3. Générer d’abord le **triptyque des trois niveaux**. Ensuite seulement, si un niveau plaît, la nuit, les personnages et le zoom de ce niveau.
4. Juger : ça ressemble à une capture de jeu 3D, ça reste désirable, ça pourrait tourner dans un navigateur.

Le but n’est pas de retrouver la peinture des planches. Le but est de garder l’âme de la cible avec un budget temps réel.

## Socle runtime

À coller en tête de chaque prompt :

```text
Capture d’écran d’un jeu 3D temps réel pour navigateur, pas une illustration peinte, pas du concept art, pas du photoréalisme.
Look : coloré, simplifié, accueillant, formes nettes, dans l’esprit des jeux Nintendo, sans copier aucun personnage, logo, costume ou lieu Nintendo existant.
Contrainte runtime : modèles 3D légers, low-poly stylisé ou mid-poly très propre, peu de props uniques, végétation simple, matériaux mats, peu de texture, pas de brins d’herbe individuels, pas de foule de fleurs, pas de micro-détail.
Éclairage de jeu : soleil simple, ombres lisibles, ciel clair. Pas de rendu offline, pas de profondeur de champ cinéma.
Personnages : habitants 3D stylisés, corps, vêtements, outil lisibles. Pas des bonhommes bâton, pas d’ultra-réalisme.
Époque : petit camp néolithique. Vue de gestion 3/4 au-dessus de la vallée.
Pas d’interface, pas de texte, pas de HUD, pas de watermark.
```

## Prompt R0 — Triptyque des trois niveaux

Décision principale : quel budget de détail reste beau et crédible en 3D web.

```text
Triptyque horizontal, trois panneaux de LA MÊME vallée, du MÊME camp, de la MÊME vue de gestion 3/4, de jour.
Même rivière, même clairière, même feu, mêmes abris, mêmes habitants.
Panneau gauche, niveau A, confort : 3D stylisée encore riche, arbres en volumes doux, quelques fleurs, props lisibles, personnages soignés mais low/mid-poly.
Panneau centre, niveau B, raisonnable web : moins d’arbres, herbe en aplats ou touffes simples, props réduits au feu, abris, stocks, outils. Personnages plus simples, toujours habitants.
Panneau droit, niveau C, très léger : terrain presque lisse, arbres très simples, peu de rochers, camp réduit à l’essentiel, personnages très low-poly mais pas bâtons.
Les trois panneaux gardent la même palette : verts francs, terre chaude, ciel clair, feu orange.
Pas de texte, pas d’étiquette, pas d’UI.
```

## Prompt R1 — Niveau A, jour

À générer seulement si le triptyque montre que A est encore envisageable.

```text
Capture de jeu 3D, niveau A confort.
Vue de gestion 3/4 de la vallée néolithique de jour.
Arbres en volumes simples, un peu de relief, rivière claire.
Camp : feu, trois abris, stocks de bois et de nourriture, quatre à six habitants au travail.
Détail suffisant pour être charmant, déjà allégé par rapport à une illustration peinte.
Format paysage, image unique.
```

## Prompt R2 — Niveau B, jour

Candidat probable pour le navigateur.

```text
Capture de jeu 3D, niveau B raisonnable web.
Même vallée, même camp, même vue de gestion 3/4, de jour.
Moins de végétation, herbe simple, peu de fleurs, props limités à ce qui sert la colonie.
Habitants stylisés, lisibles de loin par silhouette, couleur et outil.
On doit encore avoir envie de regarder le lieu.
Format paysage, image unique.
```

## Prompt R3 — Niveau C, jour

Plancher : encore un jeu, plus une illustration.

```text
Capture de jeu 3D, niveau C très léger.
Même vallée, même camp, même vue de gestion 3/4, de jour.
Terrain simple, peu d’arbres, presque pas de props décoratifs.
Camp lisible : feu, abris, stocks, habitants low-poly stylisés.
Juger si le lieu reste désirable malgré la pauvreté de détail.
Format paysage, image unique.
```

## Prompt R4 — Niveau retenu, nuit

Remplacer NIVEAU par A, B ou C après le triptyque.

```text
Capture de jeu 3D, même niveau de détail que le niveau retenu.
Même vallée, même camp, même vue de gestion 3/4, de nuit.
Le feu orange porte la scène. Les abris et les habitants restent lisibles.
Ciel bleu profond, couleurs encore présentes, pas de nuit grise.
Format paysage, image unique.
```

## Prompt R5 — Personnages du niveau retenu

```text
Planche de personnages 3D de jeu, fond uni clair.
Cinq habitants néolithiques du niveau de détail retenu, en pied, même échelle.
Cueilleur, porteur de bois, personne au feu, chasseur, enfant.
Corps, vêtements, outil lisibles. Mesh simple, matériaux mats, pas de sculpture réaliste.
Pas de texte.
```

## Prompt R6 — Zoom camp du niveau retenu

```text
Capture de jeu 3D, zoom moyen sur le camp, vue de gestion 3/4.
Même niveau de détail que le niveau retenu.
On lit le feu, les abris, les stocks, quatre habitants au travail.
Pas de micro-détail d’illustration. Lecture de colonie avant décor.
Format paysage, image unique.
```

## Prompt R7 — Niveau B, rendu lissé, sans low-poly

Décision : le budget B peut-il rester lisse, sans facettes visibles.

Ne pas joindre `r2` : Gemini le recopie et le lissage disparaît. Joindre plutôt la cible peinte `illustrations/01-vallee-jour.jpg` si une référence est acceptée. Ne pas coller le socle runtime tel quel : il autorise encore le low-poly. Coller plutôt le socle lissé ci-dessous, puis le prompt.

Socle lissé :

```text
Capture d’écran d’un jeu 3D temps réel pour navigateur, pas une illustration peinte, pas du concept art, pas du photoréalisme.
Look : coloré, simplifié, accueillant, dans l’esprit des jeux Nintendo modernes en 3D lissée, sans copier aucun personnage, logo, costume ou lieu Nintendo existant.
Rendu lissé : surfaces douces, ombrage smooth, pas de facettes low-poly visibles, pas de polygones apparents sur les arbres, les rochers, les personnages ou les abris.
Budget B : peu de props uniques, végétation simple, matériaux mats, peu de texture, pas de brins d’herbe individuels, pas de foule de fleurs, pas de micro-détail.
Éclairage de jeu : soleil simple, ombres lisibles, ciel clair. Pas de rendu offline, pas de profondeur de champ cinéma.
Personnages : habitants 3D stylisés et lisses, corps, vêtements, outil lisibles. Pas des bonhommes bâton, pas d’ultra-réalisme, pas de low-poly anguleux.
Époque : petit camp néolithique. Vue de gestion 3/4 au-dessus de la vallée.
Pas d’interface, pas de texte, pas de HUD, pas de watermark.
```

Prompt :

```text
Même vallée, même camp, même vue de gestion 3/4, de jour, au budget du niveau B.
Rendu entièrement lissé : collines douces, arbres aux volumes ronds sans facettes, rivière lisse, abris en volumes simples mais sans polygones apparents.
Camp lisible : feu, trois abris, stocks de bois et de nourriture, quatre à six habitants au travail.
Garder la palette : verts francs, terre chaude, ciel clair, feu orange.
On doit sentir une capture de jeu 3D moderne, pas un rendu low-poly rétro.
Format paysage, image unique.
```

## Ce qu’on tranche avec ces images

- Le niveau A est-il encore trop riche pour le navigateur ?
- Le niveau B garde-t-il l’envie de la cible ?
- Le niveau C est-il trop pauvre ?
- La nuit et le zoom du niveau retenu restent-ils lisibles ?
- Les personnages 3D restent-ils des habitants, sans redevenir trop peints ?
- Le niveau B lissé, sans facettes, reste-t-il plus désirable que le B low-poly ?
