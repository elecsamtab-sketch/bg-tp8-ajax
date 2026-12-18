# TP8 PRAVAN - SPA (AJAX) + Service Web REST (Flask + MySQL)

1. Démarrer MySQL (localhost:3306). Par défaut `app.py` utilise root / pass_root :
   si votre compte est différent, modifiez seulement DB_USER et DB_PASSWORD en haut de app.py.
2. Installer les dépendances :  py -m pip install -r requirements.txt
3. Lancer :  py app.py   puis ouvrir http://127.0.0.1:5000  (navigation privée conseillée : cache du navigateur)

Endpoints : GET/POST /api/persons  -  PUT/DELETE /api/persons/<id>
La base db_persons et la table person sont créées automatiquement si elles n'existent pas.
