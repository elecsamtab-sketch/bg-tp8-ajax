"use strict";   // Mode strict

/* ================================================================
   script.js - TP8 : SPA avec AJAX (XMLHttpRequest)
   Les données ne sont plus dans le code : elles viennent du Service Web REST
   (/api/persons) et sont enregistrées dans MySQL.
   Les mentions "slide N" renvoient aux slides du fichier TP8_AJAX.pdf.
   ================================================================ */

// Compteur du nombre de lignes affichées
let lignes = 0;

// Total des points
let total_points = 0;

// Tableau des personnes, rempli par la réponse du serveur (slide 50 : persons = JSON.parse(...))
// Il est déclaré avec let car on lui réaffecte une nouvelle valeur à chaque actualisation
let persons = [];

// Appel de init() au chargement du script (slide 58)
init();

// init() demande les données au serveur dès l'ouverture de la page (slide 58)
function init() {
    getPersons();
}

/* ----------------------------------------------------------------
   ACTUALISER / LECTURE (GET /api/persons)
   ---------------------------------------------------------------- */

// Appelée par le bouton Actualiser (slide 48)
function actualiser() {
    // getPersons va récupérer les données du Serveur
    getPersons();
}

// Requête AJAX GET : récupère la liste des personnes (slide 49)
function getPersons() {
    // Etape 1 : instancier l'objet XMLHttpRequest
    const httpRequest = new XMLHttpRequest();
    // Etape 2 : paramétrer la requête (méthode GET, route /api/persons)
    httpRequest.open("GET", "/api/persons");
    // Etape 3 : préciser quoi faire quand la réponse arrive
    httpRequest.onreadystatechange = doAfficherPersons;
    // Etape 4 : envoyer la requête
    httpRequest.send();
}

// Exécutée à chaque changement d'état de la requête GET (slides 50, 55)
function doAfficherPersons() {
    // "this" est l'objet XMLHttpRequest qui a déclenché l'événement
    const httpRequest = this;

    // Etape 1 : vérifier que la requête est terminée
    if (httpRequest.readyState === XMLHttpRequest.DONE) {

        // Etape 2 : traiter la réponse
        if (httpRequest.status === 200) {

            // Supprimer les anciennes lignes pour éviter qu'elles s'accumulent (slide 55)
            // Array.from fait une copie : on peut ainsi retirer les lignes sans sauter d'éléments
            const table = document.getElementsByTagName("table")[0];
            const rows = Array.from(table.getElementsByClassName("row"));
            for (const row of rows) {
                row.remove();
            }
            // Réinitialiser les compteurs
            lignes = 0;
            total_points = 0;

            // Etape 3 : extraire le contenu de la réponse (JSON)
            const reponse = httpRequest.responseText;

            // Etape 4 : parser le JSON en tableau JavaScript
            persons = JSON.parse(reponse);

            // Etape 5 : parcourir le tableau et mettre à jour le DOM
            for (const person of persons) {
                // doInsert reçoit maintenant 4 paramètres (slides 50 et 52)
                doInsert(person.id, person.nom, person.prenom, person.points);
            }
            // Mettre à jour le résumé (au cas où la liste est vide)
            update_summary();
        } else {
            // Données non reçues
            alert("Petit soucis : les données n'ont pas pu être chargées !");
        }
    }
}

/* ----------------------------------------------------------------
   AFFICHAGE DANS LE TABLEAU HTML
   ---------------------------------------------------------------- */

// doInsert met à jour les variables, insère la ligne puis met à jour le résumé
// Nouvelle version (slide 52) : le paramètre id remplace le numéro calculé (num = lignes)
function doInsert(id, nom, prenom, points) {
    lignes++;
    // num = lignes;   // ne sert plus à rien : le N° est l'id de la base (slide 52)
    total_points += points;

    // On passe l'id à doInsertRowTable (slide 52)
    doInsertRowTable(id, nom, prenom, points);
    update_summary();
}

// Insère une ligne dans le tableau (6 colonnes depuis le slide 74)
function doInsertRowTable(id, nom, prenom, points) {
    const table = document.querySelector("#table tbody");

    // Créer la ligne tr, avec la classe "row"
    const row = document.createElement("tr");
    row.setAttribute("class", "row");

    // Créer 6 éléments td (colonnes) : la 6e est ajoutée au slide 74
    const col1 = document.createElement("td");
    const col2 = document.createElement("td");
    const col3 = document.createElement("td");
    const col4 = document.createElement("td");
    const col5 = document.createElement("td");
    const col6 = document.createElement("td");

    // Remplir le contenu des colonnes (la 1ère contient l'id de la personne)
    col1.innerText = id;
    col2.innerText = nom;
    col3.innerText = prenom;
    col4.innerText = points;

    // 5e colonne : case à cocher
    const checkbox = document.createElement("input");
    checkbox.setAttribute("type", "checkbox");
    col5.append(checkbox);

    // 6e colonne : bouton Edit (slide 74, bloc 3)
    const btnEdit = document.createElement("button");
    btnEdit.innerText = "Edit";
    // Lui associer un événement onclick
    btnEdit.onclick = function () {
        // On passe le bouton lui-même, pour pouvoir remonter à sa ligne (parentNode) et lire les autres colonnes
        editRow(btnEdit);
    };
    col6.append(btnEdit);

    // Classes des colonnes (col6 -> col_edit : slide 74)
    col1.setAttribute("class", "col_number");
    col2.setAttribute("class", "col_text");
    col3.setAttribute("class", "col_text");
    col4.setAttribute("class", "col_number");
    col5.setAttribute("class", "col_chkbox");
    col6.setAttribute("class", "col_edit");

    // Rajouter les colonnes à la ligne, puis la ligne au tableau
    row.append(col1, col2, col3, col4, col5, col6);
    table.append(row);
}

// Affiche le contenu du tableau "persons" dans la console du navigateur
function consoleTableau() {
    console.log(persons);
}

// Met à jour l'espace "Résumé"
function update_summary() {
    document.getElementById("p1").innerText = lignes + " ligne(s)";
    document.getElementById("p3").innerText = "Total point(s)= " + total_points;
}

/* ----------------------------------------------------------------
   AJOUT (POST /api/persons)
   ---------------------------------------------------------------- */

// Appelée au clic sur "Ajouter" : contrôle la saisie puis envoie les données au serveur (slide 63)
function doNewData() {
    const elt_nom = document.getElementById("form_nom");
    const elt_prenom = document.getElementById("form_prenom");
    const elt_points = document.getElementById("form_points");

    const nom = elt_nom.value.trim();
    const prenom = elt_prenom.value.trim();
    const points = parseInt(elt_points.value);

    // Saisie contrôlée : aucun champ ne doit être vide
    if (nom === "" || prenom === "" || Number.isNaN(points)) {
        alert("Formulaire incomplet !");
    } else {
        // Requête AJAX POST
        const httpRequest = new XMLHttpRequest();
        httpRequest.open("POST", "/api/persons");
        // Type de contenu envoyé : ici c'est un formulaire (on aurait aussi pu envoyer du JSON)
        httpRequest.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

        // Fonction anonyme attachée directement à onreadystatechange (remarque du slide 63)
        httpRequest.onreadystatechange = function () {
            if (httpRequest.readyState === 4) {
                if (httpRequest.status === 201) {
                    const resp = JSON.parse(httpRequest.response);
                    // Le serveur retourne l'id de la ligne créée : on le récupère
                    // et on l'insère avec les autres données (slide 63)
                    const id = resp[0]["id"];
                    doInsert(id, nom, prenom, points);
                    persons.push({ id, nom, prenom, points });
                } else {
                    alert("Erreur : la personne n'a pas pu être ajoutée !");
                }
            }
        };

        // Corps de la requête : encodeURIComponent protège les caractères spéciaux (&, espaces, accents)
        const data = "valNom=" + encodeURIComponent(nom)
                   + "&valPrenom=" + encodeURIComponent(prenom)
                   + "&valPoints=" + encodeURIComponent(points);

        httpRequest.send(data);

        // Vider les champs pour préparer une autre saisie
        elt_nom.value = "";
        elt_prenom.value = "";
        elt_points.value = "";
    }
}

/* ----------------------------------------------------------------
   SUPPRESSION (DELETE /api/persons/<id>)
   ---------------------------------------------------------------- */

// Supprime les lignes dont la case est cochée (tableau HTML, serveur et tableau "persons")
function deleteRow() {
    if (lignes === 0) {
        alert("Le tableau est vide !");
        return;
    }

    const table = document.querySelector("#table tbody");
    const cochees = document.querySelectorAll(".col_chkbox input:checked");

    if (cochees.length === 0) {
        alert("Sélectionnez au moins une ligne !");
        return;
    }

    if (!confirm("Voulez-vous vraiment supprimer " + cochees.length + " ligne(s) ?")) {
        return;
    }

    const rows = table.querySelectorAll("tr");

    // Parcours de la fin vers le début : les indices de "persons" restent valides après chaque suppression
    for (let i = rows.length - 1; i >= 0; i--) {
        const row = rows[i];
        const checkbox = row.querySelector(".col_chkbox input");

        if (checkbox.checked) {
            const points = parseInt(row.children[3].innerText);
            total_points -= points;

            // Récupérer la valeur de la première colonne (id) (slide 70, ligne 1)
            const id = parseInt(row.children[0].innerText);
            // La logique AJAX est dans deletePerson(id) (slide 70, ligne 2)
            deletePerson(id);

            row.remove();
            persons.splice(i, 1);
            lignes--;
        }
    }

    // Pas de renumérotation : la colonne N° contient l'id de la base, qui ne doit pas changer.

    alert("Ligne(s) supprimée(s) avec succès !");
    update_summary();
}

// Requête AJAX DELETE : supprime la personne d'id donné dans la base (slide 70)
function deletePerson(id) {
    const httpRequest = new XMLHttpRequest();
    httpRequest.open("DELETE", "/api/persons/" + id);
    // Ajout par rapport au slide : prévenir si le serveur n'a pas pu supprimer (204 = succès)
    httpRequest.onreadystatechange = function () {
        if (httpRequest.readyState === 4 && httpRequest.status !== 204) {
            alert("Erreur serveur : la ligne " + id + " n'a pas été supprimée. Cliquez sur Actualiser.");
        }
    };
    httpRequest.send();
}

/* ----------------------------------------------------------------
   EDITION (PUT /api/persons/<id>)
   ---------------------------------------------------------------- */

// Appelée au clic sur le bouton Edit d'une ligne : remplit et affiche le formulaire d'édition (slide 77)
function editRow(btnEdit) {
    // Afficher le formulaire d'édition
    document.getElementById("form_edit_container").hidden = false;
    // Masquer le formulaire d'ajout
    document.getElementById("form_container").hidden = true;

    // Récupérer la ligne tr en remontant dans les parents du bouton (td puis tr)
    const tr = btnEdit.parentNode.parentNode;

    // Récupérer les valeurs des colonnes
    const td_id = tr.children[0];
    const td_nom = tr.children[1];
    const td_prenom = tr.children[2];
    const td_points = tr.children[3];

    // Récupérer les champs du formulaire d'édition
    const elt_id = document.getElementById("form_edit_id");
    const elt_nom = document.getElementById("form_edit_nom");
    const elt_prenom = document.getElementById("form_edit_prenom");
    const elt_points = document.getElementById("form_edit_points");

    // Remplir le formulaire d'édition avec les valeurs de la ligne à éditer
    elt_id.value = td_id.innerText;
    elt_nom.value = td_nom.innerText;
    elt_prenom.value = td_prenom.innerText;
    elt_points.value = td_points.innerText;
}

// Bouton Annuler : masque le formulaire d'édition et réaffiche celui d'ajout (slide 80)
function annulerEdit() {
    document.getElementById("form_edit_container").hidden = true;
    document.getElementById("form_container").hidden = false;
}

// Bouton Edit du formulaire : envoie la modification au serveur (slide 83)
function doEditData() {
    // Récupérer les champs du formulaire d'édition
    const elt_id = document.getElementById("form_edit_id");
    const elt_nom = document.getElementById("form_edit_nom");
    const elt_prenom = document.getElementById("form_edit_prenom");
    const elt_points = document.getElementById("form_edit_points");

    // Récupérer leur valeur
    const id = elt_id.value;
    const nom = elt_nom.value.trim();
    const prenom = elt_prenom.value.trim();
    const points = parseInt(elt_points.value);

    if (nom === "" || prenom === "" || Number.isNaN(points)) {
        alert("Formulaire incomplet !");
    } else {
        // Si les champs sont bien remplis : requête PUT avec les valeurs récupérées (AJAX)
        const httpRequest = new XMLHttpRequest();
        httpRequest.open("PUT", "/api/persons/" + id);
        httpRequest.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

        // Une fois la requête exécutée, on appelle actualiser() pour recharger les données.
        // On attend la fin de la requête (readyState 4) : le slide appelait actualiser à chaque changement d'état
        httpRequest.onreadystatechange = function () {
            if (httpRequest.readyState === 4) {
                if (httpRequest.status === 200) {
                    actualiser();
                } else {
                    alert("Erreur : la modification a échoué !");
                }
            }
        };

        const data = "valNom=" + encodeURIComponent(nom)
                   + "&valPrenom=" + encodeURIComponent(prenom)
                   + "&valPoints=" + encodeURIComponent(points);

        httpRequest.send(data);

        elt_nom.value = "";
        elt_prenom.value = "";
        elt_points.value = "";

        // Masquer à nouveau le formulaire d'édition et réafficher celui d'ajout
        document.getElementById("form_edit_container").hidden = true;
        document.getElementById("form_container").hidden = false;
    }
}
