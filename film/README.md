# LATIN — le film

**Le latin. Pour la vie.** dure 2 min 07 s. Le buste de la page d’accueil pose la question « Le latin, une langue morte ? ». Treize citations et quatre exemples du quotidien lui répondent. Le nouveau montage dispose de 21 chapitres, inscrits dans les deux MP4 et dans `public/film/chapters.json`. Le passage qui relie Juvénal et ASICS commence à 1 min 08 s.

Le [dossier de réalisation](vie/README.md) décrit le découpage, les images, la composition originale et les commandes de rendu. Les recettes de montage ci-dessous documentent aussi les éditions précédentes.

L’aperçu de **12 secondes** reste reproductible séparément. Chaque citation y est lue en latin puis en français sur une musique d’ambiance.

| Repère | Citation | Image |
| --- | --- | --- |
| 0:00 | Carpe diem. | Une fleur |
| 0:04 | Alea jacta est. | Un lancer de dé filmé |
| 0:08 | Ad astra per ardua. | La Voie lactée |

Les deux exports du film utilisent H.264 et AAC à 60 images/s : 3840 × 2160 en paysage et 2160 × 3840 en portrait.

## Règles éditoriales des montages de 105 et 127 secondes

- Conserver **à l’identique les treize citations latines, leurs traductions françaises et leurs auteurs**, dans `edit.json` et `chapters.json`.
- Réserver **l’empreinte Apollo à « Veni, vidi, vici. »**, avec une seule apparition dans le film.
- Réserver **la vidéo de fleur à « Carpe diem. »**, avec une seule apparition dans le film.
- Réserver **la Terre aux titres « LATIN. » d’ouverture et de fin**.
- Maintenir un sujet distinct pour chaque citation et identifier les créations originales comme telles dans les crédits.
- Pour tout nouveau plan, utiliser des **images, vidéos ou œuvres existantes**, avec une source et une licence documentées. **Ne créer aucun nouvel objet ou décor en 3D pour le film.**

Ces règles s’appliquent aussi aux futurs changements d’images, de recadrage ou de format.

## Lecteur

La lecture démarre après un clic sur le bouton du lecteur. Les commandes permettent de faire une pause, de se déplacer dans la vidéo, de régler ou de couper le son, de passer en plein écran et de fermer le lecteur.

Les paramètres permettent de choisir une vitesse entre 0,75× et 1,5× et d’accéder directement aux 21 chapitres.

## Les treize sujets du montage de 105 secondes

| Citation | Sujet du plan |
| --- | --- |
| Ave ! | Rouge-gorge, vidéo de nature |
| Tu quoque, mi fili ! | La morte di Cesare, tableau de Vincenzo Camuccini |
| Alea jacta est. | Prise de vues réelle d’un dé roulant sur une table en bois |
| Veni, vidi, vici. | Empreinte Apollo, photographie NASA mise en mouvement |
| Dura lex, sed lex. | Saturne et ses anneaux, photographie de Cassini |
| Si vis pacem, para bellum. | Éruption solaire du 10 mai 2022, vidéo NASA SDO |
| Mens sana in corpore sano. | Épis de blé dans le vent, vidéo de nature |
| Errare humanum est, perseverare diabolicum. | Ruisseau qui contourne les obstacles, vidéo de nature |
| Memento mori. | Nébuleuse de l’Anneau austral, photographie JWST NIRCam |
| Omnes vulnerant, ultima necat. | Éclipse solaire totale du 21 août 2017, photographie NASA / Aubrey Gemignani |
| Carpe diem. | Fleur, vidéo de nature |
| Audacibus fortuna juvat. | Vagues et horizon, vidéo de nature |
| Ad astra per ardua. | Voie lactée au VLT, time-lapse réel 4K ESO/C. Malin |

## Sources et créations originales

Les photographies **Earth (B)** et **Moon — Apollo Astronaut Bootprint** proviennent de la collection officielle `nasa/NASA-3D-Resources`, fixée au commit `11ebb4ee043715aefbba6aeec8a61746fad67fa7`. Son README déclare explicitement : **“These assets are free and without copyright.”** Cette déclaration concerne les ressources de la collection. Le README et les images utilisés ont été inspectés. Les directives générales NASA ont été inspectées dans une capture officielle archivée ; la provenance de l’ancienne vidéo des Perséides reste conservée dans `source-files.json` pour l’historique.

Cinq ressources supplémentaires utilisées dans ce montage sont distribuées par Wikimedia Commons. Leurs fichiers et notices ont été inspectés ; `source-files.json` conserve les URL, empreintes SHA-256 et révisions précises des notices :

- **Saturn during Equinox — Cassini PIA11141** : NASA / JPL / Space Science Institute. La [notice Commons](https://commons.wikimedia.org/w/index.php?title=File:Saturn_during_Equinox.jpg&oldid=1281661591) classe cette image dans le domaine public NASA (`PD-USGov-NASA`).
- **Solar X1.5 flare — May 10, 2022, SDO AIA 304 PSF (SVS5005)** : NASA Scientific Visualization Studio ; Tom Bridgman (Global Science and Technology, Inc.), Scott Wiessinger (KBR Wyle Services, LLC), Laurence Schuler et Ian Jones (ADNET Systems, Inc.). La [notice Commons](https://commons.wikimedia.org/w/index.php?title=File:Solar_X1_5_flare_-_May_10,_2022_(SVS5005_-_20220510_FlareX15_AIA304_PSF_2048p30).webm&oldid=1065571301) indique le domaine public NASA. Le film emploie un extrait du transcodage Commons 1080 × 1080 de cette vidéo, sans son source.
- **La morte di Cesare** : Vincenzo Camuccini (1771–1844). La [notice Commons](https://commons.wikimedia.org/w/index.php?title=File:Vincenzo_Camuccini_-_La_morte_di_Cesare.jpg&oldid=1042602578) identifie une reproduction fidèle d’un tableau dans le domaine public (`PD-Art`, `PD-old-100-expired`). Cette œuvre historique accompagne « Tu quoque, mi fili ! » ; elle n’est pas un enregistrement de l’événement.
- **Southern Ring Nebula — JWST NIRCam (NGC 3132)** : NASA / ESA / CSA / STScI. La [notice Commons](https://commons.wikimedia.org/w/index.php?title=File:Southern_Ring_Nebula_by_Webb_Telescope_(2022).jpg&oldid=911295671) classe cette photographie télescopique dans le domaine public NASA. Elle accompagne « Memento mori. ».
- **Total solar eclipse above Madras, Oregon — 21 August 2017** : NASA / Aubrey Gemignani, diffusion NASA Goddard Space Flight Center. Cette photographie accompagne « Omnes vulnerant, ultima necat. ». Sa [notice Commons vérifiée](https://commons.wikimedia.org/w/index.php?title=File:2017_Total_Solar_Eclipse_(35909952653).jpg&oldid=1085795581) indique précisément la licence **[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)**. Adaptations pour le film : recadrage, léger mouvement de caméra, colorimétrie et superposition de la citation et de sa traduction. La source, le crédit et la licence sont conservés dans les crédits du site.

Les plans de Camuccini, de l’Anneau austral et de l’éclipse utilisent ces images existantes avec de légers mouvements et recadrages en deux dimensions. Aucun objet, décor ou phénomène n’a été reconstruit pour ces plans.

Les pages NASA/JPL, SVS et Webb indiquées comme sources originales par Commons n’ont pas été directement consultées depuis cet environnement. Les affirmations de licence ci-dessus reposent sur les notices Commons inspectées.

La vidéo **Yepun to the Universe** accompagne « Ad astra per ardua. ». Ce véritable time-lapse panoramique de la Voie lactée a été filmé au VLT, à Paranal. Crédit intégral : **ESO/C. Malin (christophmalin.com)**. La [notice officielle](https://www.eso.org/public/videos/uhd-cm-vlt2014-3/) décrit les prises de vues réelles et propose le fichier H.264 natif **3840 × 2160 à 25 images/s**. L’empreinte SHA-256 publiée par ESO a été vérifiée après téléchargement. La [politique officielle ESO](https://www.eso.org/public/copyright/), inspectée, place ces vidéos sous **CC BY 4.0** et autorise leur adaptation avec attribution visible.

Le montage de 105 secondes utilise l’extrait de **2 à 12,25 secondes**, avec un recadrage, une colorimétrie et les textes des citations. Ses exports à 60 images/s emploient une conversion de cadence. Dans le nouveau montage, on voit le début du panoramique de Paranal, puis un rappel dans les lettres du mot « vivante ».

Les vidéos **Robin Bird**, **Wheat Field** et **Waves** proviennent du dépôt miroir `tanersener/ffmpeg-video-slideshow-scripts`, fixé au commit `91d766eb231566215f66204a34bcc2b7221c2648`. Son README nomme ces trois vidéos et les déclare dans le domaine public, séparément de la licence du logiciel. Les pages primaires Pixabay n’ont pas été directement consultées ; les notices conservent cette distinction. Les vidéos **flower** et **stream-of-water** sont distribuées par MDN, au commit `13024db581b08fae11a0ca229497198b9b0534e7`, sous **CC0-1.0**.

Pour « Alea jacta est. », le film utilise [la prise de vues de Clément Proust](https://www.pexels.com/video/rolling-dice-on-wooden-surface-random-chance-40321382/), sous [licence Pexels](https://www.pexels.com/license/). La source 4K à 25 images/s est légèrement ralentie et recadrée en portrait. L’ancien rendu Blender reste archivé dans `generated/dice/`.

Les vidéos générées, leurs scripts et leurs notices de provenance sont versionnés dans [`generated/`](generated/README.md). Les auteurs, liens et licences de l’ensemble des médias figurent dans la page des crédits de l’application et dans `source-files.json`.

## Musique

Le script `dynamic_score.py --quotes` synthétise la musique d’ambiance de la bande-annonce. Le script `build_trailer_voice.py` génère les voix françaises Henri et Denise avec Edge TTS. [Edge TTS sur GitHub](https://github.com/rany2/edge-tts)

La musique du nouveau film est composée dans `vie/score.py`. Le casque de la page d’accueil et les deux anciens montages de 105 et 127 secondes utilisent **Adventure**, de Rafael Krux / CinematicWaves.com, collection FreePD Music, sous licence **CC0**. La provenance du morceau figure dans `music/provenance.json`.

## Reproduire l’aperçu de 12 secondes

Depuis la racine du projet, préparer les médias de la bande-annonce, puis générer la musique, les voix et les deux vidéos. Le rendu utilise Python 3.11+, NumPy, Pillow, Edge TTS et FFmpeg. Les voix nécessitent une connexion au service Edge.

```sh
python film/prepare_sources.py flower.mp4 rolling-dice-pexels.mp4 eso-yepun-4k.mp4
python -m pip install numpy Pillow edge-tts
python film/dynamic_score.py --quotes
python film/build_trailer_voice.py
python film/build_trailer.py film/render/quotes-trailer/final
```

Les pistes de travail se trouvent dans `film/render/quotes-trailer/`. Les vidéos et les affiches de l’aperçu sont produites dans `film/render/quotes-trailer/final/`.

## Reproduire les anciens montages de 105 et 127 secondes

Pour la version de 127 secondes, produire les deux fichiers de 105 secondes avec la commande de remplacement du dé ci-dessous, puis ajouter la séquence du quotidien avant le plan final.

```sh
python film/prepare_sources.py incognito-road.mp4 incognito-notebook.mp4 incognito-swimming.mp4 incognito-chat.mp4
python film/append_incognito.py film/render/real-dice/export film/render/incognito/continuous-finale
```

L’assemblage de 105 secondes nécessite **Python 3.11+ et sa bibliothèque standard**, FFmpeg/FFprobe avec libx264, AAC, libwebp et les filtres drawtext, zoompan, perspective, xfade, acrossfade, atempo, minterpolate, curves et vignette, ainsi que Fontconfig avec Liberation Sans/Serif. Les vidéos générées sont incluses dans `generated/`. Les empreintes SHA-256 vérifient l’intégrité des fichiers téléchargés.

Depuis la racine du dépôt :

```sh
python3 film/prepare_sources.py
python3 film/build_film.py film/edit.json film/render/landscape
python3 film/build_film.py film/edit.json film/render/portrait --portrait
```

`source-files.json` fixe les URL, les empreintes et les notices de licence des ressources externes. `edit.json` décrit les quinze plans de la version de 105 secondes et `film/chapters.json` en conserve les repères. Les sources téléchargées et les exports de travail sont ignorés par Git. Les vidéos originales générées et leurs scripts sont versionnés. `build_film.py` refuse d’écraser une sortie finale existante.

### Refaire uniquement le plan du dé

Depuis la racine du dépôt, télécharger les trois sources nécessaires et générer les deux exports :

```sh
python film/prepare_sources.py rolling-dice-pexels.mp4 caesar-camuccini.jpg apollo-bootprint.jpg
python -X utf8 film/replace_dice_shot.py film/render/real-dice/export --threads 4 --preset veryfast --crf 25
```

`replace_dice_shot.py` produit les versions paysage et portrait à partir des exports 4K/60 du commit de référence indiqué dans son code. Il reconstruit les deux fondus du plan et ne réencode que les groupes d’images H.264 qui l’encadrent, soit environ douze secondes. Les images encodées et leurs horodatages hors de cette fenêtre sont conservés ; **tous les paquets AAC de la musique restent identiques**. Les citations, les autres recettes de plans et la durée de 105 secondes sont contrôlées. Les rapports `verification-landscape.json` et `verification-portrait.json` documentent ces vérifications. `--format landscape` ou `--format portrait` permet de traiter un seul format.

Les scripts des créations antérieures restent disponibles à titre d’archive dans [`generated/README.md`](generated/README.md) ; ils ne doivent pas servir à ajouter de nouveaux objets ou décors en 3D au film.

`depth_motion.py` anime certains plans photographiques du montage de 105 secondes avec une projection et un léger mouvement de caméra. Les quinze plans se raccordent par des fondus de 0,65 seconde. Les citations sont composées au-dessus des images.
