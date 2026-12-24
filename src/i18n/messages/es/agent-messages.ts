import type { CatalogueOf } from "../en";
import type { agentMessages as english } from "../en/agent-messages";

/** Spanish text for ../en/agent-messages.ts, key for key. */
export const agentMessages: CatalogueOf<typeof english> = {
  /** A suggested change, as a list of suggestions or a skipped one shows it. Names keep straight quotes. */
  AgentSteps: {
    untitled: "Sin título",
    quoted: "\"{text}\"",
    listSeparator: ", ",
    itemsNone: "ningún elemento",
    itemsOne: "\"{first}\"",
    itemsTwo: "\"{first}\" y \"{second}\"",
    itemsMore: "\"{first}\" y {more, number} más",
    move: "Mover {items} a \"{collection}\"",
    moveNew: "Mover {items} a \"{collection}\" (colección nueva)",
    moveUnsorted: "Mover {items} a Sin clasificar",
    tagsAdd: "Etiquetas de {items}: añadir {add}",
    tagsRemove: "Etiquetas de {items}: quitar {remove}",
    tagsAddRemove: "Etiquetas de {items}: añadir {add}; quitar {remove}",
    /** Not reached today: tag_items needs tags to add or remove. Kept so every suggestion has a sentence. */
    tagsNone: "Etiquetas de {items}: ",
    noteMissing: "Añadir una nota a {itemId}",
    noteAdd: "Añadir una nota a \"{title}\": \"{text}\"",
    noteReplace: "Reemplazar la nota de \"{title}\": \"{text}\"",
    rename: "Cambiar el nombre de la colección \"{from}\" a \"{to}\"",
    /**
     * Saving something new. `kind` is link, note, file (one file, by name) or files (`count` of them); `title` is the
     * link's, note's or file's name.
     */
    save: "{kind, select, link {Guardar el enlace \"{title}\"} note {Guardar la nota \"{title}\"} file {Guardar \"{title}\"} other {Guardar {count, plural, one {# archivo} other {# archivos}}}}",
    saveTo: "{kind, select, link {Guardar el enlace \"{title}\" en \"{collection}\"} note {Guardar la nota \"{title}\" en \"{collection}\"} file {Guardar \"{title}\" en \"{collection}\"} other {Guardar {count, plural, one {# archivo} other {# archivos}} en \"{collection}\"}}",
    saveToNew: "{kind, select, link {Guardar el enlace \"{title}\" en \"{collection}\" (colección nueva)} note {Guardar la nota \"{title}\" en \"{collection}\" (colección nueva)} file {Guardar \"{title}\" en \"{collection}\" (colección nueva)} other {Guardar {count, plural, one {# archivo} other {# archivos}} en \"{collection}\" (colección nueva)}}",
    saveTagged: "{kind, select, link {Guardar el enlace \"{title}\" con las etiquetas {tags}} note {Guardar la nota \"{title}\" con las etiquetas {tags}} file {Guardar \"{title}\" con las etiquetas {tags}} other {Guardar {count, plural, one {# archivo} other {# archivos}} con las etiquetas {tags}}}",
    saveToTagged: "{kind, select, link {Guardar el enlace \"{title}\" en \"{collection}\", con las etiquetas {tags}} note {Guardar la nota \"{title}\" en \"{collection}\", con las etiquetas {tags}} file {Guardar \"{title}\" en \"{collection}\", con las etiquetas {tags}} other {Guardar {count, plural, one {# archivo} other {# archivos}} en \"{collection}\", con las etiquetas {tags}}}",
    saveToNewTagged: "{kind, select, link {Guardar el enlace \"{title}\" en \"{collection}\" (colección nueva), con las etiquetas {tags}} note {Guardar la nota \"{title}\" en \"{collection}\" (colección nueva), con las etiquetas {tags}} file {Guardar \"{title}\" en \"{collection}\" (colección nueva), con las etiquetas {tags}} other {Guardar {count, plural, one {# archivo} other {# archivos}} en \"{collection}\" (colección nueva), con las etiquetas {tags}}}",
    /**
     * Saving a link that's already saved, and what that does instead: `where` is existing, new (a new collection)
     * or none; `tagged` and `note` are yes or no.
     */
    alreadySaved: "{where, select, existing {{tagged, select, yes {{note, select, yes {\"{title}\" ya está guardado: moverlo a \"{collection}\", añadirle las etiquetas {tags} y añadir la nota} other {\"{title}\" ya está guardado: moverlo a \"{collection}\" y añadirle las etiquetas {tags}}}} other {{note, select, yes {\"{title}\" ya está guardado: moverlo a \"{collection}\" y añadir la nota} other {\"{title}\" ya está guardado: moverlo a \"{collection}\"}}}}} new {{tagged, select, yes {{note, select, yes {\"{title}\" ya está guardado: moverlo a \"{collection}\" (colección nueva), añadirle las etiquetas {tags} y añadir la nota} other {\"{title}\" ya está guardado: moverlo a \"{collection}\" (colección nueva) y añadirle las etiquetas {tags}}}} other {{note, select, yes {\"{title}\" ya está guardado: moverlo a \"{collection}\" (colección nueva) y añadir la nota} other {\"{title}\" ya está guardado: moverlo a \"{collection}\" (colección nueva)}}}}} other {{tagged, select, yes {{note, select, yes {\"{title}\" ya está guardado: añadirle las etiquetas {tags} y añadir la nota} other {\"{title}\" ya está guardado: añadirle las etiquetas {tags}}}} other {{note, select, yes {\"{title}\" ya está guardado: añadir la nota} other {\"{title}\" ya está guardado}}}}}}",
    trash: "Mover {items} a la papelera",
    /** Files that didn't save, by file name. */
    saveNamed: "Guardar {names}",
  },
  /** Why a suggestion can't apply as it stands. */
  AgentIssues: {
    missing: "{itemId} no está en la biblioteca (puede que esté en la papelera)",
    changed: "\"{title}\" cambió en Keepall después de esta sugerencia",
    noCollection: "No hay ninguna colección llamada \"{name}\"",
    collectionExists: "Ya existe una colección llamada \"{name}\". Mueva sus elementos en su lugar.",
    notWebAddress: "Solo se pueden guardar direcciones http y https",
  },
  /** Why a suggestion didn't apply, after "Skipped". */
  AgentSkipReasons: {
    notChosen: "No elegido",
    alreadyDone: "Ya hecho",
    skipped: "Omitido",
    declined: "Rechazado",
    issueSeparator: "; ",
  },
  /** What Undo left as it is. */
  AgentUndoNotes: {
    itemEdited: "\"{title}\" volvió a cambiar después de la edición del agente, así que se dejó como estaba",
    collectionInUse: "Se conservó la colección nueva \"{name}\" porque tiene elementos",
    collectionRenamed: "La colección \"{name}\" volvió a cambiar de nombre, así que se dejó como estaba",
    nameTaken: "No se pudo devolver a \"{name}\" su nombre anterior, \"{previous}\", porque ese nombre ya está en uso",
    tagInUse: "Se conservó la etiqueta nueva \"{name}\" porque hay elementos que la usan",
    collectionGone: "\"{title}\" volvió a Sin clasificar porque su colección anterior ya no existe",
    tagsGone: "\"{title}\" se restauró sin {count, plural, one {# etiqueta que ya no existe} other {# etiquetas que ya no existen}}",
    picturesGone: "\"{title}\" se restauró sin {count, plural, one {# imagen que ya no existe} other {# imágenes que ya no existen}}",
  },
  /** Headings for the review's groups of changes. */
  AgentReviewGroups: {
    collection: "Mover a “{name}”",
    collectionNew: "Mover a “{name}” (colección nueva)",
    unsorted: "Sacar de su colección",
    tagAdd: "Añadir la etiqueta “{tag}”",
    tagRemove: "Quitar la etiqueta “{tag}”",
    note: "Añadir notas",
    trash: "Mover a la papelera",
    rename: "Cambiar el nombre de “{from}” a “{to}”",
    create: "Guardar elementos nuevos",
    /** Between suggestions listed in one sentence, such as renamed collections. */
    separator: "; ",
  },
  /** What an applied change did, in Settings, Agents. */
  AgentDigest: {
    listSeparator: ", ",
    namesAndMore: "{names} y {more, number} más",
    /** A tag that no longer exists. */
    unknownTag: "etiqueta",
    moved: "{count, plural, one {Se movió # elemento} other {Se movieron # elementos}} a “{collection}”",
    movedUnknown: "{count, plural, one {Se movió # elemento} other {Se movieron # elementos}} a “una colección”",
    unsorted: "{count, plural, one {Se movió # elemento} other {Se movieron # elementos}} a Sin clasificar",
    tagged: "{count, plural, one {Se etiquetó # elemento} other {Se etiquetaron # elementos}}: {tags}",
    untagged: "Se quitaron etiquetas de {count, plural, one {# elemento} other {# elementos}}: {tags}",
    notes: "Se añadieron notas a {count, plural, one {# elemento} other {# elementos}}",
    saved: "{count, plural, one {Se guardó # elemento nuevo} other {Se guardaron # elementos nuevos}}",
    trashed: "{count, plural, one {Se movió # elemento} other {Se movieron # elementos}} a la papelera",
    renamed: "Se cambió el nombre de “{from}” a “{to}”",
    /** What happened to one item, as a short chip. */
    item: {
      saved: "Guardado",
      trashed: "Movido a la papelera",
      restored: "Restaurado",
      moved: "→ {collection}",
      movedUnknown: "→ una colección",
      unsorted: "→ Sin clasificar",
      tagAdded: "+ {tag}",
      tagRemoved: "− {tag}",
      note: "Nota",
    },
  },
  /** Where to paste an agent's setup, and what to do after. File names are {placeholders}. */
  AgentSetup: {
    "claude-code": {
      where: "Ejecute esto en una terminal:",
      then: "Luego inicie una sesión nueva de Claude Code y pídale que busque en Keepall.",
    },
    codex: {
      where: "Ejecute esto en una terminal:",
      then: "Luego vuelva a iniciar Codex y pídale que busque en Keepall.",
    },
    opencode: {
      where: "Añada esto a {file}, en su proyecto o en {folder}:",
      then: "Luego reinicie OpenCode y pídale que busque en Keepall.",
    },
    "claude-desktop": {
      where: "En Claude Desktop, abra Settings, Developer, Edit Config y añada esto a {file}:",
      then: "Luego cierre y vuelva a abrir Claude Desktop. Se necesita Node.js 22 o posterior.",
    },
    other: {
      where: "Ejecute esto como servidor MCP stdio en la configuración de su agente:",
      then: "Funciona con cualquier agente compatible con servidores MCP por stdio.",
    },
  },
  /** Why reviewing or undoing an agent's changes failed. */
  AgentChangeErrors: {
    "already-reviewed": "Estas sugerencias ya se revisaron.",
    "item-gone": "Este elemento ya no está en su biblioteca.",
    "item-changed": "Este elemento cambió mientras lo revisaba, así que no se aplicó nada. Revíselo de nuevo y aplique los cambios.",
    "files-not-saved": "No se pudo guardar: {files}",
    /** Worded for agents; due a copy pass for people, such as "This change is no longer in Keepall's history." */
    "change-not-found": "No hay ningún cambio con el ID {changeId}. Llame a check_changes para ver los ID de cambios recientes.",
    fileFailure: "{name}: {reason}",
    failureSeparator: "; ",
    fileNotWaiting: "El archivo ya no está esperando en este navegador. Pídale al agente que vuelva a guardarlo.",
    fileUnknown: "No se pudo guardar este archivo.",
    fileStillInTrash: "La copia anterior sigue en la papelera. {reason}",
  },
};
