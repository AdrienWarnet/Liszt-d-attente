// Tous les textes affichés de l'app. Aucun libellé en dur dans les composants.

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one)

/** Valeurs disponibles dans un « Mot du jour » (lot 15), déjà mises en forme. */
export interface WordText {
  /** Heure d'ouverture, ex. « 23:40 ». */
  time: string
  composer: string
  pianist: string
  teacher: string
  /** Nom d'un projet morceau / exercice (le message n'est proposé que s'il existe). */
  piece: string
  exercise: string
  /** Hier : réel, budget, dépassement (h:mm). */
  real: string
  budget: string
  extra: string
  /** Jours d'affilée (avec ou sans piano). */
  days: number
}

export const labels = {
  appName: 'Liszt d’attente',
  appFullName: 'Liszt d’attente — suivi de travail au piano',
  /** Affiché à la place d'une valeur absente (`null`). */
  emptyValue: '—',
  /** Préfixe du libellé de semaine : « Semaine du 9 nov. ». */
  weekOf: 'Semaine du',

  /** Onglets de la barre du bas = titres des écrans. */
  tabs: {
    session: 'Session',
    week: 'Semaine',
    projects: 'Projets',
    review: 'Bilan',
    more: 'Plus',
  },
  mainNavigation: 'Navigation principale',

  common: {
    back: 'Retour',
    close: 'Fermer',
    cancel: 'Annuler',
    save: 'Enregistrer',
  },

  // Lot 19 : vidéo des nouveautés, proposée à la première ouverture après la mise à jour.
  whatsNew: {
    title: 'Nouveautés',
    text: 'Liszt d’attente a de nouvelles fonctions. Tu veux voir la petite vidéo (40 secondes) ?',
    watch: 'Voir la vidéo',
    later: 'Plus tard',
    laterToast: 'Tu la retrouveras dans Plus › Nouveautés.',
    moreRow: 'Nouveautés',
    moreHint: 'vidéo, 40 s',
    video: 'Vidéo des nouveautés',
    close: 'Fermer la vidéo',
  },

  more: {
    backup: 'Sauvegarde',
    about: 'À propos',
    version: 'Version',
    theme: 'Thème',
    themes: { auto: 'Automatique', light: 'Clair', dark: 'Sombre' },
  },

  projects: {
    newProject: '+ Nouveau projet',
    newTitle: 'Nouveau projet',
    editTitle: 'Modifier le projet',
    name: 'Nom',
    namePlaceholder: 'Un morceau, le déchiffrage…',
    startDate: 'Début (facultatif)',
    endDate: 'Fin (facultatif)',
    empty: 'Aucun projet. Crée ton premier projet (un morceau, le déchiffrage…).',
    since: (date: string) => `depuis le ${date}`,
    sinceTitle: (date: string) => `Depuis le ${date}`,
    until: (date: string) => `jusqu'au ${date}`,
    noStart: 'Sans date de début',
    activeTasks: (n: number) => `${n} ${plural(n, 'tâche active', 'tâches actives')}`,
    notFound: 'Ce projet n’existe pas ou a été supprimé.',
    // Détail
    edit: 'Modifier',
    report: 'Bilan du projet',
    delete: 'Supprimer',
    deleteTitle: (name: string) => `Supprimer « ${name} » ?`,
    deleteText:
      'Le projet, ses sections et ses tâches disparaîtront de tes listes. Le temps déjà passé reste compté dans tes bilans.',
    deleted: 'Projet supprimé',
    noSection: 'Commence par créer une section, puis ajoute ses tâches.',
    progressPlaceholder: 'Avancement : où en est cette section ?',
    progressLabel: (section: string) => `Avancement de ${section}`,
    addTask: '+ Ajouter une tâche',
    addTaskLabel: (section: string) => `Ajouter une tâche à ${section}`,
    newSection: '+ Nouvelle section',
    editTask: (label: string) => `Modifier la tâche ${label}`,
    // Archivage
    archive: 'Archiver',
    reactivate: 'Réactiver',
    archivedTasks: (n: number) => `Tâches archivées (${n})`,
    taskArchived: 'Tâche archivée',
    taskReactivated: 'Tâche réactivée',
    reviewLink: 'Revue de semaine',
    addTaskButton: 'Ajouter',
    // Suppression sans temps (lot 3)
    deleteTask: (label: string) => `Supprimer la tâche ${label}`,
    taskDeleted: 'Tâche supprimée',
    taskHasTime: 'Cette tâche a du temps enregistré : archive-la plutôt.',
    deleteSection: (name: string) => `Supprimer la section ${name}`,
    deleteSectionTitle: (name: string) => `Supprimer « ${name} » ?`,
    deleteSectionText: (n: number) =>
      n > 0
        ? `La section et ${plural(n, 'sa tâche', `ses ${n} tâches`)} seront supprimées.`
        : 'La section sera supprimée.',
    sectionHasTime: 'Une tâche de cette section a du temps enregistré : archive ses tâches plutôt.',
    sectionDeleted: 'Section supprimée',
    // Archivage d'un projet ou d'une section (lot 14)
    archiveProject: 'Archiver',
    projectArchived: 'Projet archivé',
    projectReactivated: 'Projet réactivé',
    archivedBanner:
      'Projet archivé : ses tâches ne sont plus proposées. Son temps reste compté dans tes bilans.',
    archiveHeading: 'Archive',
    archivedTag: '(archivé)',
    archivedSections: 'Sections archivées',
    reactivateSection: (name: string) => `Réactiver la section ${name}`,
    reactivateProject: 'Réactiver le projet',
    sectionReactivated: 'Section réactivée',
    archivedSectionTasks: (n: number) => `${n} ${plural(n, 'tâche', 'tâches')}`,
  },

  editor: {
    newTitle: 'Nouveau projet',
    editTitle: 'Modifier le projet',
    sections: 'Sections et tâches',
    // Lot 26 : une section ou une tâche se modifie dans une feuille ; ⠿ toujours là pour déplacer.
    sectionsHint: 'Touche pour modifier · ⠿ pour déplacer',
    sectionLabel: (name: string) => name || 'Section sans nom',
    editSection: (name: string) => `Modifier la section ${name}`,
    editTask: (label: string) => `Modifier la tâche ${label}`,
    addTask: 'Ajouter une tâche',
    addTaskLabel: (section: string) => `Ajouter une tâche dans ${section}`,
    addSection: '+ Ajouter une section',
    sectionTitle: 'Section',
    newSectionTitle: 'Nouvelle section',
    sectionName: 'Nom',
    sectionPlaceholder: 'Ex. Passages à tempo',
    category: 'Catégorie',
    addSectionConfirm: 'Ajouter',
    ok: 'OK',
    archiveSection: 'Archiver la section',
    archiveSectionHint: 'Elle et ses tâches sortent des listes ; le temps reste compté.',
    removeSection: 'Retirer la section',
    removeSectionHint: 'Supprimée avec ses tâches à l’enregistrement.',
    removeSectionBlocked: 'Du temps est enregistré dans cette section : archive-la plutôt.',
    sectionRemoved: (name: string) => `${name} sera retirée`,
    sectionArchived: (name: string) => `${name} sera archivée`,
    taskTitle: 'Tâche',
    taskLabel: 'Libellé',
    taskSection: 'Section',
    archiveTask: 'Archiver la tâche',
    archiveTaskHint: 'Elle sort des listes ; son temps reste compté.',
    removeTask: 'Retirer la tâche',
    removeTaskHint: 'Supprimée à l’enregistrement.',
    removeTaskBlocked: 'Du temps est enregistré dessus : archive-la plutôt.',
    taskRemoved: 'sera retirée',
    taskArchived: 'sera archivée',
    // Lot 18, revu aux lots 23 et 26 : glisser-déposer avec la poignée ⠿.
    dragSection: (name: string) => `Déplacer la section ${name}`,
    dragTask: (task: string) => `Déplacer ${task}`,
    dragInstructions:
      'Pour déplacer : Espace pour saisir, flèches pour bouger, Espace pour poser, Échap pour annuler.',
    dragStart: (name: string) => `${name} : déplacement commencé`,
    dragOver: (name: string, target: string) => `${name} au niveau de ${target}`,
    dragEnd: (name: string) => `${name} : posé`,
    dragCancel: (name: string) => `${name} : déplacement annulé`,
    restore: 'Rétablir',
    restoreLabel: (label: string) => `Rétablir ${label}`,
    hint: 'Rien n’est enregistré tant que tu n’as pas touché « Enregistrer ».',
    saved: 'Projet enregistré',
    sectionNameRequired: 'Donne un nom à chaque section qui a des tâches.',
    hasTime: (labels: string) =>
      `Du temps est enregistré sur : ${labels}. Archive ces tâches plutôt que de les retirer.`,
    discardTitle: 'Abandonner les modifications ?',
    discardText: 'Ce que tu as saisi depuis l’ouverture de cet écran ne sera pas enregistré.',
    discard: 'Abandonner',
    fillProject: 'Ajouter des sections et des tâches',
  },

  review: {
    title: 'Revue de semaine',
    subtitle: 'Archive, ajoute, mets à jour l’avancement',
    hint: 'À droite : temps réel de la semaine.',
    archiveSelection: (n: number) => `Archiver la sélection (${n})`,
    archived: (n: number) => `${n} ${plural(n, 'tâche archivée', 'tâches archivées')}`,
    empty: 'Aucun projet pour l’instant.',
  },

  gap: {
    budget: { above: 'au-dessus du budget', below: 'sous le budget', even: 'pile dans le budget' },
    planned: { above: 'au-dessus du prévu', below: 'sous le prévu', even: 'pile dans le prévu' },
    remaining: (rest: string, capitalized = true) => `${capitalized ? 'Reste' : 'reste'} ${rest}`,
    /** Lot 11 : dépasser le budget est une bonne nouvelle (affiché en vert). */
    beyondBudget: (extra: string) => `+${extra} sur le budget`,
  },

  week: {
    previous: 'Semaine précédente',
    next: 'Semaine suivante',
    progress: 'Avancement',
    enterBudget: 'Saisis ton budget jour par jour ci-dessous.',
    real: (gap: string) => `Réel ${gap}`,
    dailyBudgets: 'Budget de chaque jour',
    today: 'aujourd’hui',
    dayLine: (real: string, taskCount: number) =>
      taskCount > 0
        ? `Réel ${real} · ${taskCount} ${plural(taskCount, 'tâche', 'tâches')}`
        : `Réel ${real}`,
    dayDetail: (day: string) => `Détail du ${day}`,
    budgetOf: (day: string) => `Budget du ${day}`,
    weekBudget: 'Budget de la semaine',
    plannedByProject: 'Temps prévu par projet',
    plannedTotal: 'Total prévu',
    // Lot 24 : synthèse du prévu de la semaine (somme des tâches prévues jour par jour).
    free: 'Libre',
    noPlannedTime: 'Aucun temps prévu sur tes tâches cette semaine. Prévois-les jour par jour.',
    weekBudgetSmall: (budget: string) => `Budget de la semaine ${budget}`,
    ofTheWeek: (gap: string) => `${gap} de la semaine`,
    review: 'Revue de semaine',
  },

  day: {
    budget: 'Budget',
    real: 'Réel',
    plannedTasks: 'Tâches prévues',
    noPlannedTasks: 'Aucune tâche prévue ce jour.',
    planTasks: '+ Prévoir des tâches',
    planTitle: (day: string) => `Prévoir ${day}`,
    planned: (duration: string) => `Prévu ${duration}`,
    plannedOf: (task: string) => `Temps prévu ${task}`,
    unplan: (task: string) => `Retirer ${task}`,
    archived: '(archivée)',
    deleted: '(supprimé)',
    keyLabel: (day: string) => `Voir le ${day}`,
    done: (duration: string) => `fait ${duration}`,
    unplanned: 'Imprévues',
    unplannedHint: 'Travaillées ce jour sans être prévues.',
    addToPlan: 'Ajouter au prévu',
    addToPlanLabel: (task: string) => `Ajouter ${task} au prévu`,
    sessions: 'Sessions du jour',
    noSessions: 'Aucune session ce jour.',
    sessionTime: (from: string, to: string) => `${from} – ${to}`,
  },

  session: {
    start: 'Démarrer une session',
    plannedToday: 'Prévu aujourd’hui',
    noPlannedToday: 'Aucune tâche prévue aujourd’hui.',
    // Accueil (lot 13) : fait aujourd'hui dans le bouton, avancement des tâches prévues.
    doneToday: 'Fait aujourd’hui',
    doneTodaySpoken: (real: string, budget: string | null) =>
      budget === null
        ? `Fait aujourd’hui ${real}`
        : `Fait aujourd’hui ${real} sur ${budget} de budget`,
    planMyDay: 'Prévoir ma journée',
    taskProgress: (real: string | null, planned: string | null, done: boolean) =>
      done
        ? `terminée, ${real} faites sur ${planned} prévues`
        : planned === null
          ? real === null
            ? 'pas encore commencée'
            : `${real} faites`
          : `${real ?? '0:00'} faites sur ${planned} prévues`,
    manualAdd: 'Ajout manuel',
    history: 'Historique',
    addTasks: '+ Ajouter des tâches',
    addTasksTitle: 'Ajouter des tâches',
    addToSession: 'Ajouter à la session',
    createTask: 'Créer une tâche',
    sectionRequired: 'Section (obligatoire)',
    taskLabelPlaceholder: 'Libellé de la tâche',
    newTaskLabel: 'Libellé de la nouvelle tâche',
    chooseSection: 'Choisis une section pour la nouvelle tâche',
    empty: 'Ajoute les tâches que tu vas travailler.',
    startedAt: (time: string) => `Session démarrée à ${time}`,
    taskCount: (n: number) => `${n} ${plural(n, 'tâche', 'tâches')}`,
    total: 'Durée totale de la session',
    play: (task: string) => `Lancer ${task}`,
    pause: (task: string) => `Pause ${task}`,
    end: 'Terminer la session',
    endTitle: 'Terminer la session ?',
    endText: (total: string) => `Durée totale ${total}. Le chrono en cours sera arrêté.`,
    endConfirm: 'Terminer',
    saved: 'Session enregistrée',
    alreadyIn: 'déjà dans la session',
    // Lot 22 : cocher d'un coup les tâches prévues aujourd'hui.
    checkAllPlanned: 'Tout cocher',
    uncheckAllPlanned: 'Tout décocher',
    planned: (planned: string) => `prévu ${planned}`,
    remaining: (rest: string) => `reste ${rest}`,
    doneBefore: (done: string) => `${done} fait avant`,
    overPlanned: (over: string) => `${over} au-dessus du prévu`,
    removeTask: (task: string) => `Retirer ${task} de la session`,
    // Lot 17 : corriger un chrono pendant la session.
    correctLabel: (task: string) => `Corriger le chrono de ${task}`,
    correctTitle: (task: string) => `Corriger « ${task} »`,
    correctHint: 'Indique le temps vraiment passé sur cette tâche pendant cette session.',
    correctRunningHint: 'Le chrono continue ensuite à partir de cette durée.',
    correctDuration: 'Temps passé',
    corrected: 'Chrono corrigé',
  },

  // Lot 16 : travail au piano ou sur table (analyse de partition…), par section.
  // Lot 26 : catégories de travail des sections (remplacent piano / table du lot 16).
  categories: {
    /** Catégories créées à la mise à jour : Piano (par défaut) puis Table. */
    defaults: ['Piano', 'Table'],
    moreRow: 'Catégories',
    title: 'Catégories',
    intro: 'Chaque section a une catégorie. La première sert pour une nouvelle section.',
    sectionCount: (n: number) =>
      n === 0 ? 'aucune section' : `${n} ${plural(n, 'section', 'sections')}`,
    add: '+ Ajouter une catégorie',
    addTitle: 'Nouvelle catégorie',
    editTitle: 'Catégorie',
    name: 'Nom',
    namePlaceholder: 'Ex. Violon',
    archive: 'Archiver cette catégorie',
    archiveHint: 'Archiver ne change rien au temps passé ; les sections gardent leur catégorie.',
    lastCategory: 'Garde au moins une catégorie active.',
    archivedTitle: 'Catégories archivées',
    reactivate: 'Réactiver',
    reactivateLabel: (name: string) => `Réactiver ${name}`,
    added: 'Catégorie ajoutée',
    saved: 'Catégorie enregistrée',
    archived: 'Catégorie archivée',
    reactivated: 'Catégorie réactivée',
    chooseLabel: (section: string) => `Catégorie de ${section || 'la section'}`,
    /** « Piano 2:50 · Écrit 0:15 ». */
    split: (parts: { name: string; duration: string }[]) =>
      parts.map((p) => `${p.name} ${p.duration}`).join(' · '),
    /** Bilan d'un projet : « dont Écrit 0:15, Violon 0:30 ». */
    share: (parts: { name: string; duration: string }[]) =>
      `dont ${parts.map((p) => `${p.name} ${p.duration}`).join(', ')}`,
  },

  // Lot 26 : couleur d'un projet, choisie dans « Modifier le projet ».
  colors: {
    label: 'Couleur',
    change: 'Changer',
    sheetTitle: 'Couleur du projet',
    choose: 'Choisir',
    /** Sous une couleur déjà utilisée par un autre projet en cours. */
    taken: 'déjà prise',
    names: {
      c0: 'bleu',
      c1: 'orange',
      c2: 'vert',
      c3: 'violet',
      c4: 'ocre',
      c5: 'rose',
      c6: 'bleu canard',
      c7: 'olive',
      c8: 'brun',
      c9: 'marine',
      c10: 'lavande',
      c11: 'bleu ciel',
    },
    option: (name: string, used: number) =>
      used === 0
        ? name
        : `${name}, déjà prise par ${used} ${plural(used, 'autre projet', 'autres projets')}`,
  },

  // Lot 15 : « Mot du jour », un message à chaque ouverture de l'accueil.
  // Chaque message est une fonction de `WordParams` (src/data/dayWord.ts) ; ajouter ou
  // retirer une ligne suffit. Les mots d'Adrien sont dans `adrien` et `adrienDated`.
  dayWord: {
    close: 'Fermer le mot du jour',
    fromAdrien: 'Un mot d’Adrien',
    composers: [
      'Chopin',
      'Liszt',
      'Debussy',
      'Ravel',
      'Rachmaninov',
      'Satie',
      'Schumann',
      'Clara Schumann',
      'Fanny Mendelssohn',
      'Bach',
      'Beethoven',
      'Mozart',
    ],
    pianists: [
      'Yuja Wang',
      'Martha Argerich',
      'Khatia Buniatishvili',
      'Hélène Grimaud',
      'Alice Sara Ott',
    ],
    teacher: 'Jenifer',
    /** Réouverture moins de 10 min après la précédente. */
    again: [
      () => 'Je t’ai déjà manqué ?',
      () => 'On est déjà reparti ?',
      () => 'Déjà de retour ? Le piano n’a même pas eu le temps de refroidir.',
      () => 'Tu ne peux plus te passer de moi, avoue.',
      () => 'Re-bonjour. Toujours aussi douée depuis tout à l’heure.',
    ],
    /** Après 23h ou avant 8h. */
    night: [
      (p: WordText) => `${p.time}. RIP tes voisins.`,
      () => 'Joue plus fort, histoire de me réveiller.',
      (p: WordText) => `Un nocturne de ${p.composer} à cette heure-ci ? Logique.`,
      (p: WordText) => `${p.time}… ${p.pianist} aussi travaille la nuit, paraît-il.`,
    ],
    /** Avant 8h seulement. */
    early: [
      (p: WordText) => `${p.time} et déjà au piano. Le café est pour quand ?`,
      () => 'Debout avant le soleil. Les voisins adorent.',
    ],
    beyond: [
      (p: WordText) => `${p.real} hier pour ${p.budget} prévu. Les voisins ont adoré.`,
      (p: WordText) => `Hier : +${p.extra} sur le budget. Tu fais des heures sup’ maintenant ?`,
      (p: WordText) => `Budget explosé hier. ${p.composer} approuve.`,
    ],
    even: [() => 'Hier, pile dans le budget. Réglée comme un métronome.'],
    allDone: [
      () => 'Tout coché hier. Propre.',
      () => 'Hier, 100 % du prévu. C’est presque suspect.',
    ],
    restDay: [
      () => 'Hier, pause. Même les plus grands dormaient parfois.',
      (p: WordText) =>
        `Hier, pas de piano. ${p.composer} aussi prenait des jours off. Probablement.`,
    ],
    missed: [
      () => 'J’espère que je t’ai manqué. Signé : ton piano.',
      (p: WordText) => `${p.days} jours sans se voir. Tu m’as manqué. Signé : ton piano.`,
      () => 'Coucou, c’est le piano. Je suis toujours là.',
    ],
    streak: [
      (p: WordText) => `${p.days} jours de suite. Qui t’arrête ?`,
      (p: WordText) => `${p.days} jours d’affilée. Les touches commencent à te reconnaître.`,
      (p: WordText) => `${p.days} jours de suite. ${p.pianist} n’a qu’à bien se tenir.`,
    ],
    /** 8h–12h et 14h–18h. */
    teapot: [() => 'Tu as pensé à te remplir une théière ?'],
    /** 18h–23h. */
    herbalTea: [() => 'N’oublie pas ta tisane.'],
    monday: [() => 'Lundi. Les gammes, c’est maintenant ou jamais.'],
    friday: [() => 'Vendredi. Un petit récital avant le week-end ?'],
    sunday: [() => 'Dimanche. Le piano ne connaît pas le repos dominical.'],
    noPlan: [() => 'Rien de prévu aujourd’hui. Improvisation libre ?'],
    /** Nom d'un projet « morceau » tiré au hasard. */
    piece: [
      (p: WordText) => `${p.piece} t’attend. Il fait semblant de ne pas s’impatienter.`,
      (p: WordText) => `Et si aujourd’hui c’était le grand jour pour ${p.piece} ?`,
    ],
    /** Nom d'un projet « exercice » (déchiffrage, gammes…) tiré au hasard. */
    exercise: [
      (p: WordText) => `Un peu de ${p.exercise} ? ${p.teacher} serait fière.`,
      (p: WordText) => `${p.exercise} : personne n’aime, tout le monde en a besoin.`,
    ],
    teacherWords: [
      (p: WordText) => `${p.teacher} serait fière de toi.`,
      (p: WordText) => `Prochain cours avec ${p.teacher} : on l’épate ?`,
    ],
    composer: [
      (p: WordText) => `${p.composer} aurait adoré t’entendre.`,
      (p: WordText) => `Petit défi du jour : jouer comme ${p.pianist}. Ou presque.`,
    ],
    default: [() => 'Le piano t’attend.', () => 'Une petite session ? Même dix minutes comptent.'],
    /** Mots d'Adrien, environ une ouverture sur cinq (cœur dans la bulle). */
    adrien: [
      'T’es super forte.',
      'J’adore ce que j’entends.',
      'Purée, belle gosse de fou la meuf.',
      'Sacré poulet cette meuf.',
      'Le talent de ouf, je suis impressionné.',
      'Joue plus fort, peut-être que Houmous/Guacamole va venir.',
      'Je t’aime.',
      'T’es vraiment une boss.',
    ],
    /** Mots d'Adrien datés, « MM-JJ » → texte (ex. '12-24': 'Joyeux réveillon !'). */
    adrienDated: {} as Record<string, string>,
  },

  banner: {
    paused: 'Session en cours · en pause',
    pause: 'Pause',
    resume: 'Reprendre',
    open: 'Ouvrir la session',
  },

  history: {
    title: 'Historique',
    subtitle: 'Sessions et ajouts manuels',
    inProgress: 'en cours',
    when: (day: string, time: string) => `${day} · ${time}`,
    path: (project: string, section: string) => `${project} › ${section}`,
    manualTag: 'Ajout manuel',
    corrected: '(corrigée)',
    correctHint: 'Modifie une durée pour la corriger (oubli d’arrêt du chrono).',
    correctLabel: (task: string) => `Durée de ${task}`,
    undoCorrection: (task: string) => `Annuler la correction de ${task}`,
    correctedToast: 'Durée corrigée',
    empty: 'Aucune session pour l’instant.',
    link: 'Historique des sessions',
  },

  manual: {
    title: 'Ajout manuel',
    subtitle: 'Une durée oubliée, sans heures',
    task: 'Tâche',
    chooseTask: 'Choisir une tâche',
    day: 'Jour',
    duration: 'Durée',
    add: 'Ajouter',
    added: 'Ajout manuel enregistré',
    errChooseTask: 'Choisis une tâche',
    errDuration: 'Indique une durée : 45 pour 0:45, 130 pour 1:30',
    recent: 'Derniers ajouts manuels',
    none: 'Aucun ajout manuel.',
    remove: (task: string) => `Supprimer l’ajout manuel ${task}`,
  },

  // Lot 22 : listes de tâches à cocher repliées par projet.
  checklist: {
    tasks: (n: number) => `${n} ${plural(n, 'tâche', 'tâches')}`,
    checked: (n: number) => `${n} ${plural(n, 'cochée', 'cochées')}`,
  },

  // Lot 28 : objectifs de temps par semaine (indicatifs, jamais rouges).
  goals: {
    general: 'Toute ta musique',
    // Création et modification d'un projet.
    field: 'Objectif par semaine (facultatif)',
    categoryRow: (name: string) => `Objectif ${name}`,
    perWeek: (goal: string) => `Objectif ${goal} par semaine`,
    weekRow: 'Objectif de la semaine',
    // Lot 30 (retour d'Adele) : une ligne par objectif, « 3:20 / 6:00 » et une petite icône.
    progress: (real: string, goal: string) => `${real} / ${goal}`,
    projectProgress: (real: string, goal: string) => `Objectif ${real} / ${goal}`,
    icon: {
      onTrack: 'ton prévu y arrive',
      short: 'il manque du prévu',
      nothingPlanned: 'rien de prévu',
    },
    explain: {
      reached: (real: string, goal: string) => `✓ Objectif atteint : ${real} sur ${goal}.`,
      onTrack: 'Ton prévu y arrive : ce que tu as prévu cette semaine suffit pour l’atteindre.',
      short: (missing: string) => `Il manque ${missing} au prévu de la semaine pour l’atteindre.`,
      nothingPlanned: 'Rien de prévu cette semaine pour cet objectif.',
    },
    none: 'Pas d’objectif',
    noneThisWeek: 'Pas d’objectif cette semaine',
    thisWeek: 'cette semaine',
    edit: (name: string) => `Objectif de ${name}`,
    sheetTitle: (name: string) => `Objectif · ${name}`,
    allWeeks: 'Toutes les semaines',
    allWeeksHint: 'À partir de cette semaine',
    onlyThisWeek: 'Cette semaine seulement',
    onlyHint: '— = comme d’habitude · 0:00 = pas d’objectif',
    // Bilan
    panel: 'Objectifs',
    summaryWeek: (n: number, total: number) =>
      `${n} sur ${total} ${plural(n, 'atteint', 'atteints')}`,
    summaryWeeks: (n: number, total: number) =>
      `${n} ${plural(n, 'semaine', 'semaines')} sur ${total} ${plural(n, 'atteinte', 'atteintes')}`,
    weekShort: (real: string, goal: string, reached: boolean) =>
      `${reached ? '✓ ' : ''}${real} / ${goal}`,
    weeksShort: (n: number, total: number) => `${n} / ${total} sem.`,
    legendReached: 'Atteint',
    legendMissed: 'Pas atteint',
    legendCurrent: 'En cours',
  },

  report: {
    empty: 'Rien de prévu ni de travaillé sur cette période pour l’instant.',
    real: 'Réel',
    budget: 'Budget',
    live: 'en direct',
    noBudget: 'Budget non saisi.',
    liveNote: ' La session en cours est comptée en direct.',
    range: (from: string, to: string) => `Du ${from} au ${to}`,
    /** Lot 36 : mois ou trimestre par semaine, semaines entières. */
    wholeWeeks: (from: string, to: string) => `Semaines entières : du ${from} au ${to}`,
    // Lot 27 : périodes du Bilan.
    periods: {
      label: 'Période',
      week: 'Semaine',
      month: 'Mois',
      quarter: 'Trimestre',
      year: 'Année',
      custom: 'Dates',
      all: 'Tout',
      quarterTitle: (q: number, year: number) => `${q === 1 ? '1er' : `${q}e`} trimestre ${year}`,
      allTitle: 'Depuis le début',
      previous: 'Période précédente',
      next: 'Période suivante',
      from: 'Du',
      to: 'Au',
      change: (title: string) => `${title} : changer la période`,
      show: 'Afficher',
    },
    granularity: { label: 'Une barre', day: 'Par jour', week: 'Par semaine', month: 'Par mois' },
    byColumn: { day: 'Par jour', week: 'Par semaine', month: 'Par mois' },
    tapColumn: 'Touche une barre pour voir son détail.',
    // Lot 27 : filtre par catégorie (mémorisé), le budget n'est jamais filtré.
    filter: {
      label: 'Catégories affichées',
      note: (names: string) => `Filtré : ${names} · le budget reste celui de toute ta musique`,
      projectNote: (names: string) => `Filtré : ${names}`,
    },
    byProject: 'Par projet',
    split: 'Répartition de ton temps réel',
    percent: (n: number) => `${n} %`,
    tapProject: 'Touche un projet pour voir son bilan sur la même période.',
    openProject: (name: string) => `Bilan de ${name}`,
    chart: {
      realLegend: 'Réel',
      budgetLegend: 'Budget',
      plannedLegend: 'Prévu',
      overPlanned: 'Au-dessus du prévu',
      noBudget: 'Budget non saisi',
      noPlan: 'Pas de temps prévu',
      aria: (ref: string) => `Réel et ${ref} par colonne`,
      hours: (h: number) => `${h}h`,
    },
    // Bilan d'un projet (6.5, revu au lot 27 : sur une période).
    projectTitle: 'Bilan du projet',
    worked: 'travaillées',
    workedFor: (planned: string) => `travaillées, pour ${planned} prévues`,
    noPlanned: 'Pas de temps prévu sur la période',
    shareOfPeriod: (n: number) => `${n} % de ton temps sur la période`,
    rows: { day: 'Jour par jour', week: 'Semaine par semaine', month: 'Mois par mois' },
    rowPlanned: (planned: string) => `prévu ${planned}`,
    today: 'aujourd’hui',
    current: 'en cours',
    upcoming: (range: string) => `${range} : rien de prévu pour l’instant.`,
    legendWorked: 'Travaillé',
    plannedLegend: 'Prévu',
    bySection: 'Par section',
    sectionsIntro: 'Ce que tu as travaillé sur la période, et où tu en es.',
    noProgress: 'Pas d’avancement noté',
    nothing: 'Rien de travaillé sur cette période.',
    seeAll: 'Voir toute la vie du projet',
  },

  backup: {
    intro:
      'Tes données sont uniquement sur ce téléphone. Fais une sauvegarde régulièrement et garde le fichier ailleurs (mail, Drive).',
    last: 'Dernière sauvegarde',
    never: 'Jamais',
    ago: (days: number) =>
      days <= 0 ? 'aujourd’hui' : days === 1 ? 'hier' : `il y a ${days} jours`,
    export: 'Exporter une sauvegarde',
    exported: 'Sauvegarde exportée',
    restore: 'Restaurer une sauvegarde',
    restoreTitle: 'Restaurer une sauvegarde',
    chosenFile: (name: string) => `Fichier choisi : ${name}`,
    summary: (projects: number, tasks: number, sessions: number, date: string) =>
      `${projects} ${plural(projects, 'projet', 'projets')}, ${tasks} ${plural(tasks, 'tâche', 'tâches')}, ${sessions} ${plural(sessions, 'session', 'sessions')} — exporté le ${date}`,
    warning: 'Ceci remplace toutes les données actuelles de l’app.',
    confirm: 'Restaurer',
    restored: 'Sauvegarde restaurée',
    notBackup: 'Ce fichier n’est pas une sauvegarde de Liszt d’attente.',
    newerVersion:
      'Cette sauvegarde vient d’une version plus récente de l’app : mets l’app à jour puis réessaie.',
    reminder: 'Pas de sauvegarde depuis plus de 7 jours',
    fileInput: 'Choisir le fichier de sauvegarde',
  },

  feedback: {
    moreRow: 'Faire un retour',
    title: 'Faire un retour',
    intro:
      'Une idée, un souci ? Écris-le ici, il arrive directement à Adrien. Sans réseau, il partira tout seul plus tard.',
    textLabel: 'Ton retour',
    placeholder: 'Ce que tu aimerais changer, ce qui ne marche pas…',
    screenLabel: 'Écran concerné',
    kindLabel: 'Type',
    optional: 'facultatif',
    screens: {
      session: 'Session',
      week: 'Semaine',
      projects: 'Projets',
      report: 'Bilan',
      more: 'Plus',
      other: 'Autre',
    },
    kinds: { idea: 'Idée', problem: 'Problème', other: 'Autre' },
    send: 'Envoyer',
    sent: 'Retour envoyé, merci !',
    queued: 'Il partira dès que tu auras du réseau',
    history: 'Mes retours',
    empty: 'Aucun retour pour l’instant.',
    sentOn: (date: string) => `Envoyé le ${date}`,
    pending: 'En attente d’envoi',
    // Lot 32 : état donné par Adrien sous chaque retour de l'historique.
    replies: {
      done: '✓ Pris en compte',
      declined: 'Pas retenu',
    },
    reply: (status: string, note: string) => `${status} · ${note}`,
    // Lot 33 : récap et sections dépliables de l'historique.
    groups: {
      waiting: 'En attente de réponse',
      done: 'Pris en compte',
      declined: 'Pas retenu',
    },
    recap: { waiting: 'En attente', done: 'Pris en compte', declined: 'Pas retenu' },
  },
  // Lot 35 : « Liszt de l'année », récap annuel en stories plein écran.
  yearRecap: {
    name: 'Liszt de l’année',
    story: 'Liszt de l’année, récap en écrans',
    bubble: 'Ton année au piano est prête ♪',
    closeBubble: 'Fermer pour aujourd’hui',
    moreRow: (year: number) => `Liszt de l’année ${year}`,
    moreCardRow: (year: number) => `Fiche de l’année ${year}`,
    close: 'Fermer',
    previous: 'Écran précédent',
    next: 'Écran suivant',
    tapHint: 'Touche l’écran pour avancer',
    step: (i: number, n: number) => `Écran ${i} sur ${n}`,
    intro: {
      firstYear: (year: number) => `${year}, tes premières semaines sur Liszt d’attente`,
      year: (year: number) => `Ton année ${year} au piano`,
    },
    total: {
      title: 'Cette année, tu as passé',
      unit: 'au piano',
      rachmaninov: (count: string) => `Soit ${count} fois le 2e concerto pour piano de Rachmaninov`,
      bach: (count: string) => `Soit ${count} fois le Prélude en do majeur de Bach`,
    },
    days: {
      title: 'Tes jours au piano',
      workaholic: 'Bourreau de travail',
      count: (played: number, span: number) => `${played} jours sur ${span}`,
      since: (day: string) => `depuis le ${day}`,
      pauses: (n: number) =>
        n === 0
          ? 'pas un seul jour de pause'
          : `seulement ${n} ${plural(n, 'jour', 'jours')} de pause`,
      streak: (n: number) => `${n} ${plural(n, 'jour', 'jours')} d’affilée`,
      longestStreak: (n: number) =>
        `Plus longue série : ${n} ${plural(n, 'jour', 'jours')} d’affilée`,
    },
    topProjects: { title: 'Tes projets de l’année' },
    topProject: {
      title: 'Ton projet n°1',
      share: (time: string, percent: number) => `${time} · ${percent} % de ton temps`,
      sessions: (n: number) => `${n} ${plural(n, 'session', 'sessions')}`,
    },
    categories: { title: 'Tes catégories' },
    moments: {
      title: 'Ton moment préféré',
      names: { morning: 'le matin', afternoon: 'l’après-midi', evening: 'le soir' },
      short: { morning: 'Matin', afternoon: 'Après-midi', evening: 'Soir' },
      weekday: (day: string) => `Ton jour préféré : le ${day}`,
      weekdays: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
    },
    records: {
      title: 'Tes records',
      longestSession: 'Plus longue session',
      bestDay: 'Plus belle journée',
      on: (day: string) => `le ${day}`,
    },
    goals: {
      title: 'Tes objectifs',
      count: (n: number) => `${n} ${plural(n, 'objectif atteint', 'objectifs atteints')}`,
    },
    budget: {
      title: 'Ton budget',
      aboveTotal: (time: string) => `${time} de plus que ton budget`,
      daysAbove: (above: number, days: number) =>
        `Budget dépassé ${above} ${plural(above, 'jour', 'jours')} sur ${days}`,
    },
    personality: {
      title: 'Ta personnalité au piano',
      titles: {
        morning: 'Croissant-Czerny',
        afternoon: 'Goûter en do majeur',
        eveningNocturne: 'Nocturne en personne',
        eveningOwl: 'Chouette du clavier',
        noSchedule: 'Métronome sans horaires',
      },
      traits: {
        streak: 'Métronome humain',
        marathon: 'Marathonienne du Steinway',
        obsession: 'Obsession douce',
        explorer: 'Butineuse de morceaux',
      },
      streak: (n: number) => `${n} jours d’affilée au piano`,
      marathon: (time: string) => `${time} par session en moyenne`,
      obsession: (name: string, percent: number) => `${name} : ${percent} % de ton temps`,
      explorer: (n: number) => `${n} projets travaillés cette année`,
    },
    feedbacks: {
      title: 'Tes retours',
      sent: (n: number) => `${n} ${plural(n, 'retour envoyé', 'retours envoyés')}`,
      done: (n: number) => `${n} pris en compte`,
      thanks: 'Merci, ils font avancer l’app',
    },
    card: {
      title: 'Ta fiche de l’année',
      alt: (year: number) => `Fiche récap ${year} de Liszt d’attente`,
      total: 'Temps au piano',
      days: 'Jours au piano',
      daysValue: (played: number, span: number) => `${played} sur ${span}`,
      streak: 'Plus longue série',
      streakValue: (n: number) => `${n} ${plural(n, 'jour', 'jours')}`,
      topProject: 'Projet n°1',
      topProjectValue: (name: string, percent: number) => `${name} · ${percent} %`,
      moment: 'Moment préféré',
      record: 'Plus longue session',
      personality: 'Personnalité',
      toLight: 'Version claire',
      toDark: 'Version sombre',
      save: 'Enregistrer l’image',
      saved: 'Image enregistrée dans tes téléchargements',
      fileName: (year: number) => `liszt-de-l-annee-${year}.png`,
    },
  },
  errors: {
    nameRequired: 'Donne un nom au projet.',
    categoryNameRequired: 'Donne un nom à la catégorie.',
    endBeforeStart: 'La date de fin doit être après la date de début.',
  },
} as const
