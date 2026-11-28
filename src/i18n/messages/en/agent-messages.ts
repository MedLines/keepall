/**
 * English text for what agents changed or suggested, as the review and Settings show it: suggested changes, why
 * they can't apply, review groups, change summaries, what Undo kept, and the setup steps for each agent. Agents
 * read their own US English from src/domain; these are the same sentences for people.
 */
export const agentDomainMessages = {
  /** A suggested change, as a list of suggestions or a skipped one shows it. Names keep straight quotes. */
  AgentSteps: {
    untitled: "Untitled",
    quoted: "\"{text}\"",
    listSeparator: ", ",
    itemsNone: "no items",
    itemsOne: "\"{first}\"",
    itemsTwo: "\"{first}\" and \"{second}\"",
    itemsMore: "\"{first}\" and {more, number} more",
    move: "Move {items} to \"{collection}\"",
    moveNew: "Move {items} to \"{collection}\" (new collection)",
    moveUnsorted: "Move {items} to Unsorted",
    tagsAdd: "Tags on {items}: add {add}",
    tagsRemove: "Tags on {items}: remove {remove}",
    tagsAddRemove: "Tags on {items}: add {add}; remove {remove}",
    tagsNone: "Tags on {items}: ",
    noteMissing: "Add a note to {itemId}",
    noteAdd: "Add a note to \"{title}\": \"{text}\"",
    noteReplace: "Replace the note on \"{title}\": \"{text}\"",
    rename: "Rename collection \"{from}\" to \"{to}\"",
    /** What a save names, inside the save messages below. */
    targetLink: "link \"{title}\"",
    targetNote: "note \"{title}\"",
    targetFile: "\"{name}\"",
    targetFiles: "{count, plural, one {# file} other {# files}}",
    save: "Save {target}",
    saveTo: "Save {target} to \"{collection}\"",
    saveToNew: "Save {target} to \"{collection}\" (new collection)",
    saveTagged: "Save {target} tagged {tags}",
    saveToTagged: "Save {target} to \"{collection}\", tagged {tags}",
    saveToNewTagged: "Save {target} to \"{collection}\" (new collection), tagged {tags}",
    alreadySaved: "\"{title}\" is already saved",
    alreadySavedChanges: "\"{title}\" is already saved: {changes}",
    /** What saving a link that's already saved does instead, listed after "is already saved:". */
    changeMoveTo: "move it to \"{collection}\"",
    changeMoveToNew: "move it to \"{collection}\" (new collection)",
    changeMoveTagged: "move it tagged {tags}",
    changeAddNote: "add the note",
    trash: "Move {items} to Trash",
    /** Files that didn't save, by file name. */
    saveNamed: "Save {names}",
  },
  /** Why a suggestion can't apply as it stands. */
  AgentIssues: {
    missing: "{itemId} isn't in the library (it may be in Trash)",
    changed: "\"{title}\" changed in Keepall after this was suggested",
    noCollection: "No collection is named \"{name}\"",
    collectionExists: "A collection named \"{name}\" already exists. Move its items instead.",
    notWebAddress: "Only http and https addresses can be saved",
  },
  /** Why a suggestion didn't apply, after "Skipped". */
  AgentSkipReasons: {
    notChosen: "Not chosen",
    alreadyDone: "Already done",
    skipped: "Skipped",
    declined: "Declined",
    issueSeparator: "; ",
  },
  /** What Undo left as it is. */
  AgentUndoNotes: {
    itemEdited: "\"{title}\" was changed again after the agent's edit, so it was left as it is",
    collectionInUse: "Kept the new collection \"{name}\" because items are in it",
    collectionRenamed: "Collection \"{name}\" was renamed again, so it was left as it is",
    nameTaken: "Couldn't rename \"{name}\" back to \"{previous}\" because that name is taken",
    tagInUse: "Kept the new tag \"{name}\" because items use it",
  },
  /** Headings for the review's groups of changes. */
  AgentReviewGroups: {
    collection: "Move to “{name}”",
    collectionNew: "Move to “{name}” (new collection)",
    unsorted: "Take out of their collection",
    tagAdd: "Add tag “{tag}”",
    tagRemove: "Remove tag “{tag}”",
    note: "Add notes",
    trash: "Move to Trash",
    rename: "Rename “{from}” to “{to}”",
    create: "Save new items",
    /** Between suggestions listed in one sentence, such as renamed collections. */
    separator: "; ",
  },
  /** What an applied change did, in Settings, Agents. */
  AgentDigest: {
    quoted: "“{text}”",
    listSeparator: ", ",
    namesAndMore: "{names} and {more, number} more",
    /** A tag that no longer exists. */
    unknownTag: "tag",
    moved: "Moved {count, plural, one {# item} other {# items}} to “{collection}”",
    movedUnknown: "Moved {count, plural, one {# item} other {# items}} to “a collection”",
    unsorted: "Moved {count, plural, one {# item} other {# items}} to Unsorted",
    tagged: "Tagged {count, plural, one {# item} other {# items}}: {tags}",
    untagged: "Removed {tags} from {count, plural, one {# item} other {# items}}",
    notes: "Added notes to {count, plural, one {# item} other {# items}}",
    saved: "Saved {count, plural, one {# new item} other {# new items}}",
    trashed: "Moved {count, plural, one {# item} other {# items}} to Trash",
    renamed: "Renamed “{from}” to “{to}”",
    /** What happened to one item, as a short chip. */
    item: {
      saved: "Saved",
      trashed: "Moved to Trash",
      restored: "Restored",
      moved: "→ {collection}",
      movedUnknown: "→ a collection",
      unsorted: "→ Unsorted",
      tagAdded: "+ {tag}",
      tagRemoved: "− {tag}",
      note: "Note",
    },
  },
  /** Where to paste an agent's setup, and what to do after. File names are {placeholders}. */
  AgentSetup: {
    "claude-code": {
      where: "Run this in a terminal:",
      then: "Then start a new Claude Code session and ask it to search Keepall.",
    },
    codex: {
      where: "Run this in a terminal:",
      then: "Then start Codex again and ask it to search Keepall.",
    },
    opencode: {
      where: "Add this to {file}, in your project or in {folder}:",
      then: "Then restart OpenCode and ask it to search Keepall.",
    },
    "claude-desktop": {
      where: "In Claude Desktop, open Settings, Developer, Edit Config, and add this to {file}:",
      then: "Then quit and reopen Claude Desktop. This needs Node.js 22 or newer.",
    },
    other: {
      where: "Run this as a stdio MCP server in your agent's settings:",
      then: "Any agent that supports MCP servers over stdio works.",
    },
  },
  /** Why reviewing or undoing an agent's changes failed. */
  AgentChangeErrors: {
    "already-reviewed": "These suggestions were already reviewed.",
    "item-gone": "This item is no longer in your library.",
    "files-not-saved": "Couldn't save {files}",
    "change-not-found": "No change has the ID {changeId}. Call check_changes for recent change IDs.",
    fileFailure: "{name}: {reason}",
    failureSeparator: "; ",
    fileNotWaiting: "The file is no longer waiting in this browser. Ask the agent to save it again.",
    fileUnknown: "Couldn't save this file.",
  },
} as const;
