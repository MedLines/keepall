import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import bookmarkImportImage from "../../../../../public/help/bookmark-import.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * Arabic translation of ./article.tsx, mapped in ../articles.ts. Product names and names shown in the English
 * screenshots stay in Latin script.
 */
export const article: BlogArticleContent = {
  title: "Keepall أم Raindrop.io: مكتبة على جهازك أم إشارات مرجعية في السحابة",
  description: "كيف يختلف Keepall وRaindrop.io في التخزين والمزامنة والبحث والسعر، وأيهما يناسب طريقتك في الحفظ.",
  eyebrow: "مقارنة",
  readTime: "6 دقائق للقراءة",
  contents: [
    { href: "#storage", label: "أين تُحفظ محفوظاتك" },
    { href: "#raindrop", label: "أين يتفوق Raindrop.io" },
    { href: "#keepall", label: "ما الذي يفعله Keepall بشكل مختلف" },
    { href: "#price", label: "السعر" },
    { href: "#move", label: "نقل الإشارات المرجعية من Raindrop.io إلى Keepall" },
    { href: "#choose", label: "أيهما تختار" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>إجابتان مختلفتان عن السؤال نفسه</h2>
        <p>يحفظ Raindrop.io وKeepall الروابط والملفات والملاحظات التي تريد العثور عليها لاحقًا. وأكبر فرق بينهما هو مكان المكتبة.</p>
        <p>Raindrop.io خدمة سحابية تتطلب حسابًا. أما Keepall فيحفظ مكتبتك في متصفحك على جهاز واحد، دون حساب. ومعظم الفروق الأخرى تنتج عن هذا الاختيار.</p>
        <p>تعتمد هذه المقارنة على موقع Raindrop.io وصفحات المساعدة الخاصة به كما كانت في ديسمبر 2026. قد تتغير الخطط والميزات، لذا راجع صفحاتهم قبل أن تقرر.</p>
      </section>
      <section id="storage">
        <h2>أين تُحفظ محفوظاتك</h2>
        <p>يصف Raindrop.io نفسه بأنه سحابي بالكامل. تسجّل الدخول، فتصبح إشاراتك المرجعية متاحة على كل جهاز تستخدمه فيه.</p>
        <p>يخزّن Keepall المكتبة في قاعدة بيانات داخل متصفحك. تبقى الروابط والملاحظات والمقالات المحفوظة والصور والفيديوهات والمستندات في ملف تعريف المتصفح هذا، على هذا الجهاز. لكل متصفح وملف تعريف وجهاز مكتبته الخاصة، ولا توجد مزامنة تلقائية.</p>
        <p>لنقل مكتبة Keepall، صدّر نسخة احتياطية واستوردها في مكان آخر. هذا ينسخ المكتبة مرة واحدة، ولا يُبقي المكتبتين متزامنتين. ويشرح <Link href={path("/help/storage-and-backups#storage")}>دليل التخزين</Link> ذلك بالتفصيل.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="مكتبة Keepall تعرض صورًا وملاحظات Markdown ونصية ورابطًا محفوظًا ومجموعات ووسومًا في شبكة واحدة" />
          <figcaption>تجمع مكتبة Keepall الروابط والملاحظات والصور والمستندات. وكلها مخزّنة في هذا المتصفح.</figcaption>
        </figure>
      </section>
      <section id="raindrop">
        <h2>أين يتفوق Raindrop.io</h2>
        <p>إذا كنت تحتاج إلى الإشارات المرجعية نفسها على هاتفك وحاسوبك، فإن Raindrop.io يتولى ذلك. أما Keepall فلا.</p>
        <ul>
          <li><strong>المزامنة والتطبيقات.</strong> يوفّر Raindrop.io تطبيقات لأنظمة Windows وMac وiPhone وiPad وAndroid، وإضافات لمتصفحات Chrome وFirefox وSafari وEdge. أما Keepall Capture فهي إضافة Chrome للحواسيب. وعلى الهاتف، تفتح Keepall في المتصفح أو تضيفه إلى الشاشة الرئيسية.</li>
          <li><strong>المشاركة والتعاون.</strong> يتيح Raindrop.io دعوة أعضاء إلى مجموعة مجانًا في خطتي Free وPro. ويمكنك تحديد من يصل إلى المجموعة ونشرها كصفحة عامة. لا يوفّر Keepall المشاركة، فهو مكتبة شخصية.</li>
          <li><strong>التظليل والتذكيرات.</strong> يتضمن Raindrop.io التظليل في خطته المجانية، والتذكيرات والتعليقات التوضيحية في Pro. لدى Keepall ملاحظة شخصية لكل عنصر، لكن دون تظليل أو تذكيرات.</li>
          <li><strong>التكاملات.</strong> يوفّر Raindrop.io واجهة برمجية وتكاملات كثيرة مع خدمات أخرى. لا يملك Keepall شيئًا من ذلك، لكنه يستطيع الاتصال بوكيل ذكاء اصطناعي على حاسوبك.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>ما الذي يفعله Keepall بشكل مختلف</h2>
        <p>صُمّم Keepall لشخص يريد أن تبقى مكتبته على جهازه.</p>
        <ul>
          <li><strong>بلا حساب.</strong> افتح التطبيق وابدأ الحفظ. لا تسجيل ولا كلمة مرور.</li>
          <li><strong>بحث داخل محفوظاتك.</strong> يشمل البحث العناوين والملاحظات والوسوم ونص المقالات المحفوظة ومحتوى المستندات والنص المتعرَّف عليه في الصور. راجع <Link href={path("/help/search#words")}>دليل البحث</Link>.</li>
          <li><strong>أدوات الصور على الجهاز.</strong> يتعرّف «قراءة النص» على النص الإنجليزي في لقطة الشاشة دون رفعها. ويتيح «استخراج لوحة الألوان» البحث عن الصور حسب اللون. ويشرح <Link href={path("/help/images-and-videos#image-text")}>دليل الصور</Link> الأداتين.</li>
          <li><strong>القراءة دون اتصال.</strong> يحتفظ «الحفظ للقراءة دون اتصال» بنسخة مقروءة من المقالة. وبعد تخزين التطبيق مؤقتًا، يمكنك تصفح محفوظاتك والبحث فيها وقراءتها دون اتصال. راجع <Link href={path("/help/offline#available")}>ما يعمل دون اتصال</Link>.</li>
          <li><strong>نسخ احتياطية تحتفظ بها أنت.</strong> ينزّل «تصدير نسخة احتياطية» ملفًا واحدًا فيه عناصرك ووسائطك. وفي متصفح مدعوم، تحفظ النسخ الاحتياطية في مجلد نسخةً في مجلد تختاره كل 30 دقيقة تقريبًا ما دام Keepall مفتوحًا.</li>
        </ul>
        <p>بعض الميزات تستخدم الإنترنت مع ذلك. ترسل معاينات الروابط والتقاط المقالات عنوان الرابط إلى خادم Keepall، الذي يجلب الصفحة العامة. ولا تُرسل ملاحظاتك ووسومك ومجموعاتك.</p>
      </section>
      <section id="price">
        <h2>السعر</h2>
        <p>Keepall مجاني وليست له خطة مدفوعة.</p>
        <p>لدى Raindrop.io خطة مجانية فيها إشارات مرجعية ومجموعات وأجهزة غير محدودة، و100 ميغابايت من الرفع شهريًا. وتضيف Pro البحث في النص الكامل، ونسخًا دائمة من الصفحات، ونسخًا احتياطية يومية، ومساعدًا بالذكاء الاصطناعي، و10 غيغابايت من الرفع شهريًا. وتُدفع Pro شهريًا أو سنويًا. راجع <a href="https://raindrop.io/pro/buy">صفحة الخطط</a> لمعرفة السعر الحالي.</p>
      </section>
      <section id="move">
        <h2>نقل الإشارات المرجعية من Raindrop.io إلى Keepall</h2>
        <p>يصدّر Raindrop.io الإشارات المرجعية في ملف HTML بالصيغة نفسها التي تستخدمها المتصفحات. ويستورد Keepall هذه الصيغة عبر «استيراد الإشارات المرجعية من المتصفح». تصبح المجلدات في الملف مجموعات.</p>
        <ol>
          <li>في تطبيق Raindrop.io على الويب أو سطح المكتب، صدّر مجموعة أو حسابك كله بصيغة HTML. ويعرض <a href="https://help.raindrop.io/export">دليل التصدير</a> لديهم الخطوات، ويذكر أن تطبيق Android لا يدعم التصدير بعد.</li>
          <li>في Keepall، اختر «حفظ عنصر»، ثم «استيراد جماعي»، ثم «استيراد الإشارات المرجعية من المتصفح».</li>
          <li>اختر ملف HTML، ثم «استيراد الإشارات المرجعية».</li>
          <li>اقرأ إجماليات ما أُضيف ودُمج وتُخطّي، ثم افتح مجموعة مألوفة للتحقق منها.</li>
        </ol>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkImportImage} width={960} height={1116} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="نافذة استيراد الإشارات المرجعية من المتصفح مع الخيارات التي تحدد كيف تحدّث المجلدات مجموعات Keepall" />
          <figcaption>يقرأ الاستيراد نفسه ملفات التصدير من المتصفحات وملفات HTML أخرى للإشارات المرجعية.</figcaption>
        </figure>
        <p>يجلب الاستيراد العناوين والأسماء والمجلدات. احتفظ بملف التصدير من Raindrop.io حتى تتحقق من النتيجة. ويشرح <Link href={path("/help/import#bookmarks")}>دليل الاستيراد</Link> كل خيار للمجلدات.</p>
      </section>
      <section id="choose">
        <h2>أيهما تختار</h2>
        <p>اختر Raindrop.io إذا كنت تحتاج إلى إشاراتك المرجعية على عدة أجهزة، أو تريد تطبيقات أصلية للهاتف، أو تشارك مجموعات مع آخرين.</p>
        <p>اختر Keepall إذا كنت تعمل غالبًا على حاسوب واحد، ولا تريد حسابًا، وتريد أن تُخزَّن مكتبتك على جهازك. أضف <a href={CHROME_EXTENSION_URL}>إضافة Chrome</a> لحفظ الصفحات والصور والمقتطفات أثناء التصفح، وصدّر نسخة احتياطية بعد الإضافات المهمة.</p>
        <Link href="/" className="ka-button">فتح مكتبتك</Link>
      </section>
    </>
  ),
};
