import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import collectionImage from "../../../../../public/marketing/app-collection.webp";
import saveItemImage from "../../../../../public/marketing/app-save-item.webp";
import tagsImage from "../../../../../public/marketing/app-tags.webp";
import searchImage from "../../../../../public/marketing/app-design-search.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/**
 * Arabic translation of ./article.tsx, mapped in ../articles.ts. Names shown in the English screenshots stay in
 * Latin script.
 */
export const article: BlogArticleContent = {
  title: "بناء مكتبة مراجع تصميم لمشروعك القادم",
  description: "احفظ مراجع التصميم مع مصدرها وملاحظة مفيدة، ثم اعثر على أمثلة تساعدك في قرارات مشروعك القادم.",
  eyebrow: "مراجع التصميم",
  readTime: "4 دقائق للقراءة",
  contents: [
    { href: "#collection", label: "تخصيص مجموعة للمشروع" },
    { href: "#context", label: "حفظ المصدر والسبب" },
    { href: "#tags", label: "استخدام الوسوم للتفاصيل المتكررة" },
    { href: "#return", label: "العودة بسؤال" },
    { href: "#backup", label: "الاحتفاظ بنسخة من العمل" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>ابدأ بالقرار الذي تحتاج إلى اتخاذه</h2>
        <p>ينبغي أن يساعدك المرجع على اتخاذ قرار. احفظ صفحة لسهولة قراءة خطوطها، أو لقطة شاشة لطريقة التنقل فيها، أو صورة فوتوغرافية للألوان التي تريد تجربتها. ودوّن التفصيل المهم.</p>
        <p>قبل الجمع، احفظ ملاحظة تصف المشروع، مثل «ملف أعمال بدراسات حالة سهلة القراءة ومتباعدة جيدًا». واستخدم هذا الوصف لتحديد المراجع التي تنتمي إليه.</p>
      </section>
      <section id="collection">
        <h2>تخصيص مجموعة للمشروع</h2>
        <p>في «حفظ عنصر»، أدخل «إعادة تصميم ملف الأعمال» في «المجموعة»، واختر «إنشاء مجموعة»، ثم احفظ المرجع. اختر هذه المجموعة للمحفوظات اللاحقة أو انقل العناصر الموجودة إليها. واختر «كل المجموعات» في الشريط الجانبي لتصفّح معاينات المجلدات.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="نظرة عامة على المجموعات في Keepall مع معاينات مجلدات Design Inspiration وQuiet spaces وWeekend projects" />
          <figcaption>يفتح «كل المجموعات» النظرة العامة على المجلدات. اختر مجلدًا لعرض عناصره المحفوظة.</figcaption>
        </figure>
        <p>للبحث العام، قد تفي مجموعة أوسع بالغرض. فالمثال أدناه يجمع التخطيطات والخطوط والصور الفوتوغرافية تحت «Design Inspiration». واستخدم مجموعة خاصة بالمشروع عندما تحتاج إلى مراجعة مراجع بعينها.</p>
        <figure className="kb-figure">
          <Image src={collectionImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="مجموعة Design Inspiration في Keepall تعرض في شبكة مراجع تخطيط محفوظة وخطوطًا وصورًا فوتوغرافية لغرف" />
          <figcaption>مجموعة Design Inspiration محددة في Keepall، وتعرض الشبكة المراجع المحفوظة فيها.</figcaption>
        </figure>
        <p>اترك المراجع في «غير مصنّفة» حتى تعرف مكانها المناسب. وتعرّف على <Link href={path("/help/collections-and-tags#collections")}>طريقة عمل المجموعات</Link>.</p>
      </section>
      <section id="context">
        <h2>حفظ المصدر والسبب</h2>
        <p>احفظ رابطًا لتعود إلى موقع، أو صورة لتركيب أو تفصيل محدد. اختر «حفظ عنصر» للصق رابط أو صورة، أو اختر «إضافة ملفات» لملفات الصور. وأضف رابط المصدر لتتمكن من العودة إلى الأصل.</p>
        <figure className="kb-figure kb-figure-drawer">
          <Image src={saveItemImage} width={960} height={2200} sizes="(max-width: 480px) calc(100vw - 64px), 400px" alt="لوحة «حفظ في Keepall» مع رابط عن CSS grid وملاحظة شخصية ومجموعة Design Inspiration المحددة والوسم favorites" />
          <figcaption>احفظ رابطًا مع ملاحظة شخصية ومجموعة ووسم.</figcaption>
        </figure>
        <p>أضف ملاحظة تصف ما لفت انتباهك، واستخدم عنوانًا قد تبحث عنه. ولتغييره لاحقًا، افتح قائمة العنصر، واختر «تعديل»، ثم احفظ التغييرات.</p>
        <blockquote className="kb-example">
          <p>«عمود النص الضيق يجعل دراسة الحالة الطويلة سهلة القراءة. جرّب هذا التباعد في صفحات المشاريع في ملف الأعمال.»</p>
        </blockquote>
        <p>وقد تكفي ملاحظة قصيرة مثل «تباعد واسع لدراسة الحالة». يشرح <Link href={path("/help/getting-started#first-save")}>دليل الحفظ الأول</Link> حفظ الروابط، ويشرح <Link href={path("/help/images-and-videos#images")}>دليل الصور</Link> حفظ الصور ومصدرها.</p>
      </section>
      <section id="tags">
        <h2>استخدام الوسوم للتفاصيل المتكررة</h2>
        <p>استخدم المجموعة للمشروع، والوسوم للتفاصيل التي تتكرر عبر المشاريع، مثل «الخطوط» أو «التنقل». ويمكن أن يحمل المرجع عدة وسوم.</p>
        <p>اختر وسومًا تتوقع أن تتصفحها. فإذا كان كل مرجع يحمل الوسم «إلهام»، فقد يساعدك وسم أدق على العثور على التفصيل الذي تحتاج إليه.</p>
        <p>من قائمة النقاط الثلاث للعنصر، اختر «الوسوم» لإضافة وسم أو إزالته. ويمكنك أيضًا اختيار الوسوم في «حفظ عنصر» قبل الحفظ. واختر وسمًا في الشريط الجانبي للعودة إلى مراجعه.</p>
        <figure className="kb-figure">
          <Image src={tagsImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="الوسم favorites محدد في Keepall مع مرجع تصميم واحد مطابق" />
          <figcaption>يصفّي الوسم favorites المكتبة لتعرض المرجع الوحيد الذي يحمله.</figcaption>
        </figure>
        <p>يوضح <Link href={path("/help/collections-and-tags#tags")}>دليل الوسوم</Link> طريقة إضافتها وتصفية مكتبتك بها.</p>
      </section>
      <section id="return">
        <h2>العودة بسؤال</h2>
        <p>افتح مجموعة المشروع ومعك سؤال، مثل كيفية تخطيط الصفحة الأولى من دراسة الحالة. استخدم «عرض شبكي» لمقارنة الصور، أو «عرض قائمة» لقراءة العناوين والملاحظات.</p>
        <p>ابحث عن كلمات تتذكرها من ملاحظاتك. في الصورة أدناه، يعثر البحث عن «quiet spaces» على ملاحظات صور وملاحظة مستقلة في مجموعات مختلفة.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="بحث في Keepall عن quiet spaces يعرض أربع نتائج مع تمييز الكلمات المطابقة في ملاحظات الصور وفي ملاحظة مستقلة" />
          <figcaption>يعثر البحث عن quiet spaces على ملاحظات في مجموعات مختلفة، وتوضح الكلمات المميّزة سبب مطابقة كل نتيجة.</figcaption>
        </figure>
        <p>اختر تفصيلًا لتجربته وسجّل سبب ملاءمته لوصف مشروعك. ثم اختبره في مشروعك قبل جمع مزيد من الأمثلة.</p>
        <p>استخدم عامل تصفية النوع بجانب البحث لتضييق النتائج، أو اختر مجموعة أو وسمًا في الشريط الجانبي. وافتح عنصر التحكم في الترتيب واختر «الأكثر صلة» أثناء البحث لتظهر مطابقات العنوان أولًا. وراجع <Link href={path("/help/search#words")}>البحث وعوامل التصفية</Link> لمزيد من التفاصيل.</p>
      </section>
      <section id="backup">
        <h2>الاحتفاظ بنسخة من العمل</h2>
        <p>توجد مراجعك وملاحظاتك في ملف المتصفح الشخصي هذا على هذا الجهاز. وبعد جلسة بحث مفيدة، افتح «الإعدادات»، واختر «التخزين والنسخ الاحتياطية»، ثم اختر «تصدير نسخة احتياطية». احتفظ بالملف الذي نزّلته خارج التطبيق، فهو يتضمن بيانات مكتبتك وملفات الصور المحفوظة.</p>
        <p>اتبع <Link href={path("/help/storage-and-backups#download")}>دليل النسخ الاحتياطي</Link> قبل مسح بيانات المتصفح أو الانتقال إلى متصفح آخر.</p>
        <Link href="/" className="ka-button">فتح مكتبتك</Link>
      </section>
    </>
  ),
};
