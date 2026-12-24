import type { CatalogueOf } from "../en";
import type { agentMessages as english } from "../en/agent-messages";

/** French text for ../en/agent-messages.ts, key for key. */
export const agentMessages: CatalogueOf<typeof english> = {
  /** A suggested change, as a list of suggestions or a skipped one shows it. Names keep straight quotes. */
  AgentSteps: {
    untitled: "Sans titre",
    quoted: "« {text} »",
    listSeparator: ", ",
    itemsNone: "aucun élément",
    itemsOne: "« {first} »",
    itemsTwo: "« {first} » et « {second} »",
    itemsMore: "« {first} » et {more, number} autres",
    move: "Déplacer {items} vers « {collection} »",
    moveNew: "Déplacer {items} vers « {collection} » (nouvelle collection)",
    moveUnsorted: "Déplacer {items} vers « Non classés »",
    tagsAdd: "Étiquettes de {items} : ajouter {add}",
    tagsRemove: "Étiquettes de {items} : retirer {remove}",
    tagsAddRemove: "Étiquettes de {items} : ajouter {add} ; retirer {remove}",
    /** Not reached today: tag_items needs tags to add or remove. Kept so every suggestion has a sentence. */
    tagsNone: "Étiquettes de {items} : ",
    noteMissing: "Ajouter une note à {itemId}",
    noteAdd: "Ajouter une note à « {title} » : « {text} »",
    noteReplace: "Remplacer la note de « {title} » : « {text} »",
    rename: "Renommer la collection « {from} » en « {to} »",
    /**
     * Saving something new. `kind` is link, note, file (one file, by name) or files (`count` of them); `title` is the
     * link's, note's or file's name.
     */
    save: "{kind, select, link {Enregistrer le lien « {title} »} note {Enregistrer la note « {title} »} file {Enregistrer « {title} »} other {Enregistrer {count, plural, one {# fichier} other {# fichiers}}}}",
    saveTo: "{kind, select, link {Enregistrer le lien « {title} » dans « {collection} »} note {Enregistrer la note « {title} » dans « {collection} »} file {Enregistrer « {title} » dans « {collection} »} other {Enregistrer {count, plural, one {# fichier} other {# fichiers}} dans « {collection} »}}",
    saveToNew: "{kind, select, link {Enregistrer le lien « {title} » dans « {collection} » (nouvelle collection)} note {Enregistrer la note « {title} » dans « {collection} » (nouvelle collection)} file {Enregistrer « {title} » dans « {collection} » (nouvelle collection)} other {Enregistrer {count, plural, one {# fichier} other {# fichiers}} dans « {collection} » (nouvelle collection)}}",
    saveTagged: "{kind, select, link {Enregistrer le lien « {title} » avec les étiquettes {tags}} note {Enregistrer la note « {title} » avec les étiquettes {tags}} file {Enregistrer « {title} » avec les étiquettes {tags}} other {Enregistrer {count, plural, one {# fichier} other {# fichiers}} avec les étiquettes {tags}}}",
    saveToTagged: "{kind, select, link {Enregistrer le lien « {title} » dans « {collection} », avec les étiquettes {tags}} note {Enregistrer la note « {title} » dans « {collection} », avec les étiquettes {tags}} file {Enregistrer « {title} » dans « {collection} », avec les étiquettes {tags}} other {Enregistrer {count, plural, one {# fichier} other {# fichiers}} dans « {collection} », avec les étiquettes {tags}}}",
    saveToNewTagged: "{kind, select, link {Enregistrer le lien « {title} » dans « {collection} » (nouvelle collection), avec les étiquettes {tags}} note {Enregistrer la note « {title} » dans « {collection} » (nouvelle collection), avec les étiquettes {tags}} file {Enregistrer « {title} » dans « {collection} » (nouvelle collection), avec les étiquettes {tags}} other {Enregistrer {count, plural, one {# fichier} other {# fichiers}} dans « {collection} » (nouvelle collection), avec les étiquettes {tags}}}",
    /**
     * Saving a link that's already saved, and what that does instead: `where` is existing, new (a new collection)
     * or none; `tagged` and `note` are yes or no.
     */
    alreadySaved: "{where, select, existing {{tagged, select, yes {{note, select, yes {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} », ajout des étiquettes {tags}, ajout de la note} other {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} », ajout des étiquettes {tags}}}} other {{note, select, yes {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} », ajout de la note} other {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} »}}}}} new {{tagged, select, yes {{note, select, yes {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} » (nouvelle collection), ajout des étiquettes {tags}, ajout de la note} other {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} » (nouvelle collection), ajout des étiquettes {tags}}}} other {{note, select, yes {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} » (nouvelle collection), ajout de la note} other {« {title} » est déjà dans la bibliothèque : déplacement vers « {collection} » (nouvelle collection)}}}}} other {{tagged, select, yes {{note, select, yes {« {title} » est déjà dans la bibliothèque : ajout des étiquettes {tags}, ajout de la note} other {« {title} » est déjà dans la bibliothèque : ajout des étiquettes {tags}}}} other {{note, select, yes {« {title} » est déjà dans la bibliothèque : ajout de la note} other {« {title} » est déjà dans la bibliothèque}}}}}}",
    trash: "Placer {items} dans la corbeille",
    /** Files that didn't save, by file name. */
    saveNamed: "Enregistrer {names}",
  },
  /** Why a suggestion can't apply as it stands. */
  AgentIssues: {
    missing: "{itemId} ne figure pas dans la bibliothèque (peut-être dans la corbeille)",
    changed: "« {title} » a changé dans Keepall depuis cette suggestion",
    noCollection: "Aucune collection ne s’appelle « {name} »",
    collectionExists: "Une collection nommée « {name} » existe déjà. Déplacez plutôt ses éléments.",
    notWebAddress: "Seules les adresses http et https peuvent être enregistrées",
  },
  /** Why a suggestion didn't apply, after "Skipped". */
  AgentSkipReasons: {
    notChosen: "Non sélectionné",
    alreadyDone: "Déjà fait",
    skipped: "Ignoré",
    declined: "Refusé",
    issueSeparator: " ; ",
  },
  /** What Undo left as it is. */
  AgentUndoNotes: {
    itemEdited: "« {title} » a de nouveau changé après la modification de l’agent ; l’annulation n’y a pas touché",
    collectionInUse: "La nouvelle collection « {name} » a été conservée, car elle contient des éléments",
    collectionRenamed: "La collection « {name} » a de nouveau été renommée ; l’annulation n’y a pas touché",
    nameTaken: "Impossible de redonner le nom « {previous} » à « {name} », car ce nom est déjà pris",
    tagInUse: "La nouvelle étiquette « {name} » a été conservée, car des éléments l’utilisent",
    collectionGone: "« {title} » a été remis dans « Non classés », car son ancienne collection n’existe plus",
    tagsGone: "« {title} » a été rétabli sans {count, plural, one {# étiquette qui n’existe plus} other {# étiquettes qui n’existent plus}}",
    picturesGone: "« {title} » a été rétabli sans {count, plural, one {# image qui n’existe plus} other {# images qui n’existent plus}}",
  },
  /** Headings for the review's groups of changes. */
  AgentReviewGroups: {
    collection: "Déplacer vers « {name} »",
    collectionNew: "Déplacer vers « {name} » (nouvelle collection)",
    unsorted: "Retirer de leur collection",
    tagAdd: "Ajouter l’étiquette « {tag} »",
    tagRemove: "Retirer l’étiquette « {tag} »",
    note: "Ajouter des notes",
    trash: "Placer dans la corbeille",
    rename: "Renommer « {from} » en « {to} »",
    create: "Enregistrer les nouveaux éléments",
    /** Between suggestions listed in one sentence, such as renamed collections. */
    separator: " ; ",
  },
  /** What an applied change did, in Settings, Agents. */
  AgentDigest: {
    listSeparator: ", ",
    namesAndMore: "{names} et {more, number} de plus",
    /** A tag that no longer exists. */
    unknownTag: "étiquette",
    moved: "{count, plural, one {# élément déplacé} other {# éléments déplacés}} vers « {collection} »",
    movedUnknown: "{count, plural, one {# élément déplacé} other {# éléments déplacés}} vers une collection",
    unsorted: "{count, plural, one {# élément déplacé} other {# éléments déplacés}} vers « Non classés »",
    tagged: "{count, plural, one {# élément étiqueté} other {# éléments étiquetés}} : {tags}",
    untagged: "Retrait de {tags} sur {count, plural, one {# élément} other {# éléments}}",
    notes: "Notes ajoutées à {count, plural, one {# élément} other {# éléments}}",
    saved: "{count, plural, one {# nouvel élément enregistré} other {# nouveaux éléments enregistrés}}",
    trashed: "{count, plural, one {# élément placé} other {# éléments placés}} dans la corbeille",
    renamed: "Collection « {from} » renommée en « {to} »",
    /** What happened to one item, as a short chip. */
    item: {
      saved: "Enregistré",
      trashed: "Placé dans la corbeille",
      restored: "Restauré",
      moved: "→ {collection}",
      movedUnknown: "→ une collection",
      unsorted: "→ Non classés",
      tagAdded: "+ {tag}",
      tagRemoved: "− {tag}",
      note: "Note",
    },
  },
  /** Where to paste an agent's setup, and what to do after. File names are {placeholders}. */
  AgentSetup: {
    "claude-code": {
      where: "Exécutez ceci dans un terminal :",
      then: "Démarrez ensuite une nouvelle session Claude Code et demandez-lui de faire une recherche dans Keepall.",
    },
    codex: {
      where: "Exécutez ceci dans un terminal :",
      then: "Relancez ensuite Codex et demandez-lui de faire une recherche dans Keepall.",
    },
    opencode: {
      where: "Ajoutez ceci à {file}, dans votre projet ou dans {folder} :",
      then: "Redémarrez ensuite OpenCode et demandez-lui de faire une recherche dans Keepall.",
    },
    "claude-desktop": {
      where: "Dans Claude Desktop, ouvrez Paramètres, Développeur, Modifier la configuration, puis ajoutez ceci à {file} :",
      then: "Quittez ensuite Claude Desktop, puis rouvrez-le. Nécessite Node.js 22 ou une version ultérieure.",
    },
    other: {
      where: "Exécutez ceci comme serveur MCP stdio dans les paramètres de votre agent :",
      then: "Tout agent compatible avec les serveurs MCP via stdio fonctionne.",
    },
  },
  /** Why reviewing or undoing an agent's changes failed. */
  AgentChangeErrors: {
    "already-reviewed": "Ces suggestions ont déjà été examinées.",
    "item-gone": "Cet élément n’est plus dans votre bibliothèque.",
    "item-changed": "Cet élément a changé pendant que vous l’examiniez, donc rien n’a été appliqué. Vérifiez-le à nouveau, puis appliquez.",
    "files-not-saved": "Impossible d’enregistrer {files}",
    /** Worded for agents; due a copy pass for people, such as "This change is no longer in Keepall's history." */
    "change-not-found": "Aucune modification ne correspond à l’ID {changeId}. Appelez check_changes pour obtenir les ID des modifications récentes.",
    fileFailure: "{name} : {reason}",
    failureSeparator: " ; ",
    fileNotWaiting: "Le fichier n’est plus en attente dans ce navigateur. Demandez à l’agent de l’enregistrer à nouveau.",
    fileUnknown: "Impossible d’enregistrer ce fichier.",
    fileStillInTrash: "La copie précédente est toujours dans la corbeille. {reason}",
  },
};
