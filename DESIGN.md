---
name: Le latin. Pour la vie.
description: Un magazine culturel en français sur le latin de tous les jours.
colors:
  red: "#e83b22"
  red-type: "#c8311c"
  paper: "#f8f6ef"
  ink: "#191915"
  muted: "#625f57"
  greige: "#eae7dc"
typography:
  display:
    fontFamily: "Instrument Serif, 'Times New Roman', serif"
    fontSize: "min(12.2vw,calc(var(--stage-height)*.236),215px)"
    fontWeight: 400
    lineHeight: 0.865
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Instrument Serif, 'Times New Roman', serif"
    fontSize: "clamp(76px,10vw,176px)"
    fontWeight: 400
    lineHeight: 0.97
    letterSpacing: "-0.043em"
  quote:
    fontFamily: "Instrument Serif, 'Times New Roman', serif"
    fontSize: "clamp(32px,3.3vw,58px)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  note:
    fontFamily: "Hand, cursive"
    fontSize: "clamp(34px,4.5vw,80px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.16em"
rounded:
  button: "99px"
  filter: "30px"
  circle: "50%"
spacing:
  gutter: "clamp(20px,5.8vw,108px)"
  section: "clamp(70px,8vw,160px)"
components:
  explore:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 1.55em"
  explore-hover:
    backgroundColor: "{colors.red-type}"
  random:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 1.3em"
  film-link:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  filter:
    rounded: "{rounded.filter}"
    padding: "0 1.55em"
  filter-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  search:
    width: "clamp(275px,24vw,375px)"
    padding: "0 29px 0 4px"
  navigation:
    textColor: "{colors.ink}"
    padding: "0.8em 0"
  quote-latin:
    typography: "{typography.quote}"
    textColor: "{colors.ink}"
  collection-total:
    typography: "{typography.note}"
    padding: "0 0.45em"
---

# Design System: Le latin. Pour la vie.

## Overview

**Creative North Star: « La une d’un magazine culturel »**

Un buste de marbre porte un casque rouge. À côté, un « Ave ! » griffonné à la main semble lui adresser la parole. Ce rapprochement entre Rome et la vie quotidienne donne le ton de la page.

Dès l’ouverture, le titre se lève en deux temps et le trait rouge se dessine sous l’italique. Plus bas, une fleur s’ouvre au fil du défilement entre *Carpe* et *diem*.

**Traits distinctifs**

- Papier ivoire légèrement grainé et grands aplats d’encre.
- Photographies détourées, cercles et annotations manuscrites.
- Latin en grand, traduction et source à portée du regard.

## Colors

Le vermillon ponctue les titres, souligne les mots et reprend la couleur du casque. Sur papier clair, le rouge sombre sert aux petits caractères et à la traduction dans la fiche. Le gris chaud distingue les sources. Le fond grège marque l’entrée dans « Au quotidien ».

## Typography

Instrument Serif donne au titre ses deux voix, « Le latin. » en romain et « Pour la vie. » en italique. Sur mobile, le titre passe à `min(21.4vw,12.4svh,164px)`. Instrument Sans porte les explications en graisse normale et les commandes en gras. Réserver Nothing You Could Do (`Hand`) aux notes brèves et au nombre de citations entouré à la main.

## Layout

La page centrée mesure au plus 1 560 px. Le texte occupe la moitié gauche de la couverture. À 760 px ou moins, ainsi qu’en portrait jusqu’à 1 100 px, il se centre au-dessus du buste. Le menu se replie dès 900 px. À 830 px ou moins, la traduction et la source passent sous le latin. À 800 px ou moins, les scènes du quotidien passent sur une colonne.

## Elevation & Depth

Les filets de 1 px séparent les lignes du sommaire. La profondeur vient du buste qui déborde du disque vermillon. Une ombre légère détache le menu ouvert et la barre de navigation mobile du papier.

## Shapes

Les boutons sont oblongs. Un cercle encadre les vignettes et la commande de lecture. Dans la fiche, la photographie en arche redevient ronde sur mobile.

## Components

- **Navigation.** Un trait vermillon souligne le lien survolé ou ciblé au clavier. Sur téléphone, la barre inférieure apparaît après la couverture et s’efface pendant la saisie.
- **Actions.** « Explorer les citations » passe de l’encre au rouge sombre au survol. « Au hasard » inverse ses couleurs et le dé pivote. Le contour de clavier courant mesure 3 px, avec un décalage de 5 px.
- **Collection.** Le filtre choisi se remplit d’encre. La recherche se souligne de rouge au focus. Chaque ligne ouvre une fiche où la traduction en italique précède la source et l’exemple.
- **Images et son.** Les scènes visibles jouent en boucle sans son. Le casque et l’égaliseur commandent la musique. « Voir le film » met la musique en pause et ouvre le lecteur.

## Do's and Don'ts

### Do:

- **Do** Garder la traduction visible dès la liste des treize citations.
- **Do** Laisser les animations démarrer dès l’apparition de leur contenu.

### Don't:

- **Don't** Ajouter de bandeau de citations défilantes.
- **Don't** Démarrer la musique ou le film sans action du lecteur.
