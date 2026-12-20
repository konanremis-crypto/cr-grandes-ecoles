# CR Grandes Écoles

Application de comptes rendus mensuels par école.

- `index.html` : l'application complète. Chaque modification envoyée ici est en ligne quelques minutes plus tard.
- `firestore.rules` : règles de sécurité de la base Firebase (Lecteur, Missionnaire, Responsable).
- `manifest.json`, `sw.js`, `icone-*.png` : installation sur téléphone et ouverture sans Internet.

Aucune donnée n'est dans ce dépôt : elles sont dans la base Firebase, accessibles seulement après connexion.

Pour modifier l'application : changer les fichiers de `source/`, lancer `source/construire.py` (la commande est en première ligne du fichier), puis envoyer le tout.
