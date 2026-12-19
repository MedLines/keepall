import type { CatalogueOf } from "../en";
import type { siteBlogMessages as english } from "../en/site-blog";

/** Arabic text for ../en/site-blog.ts, key for key. */
export const siteBlogMessages: CatalogueOf<typeof english> = {
  SiteBlog: {
    metaTitle: "المدونة · Keepall",
    metaDescription: "طرق عملية لاستخدام Keepall مع مراجع التصميم والإشارات المرجعية في المتصفح وأبحاث المشاريع ولقطات الشاشة القابلة للبحث.",
    /** The shorter description shown when the page is shared. */
    shareDescription: "طرق عملية لبناء مكتبة شخصية تعود إليها مرة بعد مرة.",
    eyebrow: "المدونة",
    title: "استفد من محفوظاتك.",
    description: "احفظ المراجع، ونظّم الإشارات المرجعية، واقرأ أبحاث مشاريعك، واعثر على لقطات الشاشة بنصوصها أو ألوانها.",
    postsLabel: "مقالات عن طرق العمل",
    /** Above each article's title: its category and read time, both from the article. */
    postMeta: "{category} · {readTime}",
    posts: {
      "design-reference-library": {
        summary: "احتفظ بالتخطيط أو الصورة أو التفصيل الصغير الذي لفت انتباهك، مع ملاحظة عن سبب انتمائه إلى مشروعك.",
        read: "قراءة طريقة العمل مع مراجع التصميم",
      },
      "browser-bookmarks": {
        summary: "استورد ملف HTML مُصدَّرًا، ونظّم مجلدًا مفيدًا واحدًا، وأضف ملاحظات تساعدك على العثور على الروابط القديمة.",
        read: "قراءة طريقة العمل مع الإشارات المرجعية",
      },
      "project-research": {
        summary: "اقرأ المقالات وملفات PDF وMarkdown المحفوظة في مجموعة واحدة، ثم دوّن القرارات التي تساعدك على اتخاذها.",
        read: "قراءة طريقة العمل مع أبحاث المشاريع",
      },
      "searchable-screenshots": {
        summary: "استخرج النص الإنجليزي ولوحة الألوان، وابحث عن تفاصيل تتذكرها من صورة.",
        read: "قراءة طريقة العمل مع لقطات الشاشة",
      },
      "keepall-vs-raindrop": {
        summary: "أين يتفوق Raindrop.io، وأين يختلف Keepall، وكم يكلّف كل منهما، وكيف تنقل إشاراتك المرجعية من Raindrop.io.",
        read: "قراءة المقارنة مع Raindrop.io",
      },
      "keepall-vs-mymind": {
        summary: "فرز بالذكاء الاصطناعي أو مجموعات تنظمها بنفسك، وحساب متزامن أو مكتبة على جهازك، وكيف تنقل محفوظاتك.",
        read: "قراءة المقارنة مع mymind",
      },
      "local-first-bookmark-manager": {
        summary: "ما تكسبه وما تتخلى عنه عندما تبقى مكتبتك في متصفحك، وكيف تحميها بالنسخ الاحتياطية.",
        read: "قراءة المقال عن المكتبات المحلية",
      },
      "keepall-vs-are-na": {
        summary: "قنوات عامة وروابط أم مكتبة خاصة: أين يتفوق Are.na، وكم يكلف كل منهما، وكيف تنقل كتلك.",
        read: "قراءة المقارنة مع Are.na",
      },
      "keepall-vs-eagle": {
        summary: "مدير ملفات على الحاسوب أم مكتبة في متصفحك: الصيغ والإضافات وأدوات الصور والسعر، وكيف تنقل ملفاتك.",
        read: "قراءة المقارنة مع Eagle",
      },
      "keepall-vs-milanote": {
        summary: "لوحات ترتبها وتشاركها أم مكتبة تبحث فيها: أين يتفوق Milanote، وكم يكلف كل منهما، وكيف تنقل عملك.",
        read: "قراءة المقارنة مع Milanote",
      },
    },
    /** Labels drawn over article thumbnails. */
    researchThumbnail: "القراءة والبحث",
    toolsThumbnail: "النص واللون",
    comparisonThumbnail: "مقارنة",
    localThumbnail: "على جهازك",
    helpTitle: "تبحث عن خطوة محددة؟",
    helpBody: "تشرح <help>أدلة المساعدة</help> الحفظ والاستيراد والمجموعات والبحث والنسخ الاحتياطية. ابدأ منها عندما تحتاج إلى العثور على عنصر تحكم أو التحقق من طريقة عمل شيء ما.",
  },
  /** The frame around a blog article: its sidebar and table of contents. */
  SiteBlogArticle: {
    navigation: "التنقل في المقالة",
    allArticles: "→ جميع المقالات",
    contents: "في هذه المقالة",
  },
};
