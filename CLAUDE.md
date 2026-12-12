# CLAUDE.md — Suivi de travail piano (Adele)

PWA mobile de suivi du temps de travail au piano. Utilisatrice unique : Adele (pianiste), Android + Chrome, usage au piano et dans le bus, souvent hors ligne. L'app remplace son Excel : elle compare ce qu'elle **prévoit** à ce qu'elle **fait réellement**.

Avant chaque ticket, lire : ce fichier, `docs/brief.md` (règles métier R1–R25), le ticket dans `docs/tickets/`, et `docs/suivi.md`.

## Stack (figée)
- Vite + React + TypeScript (strict), Tailwind CSS.
- PWA : `vite-plugin-pwa` (manifest, service worker, cache hors ligne, `registerType: 'autoUpdate'`).
- Données : IndexedDB via Dexie + `dexie-react-hooks` (`useLiveQuery`). Aucun serveur, aucune API externe, aucun secret. Seule exception (lot 20) : les retours d'Adele sont envoyés au Google Form du PO (réponses dans un Google Sheet privé, hors du dépôt).
- Routage : `react-router` en **HashRouter** (compatible GitHub Pages).
- Tests : Vitest + Testing Library + `fake-indexeddb` pour la couche donnée.
- Qualité : ESLint + Prettier.
- Hébergement : GitHub Pages en mode « Deploy from a branch » (`gh-pages`), publié par `npm run deploy` depuis `main`. Pas de GitHub Actions. `base` Vite = `/<nom-du-repo>/`.

## Commandes
- `npm run dev` — lancer
- `npm run build` — build (doit passer avant tout commit)
- `npm run test` — tests (Vitest)
- `npm run lint` — ESLint
- `npm run format` — Prettier

## Conventions
- Code en anglais. Textes affichés en français, **uniquement** depuis `src/labels.ts` (jamais de libellé en dur dans un composant).
- Git : voir « Workflow Git » ci-dessous.
- `git status` avant chaque commit. Jamais de `.env`, d'export JSON d'Adele ni de données locales commités.
- Une couche par ticket : un ticket « Donnée » ne touche pas l'UI, un ticket « Front » n'ajoute pas de table ni de règle de calcul (il appelle la couche donnée).
- Mobile d'abord : largeur cible 360–412 px, zones tactiles ≥ 44 px, utilisable d'une main.

## Règles de donnée (non négociables)
- **Une valeur absente vaut `null`, jamais 0.** Budget non saisi, temps prévu non défini, avancement vide, date absente : `null`. Afficher « — » à l'écran. Un total dont toutes les composantes sont `null` vaut `null` ; s'il y en a au moins une saisie, il vaut la somme des valeurs saisies.
- Durées stockées en **secondes entières** (`number`). Saisie et affichage en `h:mm` (ex. `1:05`), précision minute.
- Jour = chaîne `YYYY-MM-DD` en heure locale du téléphone. Semaine = lundi → dimanche, identifiée par `weekStart` (`YYYY-MM-DD` du lundi).
- Horodatages = `number` (epoch ms).
- IDs = `crypto.randomUUID()`.
- Chrono : temps **toujours calculé** depuis les horodatages (`(endedAt ?? Date.now()) - startedAt`), jamais par un compteur incrémenté (les timers sont suspendus écran verrouillé). Le `setInterval` d'affichage ne sert qu'à rafraîchir l'écran.
- Archivage et suppression de projet ne suppriment **jamais** le temps passé (suppression logique). Un projet ou une section archivé (lot 14) sort des listes de tâches, reste visible à part (« Archive », « Sections archivées ») et se réactive ; `archivedAt` absent (données d'avant le lot 14) = non archivé.
- Une section ou une tâche ne peut être supprimée (vraie suppression) que si aucun temps n'y est enregistré (lot 3) ; sinon on l'archive.
- Toute écriture multi-tables passe par `db.transaction('rw', ...)`.
- Retours d'Adele (lot 32) : à chaque lot qui traite un retour d'Adele, mettre à jour `src/data/feedbackReplies.ts` (identifiant du retour → `done` (Pris en compte) / `declined` (Pas retenu), sans état = En attente ; « Prévu » retiré au lot 33 + note courte, jamais le texte du retour : dépôt public) avant la mise en ligne.

## Modèle de données (Dexie, version 4 : table `feedbacks` ajoutée au lot 20, `categories` au lot 26, `goals` au lot 28)
| Table | Clé / index | Champs |
|---|---|---|
| `projects` | `id`, `deletedAt` | `name`, `startDate: string\|null`, `endDate: string\|null`, `deletedAt: number\|null`, `archivedAt?: number\|null` (lot 14, non indexé), `color?: 'c0'…'c11'` (lot 26, non indexé ; absente des anciennes données = attribuée à la mise à jour), `createdAt` |
| `sections` | `id`, `projectId` | `projectId`, `name`, `progress: string\|null`, `order`, `archivedAt?: number\|null` (lot 14, non indexé), `categoryId?: string` (lot 26, non indexé ; remplace `kind` piano/table du lot 16, absent = 1re catégorie active), `createdAt` |
| `tasks` | `id`, `sectionId`, `projectId`, `status` | `sectionId`, `projectId` (dénormalisé), `label`, `status: 'active'\|'archived'`, `archivedAt: number\|null`, `order?: number` (lot 18, non indexé, absent = après, par création), `createdAt` |
| `sessions` | `id`, `day`, `endedAt` | `startedAt`, `endedAt: number\|null`, `day` (jour de démarrage) |
| `sessionTasks` | `[sessionId+taskId]`, `sessionId`, `taskId` | `order`, `correctedDurationSec: number\|null` |
| `timeSegments` | `id`, `[sessionId+taskId]`, `endedAt` | `sessionId`, `taskId`, `startedAt`, `endedAt: number\|null` |
| `manualEntries` | `id`, `taskId`, `day` | `taskId`, `day`, `durationSec`, `createdAt` |
| `dailyBudgets` | `day` | `durationSec: number\|null` |
| `projectWeekPlans` | `[projectId+weekStart]`, `weekStart` | `durationSec: number\|null` |
| `taskDayPlans` | `[taskId+day]`, `day` | `durationSec: number\|null` (marquage « prévue » = la ligne existe) |
| `sectionPlacements` | `id`, `sectionId`, `[sectionId+kind]` | `sectionId`, `weekStart`, `kind: 'initial'\|'revised'` — plus affichée depuis le lot 25 (Planning retiré), gardée pour la sauvegarde |
| `meta` | `key` | `value` (ex. `lastExportAt`) |
| `feedbacks` | `id`, `createdAt` | `text`, `screen: 'session'\|'week'\|'projects'\|'report'\|'more'\|'other'\|null`, `kind: 'idea'\|'problem'\|'other'\|null`, `createdAt`, `sentAt: number\|null` (`null` = en attente d'envoi) — lot 20, incluse dans la sauvegarde |
| `categories` | `id` | `name`, `order`, `archivedAt: number\|null`, `createdAt` — lot 26 ; Piano et Table créées à la mise à jour (sections « table » → Table), gérées dans Plus › Catégories, incluse dans la sauvegarde |
| `goals` | `[key+weekStart+kind]`, `key` | `key: 'general'\|projectId\|categoryId` (catégorie : lot 30), `weekStart`, `kind: 'from'\|'week'`, `durationSec: number\|null` — lot 28 : objectif par semaine ; `from` = toutes les semaines à partir de `weekStart` (pas de rétroactivité), `week` = cette semaine seulement (0 = pas d'objectif cette semaine) ; incluse dans la sauvegarde |

Règles de calcul de référence :
- Temps d'une tâche dans une session = `correctedDurationSec` si non `null`, sinon somme de ses segments.
- **Temps réel** (tâche, projet, jour, semaine) = temps des sessions (rattaché à `session.day`) + saisies a posteriori (`manualEntries.day`), **y compris** tâches archivées et projets supprimés. Le temps de chaque catégorie de section (lot 26) compte dans le réel ; la part par catégorie s'affiche seulement sur l'Avancement de la semaine et dans le Bilan (quand au moins 2 catégories ont du temps). Archiver une catégorie ne change rien aux sections ni au temps ; la dernière catégorie active ne s'archive pas.
- Un seul segment ouvert (`endedAt = null`) dans toute la base. Une seule session en cours à la fois.
- Prévu initial / revu des sections : retiré avec le Planning au lot 25 (Adele planifie le long terme sur papier).
- Objectifs (lot 28) : « atteint » seulement sur le temps réel de la semaine (lundi → dimanche) ; sinon « ton prévu y arrive », « il manque x au prévu » ou « rien de prévu » ; jamais de rouge. Séparés du budget ; le filtre par catégorie du Bilan ne s'y applique pas. Objectif d'un projet réglé à sa création et dans sa fiche ; d'une catégorie (lot 30) dans Plus › Catégories, état dans Semaine › Avancement ; « cette semaine seulement » depuis Semaine.

Toute la logique métier vit dans `src/data/` (fonctions pures + accès Dexie), testée. Les composants n'implémentent aucune règle de calcul.

## Glossaire — libellés affichés
Libellés validés avec Adele le 03/12/2026 (« Planning », « Prévu initial », « Prévu revu » : sort du planning en attente). Tous restent centralisés dans `src/labels.ts`.

| Terme | Libellé affiché | Définition |
|---|---|---|
| Projet | Projet | Morceau ou pratique (ex. Déchiffrage). Dates de début / fin facultatives. |
| Section | Section | Groupe de tâches d'un projet ; unité du planning. |
| Tâche | Tâche | Texte libre, toujours dans une section. Active ou archivée, jamais « finie ». |
| Avancement | Avancement | Texte libre par section. Pas de métrique. |
| Session | Session | Moment de travail, tâches de un ou plusieurs projets. Rattachée au jour de démarrage. |
| Chrono | Chrono | Temps mesuré sur une tâche ; une seule à la fois ; pause ; corrigeable. |
| Saisie a posteriori | Ajout manuel | Durée oubliée : tâche + jour + durée. |
| Budget | Budget | Temps libre estimé pour le piano, par jour. |
| Temps réel | Temps réel | Chronos + ajouts manuels. |
| Temps prévu | Temps prévu | Par projet / semaine, et par tâche / jour. Facultatif. |
| Planning macro | — | Retiré au lot 25 (avec Prévu initial et Prévu revu). |
| Bilan | Bilan | Tableau de bord prévu vs réel (chiffres clés, barres, graphiques, détail dépliable). |
| Revue de semaine | Revue de semaine | Archiver, ajouter des tâches, mettre à jour l'avancement. |
| Archivage | Archiver / Réactiver | Retrait réversible de la liste active. |
| Mode concentration | Mode concentration | — | Abandonné (epic 8). |

Ton de l'interface : sobre, tutoiement, aucun message culpabilisant. Pour Adele, travailler **plus** que son budget est une bonne nouvelle (lot 11) : réel au-delà du budget = « +1:20 sur le budget » en vert `felt`, barre verte ; en dessous, « Reste 0:40 », jamais en rouge ; le Bilan montre budget et réalisé sans phrase d'écart. Réel au-delà du **prévu** : constat neutre (`ink`). Jamais de popup ni de blocage. **Seule exception** : un temps **prévu** supérieur au budget (jour ou semaine) est signalé en rouge `over` avec « ▲ » et une phrase (R12).

## Design
- **Référence** : `docs/design/proto-piano.html` (prototype cliquable validé par le PO le 07/11/2026, à ouvrir dans un navigateur en largeur téléphone). Toute UI suit ce proto : structure d'écran, composants, libellés, comportements. Le proto est une maquette : ne pas copier son code, reproduire son rendu en React + Tailwind avec `src/data/`. Si le proto contredit une règle de ce fichier ou de `docs/brief.md`, la règle gagne et l'écart est signalé au PO.
- **Tokens** (Tailwind v4 : bloc `@theme` de `src/index.css`, valeurs exactes du `:root` du proto, clair et sombre via `prefers-color-scheme`) : fond `screen`, encre `ink`, `muted`, `line`, accent vert feutre `felt` + `felt-soft`, `ebony` et `key` (touches du clavier des jours), voile `scrim`, couleurs projets `c0` à `c11` (`c0`–`c2` du proto ; `c3` violet `#7D5BD0` / sombre `#9277E0`, `c4` ocre `#C48A1C` / `#D39B2E`, `c5` rose `#C94F9A` / `#D865AA`, ajoutées par le PO le 07/11/2026 ; lot 26 : `c6` bleu canard `#0E97A8` / `#1BA9BA`, `c7` olive `#7D9A22` / `#93B02F`, `c8` brun `#8D5B3A` / `#A67A5A`, `c9` marine `#2F4B8C` / `#5560A8`, `c10` lavande `#B39AE6` / `#BDA8F0`, `c11` bleu ciel `#4CB0E6` / `#62C2F2`), rouge `over` + `over-soft` (réservé au prévu au-dessus du budget), rouge brique `danger` `#A2463A` (bouton « Supprimer » uniquement).
- **Couleur d'un projet** (lot 26) : enregistrée sur le projet. À la création, la couleur la moins utilisée par les projets en cours (ni supprimés ni archivés), à égalité la première de la palette ; doublon seulement au-delà de 12 projets en cours. Modifiable dans « Modifier le projet » (12 pastilles, chiffre = autres projets en cours qui l'ont). Jamais recalculée selon son rang dans une liste affichée. À la mise à jour, chaque projet garde sa couleur d'avant (rang de création modulo 6), sauf les doublons entre projets en cours. Calculée dans `src/data/colors.ts`. Les projets sont listés par date de création.
- **Typo** : Instrument Serif pour les titres d'écran et de feuille, Manrope pour tout le reste (polices embarquées, hors ligne). Chiffres en `tabular-nums`. Durées affichées `h:mm` (`h:mm:ss` pour un chrono en cours), arrondies à la minute (décision 1.4 ; le proto tronque, la règle gagne).
- **Composants récurrents** (dans `src/components/`, réutilisés partout) : en-tête d'écran (titre serif, sous-titre, bouton retour sur les sous-écrans), en-tête de groupe projet (pastille de couleur + nom), `DurationInput` (fond `felt-soft`, texte `felt`, « — » si vide), barre d'avancement réel / référence, tuile chiffre clé, panneau, feuille modale en bas d'écran (titre serif, Annuler / action), message bref (toast), bandeau de chrono global, puces, navigation ‹ semaine ›.
- **Listes de tâches** (session, prévu aujourd'hui, jour, ajout de tâches) : **groupées par projet** (en-tête pastille + nom), section en petit au-dessus du libellé de la tâche.
- Zones tactiles ≥ 44 px même quand le proto dessine plus petit (ex. cases du planning).

## Hors périmètre (ne pas implémenter sans ticket)
Authentification, multi-utilisateur, synchro multi-appareils, serveur, OCR / IA, enregistrement audio, commentaire de session, photos de cahier et notes de cours (epics 9 et 10 abandonnées le 03/12/2026), graphiques autres que ceux du bilan (SVG maison, pas de librairie), notifications push.

## Façon de travailler sur un ticket
1. Lire le ticket et ses dépendances dans `docs/suivi.md`. Si une dépendance n'est pas `Fait`, s'arrêter et le signaler.
2. Créer la branche `ticket-<id>-<nom-du-ticket>` depuis la branche d'epic (voir « Workflow Git »).
3. Passer le ticket en `En cours` dans `docs/suivi.md`.
4. Implémenter **uniquement** le périmètre du ticket. Ticket « Donnée » : tests Vitest obligatoires, dont le cas valeur absente (`null`).
5. Vérifier : `npm run lint`, `npm run test`, `npm run build`.
6. Contrôler chaque ligne de la Definition of Done.
7. Rendre le compte rendu (format ci-dessous). Ne pas passer le ticket en `Fait` : c'est le PO qui valide après test.
8. Ticket de type **Décision** : ne pas coder. Préparer ce qui est demandé (exemple, question), puis s'arrêter.

**Ne rien inventer.** Si une règle métier manque ou se contredit, poser la question au PO avant de coder. Si un choix technique non prévu est nécessaire, le faire au plus simple et le noter dans le tableau « Décisions » de `docs/suivi.md`. Une hypothèse non vérifiée est marquée `// HYPOTHÈSE NON VÉRIFIÉE:` dans le code.

Compte rendu en fin de ticket : court et clair, sans salutations, sans récap de ce qui a été lu, sans détail technique non demandé.
1. Une ligne : « T<id> est prêt » + résultat des vérifications (tests, typecheck, lint, build). Si quelque chose échoue, le dire clairement avec l'erreur.
2. « Ce qui marche » : 3 à 6 puces max, chacune = un comportement visible pour Adele (ou pour le PO sur un ticket technique), avec un exemple concret testé.
3. Si besoin, « Défauts trouvés et corrigés en route » : 1 ligne par défaut (le problème, puis la correction).
4. Si besoin, « Décision à prendre » : une question précise, la recommandation et l'endroit où la valeur se règle. Ne pas choisir une règle métier à la place du PO : proposer et demander.
5. Si besoin, « À savoir » : une limite connue, ou ce qui est prévu dans un ticket suivant.
6. Captures d'écran : liens cliquables, une par ligne.
7. Dernière ligne : « Tu valides T<id> ? »

Règles : phrases courtes, vocabulaire de l'utilisatrice (pas de noms de fonctions ou de fichiers, sauf un lien utile) ; chiffres concrets plutôt qu'adjectifs ; ne pas répéter ce qui est déjà validé ; une correction demandée en cours de ticket = 2 à 4 lignes (ce qui a changé, preuve, capture, « Tu valides ? ») ; ne rien inventer : ce qui n'a pas été vérifié est signalé.

Après validation du PO : ticket `Fait` dans `docs/suivi.md`, décision éventuelle ajoutée au tableau « Décisions », puis commit selon le « Workflow Git ».

## Workflow Git (à appliquer sans qu'on le redemande)
- `main` = prod, seule branche déployée. Elle ne bouge pas pendant le développement des epics.
- Une branche par epic, créée depuis `main` : `epic-<n>-<nom-de-l-epic>` (ex : `epic-1-socle-pwa`).
- Une branche par ticket, créée depuis sa branche d'epic : `ticket-<id>-<nom-du-ticket>` (ex : `ticket-1.1-initialiser-le-projet-et-l-outillage`).
- **Une epic entière d'un coup** (décision PO du 07/11/2026, à partir de l'epic 2) : les tickets s'enchaînent dans l'ordre de `docs/suivi.md` **sans demander de validation par ticket**. Un lot ou un ticket d'une autre epic placé dans l'ordre conseillé (ex. lot 1, 4.1 dans l'epic 2) se fait sur une branche partie de l'epic en cours. Cycle d'un ticket :
  1. Coder le ticket, vérifier (build, tests, lint, captures d'écran si UI).
  2. Commit + push sur la branche du ticket. Message : `T2.1 – fonctions de données projets`.
  3. Merge en local de `ticket-…` dans `epic-…` avec `git merge --squash` (un seul commit `T2.1 – …` par ticket sur l'epic), push de l'epic. Statut du ticket : `À vérifier`.
- S'arrêter quand même et demander au PO si : une règle métier manque ou se contredit ; un ticket est de type Décision ; une vérification échoue sans correction possible dans le périmètre.
- **Fin d'epic** : un seul compte rendu pour toute l'epic (format ci-dessus, captures). Le PO vérifie ; les corrections demandées se font en commits supplémentaires sur la branche du ticket concerné, puis nouveau squash dans l'epic.
- Epic validée par le PO : tickets `Fait`, merge en local de `epic-…` dans `main` avec `git merge --no-ff` (message `Epic 2 – …`), push de `main`, puis `npm run deploy` depuis `main`, puis vérification que l'app en ligne est à jour.
- Pas de pull request : tout se fait en git local + push.
- Ne jamais merger dans `main` ni déployer sans validation explicite du PO.
- Avant de pousser, vérifier le compte : `git config user.email` = `Awarnet1009@gmail.com`, remote `https://AdrienWarnet@github.com/AdrienWarnet/Liszt-d-attente.git`.

## Contraintes navigateur connues
- Une web app ne peut pas activer Ne pas déranger : rappel affiché (P2, epic 8).
- Données dans le navigateur : risque de perte → export / import JSON (epic 7) + `navigator.storage.persist()` (ticket 1.2).
