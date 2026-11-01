# TP1 — Réponses et explications

## 1. Cartographie (Mission 0)
| Élément | Où |
|---|---|
| Composant racine | `src/main.ts` (bootstrap) + composant `App` avec `<router-outlet>` |
| Routes | `src/app/routes.ts` : `/login`, `/register`, `/profile` (guard), `/tracks` (guard), `**` → `tracks` |
| Enregistrement de HttpClient | `src/app/app.config.ts` : `provideHttpClient(withInterceptors([authInterceptor]))` |
| Modèles / services / pages | `shared/models`, `shared/services`, `shared/guards`, `shared/interceptors`, `components/*-page` |
| Ajout du JWT | `shared/interceptors/auth.interceptor.ts` (header `Authorization: Bearer <token>`) |

Routes API (`API_CONTRACT.md`) :
- **Publiques** : `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`
- **Protégées (JWT)** : `GET/PUT /api/users/me`, `GET/POST /api/tracks`, `GET /api/tracks/:id/audio`, `DELETE /api/tracks/:id`

## 2. Schéma annoté : clic sur « Se connecter »
```text
[LoginPageComponent]  (1) submit() : formulaire valide ?
        │ auth.login(email, password)
        ▼
[AuthService]         (2) http.post('/api/auth/login', {email,password})
        │
        ▼
[authInterceptor]     (3) route publique -> pas de header Authorization
        │
        ▼
[HttpClient] ──► proxy.conf.json (4200 -> http://localhost:3000)
        ▼
[Express]             (5) route /api/auth/login : cherche l'utilisateur (Mongoose),
        │                 compare bcrypt, signe un JWT (JWT_SECRET)
        ▼
[MongoDB Atlas]       (6) collection users
        │
        ▼  200 { token, user }   (ou 401 si refusé)
[AuthService]         (7) tap : localStorage.setItem(token) + signal token + signal currentUser
        ▼
[LoginPageComponent]  (8) router.navigate(['/tracks'])  (erreur 401 -> message affiché)
```

## 3. Signal vs localStorage
- **Signal** : état *en mémoire* et *réactif*. Quand `currentUser` change, le template se met à jour automatiquement. Perdu au rechargement de la page (F5).
- **localStorage** : stockage *persistant* du navigateur (texte), non réactif. Sert à garder le JWT après un rechargement.
- On utilise les deux : localStorage pour **persister** le token, Signal pour **réagir** dans l'interface.

## 4. Où s'effectue « mise à jour du profil » ?
- **Front** : `profile-page.component.ts/html` (formulaire, `save()`) → `AuthService.updateName()` → `PUT /api/users/me` ; interceptor pour le JWT.
- **Back** : fichier de routes users (probablement `backend/src/routes/users.js`), middleware d'auth JWT, modèle Mongoose `User`.
  ⚠️ Je n'ai pas vu ces fichiers dans la vidéo : vérifie avec `grep -rn "users/me" backend/src` dans Git Bash.

## 5. Checkpoint Network (à faire toi-même, DevTools > Network > Fetch/XHR)
| Cas | Méthode / URL | Corps | Statut | Authorization |
|---|---|---|---|---|
| Connexion réussie | POST /api/auth/login | {email,password} | 200 | non |
| Connexion refusée | POST /api/auth/login (mauvais mdp) | idem | 401 | non |
| Profil | GET /api/users/me | — | 200 | oui (Bearer) |
| Modif nom | PUT /api/users/me | {name} | 200 | oui |
Masque le mot de passe et le token avant toute capture.

## 6. Réponses aux questions du sujet
- **Traces du backend** : dans le terminal où tourne `npm start` du backend (logs Express). Les traces des échanges côté navigateur sont dans DevTools > Network.
- **Modèle IA / tokens / conseil** : à compléter avec ton outil réel (modèle affiché dans le sélecteur, consommation dans les paramètres d'usage ; voir `CONSEILS_POUR_UTILISER_ASSISTANT_AI.md`, et demande à l'enseignant).

## 7. Entrée pour RAPPORT_IA_MODELE.md (à compléter avec tes preuves)
- Mission 0 / 1 : outil utilisé : Claude ; demande : générer AuthService, interceptor, guard, formulaires réactifs, profil.
- Vérifications faites : `npm run build`, test manuel login OK / KO, Network.
- Preuves : captures dans `docs/captures/` liées ici : `![login 200](docs/captures/login-200.png)`.
- Ce que j'ai compris et modifié moi-même : ...
