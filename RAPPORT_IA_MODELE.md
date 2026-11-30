# Rapport d'usage de l'IA — TP1

Ce rapport décrit l'aide apportée par l'assistant pour cartographier le frontend et expliquer son démarrage. Il ne prétend pas documenter des modifications de code qui n'ont pas été réalisées pendant cet échange.

## Mission 0 — Cartographier l'application

### Objectif

Repérer les points d'entrée et les responsabilités principales du frontend, puis expliquer le parcours d'une requête d'authentification.

### Prompt principal

« Je veux que tu parcours tous le frontend de mon projet et dis exactement quelles sont les étapes qui ont ménées à ça et explique moi par ordre chronologique les tâches qui sont éffectuées de l'installation de node.js aux dépendances ainsi de suite de A à Z »

### Plan proposé par l'assistant

1. Lire les consignes, le README et les fichiers de configuration du frontend.
2. Identifier le démarrage Angular, les routes, les composants, les services, les modèles et l'intercepteur d'authentification.
3. Relier ces éléments au contrat HTTP et au proxy de développement.
4. Présenter le démarrage et le fonctionnement dans un ordre logique, sans confondre cet ordre avec une chronologie Git prouvée.

### Vérifications réalisées par l'assistant

- Lecture de `frontend-starter/package.json`, `angular.json`, `tsconfig.json` et `tsconfig.app.json`.
- Lecture du point d'entrée `src/main.ts`, des routes, du composant racine, des pages, des services, du guard, de l'intercepteur et des modèles.
- Comparaison des appels frontend avec `API_CONTRACT.md` et `proxy.conf.json`.
- Consultation du README et de l'historique Git disponible. Celui-ci indique la création initiale du paquet étudiant le 9 septembre 2026, une mise à jour des consignes le même jour et un nettoyage le 10 septembre 2026. Il ne permet pas de dater chaque fonctionnalité séparément.

### Vérifications réalisées par le binôme

Aucun test fonctionnel des formulaires ni aucune vérification de l'onglet Network n'a été effectué dans cet échange. Les captures des pages affichées sont présentées dans la section Mission 1. À compléter après vérification :

- [ ] lancement local du frontend et du backend ;
- [ ] observation des requêtes dans DevTools > Network ;
- [ ] confirmation des routes, statuts et headers attendus, sans exposer de mot de passe ni de JWT.

### Erreurs ou propositions rejetées

Aucune proposition de code n'a été rejetée : la demande portait sur une explication, pas sur une modification du frontend. L'assistant a signalé que l'historique disponible ne permettait pas de reconstituer une chronologie détaillée des développements.

### Fichiers effectivement modifiés

- Aucun fichier de code frontend n'a été modifié pendant cette analyse.
- `RAPPORT_IA_MODELE.md` a été complété et les deux captures suivantes ont été ajoutées :
  - `captures/rapport-ia/connexion.png`
  - `captures/rapport-ia/inscription.png`

### Preuve de fonctionnement

L'inspection statique confirme le câblage des pages et des services. Les captures ci-dessous montrent les vraies pages de connexion et d'inscription rendues par l'application locale sur `http://localhost:4200`. Elles prouvent l'affichage de l'interface, pas la réussite d'une authentification ni la communication avec l'API. Aucun build, test automatisé ou contrôle Network n'a été exécuté dans le cadre de cette analyse.

### Ce que chaque membre doit maintenant savoir expliquer

- Pourquoi Node.js (version 22 ou supérieure selon le README) et npm sont nécessaires, et le rôle de `package.json`, de `package-lock.json` et de `node_modules`.
- La différence entre `npm install`, `npm start`, `npm run build` et `npm test`.
- Comment `src/main.ts` démarre l'application, enregistre le routeur et configure `HttpClient`.
- Comment le navigateur charge une route et comment `auth.guard.ts` protège `/profile` et `/tracks`.
- Pourquoi un composant appelle un service plutôt que d'effectuer directement tous les appels HTTP.
- Comment `AuthService`, `auth.interceptor.ts` et `localStorage` collaborent pour conserver et transmettre le jeton, et comment une réponse 401 provoque une déconnexion.
- Comment `proxy.conf.json` transmet les requêtes `/api` au backend local ; Angular ne se connecte pas directement à MongoDB.
- Quelles parties de la chronologie sont attestées par Git et lesquelles ne peuvent être établies à partir des informations disponibles.

Avant la restitution, chaque membre doit reformuler ces points avec ses propres mots et compléter les preuves issues de ses propres vérifications.

## Mission 1 — Inscription, connexion et profil

### Objectif

Relier les formulaires Angular aux endpoints d'authentification et de profil décrits dans `API_CONTRACT.md`, puis expliquer le trajet des données entre le composant, le service, `HttpClient`, le proxy et l'API.

### Prompt principal

Le prompt ci-dessus demandait une visite de l'ensemble du frontend et une explication chronologique de son installation et de son fonctionnement. Aucune demande d'implémentation ou de correction de ces fonctionnalités n'a été faite dans cet échange.

### Plan proposé par l'assistant

Suivre le parcours utilisateur à partir des routes et des pages de connexion, d'inscription et de profil ; retrouver les appels correspondants dans `AuthService` ; expliquer le rôle du guard et de l'intercepteur ; comparer les URL utilisées au contrat HTTP.

### Résultat de l'inspection

- `login-page.ts` valide le formulaire, appelle `AuthService.login()` et redirige vers `/tracks` après succès.
- `register-page.ts` valide les champs, appelle `AuthService.register()` et redirige vers `/profile` après succès.
- `auth.service.ts` appelle `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/users/me` et `PUT /api/users/me`. Il conserve le jeton dans `localStorage` et met à jour les Signals d'authentification et de profil.
- `auth.interceptor.ts` ajoute le jeton aux requêtes protégées et efface la session puis redirige vers `/login` après une réponse 401 sur ces routes.
- `profile-page.ts` charge le profil et transmet le nouveau nom au service pour sa mise à jour.

### Vérifications réalisées par le binôme

Aucun formulaire n'a été soumis : la connexion, l'inscription et la mise à jour du profil n'ont donc pas été testées avec le backend pendant cet échange. Le binôme doit tester ces scénarios avec un backend disponible et renseigner les résultats observés :

| Scénario | Résultat observé (à compléter) | Preuve |
|---|---|---|
| Connexion réussie | À vérifier | Capture Network à ajouter |
| Connexion refusée | À vérifier | Capture Network à ajouter, sans mot de passe |
| Chargement du profil | À vérifier | Capture Network à ajouter, sans JWT |
| Mise à jour du nom | À vérifier | Capture Network à ajouter |

### Captures d'écran

La première capture montre le formulaire de connexion tel qu'affiché par le frontend. Le mot de passe de démonstration prérempli par l'application reste masqué dans le champ ; cette image ne doit pas être interprétée comme une connexion réussie.

![Page de connexion du frontend local](./captures/rapport-ia/connexion.png)

La seconde capture montre le formulaire d'inscription avant saisie. Elle ne contient aucune donnée personnelle.

![Page d'inscription du frontend local](./captures/rapport-ia/inscription.png)

Ces captures documentent uniquement l'interface. Pour prouver les échanges avec le backend, le binôme doit compléter le tableau ci-dessus à partir de l'onglet Network après ses propres essais, en masquant les mots de passe et les jetons.

### Erreurs ou propositions rejetées

Aucune modification de code n'a été proposée ou rejetée. Les vérifications d'exécution restent à faire par le binôme.

### Fichiers effectivement modifiés

Aucun fichier de fonctionnalité n'a été modifié par l'assistant. Les fichiers consultés pour cette mission comprennent :

- `frontend-starter/src/app/components/login-page/login-page.ts`
- `frontend-starter/src/app/components/register-page/register-page.ts`
- `frontend-starter/src/app/components/profile-page/profile-page.ts`
- `frontend-starter/src/app/shared/services/auth.service.ts`
- `frontend-starter/src/app/shared/interceptors/auth.interceptor.ts`
- `frontend-starter/src/app/shared/guards/auth.guard.ts`
- `frontend-starter/src/app/routes.ts`
- `API_CONTRACT.md`

### Preuve de fonctionnement

L'inspection du code confirme le câblage des formulaires et des appels HTTP, mais ne prouve pas que le backend répond correctement. Build, tests et scénarios Network restent à exécuter et à documenter par le binôme.

### Ce que chaque membre doit maintenant savoir expliquer

- Le trajet d'une connexion depuis `submit()` jusqu'à la réponse de l'API et la redirection.
- Pourquoi les routes de connexion et d'inscription sont publiques et ne reçoivent pas le JWT par l'intercepteur.
- La différence entre un Signal, réactif en mémoire, et `localStorage`, persistant après rechargement.
- Pourquoi le guard protège la navigation côté interface mais ne remplace jamais les contrôles d'autorisation du backend.
- Où sont traités les erreurs HTTP et comment un 401 sur une route protégée nettoie la session.
- Quelles preuves Network sont nécessaires et comment les produire sans révéler de secret.

 TP 4 5 6
# REPORT – Amélioration du lecteur audio (WebAudio)

## Objectif
Remplacer le lecteur `<audio controls>` simple par un lecteur WebAudio (visualisations, balance, égaliseur, effets).

## Mission 1 – Architecture et branchement WebAudio
**Fait**
- `AudioEngineService` : crée l'`AudioContext` et le graphe `<audio> → source → AnalyserNode → sortie`.
- `PlayerComponent` (`<app-player>`) : affiche le lecteur ; il reçoit `src` et `title` en entrée.
- `TracksPageComponent` utilise `<app-player>` à la place de la balise `<audio>`.

**Choix techniques**
- Le service est fourni par le composant (`providers`) : un moteur par lecteur, détruit avec lui.
- `createMediaElementSource` n'est appelé qu'une fois par élément `<audio>` (sinon erreur du navigateur).
- Le contexte démarre « suspended » : on le reprend à l'événement `play` (action de l'utilisateur).
- Aucun changement de backend : le `Blob` de la piste est déjà servi en same-origin.

**Tests** (Vitest + TestBed, `AudioContext` simulé car absent de jsdom)
- Service : graphe construit, pas de double branchement, `resume` conditionnel, `dispose`.
- Composant : titre affiché, moteur branché, reprise à `play`, message d'erreur.

**Résultats** : à compléter après `npm test`.

## Mission 2 – Forme d'onde et analyseur de fréquences
**Fait**
- `AudioEngineService` : `getWaveform()` (échantillons temporels) et `getFrequencies()` (spectre), lus depuis l'`AnalyserNode`.
- `visualizer-draw.ts` : fonctions pures `waveformPoints()` et `barHeights()` qui transforment les données audio en points et en hauteurs de barres.
- `VisualizerComponent` : deux `<canvas>` (onde et spectre) redessinés en boucle avec `requestAnimationFrame`, intégrés dans `<app-player>`.

**Choix techniques**
- Calcul (fonctions pures, testables) séparé du dessin (canvas, difficile à tester).
- Onde : 2048 échantillons réduits à 600 points (largeur du canvas). Spectre : 48 barres, moyenne par groupe de bandes, seule la première moitié du spectre est affichée (les aigus extrêmes bougent peu).
- La boucle d'animation est arrêtée dans `ngOnDestroy` (`cancelAnimationFrame`) pour éviter une fuite.

**Tests**
- `visualizer-draw.spec.ts` : positions des points (silence, max, min), nombre de points, hauteurs de barres, cas vides.
- `audio-engine.service.spec.ts` : lecture de l'onde et du spectre, tableaux vides avant branchement.
- `visualizer.spec.ts` : deux canvas, dessin à chaque image, arrêt de l'animation à la destruction.

**Résultats** : à compléter après `npm test`.