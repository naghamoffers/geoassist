# GeoAssist — Interventions techniques de proximité

Application web permettant de localiser les interventions, de rechercher les
demandes disponibles à proximité des techniciens et de suivre les interventions
jusqu’à leur clôture.

Projet individuel — Formation YouMERN_JS 2026/2027, Youssoufia (Simplon).
Durée : 1 semaine (35 heures). Livraison : 11/12/2026 à 23:59.

## Démarrage rapide (aucune installation de MongoDB requise)

Prérequis : Node.js ≥ 18 et npm.

```bash
# 1. Backend (API) — port 5000
cd backend
npm install
npm start          # démarre MongoDB en mémoire + initialise les données de démo

# 2. Frontend (React) — port 5173, dans un second terminal
cd frontend
npm install
npm run dev
```

Ouvrez ensuite **http://localhost:5173** et connectez-vous avec un compte de
démonstration (mot de passe pour tous : `demo1234`) :

| Rôle | Compte | E-mail |
|---|---|---|
| Cliente | Sara Benali | sara.client@geoassist.ma |
| Client | Omar Idrissi | omar.client@geoassist.ma |
| Technicien (disponible, libre) | Yassine El Fassi | yassine.tech@geoassist.ma |
| Technicien (indisponible, mission active) | Karim Haddad | karim.tech@geoassist.ma |

Par défaut, le backend utilise une base **MongoDB en mémoire**
(`mongodb-memory-server`) : les données sont réinitialisées à chaque
redémarrage et le jeu de données de démonstration est re-créé automatiquement.
Pour utiliser un vrai MongoDB, copiez `backend/.env.example` vers `backend/.env`
et renseignez `MONGODB_URI` (puis `npm run seed` pour initialiser les données).

```bash
# Réinitialiser les données de démonstration à tout moment :
cd backend && npm run seed

# Lancer les tests :
cd backend && npm test
```

## Architecture

```
app/
├── backend/            API REST Node.js / Express / Mongoose
│   ├── src/
│   │   ├── server.js        Point d'entrée (connexion DB, seed auto, écoute)
│   │   ├── app.js           Application Express (routes, erreurs centralisées)
│   │   ├── config/db.js     Connexion MongoDB (URI ou base en mémoire)
│   │   ├── models/          Schémas Mongoose : User, Secteur, Site, Intervention
│   │   ├── routes/          Déclaration des 16 routes (index.js)
│   │   ├── controllers/     Couche HTTP mince (validation d'entrée, réponses)
│   │   ├── services/        Règles métier : interventionService, seedService
│   │   ├── middlewares/     JWT (authentifier, exigerRole), erreurs centralisées
│   │   └── utils/           Erreurs ApiError, validation/calculs GeoJSON
│   ├── scripts/seed.js      Script d'initialisation (npm run seed)
│   └── tests/               Tests Jest (+ supertest)
└── frontend/           React 18 + Vite + React Router + Leaflet
    ├── src/
    │   ├── api/client.js        Appels API (JWT) + libellés des statuts
    │   ├── context/AuthContext.jsx  Session utilisateur (useState/useEffect)
    │   ├── components/GeoMap.jsx    Carte Leaflet (marqueurs, sélection manuelle)
    │   └── pages/               Login, ClientSpace, TechnicienSpace,
    │                            InterventionDetail
    └── vite.config.js      Proxy /api → http://localhost:5000
```

## Modèles de données (4 collections)

**Users** — `nom`, `email` (unique, normalisé en minuscules), `motDePasse`
(haché avec bcrypt), `role` (`client` | `technicien`), `disponible`
(techniciens), `location` (Point GeoJSON), `dateMajPosition`.

**Secteurs** — `code` (unique, normalisé en majuscules), `libelle`, `actif`.
Seuls les secteurs actifs peuvent être choisis pour un nouveau site ou un
nouveau signalement.

**Sites** — `nom`, `adresse`, `client` (réf. User), `secteur` (réf. Secteur),
`location` (Point GeoJSON `[longitude, latitude]`).

**Interventions** — `titre`, `description`, `client`, `site`, `secteur`,
`technicien` (nullable), `location` (**copie de la position du site**),
`statut` (`a_prendre` → `affectee` → `en_cours` → `terminee`), `dateCloture`,
`notes` (texte 1–1000 caractères, auteur, date), `historique` (statut, acteur,
date — chaque transition, création comprise, y est enregistrée dans la même
écriture que le statut).

## GeoJSON et index géospatiaux

Toutes les positions sont des Points GeoJSON `{ type: "Point", coordinates:
[longitude, latitude] }`. Le serveur valide le type de géométrie, le nombre de
coordonnées (exactement 2) et leurs bornes (longitude −180…180, latitude
−90…90) — voir `src/utils/geo.js` et les validateurs Mongoose.

Un index **`2dsphere` est obligatoire** sur le champ géographique des
interventions (`interventionSchema.index({ location: "2dsphere" })`) ; il est
requis par `$geoNear`. Un index `2dsphere` est aussi présent sur les sites.

## Les deux agrégations MongoDB obligatoires

**1. Proximité** (`GET /api/interventions/proches`, `services/interventionService.js`
→ `rechercherProches`) : `$geoNear` en **première étape** du pipeline (position
du technicien, `maxDistance` = rayon choisi en mètres, `spherical: true`,
filtre `statut: "a_prendre"`), puis `$limit: 5`, `$lookup` du site et du
secteur, et `$project` avec la distance convertie en kilomètres. Renvoie
`_id`, `titre`, `nomSite`, `secteur`, `distanceKm` (tri croissant, à vol
d'oiseau).

**2. Statistiques du client** (`GET /api/statistiques/secteurs` →
`statistiquesParSecteur`) : `$match` (client connecté + période), `$group` par
secteur (total, nombre de terminées, `$avg` du délai en minutes entre
`createdAt` et `dateCloture` — calculé uniquement sur les terminées, `null`
sinon), `$lookup` du secteur puis `$project`. Les secteurs inactifs ayant des
interventions sur la période sont inclus.

## Endpoints (16)

| Méthode et route | Accès | Description |
|---|---|---|
| `POST /api/auth/login` | Public | E-mail + mot de passe → JWT |
| `GET /api/auth/me` | Authentifié | Identité, rôle et profil |
| `GET /api/secteurs` | Client | Catalogue (`?actifs=true` pour les actifs) |
| `GET /api/sites` | Client | Sites du compte connecté |
| `POST /api/sites` | Client | Nom, adresse, secteur actif, point GeoJSON |
| `PATCH /api/sites/{id}` | Client propriétaire | Nom/adresse ; point et secteur figés après le 1er signalement |
| `GET /api/interventions` | Authentifié | Interventions du client ou missions du technicien (`?statut=&secteur=`) |
| `POST /api/interventions` | Client | Titre, description, site autorisé → 201 |
| `GET /api/interventions/proches` | Technicien disponible | `?rayon=` (0,1–50 km) → jusqu’à 5 demandes, projection limitée |
| `GET /api/interventions/{id}` | Client auteur ou technicien affecté | Détail, notes, historique |
| `PATCH /api/interventions/{id}/prise-en-charge` | Technicien disponible | Body `{ rayon }` ; revérifie éligibilité, rayon et statut |
| `PATCH /api/interventions/{id}/statut` | Technicien affecté | Cible `en_cours` ou `terminee` |
| `POST /api/interventions/{id}/notes` | Client auteur ou technicien affecté | Texte 1–1000 caractères → 201 |
| `PATCH /api/techniciens/me/position` | Technicien | Point GeoJSON + horodatage |
| `PATCH /api/techniciens/me/disponibilite` | Technicien | `{ disponible: bool }` |
| `GET /api/statistiques/secteurs` | Client | `?debut=&fin=` (ISO) → indicateurs par secteur |

Codes HTTP : `400` (validation), `401` (session absente/expirée),
`403` (rôle ou appartenance), `404` (ressource introuvable),
`409` (transition invalide, technicien indisponible/occupé, hors rayon,
prise en charge concurrente).

## Règles métier implémentées

- Rôles `client` / `technicien` uniquement ; le JWT identifie l’utilisateur,
  le serveur déduit auteur et propriétaire de la session.
- Un client ne gère que ses propres sites ; un site d’un autre client est
  inaccessible (403).
- Point et secteur d’un site figés dès le premier signalement ; nom et adresse
  modifiables.
- Le technicien démarre indisponible ; pour chercher ou prendre une demande,
  il faut être disponible, avoir une position et n’avoir aucune mission active.
- Rayon de recherche 0,1 à 50 km, jusqu’à 5 résultats triés par distance.
- Une seule prise en charge concurrente aboutit (mise à jour atomique
  `statut = a_prendre ET technicien = null`) ; un technicien n’a qu’une
  mission active ; l’indisponibilité n’interrompt pas une mission déjà prise ;
  la clôture enregistre sa date et libère le technicien.
- Notes de 1 à 1000 caractères, par le client auteur ou le technicien
  affecté, avant la clôture ; journal consultable après clôture.
- Hors périmètre : inscription, changement de rôle, suppression des sites,
  abandon, transfert, réouverture.

## Jeu de données d’initialisation

`backend/src/services/seedService.js` (2 clients, 2 techniciens, 3 secteurs
actifs + 1 inactif, 6 sites géolocalisés autour de Youssoufia, 10 interventions
de statuts variés). Distances depuis Yassine (−8.53, 32.25) : site A ≈ 0 km,
B ≈ 1,1 km, C ≈ 3,6 km, D ≈ 9,3 km, E ≈ 16,5 km, F ≈ 27,3 km — pour tester
les rayons, le tri par distance, l’exclusion des trop éloignées et l’isolation
des données des clients. Exemple vérifiable : Sara a 2 interventions
Électricité (ouvertes), 1 Plomberie terminée en 30 min et 1 Climatisation
terminée en 90 min.

## Tests

`backend/tests/` (Jest + supertest, base MongoDB en mémoire) :

- `interventionService.test.js` — les 3 tests minimum du cahier des charges :
  1. une prise en charge valide prépare statut + technicien + historique ;
  2. un technicien indisponible **ou** déjà occupé ne peut pas prendre une
     nouvelle intervention (test paramétré) ;
  3. le technicien affecté ne peut pas clôturer une intervention encore
     affectée (+ transition autorisée affectée → en cours).
- `api.test.js` — intégration : connexion (401), routes protégées (401),
  proximité rayons 5 et 50 km, statistiques, parcours complet
  signalement → prise en charge → démarrage → clôture (dont 409 sur clôture
  avant démarrage), isolation des données clients (403).

## Dépendances externes et leur rôle

**Backend** — `express` (API REST), `mongoose` (schémas, validations,
index), `bcryptjs` (hachage des mots de passe), `jsonwebtoken` (sessions
JWT), `cors` (accès du frontend), `dotenv` (configuration), `nodemon`
(rechargement en développement), `mongodb-memory-server` (MongoDB en mémoire
pour le démarrage sans configuration et les tests), `jest` + `supertest`
(tests).

**Frontend** — `react` + `react-dom` (interface), `react-router-dom`
(espaces Client/Technicien), `leaflet` + `react-leaflet` (carte, marqueurs,
sélection manuelle), `vite` (outillage de développement et build).
Tuiles de carte : OpenStreetMap.

## Configuration (.env)

Voir `backend/.env.example` : `MONGODB_URI` (vide = base en mémoire),
`JWT_SECRET`, `JWT_EXPIRES_IN` (8h), `PORT` (5000).
