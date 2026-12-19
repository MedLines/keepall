import Image from "next/image";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * Arabic translation of ./article.tsx, mapped in ../articles.ts. Product names and names shown in the English
 * screenshots stay in Latin script.
 */
export const article: BlogArticleContent = {
  title: "Keepall أم mymind: نظّم مكتبتك بنفسك أو دع الذكاء الاصطناعي يرتبها",
  description: "كيف يختلف Keepall وmymind في التنظيم والبحث والتخزين والمنصات والسعر، ولمن يناسب كل منهما.",
  eyebrow: "مقارنة",
  readTime: "6 دقائق للقراءة",
  contents: [
    { href: "#organize", label: "ترتيب بالذكاء الاصطناعي أم بيدك" },
    { href: "#search", label: "البحث والصور" },
    { href: "#storage", label: "أين تُحفظ محفوظاتك" },
    { href: "#price", label: "السعر" },
    { href: "#move", label: "الانتقال من mymind إلى Keepall" },
    { href: "#choose", label: "أيهما تختار" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>مساحتان خاصتان بطريقتين مختلفتين</h2>
        <p>mymind وKeepall مساحتان شخصيتان للروابط والملاحظات والصور والمقالات. ولا يملك أي منهما ميزات اجتماعية.</p>
        <p>يختلفان في أمرين. في خطط mymind التي تتضمن الذكاء الاصطناعي، يرتب الذكاء الاصطناعي محفوظاتك ويضع لها وسومًا، ويزامنها mymind بين أجهزتك. أما Keepall فيترك التنظيم لك ويحفظ المكتبة على جهاز واحد.</p>
        <p>تعتمد هذه المقارنة على موقع mymind وصفحات المساعدة الخاصة به كما كانت في ديسمبر 2026. راجع صفحاتهم قبل أن تقرر.</p>
      </section>
      <section id="organize">
        <h2>ترتيب بالذكاء الاصطناعي أم بيدك</h2>
        <p>يقول mymind إن «المجلدات ماتت». في خطتي Student of Life وMastermind، يضع الذكاء الاصطناعي وسومًا لما تحفظه ويجمعه مع ما يشبهه، بما في ذلك وسم الصور بالذكاء الاصطناعي وSmart Spaces التي تجمع المحفوظات المترابطة. وتنفرد خطة Mastermind بملخصات الذكاء الاصطناعي للمقالات وملفات PDF. أما خطة The Bookmarker فليس فيها أي ميزات للذكاء الاصطناعي.</p>
        <p>لا يضع Keepall وسومًا تلقائيًا. أنت ترتب محفوظاتك في مجموعات وتضيف الوسوم بنفسك، وتنتظر المحفوظات الجديدة في «غير مصنّفة» حتى تقرر. هذا يتطلب جهدًا أكبر، لكن البنية تكون هي التي اخترتها ويمكنك توقعها.</p>
        <p>إذا أردت مساعدة، يمكنك <Link href={path("/help/ai-agents#connect")}>توصيل وكيل ذكاء اصطناعي</Link> مثل Claude Code أو Codex. يستطيع البحث في مكتبتك واقتراح وسوم أو مجموعات. وتنتظر تغييراته مراجعتك افتراضيًا. وما يقرؤه الوكيل يُرسل إلى مزوّد الذكاء الاصطناعي الخاص به.</p>
      </section>
      <section id="search">
        <h2>البحث والصور</h2>
        <p>يصف mymind البحث بالكلمة المفتاحية أو اللون أو العلامة التجارية أو التاريخ. وتتضمن خطتا Student of Life وMastermind التعرف على النص في الصور.</p>
        <p>يبحث Keepall في العناوين والملاحظات والوسوم والمقالات المحفوظة ومحتوى المستندات والنص المتعرَّف عليه في الصور. ويتعرّف «قراءة النص» على النص الإنجليزي في لقطة الشاشة على جهازك دون رفع الصورة. وبعد «استخراج لوحة الألوان» يمكنك البحث عن الصور حسب اللون، مثل color:red. راجع <Link href={path("/help/search#colors")}>دليل البحث</Link>.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="بحث Keepall عن field notes يعثر على عنوان وملف Markdown ونص متعرَّف عليه في صورة ومحتوى ملف PDF" />
          <figcaption>بحث واحد يعثر على الكلمات في العناوين ومحتوى الملفات والنص المقروء من صورة.</figcaption>
        </figure>
        <p>في Keepall، لا يبدأ التعرف على النص وتحليل الألوان إلا عندما تختارهما لصورة. فهما ليسا تلقائيين.</p>
      </section>
      <section id="storage">
        <h2>أين تُحفظ محفوظاتك</h2>
        <p>mymind خدمة بحساب تتزامن بين الأجهزة. ويوفّر تطبيقات لأنظمة iPhone وAndroid وmacOS، وإضافات لمتصفحات Chrome وBrave وEdge وSafari. ويتعهد بيانه بعدم وجود إعلانات أو تعاون.</p>
        <p>يخزّن Keepall المكتبة في متصفحك على جهاز واحد، دون حساب. لكل متصفح وجهاز مكتبته الخاصة، ولا توجد مزامنة تلقائية. تعمل <a href={CHROME_EXTENSION_URL}>إضافة Chrome</a> على الحواسيب. وعلى الهاتف، تفتح Keepall في المتصفح أو <Link href={path("/help/install-keepall#choose")}>تضيفه إلى الشاشة الرئيسية</Link>.</p>
        <p>لأن المكتبة على جهازك، فالنسخ الاحتياطية مسؤوليتك. ينزّل «تصدير نسخة احتياطية» في «الإعدادات» ملفًا واحدًا فيه عناصرك ووسائطك. ويشرح <Link href={path("/help/storage-and-backups#download")}>دليل النسخ الاحتياطي</Link> كيف تحتفظ بنسخة في مكان آخر.</p>
      </section>
      <section id="price">
        <h2>السعر</h2>
        <p>Keepall مجاني.</p>
        <p>يعرض mymind أربع خطط في صفحة الأسعار. The Bookmarker بسعر 4.99 دولار شهريًا، دون ميزات الذكاء الاصطناعي. وStudent of Life بسعر 7.99 دولار شهريًا أو 79 دولارًا سنويًا. وMastermind بسعر 12.99 دولار شهريًا أو 129 دولارًا سنويًا. ولا حد لعدد البطاقات في الخطط الثلاث الأولى. وتظهر خطة رابعة، Newton، على أنها غير متاحة بعد. راجع <a href="https://mymind.com/pricing">صفحة الأسعار</a> لمعرفة التفاصيل الحالية.</p>
      </section>
      <section id="move">
        <h2>الانتقال من mymind إلى Keepall</h2>
        <p>يبدأ <a href="https://mymind.helpscoutdocs.com/article/18-can-i-export">التصدير من mymind</a> من صفحة الحساب، في Chrome أو Edge على الحاسوب. ويحفظ صورك وملفات PDF كملفات في مجلد تختاره. أما ملاحظاتك واقتباساتك وروابطك وتظليلاتك فتذهب إلى ملف واحد، cards.csv.</p>
        <ol>
          <li>صدّر محتواك من mymind إلى مجلد جديد فارغ.</li>
          <li>في Keepall، اختر «حفظ عنصر»، ثم «استيراد جماعي»، ثم «استيراد مجلد».</li>
          <li>اختر مجلد التصدير، ثم «حفظ».</li>
        </ol>
        <p>يستورد Keepall الصور وملفات PDF. ولا يستطيع استيراد cards.csv، لذا يجب حفظ الروابط والملاحظات الموجودة فيه من جديد. ويشرح <Link href={path("/help/import#images")}>دليل الاستيراد</Link> استيراد المجلدات.</p>
      </section>
      <section id="choose">
        <h2>أيهما تختار</h2>
        <p>اختر mymind إذا أردت أن ترتب خطة بالذكاء الاصطناعي محفوظاتك وتضع لها وسومًا، أو كنت تستخدم iPhone أو هاتف Android بقدر ما تستخدم الحاسوب، أو أردت ملخصات الذكاء الاصطناعي في Mastermind.</p>
        <p>اختر Keepall إذا كنت تفضّل تنظيم مكتبتك بنفسك، وتعمل غالبًا على حاسوب واحد، وتريدها مجانية وعلى جهازك.</p>
        <Link href="/" className="ka-button">فتح مكتبتك</Link>
      </section>
    </>
  ),
};
