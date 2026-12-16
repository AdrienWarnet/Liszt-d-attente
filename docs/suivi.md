# Suivi — Adele / Suivi de travail piano

Statuts : `À faire` · `En cours` · `Bloqué` · `Abandonné` (décision PO) · `À vérifier` (fini par CC, en attente de la vérification de fin d'epic) · `Fait`. Seul le PO passe un ticket en `Fait`.
Qui : PO · CC (Claude Code) · Adele

Ordre conseillé (révisé le 07/11/2026) : epic 1, puis 2.1 → lot 1 → 2.2 → 2.5, 4.1 → 2.6, 3.1 → 3.4, 4.2 → 4.6, 5.1 → 5.2, 6.2 → 6.5 (6.1 en parallèle), 7.1 → 7.3. 4.1 passe avant 3.1 : l’onglet Semaine affiche le temps réel.

## Epic 1 — Socle PWA (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 1.1 | Initialiser le projet et l'outillage | Technique | CC | — | Fait |
| 1.2 | App installable et hors ligne | Technique | CC | 1.1 | Fait |
| 1.3 | Déploiement GitHub Pages | Technique | CC + PO | 1.2 | Fait |
| 1.4 | Base de données et utilitaires date / durée | Donnée | CC | 1.1 | Fait |
| 1.5 | Navigation et mise en page mobile | Front | CC | 1.1 | Fait |
| 1.6 | Valider l'installation sur le téléphone d'Adele | Décision | PO + Adele | 1.3 | Fait |
| 1.7 | Direction artistique verte (reprise du proto) | Front | CC | 1.5 | Fait |

## Epic 2 — Projets, sections et tâches (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 2.1 | Fonctions données projets / sections / tâches | Donnée | CC | 1.4 | Fait |
| 2.2 | Liste et création / édition de projet | Front | CC | 1.5, 2.1, lot 1 | Fait |
| 2.3 | Détail projet : sections, tâches, avancement | Front | CC | 2.2 | Fait |
| 2.4 | Supprimer un projet avec confirmation | Front | CC | 2.3 | Fait |
| 2.5 | Archiver et réactiver des tâches | Front | CC | 2.3 | Fait |
| 2.6 | Revue de semaine | Front | CC | 2.5, 4.1 | Fait |

## Epic 3 — Semaine et temps prévu (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 3.1 | Fonctions données budget, temps prévu et vue semaine | Donnée | CC | 1.4, 2.1, 4.1 | Fait |
| 3.2 | Onglet Semaine : vue globale et budget de chaque jour | Front | CC | 1.5, 3.1, lot 1 | Fait |
| 3.3 | Temps prévu par projet / semaine | Front | CC | 3.2 | Fait |
| 3.4 | Vue Jour : prévoir des tâches par jour | Front | CC | 3.2 | Fait |

## Epic 4 — Sessions (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 4.1 | Moteur de session et de chrono | Donnée | CC | 1.4, 2.1 | Fait |
| 4.2 | Démarrer une session, choisir ses tâches | Front | CC | 3.4, 4.1, lot 1 | Fait |
| 4.3 | Session en cours : chronos, pause, fin | Front | CC | 4.2 | Fait |
| 4.4 | Bandeau de chrono global | Front | CC | 4.3 | Fait |
| 4.5 | Historique et correction d'un chrono | Front | CC | 4.3 | Fait |
| 4.6 | Ajout manuel d'une durée | Front | CC | 4.1, 1.5 | Fait |

## Epic 5 — Planning macro (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 5.1 | Fonctions données du planning | Donnée | CC | 1.4, 2.1 | Fait |
| 5.2 | Écran Planning d'un projet | Front | CC | 2.3, 5.1 | Fait |

## Epic 6 — Bilan (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 6.1 | Valider le tableau de bord avec Adele | Décision | PO + Adele | — | Fait (12/12/2026 : Bilan version B choisi et utilisé par Adele, lot 27) |
| 6.2 | Calculs du bilan hebdo | Donnée | CC | 3.1, 4.1, 5.1 | Fait |
| 6.3 | Calculs du bilan projet | Donnée | CC | 4.1, 5.1 | Fait |
| 6.4 | Écran Bilan hebdo (tableau de bord) | Front | CC | 6.2, lot 1 | Fait |
| 6.5 | Écran Bilan d'un projet (tableau de bord) | Front | CC | 6.3, 2.3, lot 1 | Fait |

## Epic 7 — Sauvegarde (MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 7.1 | Export et import JSON | Donnée | CC | 1.4 (+ tables v1) | Fait |
| 7.2 | Écran Sauvegarde | Front | CC | 7.1 | Fait |
| 7.3 | Checklist fin MVP et démo Adele | Décision | PO + Adele | Epics 1–7 | Fait (12/12/2026) |

## Epics P2 (après démo MVP)
| # | Ticket | Type | Qui | Dépend de | Statut |
|---|---|---|---|---|---|
| 8.1 | Mode concentration | Front | CC | 4.3 | Abandonné |
| 8.2 | Rappel Ne pas déranger | Front | CC | 4.2, 8.1 | Abandonné |
| 9.1 | Exemples de photos et volume | Décision | PO + Adele | — | Abandonné |
| 9.2 | Fonctions données photos (schéma v2) | Donnée | CC | 9.1, 7.1 | Abandonné |
| 9.3 | Prendre et consulter les photos | Front | CC | 9.2, 2.3 | Abandonné |
| 10.1 | Valider le besoin notes de cours | Décision | PO + Adele | — | Abandonné |
| 10.2 | Fonctions données notes de cours | Donnée | CC | 10.1, 7.1 | Abandonné |
| 10.3 | Écran Notes de cours | Front | CC | 10.2, 2.3 | Abandonné |

## Lots après MVP
| Lot | Branche | Contenu | Qui | Statut | Non commité |
|---|---|---|---|---|---|
| Lot 1 | `lot-1-tokens-et-en-tete-du-proto` | Reprise de 1.5 / 1.7 d'après le proto : tokens renommés et complétés comme le proto (`screen`, `felt`, `felt-soft`, `key`, `scrim`, `c0`–`c5`, `over`, `over-soft`, `danger`, clair et sombre — valeurs dans CLAUDE.md) ; en-tête d'écran avec sous-titre et bouton retour sur les sous-écrans ; feuille modale en bas d'écran et message bref (toast) réutilisables. Préalable aux tickets Front des epics 2 à 7. | CC | Fait | — |
| Lot 2 | `lot-2-choix-du-theme` | Demande du PO (07/11/2026) : choix du thème dans l'onglet Plus — Automatique (suit le téléphone, par défaut), Clair, Sombre ; choix mémorisé sur le téléphone et appliqué dès l'ouverture. | CC | Fait | — |
| Lot 3 | `lot-3-supprimer-section-ou-tache-sans-temps` | Demande du PO (07/11/2026) : supprimer une tâche ou une section créée par erreur, seulement si aucun temps n'y est enregistré (sinon : message, archiver à la place). Tâche : ✕ en modifiant son libellé. Section : « Supprimer » dans sa carte + confirmation. Ses tâches, jours prévus et placements partent avec elle. | CC | Fait | — |
| Lot 4 | `lot-4-nom-de-l-app-liszt-d-attente` | Demande du PO (07/11/2026) : l'app s'appelle « Liszt d’attente » (nom du repo) au lieu de « Piano » : titre de l'onglet, nom installé sur l'écran d'accueil, manifest. Identifiants internes inchangés (base `piano`, clé du thème). | CC | Fait | — |
| Lot 5 | `lot-5-ecran-d-edition-du-projet` | Demande du PO (07/11/2026, tâches qui « disparaissent » à la saisie) : écran d'édition du projet (création et « Modifier ») avec nom, dates, sections et plusieurs tâches par section ; ajouter, renommer, retirer, archiver ; rien n'est enregistré avant « Enregistrer » (tout d'un bloc), « Annuler » abandonne. Le détail du projet ne sert plus à la saisie (avancement, réactivation, puces). Revue de semaine : bouton « Ajouter » à côté du champ de tâche. | CC | Fait | — |
| Lot 6 | `lot-6-session-ajout-seul-et-prevu-par-tache` | Retours d'Adele (08/11/2026) : la feuille « Ajouter des tâches » ne fait plus qu'ajouter (tâches déjà dans la session cochées et grisées) ; ✕ pour retirer une tâche de la session tant qu'elle est à 0:00:00 ; sous chaque tâche de la session, temps prévu du jour et reste (« prévu 1:00 · reste 0:15 »). | CC | Fait | — |
| Lot 7 | `lot-7-vue-jour-fait-et-imprevues` | Retours d'Adele : vue Jour — temps fait sur chaque tâche prévue ; bloc « Imprévues » (tâches travaillées ce jour sans être prévues, statut recalculé) avec raccourci « Ajouter au prévu » (sans durée). | CC | Fait | — |
| Lot 8 | `lot-8-total-prevu-fait-budget` | Retours d'Adele : vue Jour, carte « Budget · Réel » avec l'écart du réel (la ligne Prévu dans la carte a été retirée par le PO) ; le prévu face au budget reste en bas, rouge si au-dessus. Lot séparé, annulable seul. | CC | Fait | — |
| Lot 9 | `lot-9-reste-sur-le-budget` | Retours d'Adele : « Reste 0:40 » (budget − réel) sur le jour (vue Jour, lignes de l'onglet Semaine) et la semaine (Avancement) ; au-delà : constat « au-dessus du budget ». Lot séparé, annulable seul. | CC | Fait | — |
| — | — | Idée d'Adele, plus tard : vue calendrier de la semaine sur l'onglet Semaine. | — | À planifier | — |
| Lot 10 | `lot-10-saisie-duree-heures-minutes` | Retours d'Adele (27/11/2026) : le pavé numérique d'Android n'a pas « : ». Saisie « micro-ondes » dans une seule case (choix PO) : les chiffres entrent par la droite, 1 → 0:01, 13 → 0:13, 130 → 1:30 ; « 90 » = 1:30 ; au toucher, la première frappe remplace la valeur. Partout : budget du jour, prévu par projet et par tâche, ajout manuel, correction dans l'historique. Case vide = non saisi (« — »). Lot séparé, annulable seul. | CC | Fait | — |
| Lot 11 | `lot-11-depasser-le-budget-positif` | Retours d'Adele : dépasser le budget est une bonne chose. Réel au-dessus : « +1:20 sur le budget » en vert (jour, semaine, Bilan) ; en dessous : « Reste » inchangé, jamais en rouge ; Bilan : budget et réalisé seulement. Le prévu au-dessus du budget reste rouge « ▲ » (R12). | CC | Fait | — |
| Lot 12 | `lot-12-sessions-du-jour` | Retours d'Adele : vue Jour, bloc « Sessions du jour » en bas : chaque session dans l'ordre de la journée (« 18:30 – 19:45 », ou « en cours »), son total, et ses tâches avec leur temps (tâches à 0 non listées). Lecture seule : la correction reste dans Historique. | CC | Fait | — |
| Lot 13 | `lot-13-accueil-fait-aujourdhui` | Retours du PO (27/11/2026, maquette revue par une critique design) : accueil Session. Dans le bouton « Démarrer une session » : « Fait aujourd'hui 1:00 / 1:30 » et une barre (dépassement en vert clair) ; sans budget, le réel seul. Chaque tâche prévue : « fait / prévu », barre, ✓ vert et temps fait quand elle est terminée ; sans durée prévue : le temps fait seul. Rien de prévu : lien « Prévoir ma journée ». Phrase « Chronomètre tes tâches une par une » retirée. | CC | Fait | — |
| Lot 14 | `lot-14-archiver-projet-et-section` | Retours d'Adele : archiver un projet (« Archiver » dans son détail ; partie « Archive » en bas de l'onglet Projets ; « Réactiver le projet ») et archiver une section (« Archiver » dans l'écran d'édition, à côté de « Retirer » ; « Sections archivées » en bas du détail, réactivables). Archivé = hors des listes de tâches (session, prévoir, ajout manuel, revue) et du planning ; le temps passé reste compté ; un projet archivé reste dans la Semaine s'il a du prévu ou du réel. Champ `archivedAt` ajouté sans changer la version du schéma. | CC | Fait | — |
| Lot 15 | `lot-15-mot-du-jour` | Demande du PO (27/11/2026) : « Mot du jour », une bulle en haut de l'accueil, un message différent à chaque ouverture de l'app (lancement ou retour au premier plan). Priorités : réouverture < 10 min → « Je t'ai déjà manqué ? »… ; mot d'Adrien daté ; nuit (23h–8h) ; mot d'Adrien ≈ 1 ouverture sur 5 (♥ monochrome) ; sinon une situation au hasard (veille au-delà du budget, pile, tout coché, pause, jours sans piano en douceur, série, théière / tisane, jour de la semaine, projets, compositeurs, pianistes, Jenifer). Pas deux fois le même de suite ; ✕ jusqu'à la prochaine ouverture ; rien pendant une session. Textes dans les libellés. | CC | Fait | — |
| Lot 16 | `lot-16-piano-ou-table` | Retours d'Adele : type « piano » ou « table » par section (boutons `Piano | Table` dans « Modifier », piano par défaut ; étiquette « sur table » dans le détail). Le temps table compte dans le réel et le budget. Part affichée seulement s'il y a du temps table : « piano 1:00 · table 0:20 » sous l'Avancement de la semaine, dans le Bilan (semaine et « dont table » par projet) ; pas sur la vue Jour (choix PO). | CC | Fait | — |
| Lot 17 | `lot-17-corriger-chrono-en-session` | Idée du PO : corriger un chrono pendant la session en cours (oubli de le lancer ou de l'arrêter). Toucher le temps d'une tâche ouvre « Corriger » (saisie micro-ondes) ; le temps reste calculé depuis les horodatages (les segments de la tâche sont remplacés par un segment de la durée saisie) ; si le chrono tournait, il continue à partir de cette durée. La correction après coup reste dans Historique. | CC | Fait | — |
| Lot 18 | `lot-18-ordre-taches-et-sections` | Retours d'Adele : dans « Modifier » le projet, bouton « Réorganiser » : ↑ ↓ pour l'ordre des sections et des tâches, liste pour déplacer une tâche dans une autre section du projet ; « Terminé » revient à la saisie ; rien n'est écrit avant « Enregistrer ». L'ordre est repris partout (détail, listes de tâches, jour, bilan). | CC | Fait | — |
| Lot 19 | `lot-19-video-nouveautes` | Demande du PO : vidéo des nouveautés (40 s, démo de l'app avec les gestes) proposée à la première ouverture après la mise à jour : « Voir la vidéo » ou « Plus tard » (message : « Tu la retrouveras dans Plus › Nouveautés »). Ligne « Nouveautés » dans Plus. Vidéo dans l'app (fonctionne hors ligne). Choix retenu dans le navigateur (`piano.whatsNew`) ; à changer pour une prochaine vidéo. | CC | Fait | — |
| Lot 20 | `lot-20-retours-d-adele` | Demande du PO (03/12/2026) : Plus › « Faire un retour ». Adele écrit un retour (texte, type et écran facultatifs) ; il part directement au Google Form du PO (réponses dans un Google Sheet privé, hors du dépôt public). Sans réseau, il reste « En attente d'envoi » et part tout seul au retour du réseau ou à la prochaine ouverture. « Mes retours » liste ceux déjà envoyés, pour ne pas renvoyer deux fois la même chose. Retours inclus dans la sauvegarde. | CC | Fait | — |
| Lot 21 | `lot-21-revue-ui-ux-mobile` | Revue UI/UX mobile de toute l'app (critique frontend-design + web-design-guidelines). Abandonné par le PO le 08/12/2026 : branche non mergée, le process sera refait plus tard. | CC | Abandonné | — |
| Lot 22 | `lot-22-retours-adele-saisie-et-listes` | Retours d'Adele (08/12/2026) : bug de saisie dans « Modifier » (le curseur revenait sur la nouvelle tâche à chaque frappe) ; feuille « Ajouter des tâches » : « Tout cocher / Tout décocher » sur le prévu du jour, autres tâches repliées par projet (nombre de tâches et de cochées) ; même repli dans « Prévoir » (ouvert si une tâche est déjà cochée) ; vue Jour : sessions du jour repliées (heures, nombre de tâches, total) ; Bilan semaine : tuile « Prévu projets » retirée. | CC | Fait | — |
| Lot 23 | `lot-23-glisser-deposer-taches-sections` | Retour d'Adele (lot 18) : dans « Modifier › Réorganiser », on fait glisser la poignée ⠿ (à droite de chaque section et tâche) au lieu des ↑ ↓ et de la liste de sections : ordre des sections, des tâches, et passage d'une tâche dans une autre section (zone « Glisse une tâche ici » si la section est vide). Au clavier : Espace, flèches, Espace. Librairie dnd-kit ajoutée (accord PO). Rien n'est écrit avant « Enregistrer ». | CC | Fait | Lot 18 |
| Lot 24 | `lot-24-synthese-prevu-et-sessions-accueil` | Retours d'Adele (10/12/2026) : onglet Semaine, « Temps prévu par projet » devient une synthèse sans saisie — barre découpée par projet + « Libre » (reste du budget), prévu d'un projet = somme des temps prévus de ses tâches jour par jour ; rouge ▲ si le total dépasse le budget de la semaine (R12). Même calcul pour le « / x prévu » du Bilan et le prévu par semaine du Bilan projet. Le prévu par projet saisi à la main n'est plus utilisé (données gardées). Écran Session, hors session en cours : sessions du jour repliées. | CC | Fait | Lot 23 |
| Lot 26 | `lot-26-categories-et-couleurs` | Retours d'Adele (10/12/2026), maquettes validées par le PO : catégories de sections gérées dans Plus › Catégories (ajouter, renommer, archiver, réactiver ; Piano et Table au départ, sections « table » → Table) ; « Modifier le projet » revu (feuilles section et tâche, poignée ⠿ toujours visible, temps par tâche), Piano par défaut ; Avancement et Bilan : temps par catégorie ; étiquette de catégorie sur la fiche projet (sauf la 1re). Couleurs : 12, attribution automatique de la moins utilisée par les projets en cours, choix à la main dans « Modifier le projet » ; doublons corrigés à la mise à jour. Base en version 3 ; une ancienne sauvegarde se restaure (mise à jour à l'import). Filtre par catégorie : lot 27 (Bilan par période). | CC | Fait (11/12/2026, validé par le PO) | Lot 25 |
| Lot 25 | `lot-25-retrait-planning-sections` | Réponse d'Adele (10/12/2026) : elle s'organise jour par jour et planifie le long terme sur papier. Planning des sections retiré : bouton « Planning » du projet, écran Planning, « Planning de la semaine » du Bilan, ligne « Planning » (prévu initial / revu) du Bilan projet. Données gardées dans la sauvegarde. | CC | Fait | Lot 24 |
| Lot 27 | `lot-27-bilan-par-periode` | Retours d'Adele (10/12/2026) : Bilan sur une période au choix — Semaine, Mois (par semaine ou par jour), Trimestre, Année, Dates libres ; ‹ › pour changer de période. Filtre par catégorie (mémorisé ; le budget n'est jamais filtré). « Par projet » version B (choisie par Adele le 11/12) : une ligne par projet, la toucher ouvre son bilan sur la même période (travaillé face au prévu, ligne par semaine / jour / mois, sections avec avancement et tâches). Depuis la fiche projet : « Tout » (toute la vie du projet) par défaut, et le choix de la période. | CC | Fait (11/12/2026, version B choisie par Adele, validé par le PO) | Lot 26 |
| Lot 28 | `lot-28-objectifs` | Idée d'Adele (10/12/2026), prototype validé par le PO (mail 6) : objectifs de temps par semaine pour toute la musique et par projet ; objectif d'un projet réglé à sa création et dans sa fiche (Plus › Objectifs retiré, décision PO du 11/12/2026), objectif général et « cette semaine seulement » depuis l'onglet Semaine ; états sous l'Avancement et sous chaque projet (✓ atteint sur le réel, ton prévu y arrive, il manque x au prévu, rien de prévu), jamais rouges ; Bilan : panneau Objectifs sous « Par projet », replié (retour d'Adele du 11/12 : trop de place), une ligne par objectif, une case par semaine. Base en version 4, objectifs inclus dans la sauvegarde. Prototype accepté par Adele (« je veux bien essayer comme ça »), validé par le PO le 12/12/2026. | CC | Fait | Lot 27 |
| Lot 30 | `lot-30-objectifs-par-categorie` | Retour d'Adele (11/12/2026) : objectifs par catégorie (pour isoler le piano). Réglés dans Plus › Catégories (« Objectif par semaine (facultatif) » dans la feuille de la catégorie, à partir de cette semaine) ; état dans Semaine › Avancement sous « Objectif de la semaine » (« Objectif Piano · 6:00 · réel 3:20 · ton prévu y arrive »), « cette semaine seulement » en touchant la ligne ; prévu d'une catégorie = temps prévu des tâches de ses sections ; Bilan : catégories juste après toute la musique. Catégorie archivée : ligne masquée, objectif gardé. Pas de changement de base. Retour d'Adele (mail 7) : chaque objectif sur une ligne « 3:20 / 6:00 » + petite icône grise (calendrier = ton prévu y arrive, triangle = il manque du prévu / rien de prévu, ✓ vert = atteint), explication en haut de la feuille de l'objectif ; même format sous chaque projet et dans la fiche projet. Validé par le PO le 12/12/2026. | CC | Fait | Lot 28 |
| Lot 31 | `lot-31-retours-adele-session-et-bilan` | Retours d'Adele via l'app (12/12/2026). Session : sous une tâche prévue, le reste compte tout le temps fait sur la tâche dans la journée (autres sessions, ajouts manuels) : « prévu 1:00 · 0:30 fait avant · reste 0:30 » ; le chrono reste celui de la session. Bilan : barres au choix aussi sur le trimestre (par semaine / par mois) et les dates libres (par jour jusqu'à 2 mois, par semaine dès 8 jours, par mois dès 45 jours) ; mois écrits « oct. » quand il y en a 6 ou moins. Objectifs des projets regroupés en haut de Semaine : maquette montrée, refusée par le PO (surcharge la page). Validé par le PO le 12/12/2026. | CC | Fait | Lot 30 |
| Lot 32 | `lot-32-etat-des-retours` | Retours d'Adele : état visible dans son historique (Plus › Faire un retour). Sous chaque retour traité : « ✓ Pris en compte · note » en vert, « Prévu · note » ou « Pas retenu · note » (toujours avec une explication) ; jamais de rouge ; sans état, rien de plus que « Envoyé le … ». L'état voyage avec les mises à jour de l'app (liste dans le code : identifiant du retour + note courte, jamais le texte du retour, dépôt public). 4 retours pris en compte au départ. Pas de changement de base. Validé par le PO le 12/12/2026. | CC | Fait | Lot 31 |
| Lot 33 | `lot-33-liste-des-retours-par-etat` | Historique des retours (Plus › Faire un retour) : récap en 3 tuiles (En attente · Pris en compte · Pas retenu), puis une section dépliable par état (« En attente de réponse » ouverte au départ, les autres fermées ; section vide masquée). Un retour pas encore envoyé est dans « En attente de réponse ». État « Prévu » retiré. Validé par le PO le 12/12/2026. | CC | Fait | Lot 32 |
| Lot 34 | `lot-34-liszt-de-l-annee-calcul` | « Liszt de l'année » (récap annuel), calcul seulement, aucun écran : pour une année et un « aujourd'hui », depuis la base du téléphone. Temps total + comparaison (2e concerto de Rachmaninov 33 min si au moins 80 fois, sinon Prélude en do majeur de Bach 2 min) ; jours joués sur les jours depuis le 1er jour joué, plus longue série ; top 5 projets + % ; projet n°1 (temps, %, sessions) ; part par catégorie (si au moins 2 catégories ont du temps) ; moment préféré (part du temps des chronos) et jour préféré ; records (plus longue session, meilleur jour) ; objectifs atteints ; budget (au-dessus du total des budgets, sinon dépassé au moins 1 jour sur 2, sinon rien) ; personnalité (titre + 2 traits max) ; retours envoyés / pris en compte. Pas de tâches. Stat vide = rien. Validé par le PO le 15/12/2026. | CC | Fait | Lot 33 |
| Lot 35 | `lot-35-liszt-de-l-annee-ecrans` | « Liszt de l'année » : story plein écran (toucher à droite pour avancer, à gauche pour revenir, ✕), animée (portée qui défile, figure musicale par écran, chiffres qui comptent, clavier des jours, barres), palette chaude d'atelier de piano (feutre, noyer, ardoise, mousse, laiton, prune ; texte ivoire ; léger grain), du plus gros au plus précis : intro, temps total + comparaison, jours (2026 : « Bourreau de travail »), top 5 projets, projet n°1, catégories, moment et jour préférés, records, objectifs (masqué en 2026), budget, personnalité, retours, fiche récap. Écran vide masqué. Fiche récap aux couleurs de l'app, claire ou sombre (thème de l'app au départ, bouton pour changer), « Enregistrer l'image » (PNG dans les téléchargements, pas de partage). Accès : 2026 à partir du samedi 19/12, ensuite du 1er décembre au 31 janvier : ligne « Liszt de l'année 2026 » en haut de Plus et bulle « Ton année au piano est prête ♪ » sur Session chaque jour tant que la fiche n'est pas atteinte (✕ = fermée pour la journée) ; après le 31 janvier, seule la ligne « Fiche de l'année 2026 » reste dans Plus. Validé par le PO le 15/12/2026. | CC | Fait | Lot 34 |
| Lot 36 | `lot-36-bilan-mois-semaines-entieres` | Retour d'Adele (16/12/2026) : dans le Bilan, mois « par semaine », les semaines à cheval sur deux mois étaient coupées (incohérent avec les objectifs par semaine). Désormais semaines entières (lundi → dimanche), chacune rangée dans le mois qui contient son jeudi : décembre 2026 = du 30 nov. au 3 janv., novembre = du 2 au 29 nov. ; chiffres clés, barres, projets et objectifs sur ces semaines ; ligne « Semaines entières : du 30 nov. au 3 janv. » sous le titre ; même règle pour le trimestre par semaine et dans le Bilan d'un projet ; « par jour » reste le mois calendaire. Retour marqué « Pris en compte ». Validé par le PO le 16/12/2026. | CC | Fait | Lot 35 |
| Lot 37 | `lot-37-liszt-ouverture-16-12` | « Liszt de l'année » 2026 ouvert plus tôt : à partir du mercredi 16/12/2026 à 23h30 (heure du téléphone) au lieu du samedi 19/12 ; bulle, ligne dans Plus et story à la minute près. Les années suivantes ne changent pas (1er décembre). | CC | Fait | Lot 36 |
| — | — | Retours d'Adele : planning des sections peu clair ni pratique — le revoir ou l'abandonner. Tranché avec Adele le 10/12/2026 : abandonné, retiré au lot 25 (elle planifie le long terme sur papier). Suite possible : objectifs par semaine (prototype en cours). | — | Fait | Lot 25 |

## Checklist 7.3 (fin du MVP)
| Point | Statut |
|---|---|
| App installable et hors ligne sur le téléphone d'Adele | Fait (1.6) |
| Démo et usage réel par Adele | Fait (retours des 08/11 et 27/11, lots 6 à 19) |
| H3, H4, libellés provisoires | Fait (03/12/2026) |
| Première sauvegarde faite par Adele | Fait |
| Fichier de sauvegarde rangé hors du téléphone | Fait (11/12/2026, par mail) |
| Restauration testée (import sur un autre appareil, pas celui d'Adele) | Fait (11/12/2026, par Adele sur son téléphone : 8 projets, 95 tâches, 45 sessions, données conformes) |
| Aucun secret ni donnée personnelle dans le repo ; `docs/` à jour | Fait (vérifié le 03/12/2026) |
| README testé par une autre personne | Abandonné (PO, 03/12/2026 : seul développeur) |
| Bilan validé avec Adele (6.1 : H1, H2) | Fait (12/12/2026) |
| Planning des sections : revoir ou abandonner | Abandonné (lot 25) |

## Hypothèses à vérifier
| # | Hypothèse | Quand | Résultat |
|---|---|---|---|
| H1 | Format du bilan = tableau de bord du proto (mis à jour le 07/11/2026) | 6.1 | [x] Remplacé par le Bilan par période, version B (lot 27), choisi par Adele |
| H2 | Projet supprimé affiché « (supprimé) » dans le bilan | 6.1 | [x] Affiché ainsi, validé par le PO le 12/12/2026 |
| H3 | Adele lance le chrono à chaque session | 7.3 | Confirmée (03/12/2026) |
| H4 | Une seule session en cours à la fois | 7.3 | Confirmée (03/12/2026) |
| H5 | Volume photos compatible avec le quota | 9.1 | Sans objet (epic 9 abandonnée) |
| H6 | Note de cours = date + texte + projet facultatif | 10.1 | Sans objet (epic 10 abandonnée) |
| — | Libellés provisoires du glossaire | 7.3 | Validés (03/12/2026) |

## Décisions
| Date | Quoi | Pourquoi | Impact |
|---|---|---|---|
| 06/11/2026 | PWA Vite + React + TS, Dexie, GitHub Pages | Mobile, hors ligne, sans serveur | Socle |
| 06/11/2026 | Synchro et lecture auto des photos hors MVP (P3) | Nécessitent un serveur | Pas de back |
| 06/11/2026 | Export / import JSON au MVP | Parade à la perte des données navigateur | Epic 7 |
| 07/11/2026 | Budget = temps libre par jour ; Temps prévu tâche / jour et projet / semaine, facultatifs | Vocabulaire de l'Excel | Epics 3, 6 |
| 07/11/2026 | Section = groupe de tâches + unité du planning | Excel | Epics 2, 5 |
| 07/11/2026 | Prévu initial figé + prévu revu | Excel PLANNING | Epic 5 |
| 07/11/2026 | Dépassement = constat, pas d'alerte | Cadrage | Epics 3, 6 |
| 07/11/2026 | Session rattachée au jour de démarrage ; chrono corrigeable | Cadrage | Epic 4 |
| 07/11/2026 | Suppression de projet logique, temps conservé | Cadrage | Epics 2, 6 |
| 07/11/2026 | Durées en secondes ; Vitest ; ESLint + Prettier ; Conventional Commits ; HashRouter | Choix PO | Tous |
| 07/11/2026 | Libellés provisoires centralisés dans `src/labels.ts` | À valider avec Adele | Tous les écrans |
| 07/11/2026 | Format du bilan proposé, à valider (H1) | Point flou du cadrage | Epic 6 |
| 07/11/2026 | Pas de suppression de section / tâche au MVP (archivage seulement) | Non demandé au cadrage | Epic 2, à revoir en démo |
| 07/11/2026 | TypeScript 6.0 (pas 7.0) ; ESLint au lieu d'oxlint du template Vite | typescript-eslint ne supporte pas TS 7 ; stack figée = ESLint | Outillage |
| 07/11/2026 | Workflow Git : branche par epic puis par ticket, squash ticket → epic, `--no-ff` epic → `main`, pas de PR | Choix PO | Tous |
| 07/11/2026 | Icône clavier blanc sur indigo #3730a3 (= couleur de thème) ; mise à jour PWA au prochain lancement, sans rechargement forcé | Pas de logo existant ; ne pas couper un chrono | Epic 1, epic 4 |
| 07/11/2026 | Durées affichées arrondies à la minute la plus proche (chrono compris) ; saisie d'un nombre seul = minutes | Choix PO | Epics 3, 4, 6 |
| 07/11/2026 | Compte rendu de fin de ticket au format défini dans CLAUDE.md | Choix PO | Tous |
| 07/11/2026 | Déploiement GitHub Pages « Deploy from a branch » (`gh-pages`) via `npm run deploy`, sans GitHub Actions | Actions n'avait pas marché sur un précédent projet du PO | Ticket 1.3 ; déploiement manuel après merge d'une epic sur `main` |
| 07/11/2026 | Direction artistique du proto : vert feutre #2E5E4E, titres Instrument Serif, texte Manrope (polices embarquées) ; remplace l'indigo ; mode sombre automatique (réglage du téléphone) | Choix PO | Tous les écrans, icône |
| 07/11/2026 | Proto `docs/design/proto-piano.html` = référence visuelle et UX de toute l'app (section Design de CLAUDE.md) | Proto validé par le PO | Tous les tickets Front |
| 07/11/2026 | Bilan = tableau de bord (chiffres clés, barres, graphiques SVG, détail dépliable) ; remplace le récap texte (R25, H1) | Proto validé | Epic 6 |
| 07/11/2026 | Onglet Semaine = vue globale (avancement, budget de chaque jour, temps prévu par projet) + vue Jour `/semaine/jour/:day` | Proto validé | Epic 3 ; 4.1 avant 3.1 |
| 07/11/2026 | Tâches listées groupées par projet, section en petit au-dessus (R26) | Proto validé | Epics 3, 4 |
| 07/11/2026 | Rouge `over` réservé au prévu > budget (jour ou semaine), avec « ▲ » ; réel au-dessus = constat neutre (R12) | Proto validé | Epics 3, 6 |
| 07/11/2026 | Couleur de projet `c0` à `c5` (3 du proto + 3 ajoutées) par ordre de création, modulo 6, jamais selon le rang affiché ; projets listés par date de création | Proto validé + choix PO | 2.1 et écrans |
| 07/11/2026 | Ajouts au proto gardés : modifier un projet, modifier le libellé d'une tâche. Abandonnés : réordonner les sections, déplacer une tâche, « Annuler » après archivage, recherche de tâches, modifier un ajout manuel, lien « Aujourd'hui » | Choix PO (suivre le proto) | Epics 2, 3, 4 |
| 07/11/2026 | Bouton « Supprimer » en rouge brique `danger` (action destructive, distinct du rouge `over`) | Choix PO | 2.3, 2.4 |
| 07/11/2026 | Ajout manuel : jour choisi parmi les 14 derniers jours | Choix PO | 4.6 |
| 07/11/2026 | Téléphone cible : Android, écran de 360 à 412 px de large (Adele : Redmi Note 9 ou Honor, modèle exact inconnu ; PO : Nothing Phone 3). Installation validée sur le téléphone d'Adele (1.6) | Info PO | Tous les écrans |
| 07/11/2026 | Epic par epic : CC enchaîne tous les tickets d'une epic sans validation par ticket (statut `À vérifier`), le PO vérifie en fin d'epic avant le merge dans `main` | Choix PO | Workflow, à partir de l'epic 2 |
| 07/11/2026 | Thème au choix dans Plus (Automatique / Clair / Sombre), mémorisé dans le navigateur (`localStorage`), pas dans la base | Demande PO ; préférence d'affichage, appliquée avant le premier affichage | Lot 2 |
| 07/11/2026 | Planning : la plage de semaines inclut toujours la semaine courante et les 7 suivantes, en plus des placements et dates du projet | Sinon une section ne peut pas être placée quand seule une date de début existe (règle 5.1 incomplète) | 5.1, 5.2 |
| 07/11/2026 | Suppression d'une section ou d'une tâche autorisée seulement sans temps enregistré (remplace « pas de suppression au MVP ») | Demande PO ; le temps passé n'est jamais effacé | Lot 3, epic 2 |
| 07/11/2026 | Nom de l'app : « Liszt d’attente » (remplace « Piano ») ; noms internes (base `piano`) inchangés pour ne pas perdre les données | Demande PO | Lot 4, manifest |
| 07/11/2026 | Sauvegarde : la date de dernière sauvegarde n'est mise à jour qu'une fois le fichier partagé ou téléchargé ; après une restauration, elle prend la date du fichier | Ne pas afficher « sauvegardé » si le partage est annulé | 7.1, 7.2 |
| 07/11/2026 | Saisie des sections et tâches dans un écran d'édition avec bouton « Enregistrer » ; archivage d'une tâche déplacé dans cet écran ; plus de saisie directe dans le détail du projet | Demande PO : tâches perdues (Entrée seule pour valider, ✕ et « Archiver » à un toucher) | Lot 5, remplace la saisie de 2.2, 2.3, 2.5 |
| 08/11/2026 | Epic 8 (mode concentration, rappel Ne pas déranger) abandonnée | Pas un besoin (PO) | 8.1, 8.2 |
| 27/11/2026 | Durées saisies « micro-ondes » au pavé numérique : chiffres par la droite (130 = 1:30, 4 chiffres max) ; « 90 » = 1:30 ; 200 = 2:00 et non 200 minutes (accepté par le PO) ; case vide = `null` | Pas de « : » sur le pavé numérique d'Android ; deux cases « h » / « min » jugées peu lisibles par le PO | Lot 10 |
| 27/11/2026 | Pour le temps réel, dépasser le budget est positif : « +1:20 sur le budget » en vert ; en dessous, jamais de rouge. Le prévu au-dessus du budget reste rouge (R12) | Adele veut travailler le plus possible (PO) | Lot 11 |
| 27/11/2026 | Lots 10 à 17 livrés ensemble : une branche `release-lots-10-17` partie de `main` ; chaque lot sur sa branche partie de la release, testé en local par le PO puis mergé (`--no-ff`, annulable seul) dans la release ; à la fin, release mergée dans `main` et déployée après validation du PO | Choix PO : une seule nouvelle version | Lots 10 à 17 |
| 27/11/2026 | Archivage d'un projet ou d'une section : champ `archivedAt` non indexé ajouté aux tables `projects` et `sections`, sans changer la version Dexie (absent = non archivé) ; les anciennes sauvegardes restent importables | Pas de migration nécessaire, données d'Adele intactes | Lot 14 |
| 27/11/2026 | « Mot du jour » : heure de la dernière ouverture et derniers messages gardés dans le navigateur (`localStorage`, clé `piano.dayWord`), pas dans la base ni les sauvegardes ; délai « déjà » 10 min et part des mots d'Adrien 1/5 réglables en tête du module | Préférence d'affichage sans valeur métier, comme le thème | Lot 15 |
| 27/11/2026 | Type de section `kind?: 'piano' | 'table'` ajouté sans changer la version Dexie (absent = piano) ; le temps table compte dans le réel et le budget | Choix PO ; pas de migration | Lot 16 |
| 27/11/2026 | Ordre des tâches : champ `order?` non indexé sur `tasks` (sans changer la version Dexie) ; tâches sans rang (anciennes ou créées hors de l'éditeur) placées après, par date de création | Pas de migration | Lot 18 |
| 03/12/2026 | Epics 9 (photos de cahier) et 10 (notes de cours) abandonnées | Pas un besoin (PO) | 9.1 à 10.3, H5, H6 |
| 03/12/2026 | Une seule session en cours à la fois, conservé ; libellés du glossaire validés ; README testé par un tiers abandonné | Retours d'Adele relayés par le PO | 7.3, H3, H4 |
| 03/12/2026 | Retours d'Adele envoyés directement à un Google Form du PO (envoi « no-cors », non officiel chez Google : l'app ne peut pas confirmer la réception) ; repli possible : lien pré-rempli. Identifiant de chaque retour envoyé pour repérer les doublons | Choix PO : centraliser hors du dépôt public, sans compte pour Adele ; seule exception à « aucune API externe » | Lot 20 |
| 03/12/2026 | Table `feedbacks` : Dexie passe en version 2 (ajout seul, données existantes intactes) ; incluse dans la sauvegarde ; une sauvegarde v1 (sans retours) reste importable ; date du build envoyée comme version (le numéro du package est 0.0.0) | Historique et sauvegarde des retours (PO) | Lot 20, 7.1 |
| 08/12/2026 | Listes de tâches à cocher repliées par projet aussi dans « Prévoir » (vue Jour), ouvert si une tâche y est déjà cochée ; changements graphiques et suppressions montrés en captures avant / après avant tout push | Validé par le PO | Lot 22 |
| 10/12/2026 | Prévu d'un projet (semaine, Bilan, Bilan projet, alerte R12 de la semaine) = somme des temps prévus de ses tâches jour par jour ; la saisie du prévu par projet disparaît, la table `projectWeekPlans` reste (sauvegarde) mais n'est plus lue | Idée d'Adele, validée par le PO | Lot 24 |
| 11/12/2026 | Catégories de sections (table `categories`, `section.categoryId`) à la place de piano / table ; Piano et Table créées à la mise à jour de la base (version 3) ou à la restauration d'une sauvegarde plus ancienne ; nouvelle section = 1re catégorie active ; la dernière catégorie active ne s'archive pas ; pas de suppression de catégorie (archivage seulement) ; part par catégorie affichée seulement si au moins 2 catégories ont du temps ; étiquette sur la fiche projet sauf pour la 1re catégorie | Retours d'Adele, décisions PO | Lot 26 |
| 11/12/2026 | Couleur de projet enregistrée (`project.color`, 12 couleurs `c0`–`c11`) : la moins utilisée par les projets en cours (ni supprimés ni archivés), à égalité la première ; modifiable à la main ; à la mise à jour, couleurs d'avant gardées sauf doublons entre projets en cours. Remplace « ordre de création modulo 6, jamais recalculée ». Pas de rouge ni de vert foncé dans la palette (réservés) | Retour d'Adele, décision PO | Lot 26 |
| 11/12/2026 | Écran « Modifier le projet » revu : une section ou une tâche se modifie dans une feuille (nom, catégorie ou section, archiver, retirer) ; poignée ⠿ toujours visible (fin du mode « Réorganiser ») ; « Ajouter une tâche » en bas de chaque section, Entrée enchaîne ; temps déjà enregistré affiché à droite de chaque tâche ; « Retirer » grisé s'il y a du temps ; nouveau projet sans section vide au départ | Prototype validé par le PO | Lot 26 |
| 11/12/2026 | Bilan par période : la période est dans l'adresse de l'écran (retour arrière et partage d'état) ; « Mois » propose Par semaine / Par jour, l'Année est par mois, les dates libres choisissent seules (≤ 31 jours par jour, ≤ 190 par semaine, sinon par mois) ; Dates libres = 30 derniers jours au départ | Choix technique au plus simple | Lot 27 |
| 11/12/2026 | Filtre par catégorie du Bilan mémorisé sur le téléphone (pas dans la sauvegarde) ; au moins une catégorie reste affichée ; s'applique au réel et au prévu, jamais au budget | Décision PO | Lot 27 |
| 11/12/2026 | « Par projet » codé en version B en attendant la réponse d'Adele (mail du 11/12) ; si elle choisit A, retour arrière sur la branche du lot. La semaine utilise aussi la version B ; le bilan d'un projet ouvert depuis le Bilan garde la période et son ‹ ›, le retour ramène au Bilan sur la même période | Décision PO | Lot 27 |
| 11/12/2026 | Retours d'Adele sur le prototype : version B retenue ; la période se choisit en touchant son titre (« ‹ Semaine du 7 déc. ▾ › », une seule ligne) qui ouvre une feuille période + catégories ; en trimestre et dates libres par semaine, l'axe montre le mois sous sa première semaine (celle dont le jeudi tombe dans le mois) | Retour d'Adele, décision PO | Lot 27 |
| 11/12/2026 | Objectifs : un projet sans prévu n'apparaissait pas dans Semaine, il fallait passer par Plus › Objectifs. L'objectif d'un projet se règle désormais à sa création (« Objectif par semaine (facultatif) ») et dans sa fiche (ligne « Objectif de la semaine ») ; Plus › Objectifs est retiré ; l'objectif général reste dans Semaine › Avancement. Adele a beaucoup de projets : une liste de tous les projets dans Semaine ne marche pas | Décision PO, à annoncer à Adele | Lot 28 |
| 12/12/2026 | Retours d'Adele : 3 états seulement (en attente, pris en compte, pas retenu), « Prévu » retiré ; historique groupé par état, « En attente de réponse » ouvert au départ, retour pas encore envoyé rangé en attente | Décision PO | Lot 33 |
| 12/12/2026 | État des retours d'Adele donné dans le code (identifiant → état + note courte), livré avec les mises à jour ; jamais le texte du retour dans le dépôt public ; liste mise à jour à chaque lot qui traite un retour, avant la mise en ligne | Décision PO (pas de serveur) | Lot 32 |
| 12/12/2026 | Semaine : les objectifs des projets restent sous « Temps prévu par projet » ; les regrouper en haut dans Avancement surcharge la page (maquette du lot 31 refusée) | Décision PO | Lot 31 |
| 12/12/2026 | Objectifs dans le Bilan : sous « Par projet », repliés (compte des objectifs atteints), une ligne par objectif dépliés. Adele veut aussi des objectifs par catégorie (pour isoler le piano) : lot 30, réglés dans la catégorie (Plus › Catégories), état dans Semaine › Avancement | Retour d'Adele, décision PO | Lots 28, 30 |
| 11/12/2026 | Objectifs : séparés du budget (budget = temps disponible par jour, objectif = repère par semaine) ; un objectif au-dessus du budget n'est pas signalé ; réglage dans Plus › Objectifs, « cette semaine seulement » depuis l'onglet Semaine ; une semaine compte dans une période du Bilan dès qu'elle la chevauche | Décision PO (prototype) | Lot 28 |
| 11/12/2026 | Objectifs : un réglage vaut à partir de la semaine où il est fait (les semaines passées gardent leur objectif, pas de rétroactivité) ; 0:00 « cette semaine seulement » = pas d'objectif cette semaine ; semaine finie non atteinte = « réel x » sans phrase ; le filtre par catégorie ne s'applique pas aux objectifs ; « / sem. » du Bilan = l'objectif habituel | Choix technique au plus simple, validé par le PO le 12/12/2026 ; à revoir seulement si Adele remonte un retour d'usage | Lot 28 |
| 10/12/2026 | Planning des sections retiré de l'app (écran, Bilan, Bilan projet) ; table `sectionPlacements` gardée pour la sauvegarde ; un ancien placement n'élargit plus le graphique du Bilan projet. Objectifs par semaine : plus tard, en objectif récurrent par projet (proto d'abord). Rien n'est mergé avant validation d'Adele | Réponse d'Adele, décisions PO | Lot 25 |
| 15/12/2026 | « Liszt de l'année » (calcul) : jours depuis le 1er jour **joué** (une session sans temps ne compte pas) ; moment préféré et titre de personnalité sur la part du temps des chronos, selon l'heure de début de chaque chrono (temps mesuré, corrections non reportées) ; jour préféré = jour de la semaine au plus grand temps réel ; records = plus longue session et meilleur jour ; objectifs = semaines atteintes (une semaine compte dès qu'elle touche l'année, comme le Bilan), rien si aucune ; retours = écrits dans l'année et envoyés ; comparaison masquée sous 2 min ; égalités : le plus tôt (moment, jour, date) ou le projet créé en premier | Choix technique au plus simple, validé par le PO le 15/12/2026 ; pas de record « meilleure semaine » | Lot 34 |
| 15/12/2026 | « Liszt de l'année » (écrans) : « vu » (fiche atteinte) et « bulle fermée aujourd'hui » gardés dans le navigateur (`localStorage`, clé `piano.yearRecap`), hors des données et des sauvegardes, comme le thème ; fiche dessinée sur un canvas (même rendu à l'écran et dans l'image), 1080 × 1350 ; titre du soir (Nocturne / Chouette) tiré une fois à l'ouverture de la story ; palette de la story en tokens `story-*` (mêmes valeurs en clair et en sombre), à la place des couleurs vives de la spec (demande du PO) ; animations coupées si le téléphone demande moins d'animations ; durées en « 52h03 » dans la story et sa fiche seulement (demande du PO), h:mm partout ailleurs ; textes des écrans proposés par CC | Choix technique au plus simple, validé par le PO le 15/12/2026 | Lot 35 |
| 16/12/2026 | Bilan, mois (et trimestre) par semaine : semaines entières, chacune dans le mois de son jeudi (option A) ; pas de semaine coupée ni comptée dans deux mois ; « par jour » et « par mois » gardent les bornes du calendrier | Retour d'Adele, décision PO (trimestre et Bilan d'un projet compris, validé le 16/12/2026) | Lot 36 |
| 16/12/2026 | Ouverture du « Liszt de l'année » 2026 avancée au 16/12/2026 à 23h30 (au lieu du 19/12) ; l'ouverture se compte désormais à la minute (heure du téléphone) | Demande du PO | Lot 37 |
