import Image from "next/image";
import toolsImage from "../../../../../public/marketing/app-image-tools-detail.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * Arabic translation of ./article.tsx, mapped in ../articles.ts. Product names and names shown in the English
 * screenshots stay in Latin script.
 */
export const article: BlogArticleContent = {
  title: "Keepall أم Eagle: مدير ملفات على سطح المكتب أم مكتبة في متصفحك",
  description: "كيف يختلف Keepall وEagle للمصممين الذين يجمعون مراجع بصرية: صيغ الملفات والإضافات وأدوات الصور والمنصات والسعر ونقل ملفاتك.",
  eyebrow: "مقارنة",
  readTime: "6 دقائق للقراءة",
  contents: [
    { href: "#local", label: "كلاهما يحفظ مكتبتك على حاسوبك" },
    { href: "#eagle", label: "أين يتفوق Eagle" },
    { href: "#keepall", label: "ما الذي يفعله Keepall بشكل مختلف" },
    { href: "#price", label: "السعر" },
    { href: "#move", label: "الانتقال من Eagle إلى Keepall" },
    { href: "#choose", label: "أيهما تختار" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>مكتبتان محليتان صُنعتا لعمل مختلف</h2>
        <p>Eagle تطبيق سطح مكتب للمصممين. يخزّن الصور وملفات التصميم وغيرها من الملفات، ويتيح لك وضع الوسوم عليها وترتيبها والبحث فيها.</p>
        <p>أما Keepall فمكتبة تعمل في متصفحك. يحفظ المراجع والروابط والملاحظات والمقالات المحفوظة والمستندات، مع أدوات للصور تتعامل مع الألوان والنص.</p>
        <p>تعتمد هذه المقارنة على موقع Eagle وصفحات المساعدة الخاصة به كما كانت في ديسمبر 2026. راجع صفحاتهم قبل أن تقرر.</p>
      </section>
      <section id="local">
        <h2>كلاهما يحفظ مكتبتك على حاسوبك</h2>
        <p>لا يحتاج أي منهما إلى حساب سحابي ليحفظ مكتبتك. يحفظها Eagle في مجلدات على حاسوبك. ولاستخدامها على أكثر من حاسوب، يقترح Eagle وضع المكتبة في مجلد تُبقيه خدمة مزامنة سحابية محدّثًا.</p>
        <p>أما Keepall فيحفظ المكتبة في مساحة تخزين متصفحك على جهاز واحد. ولا توجد مزامنة. لنقلها، صدّر نسخة احتياطية واستوردها في مكان آخر. ويشرح <Link href={path("/help/storage-and-backups#storage")}>دليل التخزين</Link> كيف يعمل ذلك.</p>
      </section>
      <section id="eagle">
        <h2>أين يتفوق Eagle</h2>
        <p>إذا كانت مكتبتك في معظمها ملفات تصميم، فإن Eagle يفعل بها أكثر.</p>
        <ul>
          <li><strong>صيغ الملفات.</strong> يقول Eagle إنه يعرض معاينات لأكثر من 100 صيغة. يحفظ Keepall صور PNG وJPEG وGIF وWebP وAVIF، وفيديوهات MP4 وWebM، وملفات PDF، وملفات Markdown والملفات النصية. ولا يحفظ ملفات التصميم المصدرية.</li>
          <li><strong>الإضافات.</strong> لدى Eagle مركز إضافات فيه أدوات مثل مزيل الخلفية ومحوّل الصيغ وضاغط الصور ومكبّر الصور بالذكاء الاصطناعي. لا يملك Keepall إضافات.</li>
          <li><strong>البحث والإجراءات بالذكاء الاصطناعي.</strong> يذكر Eagle البحث بالذكاء الاصطناعي حسب الوصف أو اللون أو الصور المشابهة، وإجراءات بالذكاء الاصطناعي تضع الوسوم على ملفات كثيرة أو تعيد تسميتها أو ترتبها وفق قواعد تحددها. لا يضع Keepall وسومًا تلقائيًا.</li>
          <li><strong>الحفظ من المتصفح.</strong> تعمل إضافة Eagle في Chrome وEdge وSafari وFirefox وتحفظ في تطبيق Eagle. وتتضمن الحفظ الجماعي ولقطات الشاشة. أما Keepall Capture فهي إضافة Chrome.</li>
          <li><strong>المجلدات المقفلة.</strong> يستطيع Eagle قفل المجلدات الخاصة بكلمة مرور. لا يوفّر Keepall القفل بكلمة مرور.</li>
        </ul>
        <p>ويذكر Eagle أيضًا خادم MCP، فيستطيع وكلاء الذكاء الاصطناعي العمل مع مكتبتك. ولدى Keepall وصول من النوع نفسه، موصوف أدناه.</p>
      </section>
      <section id="keepall">
        <h2>ما الذي يفعله Keepall بشكل مختلف</h2>
        <ul>
          <li><strong>لا شيء لتثبيته.</strong> يعمل Keepall في المتصفح. وعلى الهاتف، يمكنك فتحه في المتصفح أو <Link href={path("/help/install-keepall#choose")}>إضافته إلى الشاشة الرئيسية</Link>. تذكر صفحة التنزيل في Eagle نظامي Windows وmacOS، مع خطة لدعم Linux في Eagle 5. ولا تذكر تطبيقًا للهاتف.</li>
          <li><strong>أكثر من الصور.</strong> احفظ الروابط مع ملاحظة، واحتفظ بنسخة مقروءة من مقالة للقراءة دون اتصال، واقرأ ملفات PDF وMarkdown بجانب صورك.</li>
          <li><strong>لوحات الألوان ونص لقطات الشاشة.</strong> يأخذ «استخراج لوحة الألوان» حتى ستة ألوان على جهازك. ويتعرّف «قراءة النص» على النص الإنجليزي في لقطة الشاشة دون رفعها. ثم يمكنك البحث حسب اللون أو حسب الكلمات في الصورة.</li>
          <li><strong>وكلاء الذكاء الاصطناعي.</strong> يمكنك <Link href={path("/help/ai-agents#connect")}>توصيل وكيل</Link> مثل Claude Code أو Codex للبحث في مكتبتك والنظر إلى الصور. وتنتظر تغييراته مراجعتك افتراضيًا. وتمر الطلبات عبر مُرحِّل Keepall مشفرة من طرف إلى طرف.</li>
        </ul>
        <figure className="kb-figure kb-figure-reader">
          <Image src={toolsImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="بطاقتا Palette وScreenshot text في Keepall تعرضان عينات الألوان المستخرجة والنص الإنجليزي المتعرَّف عليه" />
          <figcaption>يحفظ «استخراج لوحة الألوان» و«قراءة النص» نتائجهما أسفل الصورة. وكلاهما يعمل على جهازك.</figcaption>
        </figure>
      </section>
      <section id="price">
        <h2>السعر</h2>
        <p>Keepall مجاني وليست له خطة مدفوعة.</p>
        <p>Eagle شراء لمرة واحدة دون اشتراك. يغطي الترخيص الواحد حاسوبين، بنظام macOS أو Windows، ويشمل التحديثات اللاحقة. وتتوفر تجربة مجانية لمدة 30 يومًا بكل الميزات. راجع <a href="https://en.eagle.cool/store">متجر Eagle</a> لمعرفة السعر الحالي.</p>
      </section>
      <section id="move">
        <h2>الانتقال من Eagle إلى Keepall</h2>
        <p>يستطيع Eagle تصدير مجلد إلى حاسوبك. في Eagle، انقر بزر الماوس الأيمن على المجلد، واختر Export Files، ثم Export to Computer. وتحتفظ المجلدات الفرعية ببنيتها.</p>
        <ol>
          <li>صدّر مجلدًا واحدًا من Eagle إلى مجلد جديد فارغ.</li>
          <li>في Keepall، اختر «حفظ عنصر»، ثم «استيراد جماعي»، ثم «استيراد مجلد».</li>
          <li>اختر المجلد المُصدَّر، ثم «حفظ».</li>
        </ol>
        <p>يضع Keepall كل ما في الاستيراد الواحد في مجموعة واحدة تحمل اسم المجلد. وللاحتفاظ بعدة مجموعات، استورد كل مجلد من Eagle على حدة. يقرأ Keepall الملفات فقط، لذا لا تنتقل الوسوم والملاحظات التي أضفتها في Eagle. وتبقى أنواع الملفات التي لا يدعمها Keepall في Eagle. ويذكر <Link href={path("/help/import#images")}>دليل الاستيراد</Link> الحدود.</p>
      </section>
      <section id="choose">
        <h2>أيهما تختار</h2>
        <p>اختر Eagle إذا كنت تدير ملفات تصميم ومجموعات صور كبيرة على حاسوب، وتريد إضافات وصيغ ملفات كثيرة.</p>
        <p>اختر Keepall إذا كنت تجمع المراجع من الويب، وتريد الروابط والملاحظات والمقالات في المكان نفسه مع الصور، وتريده مجانيًا في المتصفح. أضف <a href={CHROME_EXTENSION_URL}>إضافة Chrome</a> لحفظ الصور والصفحات أثناء التصفح.</p>
        <Link href="/" className="ka-button">فتح مكتبتك</Link>
      </section>
    </>
  ),
};
