import type { CatalogueOf } from "../en";
import type { agentMessages as english } from "../en/agent-messages";

/** Arabic text for ../en/agent-messages.ts, key for key. */
export const agentMessages: CatalogueOf<typeof english> = {
  /** A suggested change, as a list of suggestions or a skipped one shows it. Names keep straight quotes. */
  AgentSteps: {
    untitled: "بلا عنوان",
    quoted: "«{text}»",
    listSeparator: "، ",
    itemsNone: "لا عناصر",
    itemsOne: "«{first}»",
    itemsTwo: "«{first}» و«{second}»",
    itemsMore: "«{first}» و{more, number} من العناصر الأخرى",
    move: "نقل {items} إلى «{collection}»",
    moveNew: "نقل {items} إلى «{collection}» (مجموعة جديدة)",
    moveUnsorted: "نقل {items} إلى «غير مصنّفة»",
    tagsAdd: "وسوم {items}: إضافة {add}",
    tagsRemove: "وسوم {items}: إزالة {remove}",
    tagsAddRemove: "وسوم {items}: إضافة {add}؛ إزالة {remove}",
    /** Not reached today: tag_items needs tags to add or remove. Kept so every suggestion has a sentence. */
    tagsNone: "وسوم {items}: ",
    noteMissing: "إضافة ملاحظة إلى {itemId}",
    noteAdd: "إضافة ملاحظة إلى «{title}»: «{text}»",
    noteReplace: "استبدال الملاحظة في «{title}»: «{text}»",
    rename: "إعادة تسمية المجموعة «{from}» إلى «{to}»",
    /**
     * Saving something new. `kind` is link, note, file (one file, by name) or files (`count` of them); `title` is the
     * link's, note's or file's name.
     */
    save: "{kind, select, link {حفظ الرابط «{title}»} note {حفظ الملاحظة «{title}»} file {حفظ «{title}»} other {حفظ {count, plural, one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}}}}",
    saveTo: "{kind, select, link {حفظ الرابط «{title}» في «{collection}»} note {حفظ الملاحظة «{title}» في «{collection}»} file {حفظ «{title}» في «{collection}»} other {حفظ {count, plural, one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}} في «{collection}»}}",
    saveToNew: "{kind, select, link {حفظ الرابط «{title}» في «{collection}» (مجموعة جديدة)} note {حفظ الملاحظة «{title}» في «{collection}» (مجموعة جديدة)} file {حفظ «{title}» في «{collection}» (مجموعة جديدة)} other {حفظ {count, plural, one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}} في «{collection}» (مجموعة جديدة)}}",
    saveTagged: "{kind, select, link {حفظ الرابط «{title}» مع الوسوم {tags}} note {حفظ الملاحظة «{title}» مع الوسوم {tags}} file {حفظ «{title}» مع الوسوم {tags}} other {حفظ {count, plural, one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}} مع الوسوم {tags}}}",
    saveToTagged: "{kind, select, link {حفظ الرابط «{title}» في «{collection}»، مع الوسوم {tags}} note {حفظ الملاحظة «{title}» في «{collection}»، مع الوسوم {tags}} file {حفظ «{title}» في «{collection}»، مع الوسوم {tags}} other {حفظ {count, plural, one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}} في «{collection}»، مع الوسوم {tags}}}",
    saveToNewTagged: "{kind, select, link {حفظ الرابط «{title}» في «{collection}» (مجموعة جديدة)، مع الوسوم {tags}} note {حفظ الملاحظة «{title}» في «{collection}» (مجموعة جديدة)، مع الوسوم {tags}} file {حفظ «{title}» في «{collection}» (مجموعة جديدة)، مع الوسوم {tags}} other {حفظ {count, plural, one {ملف واحد} two {ملفين} few {# ملفات} many {# ملفًا} other {# ملف}} في «{collection}» (مجموعة جديدة)، مع الوسوم {tags}}}",
    /**
     * Saving a link that's already saved, and what that does instead: `where` is existing, new (a new collection)
     * or none; `tagged` and `note` are yes or no.
     */
    alreadySaved: "{where, select, existing {{tagged, select, yes {{note, select, yes {سبق حفظ «{title}»: النقل إلى «{collection}»، وإضافة الوسوم {tags}، وإضافة الملاحظة} other {سبق حفظ «{title}»: النقل إلى «{collection}»، وإضافة الوسوم {tags}}}} other {{note, select, yes {سبق حفظ «{title}»: النقل إلى «{collection}»، وإضافة الملاحظة} other {سبق حفظ «{title}»: النقل إلى «{collection}»}}}}} new {{tagged, select, yes {{note, select, yes {سبق حفظ «{title}»: النقل إلى «{collection}» (مجموعة جديدة)، وإضافة الوسوم {tags}، وإضافة الملاحظة} other {سبق حفظ «{title}»: النقل إلى «{collection}» (مجموعة جديدة)، وإضافة الوسوم {tags}}}} other {{note, select, yes {سبق حفظ «{title}»: النقل إلى «{collection}» (مجموعة جديدة)، وإضافة الملاحظة} other {سبق حفظ «{title}»: النقل إلى «{collection}» (مجموعة جديدة)}}}}} other {{tagged, select, yes {{note, select, yes {سبق حفظ «{title}»: إضافة الوسوم {tags}، وإضافة الملاحظة} other {سبق حفظ «{title}»: إضافة الوسوم {tags}}}} other {{note, select, yes {سبق حفظ «{title}»: إضافة الملاحظة} other {سبق حفظ «{title}»}}}}}}",
    trash: "نقل {items} إلى سلة المهملات",
    /** Files that didn't save, by file name. */
    saveNamed: "حفظ {names}",
  },
  /** Why a suggestion can't apply as it stands. */
  AgentIssues: {
    missing: "العنصر {itemId} غير موجود في المكتبة (قد يكون في سلة المهملات)",
    changed: "طرأ تغيير على «{title}» في Keepall بعد هذا الاقتراح",
    noCollection: "لا توجد مجموعة باسم «{name}»",
    collectionExists: "توجد مجموعة باسم «{name}» بالفعل. انقل عناصرها بدلًا من ذلك.",
    notWebAddress: "يمكن حفظ عناوين http وhttps فقط",
  },
  /** Why a suggestion didn't apply, after "Skipped". */
  AgentSkipReasons: {
    notChosen: "لم يتم اختياره",
    alreadyDone: "منفَّذ مسبقًا",
    skipped: "تم التخطي",
    declined: "مرفوض",
    issueSeparator: "؛ ",
  },
  /** What Undo left as it is. */
  AgentUndoNotes: {
    itemEdited: "عُدّل العنصر «{title}» مرة أخرى بعد تعديل الوكيل، لذا تُرك كما هو",
    collectionInUse: "تم الإبقاء على المجموعة الجديدة «{name}» لأنها تحتوي على عناصر",
    collectionRenamed: "أُعيدت تسمية المجموعة «{name}» مرة أخرى، لذا تُركت كما هي",
    nameTaken: "تعذّر إرجاع اسم «{name}» إلى «{previous}» لأن هذا الاسم مستخدم",
    tagInUse: "تم الإبقاء على الوسم الجديد «{name}» لأن هناك عناصر تستخدمه",
    collectionGone: "أُعيد العنصر «{title}» إلى «غير مصنّفة» لأن مجموعته السابقة لم تعد موجودة",
    tagsGone: "أُعيد العنصر «{title}» من دون {count, plural, one {وسم واحد لم يعد موجودًا} two {وسمين لم يعودا موجودين} few {# وسوم لم تعد موجودة} many {# وسمًا لم تعد موجودة} other {# وسم لم تعد موجودة}}",
    picturesGone: "أُعيد العنصر «{title}» من دون {count, plural, one {صورة واحدة لم تعد موجودة} two {صورتين لم تعودا موجودتين} few {# صور لم تعد موجودة} many {# صورة لم تعد موجودة} other {# صورة لم تعد موجودة}}",
  },
  /** Headings for the review's groups of changes. */
  AgentReviewGroups: {
    collection: "نقل إلى «{name}»",
    collectionNew: "نقل إلى «{name}» (مجموعة جديدة)",
    unsorted: "إخراج من مجموعاتها",
    tagAdd: "إضافة الوسم «{tag}»",
    tagRemove: "إزالة الوسم «{tag}»",
    note: "إضافة ملاحظات",
    trash: "نقل إلى سلة المهملات",
    rename: "إعادة تسمية «{from}» إلى «{to}»",
    create: "حفظ عناصر جديدة",
    /** Between suggestions listed in one sentence, such as renamed collections. */
    separator: "؛ ",
  },
  /** What an applied change did, in Settings, Agents. */
  AgentDigest: {
    listSeparator: "، ",
    namesAndMore: "{names} و{more, number} من الوسوم الأخرى",
    /** A tag that no longer exists. */
    unknownTag: "وسم",
    moved: "تم نقل {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}} إلى «{collection}»",
    movedUnknown: "تم نقل {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}} إلى إحدى المجموعات",
    unsorted: "تم نقل {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}} إلى «غير مصنّفة»",
    tagged: "تمت إضافة وسوم إلى {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}: {tags}",
    untagged: "تمت إزالة {tags} من {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}",
    notes: "تمت إضافة ملاحظات إلى {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}",
    saved: "تم حفظ {count, plural, one {عنصر جديد واحد} two {عنصرين جديدين} few {# عناصر جديدة} many {# عنصرًا جديدًا} other {# عنصر جديد}}",
    trashed: "تم نقل {count, plural, one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}} إلى سلة المهملات",
    renamed: "تمت إعادة تسمية «{from}» إلى «{to}»",
    /** What happened to one item, as a short chip. */
    item: {
      saved: "تم الحفظ",
      trashed: "تم النقل إلى سلة المهملات",
      restored: "تمت الاستعادة",
      moved: "← {collection}",
      movedUnknown: "← إحدى المجموعات",
      unsorted: "← غير مصنّفة",
      tagAdded: "+ {tag}",
      tagRemoved: "− {tag}",
      note: "ملاحظة",
    },
  },
  /** Where to paste an agent's setup, and what to do after. File names are {placeholders}. */
  AgentSetup: {
    "claude-code": {
      where: "شغّل هذا الأمر في الطرفية:",
      then: "ثم ابدأ جلسة Claude Code جديدة واطلب البحث في Keepall.",
    },
    codex: {
      where: "شغّل هذا الأمر في الطرفية:",
      then: "ثم أعد تشغيل Codex واطلب البحث في Keepall.",
    },
    opencode: {
      where: "أضف هذا إلى {file}، في مشروعك أو في {folder}:",
      then: "ثم أعد تشغيل OpenCode واطلب البحث في Keepall.",
    },
    "claude-desktop": {
      where: "في Claude Desktop، افتح Settings ثم Developer ثم Edit Config، وأضف هذا إلى {file}:",
      then: "ثم أغلق Claude Desktop وأعد فتحه. يتطلب ذلك Node.js 22 أو أحدث.",
    },
    other: {
      where: "شغّل هذا كخادم MCP عبر stdio في إعدادات الوكيل:",
      then: "يعمل ذلك مع أي وكيل يدعم خوادم MCP عبر stdio.",
    },
  },
  /** Why reviewing or undoing an agent's changes failed. */
  AgentChangeErrors: {
    "already-reviewed": "تمت مراجعة هذه الاقتراحات بالفعل.",
    "item-gone": "لم يعد هذا العنصر في مكتبتك.",
    "item-changed": "تغيّر هذا العنصر أثناء مراجعتك له، لذا لم يُطبَّق أي شيء. راجعه مرة أخرى ثم طبِّق.",
    "files-not-saved": "تعذّر حفظ {files}",
    /** Worded for agents; due a copy pass for people, such as "This change is no longer in Keepall's history." */
    "change-not-found": "لا يوجد تغيير بالمعرّف {changeId}. استدعِ check_changes لمعرفة معرّفات التغييرات الأخيرة.",
    fileFailure: "{name}: {reason}",
    failureSeparator: "؛ ",
    fileNotWaiting: "لم يعد الملف بانتظار الحفظ في هذا المتصفح. اطلب من الوكيل حفظه مرة أخرى.",
    fileUnknown: "تعذّر حفظ هذا الملف.",
    fileStillInTrash: "لا تزال النسخة السابقة في سلة المهملات. {reason}",
  },
};
