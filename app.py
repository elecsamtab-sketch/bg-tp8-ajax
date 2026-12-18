# ================================================================
# app.py - TP8 PRAVAN : SPA (AJAX) + Service Web REST pour la table PERSON
# Flask expose :
#   - la route "/" qui retourne la page unique (index.html)           (Exo 5)
#   - 4 endpoints REST (CRUD) sur la table person de db_persons       (Exo 3)
#        GET    /api/persons        -> 200  liste des personnes (JSON)
#        POST   /api/persons        -> 201  insertion, retourne l'id créé
#        PUT    /api/persons/<id>   -> 200  mise à jour
#        DELETE /api/persons/<id>   -> 204  suppression
# Les mentions "slide N" renvoient aux slides du fichier TP8_AJAX.pdf.
# ================================================================

# Importation de Flask et des outils nécessaires (TP6/TP7 ; slides 24 et 25)
# render_template : retourne la template index.html (slide 45)
# request : lit les champs du formulaire envoyé par AJAX (slides 25 et 26)
# jsonify / make_response : fabriquent la réponse JSON + le code HTTP (slide 24)
from flask import Flask, render_template, request, jsonify, make_response

# Connecteur MySQL (comme dans le TP7 : slide 24, point 2)
from flaskext.mysql import MySQL

# PyMySQL : utilisé pour créer la base au premier lancement et intercepter les erreurs de connexion
import pymysql

# Instanciation de l'application Flask
app = Flask(__name__)

# ---------------------------------------------------------------
# Paramètres du serveur SGBD imposés par le TP
# (si votre MySQL utilise un autre compte, ne modifiez que DB_USER et DB_PASSWORD)
# ---------------------------------------------------------------
DB_HOST = "localhost"
DB_PORT = 3306
DB_USER = "root"
DB_PASSWORD = "nesrine"
DB_NAME = "db_persons"      # base créée au TP7 ; la table s'appelle "person"

# Création du connecteur MySQL puis configuration (comme dans le TP7)
mysql = MySQL()
app.config["MYSQL_DATABASE_HOST"] = DB_HOST
app.config["MYSQL_DATABASE_PORT"] = DB_PORT
app.config["MYSQL_DATABASE_USER"] = DB_USER
app.config["MYSQL_DATABASE_PASSWORD"] = DB_PASSWORD
app.config["MYSQL_DATABASE_DB"] = DB_NAME
mysql.init_app(app)


# ---------------------------------------------------------------
# Création de la base et de la table si elles n'existent pas (TP7 : Exo 4 et 6)
# ---------------------------------------------------------------
def init_db():
    # Connexion sans préciser la base (elle n'existe peut-être pas encore)
    conn = pymysql.connect(host=DB_HOST, port=DB_PORT, user=DB_USER, password=DB_PASSWORD)
    cursor = conn.cursor()
    cursor.execute("CREATE DATABASE IF NOT EXISTS " + DB_NAME)
    cursor.execute("USE " + DB_NAME)
    cursor.execute("CREATE TABLE IF NOT EXISTS person (id INT PRIMARY KEY, "
                   "nom VARCHAR(20), prenom VARCHAR(20), points FLOAT)")
    conn.commit()
    cursor.close()
    conn.close()


# Lit et valide les champs valNom, valPrenom, valPoints du formulaire reçu.
# Retourne (nom, prenom, points) ou None si les données sont invalides.
def read_form():
    nom = request.form.get("valNom", "").strip()
    prenom = request.form.get("valPrenom", "").strip()
    points = request.form.get("valPoints", "").strip()
    # Les points doivent être un entier (éventuellement négatif)
    if nom == "" or prenom == "" or not points.lstrip("-").isdigit():
        return None
    return nom, prenom, points


# ---------------------------------------------------------------
# Route "/" : retourne la page unique de la SPA (Exo 5, slide 45, point 4)
# ---------------------------------------------------------------
@app.route("/")
def index():
    return render_template("index.html")


# ---------------------------------------------------------------
# Endpoint de CONSULTATION : GET /api/persons -> 200 (Exo 3, slide 24)
# ---------------------------------------------------------------
@app.route("/api/persons", methods=["GET"])
def selectPersons():
    # Connexion à la BD
    conn = mysql.connect()
    cursor = conn.cursor()

    # Requête SQL SELECT (triée par id pour un affichage stable)
    cursor.execute("SELECT id, nom, prenom, points from person ORDER BY id")

    # Préparer le fichier JSON : fetchall donne les lignes, description donne les noms de colonnes
    data = cursor.fetchall()
    row_headers = [x[0] for x in cursor.description]
    cursor.close()
    conn.close()

    # Chaque ligne devient un dictionnaire {id, nom, prenom, points}
    json_data = []
    for result in data:
        json_data.append(dict(zip(row_headers, result)))

    # Envoi des données sous format JSON avec le code 200 OK
    return make_response(jsonify(json_data), 200)


# ---------------------------------------------------------------
# Endpoint d'INSERTION : POST /api/persons -> 201 (Exo 3, slide 25)
# ---------------------------------------------------------------
@app.route("/api/persons", methods=["POST"])
def insertPerson():
    # Récupération des données du formulaire (envoyées en x-www-form-urlencoded)
    donnees = read_form()
    if donnees is None:
        return make_response(jsonify({"error": "Données invalides"}), 400)
    nom, prenom, points = donnees

    # Connexion à la BD
    conn = mysql.connect()
    cursor = conn.cursor()

    # Récupérer le max ID, puis calculer le prochain id
    cursor.execute("SELECT max(id) from person")
    max_ID = cursor.fetchall()[0][0]
    if max_ID is None:          # table vide
        max_ID = 0
    new_ID = max_ID + 1

    # Requête SQL INSERT (paramétrée avec %s pour éviter l'injection SQL)
    cursor.execute("INSERT INTO person VALUES (%s, %s, %s, %s)", (new_ID, nom, prenom, points))
    # On confirme notre requête
    conn.commit()
    cursor.close()
    conn.close()

    # On retourne l'ID de la personne créée : le JavaScript en a besoin (slide 63)
    json_data = [{"id": int(new_ID)}]
    return make_response(jsonify(json_data), 201)


# ---------------------------------------------------------------
# Endpoint de MISE A JOUR : PUT /api/persons/<id> -> 200 (Exo 3, slide 26)
# ---------------------------------------------------------------
@app.route("/api/persons/<string:id>", methods=["PUT"])
def updatePerson(id):
    # L'id (dans l'URL) doit être un entier
    if not id.isdigit():
        return make_response(jsonify({"error": "id invalide"}), 400)

    # Récupération des données du formulaire
    donnees = read_form()
    if donnees is None:
        return make_response(jsonify({"error": "Données invalides"}), 400)
    nom, prenom, points = donnees

    # Connexion à la BD
    conn = mysql.connect()
    cursor = conn.cursor()

    # La personne doit exister
    cursor.execute("SELECT count(*) from person where id=%s", (id,))
    if cursor.fetchall()[0][0] == 0:
        cursor.close()
        conn.close()
        return make_response(jsonify({"error": "id introuvable"}), 404)

    # Requête SQL UPDATE
    cursor.execute("UPDATE person set nom=%s, prenom=%s, points=%s where id=%s",
                   (nom, prenom, points, id))
    # On confirme notre requête
    conn.commit()
    cursor.close()
    conn.close()

    return make_response("Record updated", 200)


# ---------------------------------------------------------------
# Endpoint de SUPPRESSION : DELETE /api/persons/<id> -> 204 (Exo 3, slide 27)
# ---------------------------------------------------------------
@app.route("/api/persons/<string:id>", methods=["DELETE"])
def deletePerson(id):
    # L'id (dans l'URL) doit être un entier
    if not id.isdigit():
        return make_response(jsonify({"error": "id invalide"}), 400)

    # Connexion à la BD
    conn = mysql.connect()
    cursor = conn.cursor()

    # Requête SQL DELETE
    cursor.execute("DELETE FROM person where id=%s", (id,))
    conn.commit()
    cursor.close()
    conn.close()

    # 204 NO CONTENT : succès sans corps de réponse
    return make_response("", 204)


# ---------------------------------------------------------------
# Erreur de connexion à MySQL (service arrêté, mauvais mot de passe...) : réponse JSON 500
# ---------------------------------------------------------------
@app.errorhandler(pymysql.err.OperationalError)
def db_error(erreur):
    return make_response(jsonify({"error": "Connexion MySQL impossible : " + str(erreur)}), 500)


# ---------------------------------------------------------------
# Lancement du serveur de développement (port 5000)
# ---------------------------------------------------------------
if __name__ == "__main__":
    init_db()
    app.run(debug=True)
