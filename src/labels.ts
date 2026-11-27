// Tous les textes affichés de l'app. Aucun libellé en dur dans les composants.

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one)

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
    startDate: 'Date de début (facultative)',
    endDate: 'Date de fin (facultative)',
    empty: 'Aucun projet. Crée ton premier projet (un morceau, le déchiffrage…).',
    since: (date: string) => `depuis le ${date}`,
    sinceTitle: (date: string) => `Depuis le ${date}`,
    until: (date: string) => `jusqu'au ${date}`,
    noStart: 'Sans date de début',
    activeTasks: (n: number) => `${n} ${plural(n, 'tâche active', 'tâches actives')}`,
    notFound: 'Ce projet n’existe pas ou a été supprimé.',
    // Détail
    edit: 'Modifier',
    planning: 'Planning',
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
    sectionName: 'Nom de la section',
    sectionPlaceholder: 'Ex. Passages à tempo',
    sectionLabel: (n: number) => `Section ${n}`,
    taskPlaceholder: 'Une tâche, ex. m. 23-30 main gauche',
    taskLabel: (section: string, n: number) => `Tâche ${n} de ${section || 'la section'}`,
    addTask: '+ Ajouter une tâche',
    addSection: '+ Ajouter une section',
    removeSection: 'Retirer',
    removeSectionLabel: (name: string) => `Retirer la section ${name}`,
    sectionRemoved: (name: string) => `« ${name} » sera retirée à l’enregistrement`,
    removeTask: (label: string) => `Retirer la tâche ${label}`,
    taskRemoved: 'sera retirée',
    archiveTask: 'Archiver',
    archiveTaskLabel: (label: string) => `Archiver la tâche ${label}`,
    taskArchived: 'sera archivée',
    archiveSection: 'Archiver',
    archiveSectionLabel: (name: string) => `Archiver la section ${name}`,
    sectionArchived: (name: string) => `« ${name} » sera archivée à l’enregistrement`,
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
    plannedOf: (project: string) => `Temps prévu ${project}`,
    projectReal: (real: string) => `Réel ${real}`,
    plannedTotal: 'Total prévu',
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
    planned: (planned: string) => `prévu ${planned}`,
    remaining: (rest: string) => `reste ${rest}`,
    overPlanned: (over: string) => `${over} au-dessus du prévu`,
    removeTask: (task: string) => `Retirer ${task} de la session`,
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

  planning: {
    title: 'Planning',
    initial: 'Prévu initial',
    revised: 'Prévu revu',
    rowInitial: 'initial',
    rowRevised: 'revu',
    rowToPlace: 'à placer',
    hint: 'Touche une case pour placer ou retirer une semaine. Le premier placement d’une section est gardé comme prévu initial.',
    firstPlacement: 'Premier placement gardé comme prévu initial',
    progress: 'Avancement',
    progressPlaceholder: 'Où en est cette section ?',
    changed: 'modifié',
    cell: (section: string, week: string, placed: boolean) =>
      `${section}, ${week}, ${placed ? 'placée' : 'vide'}`,
    initialCell: (section: string, week: string, placed: boolean) =>
      `${section}, prévu initial, ${week}, ${placed ? 'placée' : 'vide'}`,
  },

  report: {
    empty: 'Rien de prévu ni de travaillé cette semaine pour l’instant.',
    real: 'Réel',
    budget: 'Budget',
    plannedProjects: 'Prévu projets',
    live: 'en direct',
    noBudget: 'Budget non saisi.',
    liveNote: ' La session en cours est comptée en direct.',
    byDay: 'Par jour',
    tapDay: 'Touche un jour pour voir son détail.',
    byProject: 'Par projet',
    split: 'Répartition de ton temps réel cette semaine',
    percent: (n: number) => `${n} %`,
    ofPlanned: (planned: string) => ` / ${planned} prévu`,
    noPlannedShort: ' / pas de prévu',
    plannedPct: (n: number) => `${n} % du temps prévu`,
    noProjectPlan: 'Aucun temps prévu pour ce projet cette semaine',
    seeSections: (n: number) => `Voir les sections (${n})`,
    seeTasks: (n: number) => `Voir les tâches (${n})`,
    taskPlanned: (planned: string) => `prévu ${planned} · `,
    projectReport: 'Bilan du projet',
    planningOfWeek: 'Planning de la semaine',
    noPlacement: 'Aucune section placée cette semaine.',
    inInitial: 'initial',
    addedToRevised: 'ajouté au revu',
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
    // Bilan d'un projet (6.5)
    projectTitle: 'Bilan du projet',
    realTotal: 'Réel total',
    weeks: 'Semaines',
    weeksWorked: 'travaillées',
    tasks: 'Tâches',
    tasksActive: 'actives',
    byWeek: 'Par semaine',
    tapWeek: 'Touche une semaine pour voir son détail.',
    bySection: 'Par section',
    tapSection: 'Touche une section pour ses tâches, son planning et son avancement.',
    sectionReal: (real: string) => `Réel ${real}`,
    planningLine: (initial: string, revised: string) => `initial ${initial} · revu ${revised}`,
    planningLabel: 'Planning',
    progressLabel: 'Avancement',
  },

  weekRange: {
    none: 'non placé',
    single: (week: string) => `sem. du ${week}`,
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

  errors: {
    nameRequired: 'Donne un nom au projet.',
    endBeforeStart: 'La date de fin doit être après la date de début.',
  },
} as const
