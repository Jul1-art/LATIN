# LATIN — Pour la vie

Application React de découverte des treize citations latines, du film d’introduction et de la présence du latin au quotidien.

## Parcours

- **Accueil animé** — Le titre et le portrait apparaissent dès l’ouverture. Le casque et l’icône audio permettent de lancer ou de couper la musique.
- **Treize citations** — La recherche accepte le latin, la traduction ou l’auteur, avec ou sans accents. Trois filtres regroupent les textes par thème, *Vivre*, *Oser* et *Penser*.
- **Lecture** — Chaque citation réunit une traduction, une attribution et un exemple. Les flèches du clavier et le balayage tactile permettent de passer de l’une à l’autre.
- **Le latin au quotidien** — Huit exemples relient marques, littérature et expressions courantes. Les boucles vidéo muettes se lancent quand elles entrent à l’écran.
- **Ad Astra** — Une pression sur l’écran, un clic ou la touche Espace propulse la comète. Le jeu propose une traversée de six constellations, un défi du jour et des duels par lien.
- **Film de 2 min 07 s** — Le lecteur choisit la version verticale ou horizontale à l’ouverture. Il propose des chapitres et des vitesses de 0,75× à 1,5×.
- **Sources et crédits** — Les références des images, de la musique et des polices sont accessibles depuis le pied de page et le lecteur vidéo.

## Développement

Le projet utilise React, TypeScript, Vite et GSAP.

```sh
npm install
npm run dev
```

Ouvrir [le site local](http://127.0.0.1:3000/LATIN/) avec le serveur Vite en marche. Une ouverture directe d’`index.html` par double-clic utilise `file://`, qui ne peut pas charger le point d’entrée TypeScript.

## Ad Astra

Ouvrir [le jeu](http://127.0.0.1:3000/LATIN/#jeu) et rallumer les **36 étoiles** de Lyra, Aquila, Orion, Cygnus, Draco et Phoenix. Chaque arrivée allume une étoile sur la carte. Un tir parfait dans la faille rose en allume deux. Au bout de six étoiles, la carte dessine la constellation suivante et la nébuleuse change de couleur. Une fois les six constellations réunies autour du Soleil, la comète **Phénix** rejoint la collection.

Viser le centre de l’arc doré pour réussir un tir parfait. Dès la troisième planète, il reste deux passages pour décoller. Un bouclier absorbe une erreur et se recharge après trois tirs parfaits de suite. Le premier tir de chaque tentative reste libre, même après une reprise. La touche P ouvre ou ferme la pause, où l’on peut prévisualiser les sept comètes et équiper celles déjà débloquées.

- **Parcours** — Chaque constellation terminée est sauvegardée dans le navigateur. Après une défaite, on reprend au début de la constellation en cours avec un score de zéro. Une victoire rouvre le parcours depuis Lyra. Le record et les comètes restent acquis.
- **Défi du jour** — Tout le monde part de Lyra pour une traversée en un seul vol. Le parcours change à minuit, heure de Paris. Le fantôme reproduit le meilleur essai du jour.
- **Duel** — Le lien contient la constellation de départ, le parcours, la comète et les instants des tirs. Le jeu recalcule le score à l’ouverture. Le défi du jour et les duels préservent la sauvegarde du parcours. Pour obtenir Phénix dans ces modes, il faut partir de Lyra.

Une traversée de Lyra au Soleil sans reprise enregistre un record distinct. Le vol parfait rapporte **2 060 points** pour 30 tirs parfaits consécutifs, dont les six raccourcis.

Sur l’accueil, le défilement incline les anneaux de la planète et déplace ses deux lunes. Toucher la planète lance la partie. En vol, la nébuleuse et les étoiles suivent le pointeur à des vitesses différentes et accélèrent pendant les sauts. Le décor se fige en pause et respecte le réglage système de réduction des animations. Une version Canvas et CSS prend le relais si WebGL est indisponible.

Lancer `npm run test:astra` pour tester les trajectoires, les sauvegardes, la victoire et la relecture des défis. Pour reconstruire les textures avec Node et FFmpeg, lancer `node scripts/astra-textures.mjs`.

### Musique originale

[*Sidera*](public/assets/astra/sidera.mp3) est une composition originale de 48 mesures à 6/8 pour piano à queue et cordes. La mélodie de six notes rappelle les six étoiles de chaque constellation. La piste stéréo dure 1 min 55,2 s. En jeu, elle démarre sur le premier geste, reprend après la pause et se poursuit d’un essai à l’autre. Le rendu final, sa partition et les notes instrumentales utilisent [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.fr).

- Le piano Kawai provient de [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/7f9e4b50cf48d03092cbcb8091c77bc67cd81409) ([licence](https://github.com/sgossner/VCSL/blob/7f9e4b50cf48d03092cbcb8091c77bc67cd81409/LICENSE)).
- Les violons, altos et violoncelles proviennent de [VS Chamber Orchestra, Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) ([licence](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE)).

Le MP3 est livré avec l’application. Pour le régénérer, utiliser Python 3.11 et FFmpeg avec libmp3lame. Le script télécharge les notes isolées une seule fois dans `film/render/astra/`, y conserve le master WAV 24 bits et produit le MP3 dans `public/assets/astra/`.

~~~sh
python -m pip install numpy==2.4.6 scipy==1.15.3 soundfile==0.13.1 pyloudnorm==0.2.0
python scripts/astra-music.py
~~~
