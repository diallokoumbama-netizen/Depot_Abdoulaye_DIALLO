# Guitar Practice Cloud

Application web pour importer, retrouver et écouter des morceaux de travail (backing tracks), avec un **lecteur audio WebAudio** : visualisation en temps réel, vu-mètres stéréo, balance, égaliseur et effets.

Projet réalisé dans le cadre du cours Angular (Master MIAGE, M1) : TP1 à TP3 (authentification, bibliothèque, upload) puis mini projet à partir du TP4 (amélioration du lecteur audio).

## Fonctionnalités

**Comptes et bibliothèque**
- Inscription, connexion (JWT), page de profil modifiable, déconnexion automatique si la session expire.
- Import de morceaux audio (validation du format, limite de 25 Mo, barre de progression).
- Bibliothèque avec recherche, pagination côté serveur, lecture et suppression.
- Thème sombre ou clair, mémorisé dans le navigateur.

**Lecteur audio (WebAudio API)**
- Forme d'onde et spectre des fréquences en temps réel (canvas).
- Vu-mètres stéréo (gauche et droite) en décibels.
- Balance gauche/droite avec un bouton rotatif.
- Égaliseur graphique à 5 bandes (de -12 à +12 dB) avec interrupteur.
- Effets paramétrables : filtre (fréquence de coupure et résonance), distorsion, delay, reverb.
- Widgets personnalisés : curseur vertical, interrupteur, bouton rotatif.

Le détail du travail, les choix techniques, les tests et les limites connues sont décrits dans [REPORT.md](REPORT.md).

## Prérequis

- Node.js 22 ou plus récent ;
- un compte MongoDB Atlas (voir [ATLAS_SETUP.md](ATLAS_SETUP.md)) ;
- Git et un navigateur récent.

## Démarrer le backend

```bash
cd backend
cp .env.example .env
```

Renseigner dans `.env` l'URI MongoDB Atlas et le secret JWT. Ne jamais publier ce fichier ni copier un secret dans le code Angular.

```bash
npm install
npm start
```

Le backend écoute sur `http://localhost:3000`.

## Démarrer le frontend

Dans un autre terminal :

```bash
cd frontend-starter
npm install
npm start
```

Ouvrir `http://localhost:4200`. Compte de démonstration : `demo@example.com` / `Demo1234!`.

Le serveur de développement redirige les appels `/api` vers le backend (`proxy.conf.json`) : le backend doit donc être démarré.

## Tests et compilation

```bash
# Frontend (Vitest + jsdom)
cd frontend-starter
npm test
npm run build

# Backend
cd backend
npm test
```

## Structure du frontend (`frontend-starter/src/app/`)

| Dossier | Contenu |
|---|---|
| `components/` | pages (connexion, inscription, profil, pistes) et composants du lecteur : `player`, `visualizer`, `vu-meter`, `equalizer`, `effects-panel` |
| `shared/services/` | `auth.service`, `track.service` et `audio-engine.service` (graphe WebAudio) |
| `shared/utils/` | fonctions pures testables : `audio-math`, `equalizer`, `visualizer-draw` |
| `shared/widgets/` | composants réutilisables : `slider-control`, `toggle-switch`, `rotary-control` |
| `shared/guards/`, `shared/interceptors/` | protection des routes et ajout du jeton JWT aux requêtes |

## Documents du projet

- [REPORT.md](REPORT.md) : rapport du mini projet (lecteur audio).
- [SUJET_ETUDIANT_TP1.md](SUJET_ETUDIANT_TP1.md), [SUJET_ETUDIANT_TP2.md](SUJET_ETUDIANT_TP2.md), [SUJET_ETUDIANT_TP3.md](SUJET_ETUDIANT_TP3.md) : sujets des trois premiers TP.
- [REPONSES TP1.md](REPONSES%20TP1.md), [REPONSES TP2.md](REPONSES%20TP2.md), [REPONSES TP3.md](REPONSES%20TP3.md) et [RAPPORT_IA_TP3.md](RAPPORT_IA_TP3.md) : réponses écrites et compte rendu d'utilisation de l'IA.
- [API_CONTRACT.md](API_CONTRACT.md) : endpoints, authentification et formats échangés.
- [RAPPORT_IA_MODELE.md](RAPPORT_IA_MODELE.md) : modèle de compte rendu.
- [CONSEILS_POUR_UTIISER_ASSISTANT_AI.md](CONSEILS_POUR_UTIISER_ASSISTANT_AI.md) : bonnes pratiques d'usage d'un assistant IA.

Le backend contient aussi ses consignes pour les assistants : [`backend/AGENTS.md`](backend/AGENTS.md), [`backend/CLAUDE.md`](backend/CLAUDE.md), [`backend/GEMINI.md`](backend/GEMINI.md) et [`backend/best-practices.md`](backend/best-practices.md).

Les fichiers audio de `frontend-starter/fichiers-audio-de-test/` sont des fichiers d'essai. Aucun fichier uploadé, dossier `node_modules`, fichier `.env` ou identifiant local n'est publié.