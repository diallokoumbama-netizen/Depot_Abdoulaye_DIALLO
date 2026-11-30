# Rapport – Guitar Practice Cloud (TP4, TP5, TP6)

## 1. Objectif
Dans la continuité du prototype (gestion des utilisateurs, upload / download de fichiers), nous avons choisi l'option **« Improve audio player »** du sujet du TP4 : transformer le lecteur audio natif en un lecteur WebAudio complet (visualisations, mixage, égaliseur, effets), avec une interface de studio. Le backend et le contrat HTTP (`API_CONTRACT.md`) restent inchangés.

## 2. Discussion préalable avec l'assistant IA
Conformément au sujet, quatre points ont été discutés avant l'implémentation :
- **Fonctionnalités** : forme d'onde, spectre temps réel, vu-mètres stéréo, balance, égaliseur, effets (reverb, distorsion, delay, filtre), widgets personnalisés, animation de fond en bonus.
- **Interface** : un lecteur sous la bibliothèque, organisé en zones : visualisation, contrôle du niveau et de la balance, traitement du son (égaliseur et effets), lecture.
- **Implémentation** : WebAudio API (graphe de nœuds), un service Angular pour la logique audio, des composants pour l'affichage, des fonctions pures pour les calculs afin de les tester facilement.
- **Découpage** : six missions successives, chacune avec ses tests.

## 3. Refonte de l'interface
- En-tête « GPC Studio » avec navigation active et contrôle de thème (sombre / clair, mémorisé dans `localStorage`, appliqué par `data-theme` sur `<html>` et des variables CSS dans `styles.css`).
- Page des pistes en deux espaces : import d'un morceau et bibliothèque (recherche, pagination serveur, suppression, validation du format, limite d'upload à 25 Mo).
- Affichage du total de pistes fourni par l'API (`Page<Track>.total`), des métadonnées et des états de chargement, d'erreur et de bibliothèque vide.

## 4. Le lecteur audio WebAudio

### Graphe audio final
```
<audio> → source → égaliseur (5 filtres) → filtre (cutoff / résonance) → distorsion → delay (+ feedback)
        → reverb (sec / mouillé) → balance (StereoPanner) ─┬→ analyseur (onde + spectre) → haut-parleurs
                                                           └→ séparateur de canaux ─┬→ analyseur gauche (vu-mètre G)
                                                                                    └→ analyseur droit  (vu-mètre D)
```

### Mission 1 – Architecture
- `AudioEngineService` crée l'`AudioContext` et construit le graphe ; `PlayerComponent` (`<app-player>`) affiche le lecteur et remplace la balise `<audio>` de la page des pistes.
- Choix : le service est fourni par le composant (un moteur par lecteur, détruit avec lui) ; `createMediaElementSource` n'est appelé qu'une fois par élément `<audio>` ; le contexte, « suspended » au départ, est repris à l'événement `play` (règle d'autoplay des navigateurs).

### Mission 2 – Forme d'onde et fréquences en temps réel
- `getWaveform()` et `getFrequencies()` lisent un `AnalyserNode` ; `visualizer-draw.ts` transforme les données en points et en hauteurs de barres (fonctions pures) ; `VisualizerComponent` dessine deux `<canvas>` avec `requestAnimationFrame`, arrêté dans `ngOnDestroy`.

### Mission 3 – Vu-mètres stéréo et balance
- Un `ChannelSplitter` sépare les canaux gauche et droit, chacun mesuré par son propre analyseur (niveau RMS, `audio-math.ts`).
- Affichage en décibels (-60 dB → 0 %, 0 dB → 100 %) car l'oreille perçoit le volume de façon logarithmique ; l'aiguille monte tout de suite et redescend progressivement (`smoothLevel`).
- La balance utilise un `StereoPannerNode` (de -1 à 1) ; les vu-mètres sont placés après la balance pour refléter ce que l'on entend.

### Mission 4 – Égaliseur graphique
- 5 bandes (`equalizer.ts`) : 60 Hz (lowshelf), 250 Hz, 1 kHz, 4 kHz (peaking), 12 kHz (highshelf), gain de -12 à +12 dB.
- Un interrupteur active ou désactive l'égaliseur : les gains réglés sont conservés et restaurés à la réactivation. Bouton « Réinitialiser ».

### Mission 5 – Effets paramétrables
- **Filtre** passe-bas : fréquence de coupure de 20 Hz à 20 kHz, résonance (Q) de 0,1 à 20.
- **Distorsion** : `WaveShaperNode` avec une courbe de 44 100 points, suréchantillonnage 2x.
- **Delay** : `DelayNode` réglable de 0 à 1 s (maximum 2 s), avec un feedback à 25 %.
- **Reverb** : `ConvolverNode` avec une réponse impulsionnelle synthétique (bruit à décroissance exponentielle, 1,8 s) et un réglage sec / mouillé.
- Tous les réglages faits avant le branchement audio sont mémorisés (signaux) puis appliqués à la création du graphe.

### Mission 6 – Widgets personnalisés et mise en page du lecteur
- `SliderControlComponent` : curseur vertical avec libellé et valeur formatée (égaliseur et effets).
- `ToggleSwitchComponent` : interrupteur accessible (`role="switch"`, `aria-checked`).
- `RotaryControlComponent` : bouton rotatif réglable en faisant glisser la souris (pointer events) ou avec les flèches du clavier ; angle de -135° à +135° ; utilisé pour la balance.
- Lecteur réorganisé : en-tête avec le titre, visualiseur, vu-mètres et balance, égaliseur et effets côte à côte, contrôles de lecture.

## 5. Tests unitaires (Vitest + jsdom)
Les tests utilisent de faux nœuds WebAudio (jsdom n'implémente pas `AudioContext`) et `HttpTestingController` pour les appels HTTP.

| Fichier de test | Ce qu'il vérifie |
|---|---|
| `audio-engine.service.spec.ts` | construction du graphe complet, absence de double branchement, reprise du contexte, libération, balance, niveaux, égaliseur (gains, limites, interrupteur), effets (valeurs par défaut, limites, réglages mémorisés avant le branchement) |
| `audio-math.spec.ts`, `equalizer.spec.ts` (utils), `visualizer-draw.spec.ts` | fonctions pures : niveau RMS, décibels, balance, gains, libellés, points de l'onde, barres du spectre |
| `player.spec.ts`, `visualizer.spec.ts`, `vu-meter.spec.ts`, `equalizer.spec.ts` (composant), `effects-panel.spec.ts` | affichage, interactions, arrêt des animations à la destruction |
| `slider-control.spec.ts`, `toggle-switch.spec.ts`, `rotary-control.spec.ts` | widgets : libellés, valeurs émises, accessibilité, clavier, glisser |
| `track.service.spec.ts`, `auth.interceptor.spec.ts`, `register-page.spec.ts`, `tracks-page.spec.ts` | pagination et recherche, en-tête `Authorization`, formulaire d'inscription, page des pistes (TP1 à TP3) |

**Résultat de la dernière exécution** : à renseigner avec la sortie de `npm test` (nombre de fichiers et de tests réussis).

Le runner jsdom affiche des avertissements `HTMLCanvasElement.getContext() non implémenté` pendant certains tests ; ils ne font pas échouer les tests.

## 6. Limites connues et pistes d'amélioration
- **Delay** : le signal d'origine n'est pas conservé en parallèle du signal retardé ; avec un délai élevé, tout le morceau est décalé au lieu d'obtenir un écho. À corriger avec un mélange sec / écho.
- **Animation de fond** (WebGL / shaders réagissant à la musique) : bonus du sujet, non réalisé.
- Distorsion : la courbe de 44 100 points est recalculée à chaque mouvement du curseur ; on pourrait la réduire ou limiter la fréquence des mises à jour.
- Idées : préréglages (presets) d'égaliseur et d'effets, mémorisation des réglages entre les morceaux, indicateur de crête sur les vu-mètres, courbe de réponse de l'égaliseur.

## 7. Fichiers principaux (dans `frontend-starter/src/app/`)
- `shared/services/audio-engine.service.ts` : graphe audio et réglages.
- `shared/utils/` : `audio-math.ts`, `equalizer.ts`, `visualizer-draw.ts`.
- `shared/widgets/` : `slider-control.ts`, `toggle-switch.ts`, `rotary-control.ts`.
- `components/` : `player`, `visualizer`, `vu-meter`, `equalizer`, `effects-panel`, `tracks-page`, `app`.