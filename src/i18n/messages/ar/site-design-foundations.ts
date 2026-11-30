import type { CatalogueOf } from "../en";
import type { siteDesignFoundationsMessages as english } from "../en/site-design-foundations";

/** Arabic text for ../en/site-design-foundations.ts, key for key. The design site renders in English for now. */
export const siteDesignFoundationsMessages: CatalogueOf<typeof english> = {
  brand: {
    lede: "رمز Keepall وشعاره النصي كما يرسمهما التطبيق والموقع.",
    wordmark: "keepall",
    sections: {
      wordmark: { title: "الشعار النصي", description: "الرمز بجانب الاسم، بخط Inter Semibold بأحرف صغيرة وتباعد ضيق. تعرض ترويسات الموقع الرمز بحجم 32 بكسل." },
      mark: { title: "الرمز", description: "ثلاث طبقات متراكبة. عند تمرير المؤشر على الرابط المحيط به أو تركيز التحديد عليه، تتباعد الطبقتان العليا والسفلى 3 بكسل." },
      appIcons: { title: "أيقونات التطبيق", description: "الأيقونات التي يسردها ملف التثبيت. تقع الأيقونة القابلة للقص على خلفية داكنة تترك مساحة لقص المنصة." },
      colors: { title: "ألوان الرمز", description: "تعبئة كل طبقة، مقروءة من ملفات SVG الخاصة بالرمز." },
    },
    anyIcon: "لأي غرض · {size}",
    maskableIcon: "قابلة للقص · {size}",
    layers: {
      bottom: "الطبقة السفلى",
      middle: "الطبقة الوسطى",
      top: "الطبقة العليا",
    },
  },
  radius: {
    lede: "تكبر أنصاف أقطار الزوايا من عناصر التحكم الصغيرة حتى لوحة المكتبة. الأزرار وعناصر القوائم والمفاتيح على شكل حبة ولا تأخذ أيًا منها.",
    sections: {
      scale: { title: "المقياس", description: "كل رموز نصف القطر، من الأصغر إلى الأكبر." },
      shape: { title: "شكل الزاوية", description: "حيث يدعم المتصفح corner-shape، تُنعَّم الزوايا بدل أن تكون دائرية. تعرض المتصفحات الأخرى زوايا دائرية عادية." },
    },
    tokens: {
      "control-xs": "عنصر تحكم صغير جدًا",
      "control-sm": "عنصر تحكم صغير",
      "control-md": "عنصر تحكم متوسط",
      "control-lg": "عنصر تحكم كبير",
      "control-xl": "عنصر تحكم كبير جدًا",
      input: "حقل",
      panel: "لوحة",
      "library-panel": "لوحة المكتبة",
      card: "بطاقة",
    },
    withCornerShape: "مع شكل الزاوية",
    withoutCornerShape: "بدونه",
    shapes: {
      control: "حبوب: الأزرار وعناصر القوائم والمفاتيح وصفوف الشريط الجانبي",
      panel: "لوحات: لوحة المكتبة والبطاقات ووسائطها",
    },
  },
  shadows: {
    lede: "ترفع الظلال السطح عن الخلفية. لون كل طبقة رمز لكل سمة، وهو أعمق في السمة الداكنة.",
    sections: {
      elevation: { title: "الارتفاع", description: "كل رموز الظلال على سطح، في السمة الفاتحة والسمة الداكنة." },
    },
    tokens: {
      edge: "حافة",
      "thumbnail-edge": "حافة الصورة المصغرة",
      card: "بطاقة",
      "action-primary": "الإجراء الأساسي",
      "action-primary-hover": "الإجراء الأساسي عند التمرير",
      panel: "لوحة",
      menu: "قائمة",
      inspect: "المعاين",
      image: "صورة",
    },
  },
  motion: {
    lede: "نوابض لما يُفتح ويُغلق، ومدد قصيرة للضغطات والظهور. عند تقليل الحركة، تظهر العناصر بتلاشٍ في مكانها بدل أن تتحرك.",
    sections: {
      tiers: { title: "مستويات النابض", description: "نوابض uiMotion الثلاثة. يُغلق كل منها أسرع مما يُفتح. يشغّل زر التشغيل المستوى إلى الأمام، وضغطة أخرى تعيده." },
      timings: { title: "المدد", description: "مدد ثابتة لانتقالات CSS خارج مستويات النابض." },
      easing: { title: "التسارع", description: "المنحنى المشترك لانتقالات CSS." },
    },
    tiers: {
      fast: { name: "سريع", use: "القوائم والنوافذ المنبثقة", play: "تشغيل السريع" },
      moderate: { name: "متوسط", use: "الأدراج", play: "تشغيل المتوسط" },
      slow: { name: "بطيء", use: "مربعات الحوار", play: "تشغيل البطيء" },
    },
    tierDetail: "{enter} م.ث للدخول · {exit} م.ث للخروج · ارتداد {bounce}",
    durations: {
      quick: "سريعة: الضغطات والتلاشي القصير",
      glide: "انزلاق: المؤشرات والظهور",
      flourish: "زخرفة: الشعار ورسوم المجلدات والإعدادات",
    },
    delays: {
      placeholder: "مهلة العنصر النائب: قبل ظهور عنصر التحميل",
    },
    easings: {
      standard: "قياسي",
    },
  },
  icons: {
    lede: "رسوم Hugeicons، كل منها مغلّف في مكوّن مسمّى لتبقى المجموعة مغلقة. تُضاف الرسمة الناقصة إلى المجموعة ولا تُستورد من Hugeicons مباشرة.",
    sections: {
      set: { title: "المجموعة", description: "تُعرض كل أيقونة بحجم {size} بكسل وبخط سمكه {stroke} وتُخفى عن التقنيات المساعدة، فيحمل عنصر التحكم المحيط بها الاسم." },
      direction: { title: "من اليمين إلى اليسار", description: "الأيقونات التي تشير على امتداد السطر تنعكس في التخطيط من اليمين إلى اليسار. تحافظ البقية على اتجاهها، ومنها التشغيل والإرجاع وسهم الرابط الخارجي." },
      files: { title: "أنواع الملفات", description: "لأنواع الملفات أيقونتها الخاصة، مرسومة لكل صيغة." },
    },
    mirrors: "تنعكس",
    leftToRight: "من اليسار إلى اليمين",
    rightToLeft: "من اليمين إلى اليسار",
    documentIconLink: "عرض أيقونة المستند",
  },
  type: {
    lede: "خط Inter لكل شيء، مع خط عربي من النظام للكتابة العربية. أحد عشر حجمًا وثلاثة أوزان تغطي الواجهة.",
    sections: {
      families: { title: "العائلات", description: "كل عائلة بقائمتها الكاملة، الخيار الأول أولًا." },
      scale: { title: "المقياس", description: "كل حجم تستخدمه الواجهة، من الأصغر إلى الأكبر. يحافظ محتوى القراءة الطويل على مقياسه النسبي الخاص." },
      weights: { title: "الأوزان", description: "عادي للنصوص، ومتوسط للتسميات وعناوين الصفوف، وشبه عريض للعناوين." },
      tracking: { title: "تباعد الأحرف", description: "تباعد الأحرف للعناوين وللتسميات الصغيرة بالأحرف الكبيرة." },
    },
    families: {
      sans: "Sans",
      mono: "Mono",
    },
    specimen: "Aa",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789",
    arabicSample: "مكتبة شخصية لكل ما تحفظه",
    sample: "احتفظ بالروابط والملاحظات والملفات التي تستحق أن تجدها مجددًا.",
    steps: {
      "2xs": "تسميات المجموعات وتلميحات الاختصارات",
      meta: "الأعداد والشيفرة المضمّنة",
      xs: "التعليقات والتفاصيل والشارات",
      compact: "تفاصيل اللوحات",
      sm: "النصوص وعناصر التحكم",
      md: "حقول البحث",
      base: "الأزرار الكبيرة وعناوين العناصر",
      xl: "عناوين مربعات الحوار",
      heading: "عناوين الصفحات",
      "2xl": "عنوان المكتبة على الهواتف",
      display: "عنوان المكتبة على الشاشات الأعرض",
    },
    weights: {
      normal: "عادي",
      medium: "متوسط",
      semibold: "شبه عريض",
    },
    tracking: {
      heading: "العناوين",
      eyebrow: "التسميات العلوية",
    },
    trackingSample: "قائمة القراءة",
  },
};
