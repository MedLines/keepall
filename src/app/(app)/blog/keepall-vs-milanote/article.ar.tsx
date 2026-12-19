import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * Arabic translation of ./article.tsx, mapped in ../articles.ts. Product names and names shown in the English
 * screenshots stay in Latin script.
 */
export const article: BlogArticleContent = {
  title: "Keepall أم Milanote: لوحات لمشروع أم مكتبة لمراجعك",
  description: "كيف يختلف Keepall وMilanote للمصممين الذين يجمعون مراجع بصرية: اللوحات والتعاون والبحث والعمل دون اتصال والسعر ونقل عملك.",
  eyebrow: "مقارنة",
  readTime: "6 دقائق للقراءة",
  contents: [
    { href: "#boards", label: "لوحات أم مكتبة" },
    { href: "#milanote", label: "أين يتفوق Milanote" },
    { href: "#keepall", label: "ما الذي يفعله Keepall بشكل مختلف" },
    { href: "#price", label: "السعر" },
    { href: "#move", label: "الانتقال من Milanote إلى Keepall" },
    { href: "#choose", label: "أيهما تختار" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>أحدهما يرتب الأفكار، والآخر يخزّن ما تجده.</h2>
        <p>Milanote أداة لتنظيم المشاريع الإبداعية. تضع الملاحظات والصور والروابط والملفات والرسومات على لوحات، وتشارك هذه اللوحات مع آخرين.</p>
        <p>أما Keepall فمكتبة شخصية للمراجع. يحفظ الصور والروابط والملاحظات والمقالات المحفوظة والمستندات في متصفحك على جهاز واحد، لتجدها لاحقًا.</p>
        <p>تعتمد هذه المقارنة على موقع Milanote وصفحات المساعدة الخاصة به كما كانت في ديسمبر 2026. راجع صفحاتهم قبل أن تقرر.</p>
      </section>
      <section id="boards">
        <h2>لوحات أم مكتبة</h2>
        <p>في Milanote، ترتب الأشياء حيث تريد على اللوحة. ويمكن للوحة الإلهام أن تعرض الصور والملاحظات وأفكار الألوان جنبًا إلى جنب، بالتخطيط الذي تختاره. فاللوحة نفسها هي العمل.</p>
        <p>لا يملك Keepall لوحة حرة. تظهر العناصر في شبكة أو قائمة، مجمّعة حسب المجموعات والوسوم. يمكنك مقارنة المراجع داخل مجموعة، لكن لا يمكنك وضعها حيث تشاء.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="نظرة عامة على المجموعات في Keepall مع معاينات مجلدات Design Inspiration وQuiet spaces وWeekend projects" />
          <figcaption>يجمع Keepall المراجع في مجموعات. ويعرضها في شبكة أو قائمة، لا على لوحة.</figcaption>
        </figure>
      </section>
      <section id="milanote">
        <h2>أين يتفوق Milanote</h2>
        <ul>
          <li><strong>التخطيط البصري.</strong> تتيح لك اللوحات بناء لوحة إلهام أو تخطيط مشروع كامل. لا يستطيع Keepall ذلك.</li>
          <li><strong>التعاون.</strong> يمكنك دعوة أشخاص لتعديل لوحة أو التعليق عليها أو عرضها. وفي الخطة المجانية لوحات مشتركة غير محدودة. لا يوفّر Keepall المشاركة.</li>
          <li><strong>الأجهزة.</strong> Milanote خدمة بحساب، لها تطبيقات للهاتف وتطبيق لسطح المكتب وأداة لقص المحتوى من الويب. وتكون لوحاتك على كل جهاز تسجّل الدخول فيه. أما Keepall فيحفظ مكتبة واحدة لكل متصفح ولا يزامنها.</li>
          <li><strong>التصدير للعرض.</strong> تُصدَّر اللوحة بصيغة PDF أو PNG أو مستند Word أو Markdown أو نص عادي. ويمكنك أيضًا تنزيل صورها وملفاتها في ملف ZIP.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>ما الذي يفعله Keepall بشكل مختلف</h2>
        <ul>
          <li><strong>بلا حساب وبلا حد للعناصر.</strong> لا توجد في Keepall حدود للخطط. يحدد متصفحك المساحة التي يمكن للمكتبة استخدامها، وتعرض «الإعدادات» التقدير.</li>
          <li><strong>بحث داخل محفوظاتك.</strong> يشمل البحث العناوين وملاحظاتك والوسوم ونص ملفات PDF وMarkdown والنص المتعرَّف عليه في الصور والمقالات التي حفظتها للقراءة دون اتصال. راجع <Link href={path("/help/search#words")}>دليل البحث</Link>.</li>
          <li><strong>أدوات الصور على جهازك.</strong> يأخذ «استخراج لوحة الألوان» حتى ستة ألوان من الصورة، ثم يمكنك البحث حسب اللون، مثل color:blue. ويتعرّف «قراءة النص» على النص الإنجليزي في لقطة الشاشة دون رفعها.</li>
          <li><strong>دون اتصال.</strong> بعد تخزين التطبيق مؤقتًا، يمكنك تصفح محفوظاتك والبحث فيها وقراءتها دون اتصال. وتقول صفحة المساعدة في Milanote إن تطبيقاته للهاتف تحتاج إلى اتصال بالإنترنت لعرض اللوحات وتعديلها.</li>
          <li><strong>وكلاء الذكاء الاصطناعي.</strong> يمكنك <Link href={path("/help/ai-agents#connect")}>توصيل وكيل</Link> مثل Claude Code أو Codex للبحث في مراجعك واقتراح وسوم أو مجموعات. وتنتظر تغييراته مراجعتك افتراضيًا. وتمر الطلبات عبر مُرحِّل Keepall مشفرة من طرف إلى طرف.</li>
        </ul>
        <p>لأن المكتبة على جهازك، فأنت من يحتفظ بالنسخ الاحتياطية. ينزّل «تصدير نسخة احتياطية» في «الإعدادات» ملفًا واحدًا فيه عناصرك وصورك. راجع <Link href={path("/help/storage-and-backups#download")}>دليل النسخ الاحتياطي</Link>.</p>
      </section>
      <section id="price">
        <h2>السعر</h2>
        <p>Keepall مجاني وليست له خطة مدفوعة.</p>
        <p>تتضمن الخطة المجانية في Milanote 100 ملاحظة أو صورة أو رابط، و10 ملفات مرفوعة، ولوحات مشتركة غير محدودة. والخطة المدفوعة بسعر 9.99 دولار للشخص شهريًا عند الدفع السنوي، أو 12.50 دولار عند الدفع الشهري، دون حدود للملاحظات أو الملفات المرفوعة. وتظهر خطة للفرق بسعر 49 دولارًا شهريًا عند الدفع السنوي. راجع <a href="https://milanote.com/plans">صفحة الخطط</a> لمعرفة التفاصيل الحالية.</p>
      </section>
      <section id="move">
        <h2>الانتقال من Milanote إلى Keepall</h2>
        <p>يبدأ <a href="https://help.milanote.com/en/articles/111395-exporting-your-work">التصدير من Milanote</a> من قائمة Export أعلى يمين اللوحة. ولا يمكن تصدير لوحة Home.</p>
        <ol>
          <li>افتح لوحة واختر Generate ZIP من قائمة Export. يرسل إليك Milanote رسالة بريد إلكتروني عندما يصبح الملف جاهزًا.</li>
          <li>فك ضغط الملف في مجلد جديد فارغ.</li>
          <li>في Keepall، اختر «حفظ عنصر»، ثم «استيراد جماعي»، ثم «استيراد مجلد».</li>
          <li>اختر المجلد، ثم «حفظ». يصبح اسمه اسم المجموعة.</li>
        </ol>
        <p>لنص اللوحة، صدّره بصيغة Markdown. يستورد Keepall ملف .md كمستند Markdown يمكنك قراءته والبحث فيه. ولا تصبح الروابط داخله عناصر روابط منفصلة، لذا احفظ ما تحتاجه منها من جديد، مثلًا عبر <a href={CHROME_EXTENSION_URL}>إضافة Chrome</a>. ويشرح <Link href={path("/help/import#images")}>دليل الاستيراد</Link> استيراد المجلدات.</p>
      </section>
      <section id="choose">
        <h2>أيهما تختار</h2>
        <p>اختر Milanote إذا كنت تحتاج إلى تخطيط مشروع بصريًا، أو مشاركة اللوحات مع العملاء، أو العمل عليها مع فريق.</p>
        <p>اختر Keepall إذا أردت مكانًا خاصًا تحتفظ فيه بكل مرجع تجده، وتبحث فيه لاحقًا حسب ملاحظاتك أو اللون أو النص في الصورة، وتستخدمه مجانًا دون حساب. ويمكنك أيضًا استخدام الاثنين: Keepall للجمع، وMilanote لترتيب مشروع.</p>
        <Link href="/" className="ka-button">فتح مكتبتك</Link>
      </section>
    </>
  ),
};
