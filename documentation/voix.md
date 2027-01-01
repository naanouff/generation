# La voix de synthèse

**Statut :** essai du 31 déc. 2026, ticket `PAR-4` de [faire parler les personnages](lipsync.md). L’auteur choisit « Homme 1 » pour Tor : hauteur 0,93, articulation 1, vitesse 0,80, écho retiré 1. Pour Awa, il choisit « Femme 1 » : hauteur 1,05, articulation 1, vitesse 0,98, écho retiré 1.  
**Depuis le 1er janv. 2027 :** dans l’intro, les phrases de Tor sont dites par cette voix, puis prennent son timbre de chanteur, quatre demi-tons plus bas. L’auteur a choisi cette version. Méthode et crédit à citer (wik_wav) : « Droits » dans [la chanson](gdd/chanson.md).

**But :** donner une voix à toute phrase écrite dans le studio d’avatar, sans rien enregistrer.

## Comment cela marche

1. Le studio traduit la phrase, puis demande sa voix au serveur de développement.
2. `scripts/speak.py` la fait dire à **Piper**, un logiciel libre qui tourne sur ce poste. Rien ne part en ligne.
3. Piper reçoit les sons lettre par lettre, et rend le moment de chacun. La bouche suit donc la voix, pas une estimation.

Les voix sont espagnoles : leurs sons sont presque les nôtres. Le `r` est roulé en début de mot, battu ailleurs.

La première lecture d’une phrase prend quelques secondes. Ensuite, elle est gardée tant que la page reste ouverte.

## Les voix installées

| Au studio | Fichier | Données d’origine |
| --------- | ------- | ----------------- |
| Homme 1 | `es_ES-davefx-medium` | CC0 |
| Homme 2 | `es_MX-ald-medium` | Unlicense |
| Homme 3 | `es_ES-sharvard-medium`, voix `M` | CC BY 3.0 : citer la source |
| Femme 1 | `es_ES-sharvard-medium`, voix `F` | CC BY 3.0 : citer la source |
| Femme 2 | `es_MX-claude-high` | Apache 2.0 annoncée, mais l’origine de la voix n’est pas expliquée |

Ces licences sont celles des enregistrements, lues sur la fiche de chaque voix. Avant de publier un son dans le jeu, relire les fiches et la licence des modèles. Piper est sous GPL-3.0 : il reste un outil de studio, il n’est pas livré avec le jeu. Steam demande de déclarer les contenus générés par IA : à vérifier pour ces voix.

Une voix argentine, `es_AR-daniela-high`, a été écartée : sa licence CC BY-SA impose de partager à l’identique.

## La voix d’Awa

L’auteur a comparé « Femme 1 » et « Femme 2 », et garde « Femme 1 ». Sa licence est claire, mais elle demande de citer la source : le corpus Sharvard espagnol, de l’université d’Édimbourg, <https://datashare.ed.ac.uk/handle/10283/574>. À mettre au générique si cette voix entre dans le jeu. Au studio, chaque personnage garde ses propres réglages tant que la page reste ouverte. Les réglages de départ sont dans `src/avatarStudio/castVoices.ts`.

## L’écho

« Homme 1 » a appris à parler dans une petite pièce, et l’écho est resté dans sa voix. Entre deux syllabes, là où la bouche est fermée, le son ne baissait que d’une vingtaine de décibels, contre plus de quarante pour « Homme 2 ». `speak.py` estime ce qu’il reste d’écho à chaque instant et le retire. Le réglage « Écho retiré » dose l’effet. L’auteur a comparé trois versions et garde la plus sèche.

## Installer sur un autre poste

Dans PowerShell. Piper se range dans le dossier de l’utilisateur, hors du dépôt. Pour un autre endroit, renseigner la variable `PIPER`.

```powershell
python -m venv "$HOME\piper"
```

```powershell
& "$HOME\piper\Scripts\python.exe" -m pip install "piper-tts[alignment]"
```

Puis poser dans `piper\voices` les deux fichiers de chaque voix, `.onnx` et `.onnx.json`, pris sur [la page des voix de Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/es). Toute voix espagnole posée là apparaît dans le studio.

## Limites

- Une synthèse joue mal une émotion. Pour les phrases fortes de l’intro, une vraie prise reste possible : [feuille d’enregistrement](essai-voix.md).
- La voix se fabrique au studio, pas dans le jeu. Pour le jeu, il faudra fabriquer à l’avance chaque phrase dans chaque état de la langue.
