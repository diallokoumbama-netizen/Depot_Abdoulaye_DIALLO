# TP3 — Réponses et explications

## Mission 5 — Suppression d'une piste

La card de chaque piste est affichée par `TracksPageComponent` dans `frontend-starter/src/app/components/tracks-page/tracks-page.html`. Son bouton appelle `deleteTrack(track)` dans le composant. Après confirmation, le composant délègue à `TrackService.delete(id)` ; il ne manipule pas directement `HttpClient`.

En cas de succès, la piste est retirée immédiatement de la page affichée, puis la liste est rechargée auprès du serveur afin de mettre à jour les métadonnées de pagination. Si la page devient vide et qu'il en existe une précédente, le composant revient à cette page. Le bouton est désactivé pendant la suppression et une notification SnackBar informe du résultat.

Si l'API répond `404`, le composant explique que la piste a pu être supprimée entre-temps ou qu'elle n'est pas accessible à cet utilisateur, puis recharge la page pour la synchroniser.

Le guard Angular ne protège que la navigation dans l'interface et un bouton masqué/désactivé peut être contourné en appelant directement l'API. Le backend reste l'autorité : son middleware vérifie le JWT et la route DELETE recherche une piste dont l'identifiant **et** le propriétaire correspondent à l'utilisateur authentifié. Une piste inexistante ou appartenant à quelqu'un d'autre n'est pas supprimée.

## Mission 6 — Progression de l'upload

`TrackService.upload()` construit toujours le multipart `audio` et `title`, mais demande maintenant à `HttpClient` les événements HTTP et active `reportProgress`. Le composant reconnaît `HttpEventType.UploadProgress`, calcule `loaded / total * 100`, et n'annonce le succès qu'à l'événement final `HttpEventType.Response`. La barre n'est montrée que pendant l'envoi ; les champs de saisie et le bouton sont désactivés, ce qui empêche les doubles soumissions. Erreurs HTTP et progression inconnue sont prises en charge sans afficher de JWT.

Angular ne retourne donc pas seulement une réponse finale : le flux peut émettre plusieurs événements intermédiaires avant la réponse. `withXhr()` est activé dans `main.ts`, car le backend XHR Angular fournit les événements de progression d'upload. La progression représente les octets transférés rapportés par le navigateur, pas nécessairement le traitement ultérieur effectué par le serveur.

## Mission 7 — Tests automatisés

Les tests emploient `HttpTestingController` et un service mocké ; ils ne démarrent ni API ni MongoDB.

| Test | Résultat attendu | Résultat observé |
|---|---|---|
| `TrackService.list(3, 10)` | GET `/api/tracks` avec `page=3`, `limit=10`, réponse de page prise en compte | Réussi |
| `TrackService.delete('track-1')` | DELETE `/api/tracks/track-1` | Réussi |
| Upload multipart | POST avec `audio`, `title`, `reportProgress` actif, événement de progression puis réponse | Réussi |
| Erreur d'upload | statut HTTP 400 propagé au composant appelant | Réussi |
| Suppression du composant | confirmation, appel du service puis rechargement de la liste | Réussi |
| Intercepteur existant | une réponse 401 nettoie la session et redirige vers la connexion | Réussi |

Commandes de validation lancées :

- Frontend : `npm test` — 3 fichiers de test, 6 tests réussis.
- Frontend : `npm run build` — compilation Angular réussie.
- Backend inchangé : `npm test` — 2 tests réussis.

## Explications à restituer

- **Pourquoi passer par `TrackService` ?** Le service centralise l'accès HTTP et le contrat API ; le composant ne gère que l'interaction et l'état de l'écran.
- **Comment le backend protège-t-il la suppression ?** Il valide le JWT puis inclut l'identifiant du propriétaire dans le filtre de suppression. Le guard frontend n'est pas une frontière de sécurité.
- **Comment le pourcentage est-il calculé ?** À partir des événements XHR : `Math.round(loaded / total * 100)`, lorsque `total` est disponible.
- **Pourquoi les tests n'ont-ils pas besoin de MongoDB ?** `HttpTestingController` remplace l'API par des réponses contrôlées ; le test de composant utilise un faux service.
- **Test unitaire et test d'intégration ?** Un test unitaire vérifie une unité isolée avec ses dépendances simulées ; un test d'intégration vérifie plusieurs composants réels ensemble, par exemple une route API connectée à la base.

## Vérifications manuelles et preuves Network

La compilation et les tests automatisés ne nécessitent pas de backend connecté. Je n'ai pas créé de capture Network : elle doit être prise dans le navigateur, backend démarré, après avoir confirmé une suppression et envoyé un fichier. Vérifier une requête `DELETE /api/tracks/:id`, un `POST /api/tracks` multipart contenant `audio` et `title`, ainsi que l'apparition des événements de progression. Ne pas capturer ni partager le JWT.

## Modifications réalisées

- `frontend-starter/src/app/shared/services/track.service.ts` : suppression et upload par événements HTTP.
- `frontend-starter/src/app/components/tracks-page/tracks-page.ts` : états de progression, suppression, confirmation, gestion des erreurs et notifications.
- `frontend-starter/src/app/components/tracks-page/tracks-page.html` et `.css` : actions de suppression, progression et affichage accessibles.
- `frontend-starter/src/main.ts` : backend XHR pour rendre disponibles les événements de progression.
- `frontend-starter/src/styles.css` : couleurs des notifications SnackBar.
- `frontend-starter/package.json` et `package-lock.json` : Angular Material pour `MatSnackBar`.
- `frontend-starter/src/app/shared/services/track.service.spec.ts` et `frontend-starter/src/app/components/tracks-page/tracks-page.spec.ts` : nouveaux tests HTTP et composant.
- `REPONSES TP3.md` : explications et résultats de validation.

Le code de l'API et du backend n'a pas été modifié.
