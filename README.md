# Progression

Application personnelle ultra-simple pour suivre son poids et son tour de ventre.

Ouvrez `index.html` dans un navigateur. Rien à installer : les profils et mesures sont synchronisés avec Supabase après connexion. Les anciennes mesures locales peuvent être importées dans le compte.

## Sauvegardes administrateur

Dans **Paramètres → Sauvegarde complète**, le compte administrateur peut télécharger un JSON de tous les profils et mesures ou utiliser le bouton juste en dessous, **Sauvegarder le JSON sur GitHub**.

Pour l’envoi GitHub, créez un jeton personnel à accès limité depuis <https://github.com/settings/personal-access-tokens/new>, avec uniquement le dépôt `jeremypaquot/Porgression-svg` et la permission **Contents: Read and write**. Saisissez-le dans le formulaire affiché au premier clic, puis choisissez **Connecter et sauvegarder**. Les clics suivants envoient directement le JSON pendant la même session de page.

Le jeton reste uniquement en mémoire, jamais dans le code, le JSON ou le stockage du navigateur. Il est effacé au rechargement, à la déconnexion ou via **Oublier le jeton GitHub**. La connexion GitHub utilisée dans Codex ne donne pas automatiquement accès à l’application.

Chaque envoi crée un nouveau fichier `sauvegardes/e-volution-sauvegarde-<date>-<identifiant>.json`, sans remplacer les précédents. Le format est identique au téléchargement manuel : `version`, `created_at`, `profiles`, `measurements`. La fonction Supabase existante `create_manual_backup` garde le contrôle d’accès administrateur et crée l’instantané. Le dépôt de destination doit rester privé ; l’application vérifie ce point avant de créer l’instantané et de l’envoyer. Aucun secret serveur supplémentaire n’est nécessaire.

Si GitHub refuse l’envoi, un message explique l’erreur ; le téléchargement manuel reste disponible. Après une coupure réseau ou un délai dépassé, vérifiez le dépôt avant de réessayer : GitHub peut avoir reçu le fichier sans que la confirmation soit arrivée.
