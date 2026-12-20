# Reprendre cette application pour un autre public (par exemple les grandes écoles)

Ce guide s'adresse à Claude, dans une nouvelle session. Le but : créer une **nouvelle application séparée**, avec la même organisation que CR Lycée-Collège, sans jamais toucher à celle-ci.

## Règles
- Nouveau dépôt GitHub, nouveau projet Firebase gratuit (forfait Spark), nouvelle adresse. Ne rien modifier dans `cr-lycee-college` ni dans HydraCompt.
- Aucune donnée, aucun nom de personne, aucun numéro dans le dépôt, qui est public. L'e-mail du responsable principal y est visible : le dire avant.
- Ne jamais demander ni taper un mot de passe : la personne le tape elle-même.
- Chaque modification demandée est testée puis mise en ligne directement, sans étape pour la personne.

## Ce que contient `source/`
- `site/index.html` : styles et structure. `site/app.js` : toute l'application. `site/exports.js` : Word, PDF, Excel. `site/accueil.jpg` : affiche d'accueil.
- `enligne/cloud.js` : connexion, rôles, utilisateurs, synchronisation, installation, mise à jour automatique. `enligne/firestore.rules` : sécurité. `enligne/ecoles.json` : liste de départ des écoles. `sw.js`, `manifest.json`, icônes.
- `construire.py` : assemble le tout à la racine (la commande est en première ligne). `firebase-config.json` : réglages du projet Firebase.

## À changer pour une nouvelle application
1. **Noms** : chercher « CR Lycée-Collège », « cr-lycee-college », « CONQUÊTE », « LYCÉES » dans `source/` et dans `construire.py`. Changer aussi l'adresse interne des numéros (`@tel.cr-lycee-college.app`), le format de sauvegarde (`cr-lycee-college-1`), le cache de `sw.js` et les adresses en dur.
2. **Départements** : `DEP`, `GL` (ceux additionnés dans le CR global), `ICO`, les couleurs `--lycee`, `--college`, `--centre`, `--primaire`, `--ados` et celles du menu.
3. **Écoles** : `enligne/ecoles.json` (nom, nom complet, département, ordre, suivi).
4. **Calendrier** : l'année va de septembre à août, avec les trimestres sept.-déc., janv.-mars, avr.-août (`annee`, `tri`). Les réunions ont lieu le mercredi (enseignement) et le vendredi (veillée).
5. **Rubriques du CR** : `RUB`, `TYPES`, `CRK`, `TPL`, si la fiche papier est différente.
6. **Affiche d'accueil** et icônes.
7. **Adolescents** : retirer ou adapter (`V.ados`).

## Fonctions à garder
Accueil par groupes sans chiffres ; dans chaque groupe, deux entrées « Saisies » et « Bilans en chiffres » ; CR guidé en six étapes ; actions notées un jour, à date oubliée (le 30) ou pour tout le mois ; présences et moyennes ; mois passés ; CR global centré en bas ; graphiques et tri des bilans ; base des écoles ; liste des frères par école (nom, classe, téléphone, faiseur de disciple, assemblée, dirigeant, contact, zone) avec collage d'une liste ; « Coller un CR » à partir d'une photo lue par Claude ; envoi vers WhatsApp mis en forme ; exports Word, PDF, Excel ; rôles Lecteur, Missionnaire, Responsable ; connexion demandée à chaque ouverture ; travail hors ligne ; bouton « Installer l'application » à l'accueil ; mise à jour automatique.

## Goûts du commanditaire
Français simple, gros boutons, peu d'étapes. Pas de bleu clair, couleurs peu mélangées, style moderne. Les écoles en liste, jamais en bande déroulante, sauf pour ajouter une école depuis la base. Ne pas afficher les effectifs du recensement.

## Mise en ligne
1. GitHub : créer le dépôt public, envoyer le contenu, Settings > Pages > branche `main`, dossier racine.
2. Firebase : créer le projet sans Analytics, activer Authentication > E-mail/Mot de passe, créer Firestore (édition Standard, Europe, mode production), ajouter une application Web et copier sa configuration, publier `firestore.rules`.
3. Vérifier que la lecture est refusée sans connexion, puis faire faire la première connexion au responsable **avant** de partager le lien : elle crée son compte, et la base des écoles se remplit seule.

Firestore et Pages se règlent dans un navigateur où la personne est connectée à Google et à GitHub : son ordinateur doit être allumé, avec Chrome ouvert.
