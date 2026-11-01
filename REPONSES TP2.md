# TP2 — Réponses et explications

## Pagination de la bibliothèque

La page demande une seule page au serveur à chaque chargement. `TrackService.list(page, limit)` transmet les deux paramètres à `GET /api/tracks`; le composant met à jour les Signals `tracks`, `page`, `pages` et `loading`. Les boutons Précédent/Suivant sont désactivés aux bornes. Il n'y a pas de récupération complète ni de découpage local des pistes.

## Flux d'upload

1. `TracksPageComponent.choose()` récupère le fichier choisi et vérifie son type MIME et sa taille (25 Mo maximum).
2. `TrackService.upload()` construit un `FormData` contenant exactement les champs `audio` et `title`.
3. `HttpClient` envoie le multipart à `POST /api/tracks`. L'intercepteur `authInterceptor` ajoute le JWT.
4. Le backend applique également ses propres vérifications, stocke le fichier avec Multer sur disque, puis enregistre les métadonnées.

Le composant affiche l'état d'envoi, empêche une deuxième soumission, présente les erreurs du serveur, et affiche une confirmation. En cas de succès, le formulaire est vidé et la première page est rechargée. La validation frontend améliore le retour immédiat pour l'utilisateur, mais elle n'est pas une protection de sécurité : une requête peut être forgée hors du navigateur. Le backend doit donc toujours contrôler fichier, type et taille.

## Lecture audio authentifiée

`play(track)` appelle `TrackService.audio(track.id)`, qui demande le contenu en `Blob` avec `HttpClient`. L'intercepteur ajoute le JWT à cette requête. Le composant crée ensuite une URL locale avec `URL.createObjectURL(blob)` et la passe au lecteur `<audio>`. Avant de remplacer cette URL, et quand le composant est détruit, l'ancienne est révoquée avec `URL.revokeObjectURL`.

Mettre directement l'URL de l'API dans l'attribut `src` ne donne pas accès à l'intercepteur Angular et ne joint donc pas l'en-tête `Authorization`. Le navigateur ne peut pas lire l'en-tête JWT conservé par `HttpClient` depuis une balise audio standard. La route backend vérifie le JWT et filtre aussi la piste par son propriétaire.

## Mémoire, buffering et streaming

- Le backend utilise Multer `diskStorage` : l'upload est écrit sur disque, pas conservé intégralement comme fichier dans la mémoire applicative. La route audio utilise `res.sendFile`, qui envoie le fichier depuis le disque via la réponse HTTP, plutôt que de charger explicitement tout le fichier dans un buffer applicatif. Le détail du buffering réseau/système dépend toutefois du serveur et du client.
- Avec `HttpClient` et `responseType: 'blob'`, le composant reçoit généralement le Blob après réception du corps complet de la réponse. L'audio n'est donc pas transmis au lecteur avant la fin de ce téléchargement.
- La liste de 100 métadonnées ne charge pas 100 fichiers audio. Seul le Blob du morceau explicitement demandé est téléchargé et transformé en ObjectURL.
- Un `<audio src="URL HTTP">` peut demander et bufferiser le média selon les besoins du navigateur et les capacités de la réponse HTTP, sans créer au préalable un Blob complet dans le code Angular. Cela ne garantit pas à lui seul un vrai streaming adaptatif.
- Une ObjectURL maintient une référence au Blob. La révoquer libère cette ressource lorsque le lecteur change de morceau ou que le composant est détruit.

## Contrôles côté backend à vérifier

- `backend/src/app.js` : `MAX_FILE_SIZE`, liste des types MIME permis et configuration Multer `limits.fileSize` / `fileFilter`.
- `backend/src/app.js` : route `POST /api/tracks`, qui attend `upload.single('audio')` et lit `req.body.title`.
- `backend/src/app.js` : route `GET /api/tracks/:id/audio`, authentifiée, vérifiant `ownerId` avant l'envoi du fichier.

## Vérification Network et preuves

À vérifier dans DevTools > Network > Fetch/XHR : `GET /api/tracks?page=1&limit=5`, les changements du paramètre `page`, le multipart `audio`/`title`, puis la requête audio authentifiée. Les captures et la démonstration doivent être réalisées dans le navigateur avec le backend démarré et un compte propriétaire; aucune capture de test manuel n'est incluse ici.
