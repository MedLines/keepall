import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import backupImage from "../../../../../public/marketing/app-backup.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * Arabic translation of ./article.tsx, mapped in ../articles.ts. Names shown in the English screenshots stay in
 * Latin script.
 */
export const article: BlogArticleContent = {
  title: "مدير إشارات مرجعية يحفظ مكتبتك على جهازك",
  description: "ماذا يعني أن تحفظ الإشارات المرجعية والملاحظات والملفات في متصفحك، وما الذي تتخلى عنه، وكيف يتعامل Keepall مع النسخ الاحتياطية.",
  eyebrow: "محلي أولًا",
  readTime: "5 دقائق للقراءة",
  contents: [
    { href: "#local", label: "ماذا يعني «محلي» هنا" },
    { href: "#why", label: "لماذا تبقيها على جهازك" },
    { href: "#tradeoffs", label: "ما الذي تتخلى عنه" },
    { href: "#internet", label: "ما الذي لا يزال يستخدم الإنترنت" },
    { href: "#backup", label: "احتفظ بنسخة احتياطية" },
    { href: "#start", label: "ابدأ مكتبتك" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>مكتبة بلا حساب</h2>
        <p>تخزّن معظم برامج إدارة الإشارات المرجعية محفوظاتك على خوادمها. تسجّل الدخول، وتحفظ الخدمة مكتبتك نيابةً عنك.</p>
        <p>يعمل Keepall بالعكس. تُخزَّن روابطك وملاحظاتك ومقالاتك وصورك وفيديوهاتك ومستنداتك في متصفحك، على جهازك. لا حاجة إلى إنشاء حساب أو تسجيل الدخول.</p>
      </section>
      <section id="local">
        <h2>ماذا يعني «محلي» هنا</h2>
        <p>يخزّن Keepall المكتبة في IndexedDB، وهي قاعدة بيانات مدمجة في المتصفح. كل ما تحفظه يذهب إليها، بما في ذلك المجموعات والوسوم والملاحظات الشخصية.</p>
        <p>لكل متصفح وملف تعريف وجهاز مكتبته الخاصة. فالمكتبة في Chrome على حاسوبك المحمول منفصلة عن المكتبة في Safari على هاتفك. ولا يُنسخ شيء بينهما تلقائيًا.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="مكتبة Keepall فيها صور وملاحظات وروابط مرتبة في مجموعات ووسوم" />
          <figcaption>كل ما في هذه المكتبة، بما في ذلك الصور والملفات، مخزّن في المتصفح.</figcaption>
        </figure>
      </section>
      <section id="why">
        <h2>لماذا تبقيها على جهازك</h2>
        <ul>
          <li><strong>تعمل دون اتصال.</strong> بعد تخزين التطبيق مؤقتًا، يمكنك تصفح مكتبتك والبحث فيها وتعديلها دون اتصال. وتبقى المقالات المحفوظة والملاحظات والمستندات والصور والفيديوهات المحلية متاحة. راجع <Link href={path("/help/offline#available")}>ما يعمل دون اتصال</Link>.</li>
          <li><strong>لا حساب تديره.</strong> لا كلمة مرور تنساها ولا خدمة تسجّل الدخول إليها. وKeepall مجاني.</li>
          <li><strong>البحث يجري على جهازك.</strong> يبحث Keepall في العناوين والملاحظات والوسوم والمقالات المحفوظة ومحتوى المستندات داخل المتصفح. ويتعرّف «قراءة النص» على النص الإنجليزي في لقطات الشاشة دون رفع الصورة.</li>
          <li><strong>نسختك ملف تحتفظ به أنت.</strong> النسخة الاحتياطية ملف واحد فيه كل عناصرك ووسائطك. وأنت تقرر أين تضعه.</li>
        </ul>
      </section>
      <section id="tradeoffs">
        <h2>ما الذي تتخلى عنه</h2>
        <p>للمكتبة المحلية تكاليف حقيقية، ومن الأفضل أن تعرفها قبل أن تبني واحدة.</p>
        <ul>
          <li><strong>لا مزامنة.</strong> لا تنتقل مكتبتك معك إلى جهاز آخر. تنقل النسخة الاحتياطية نسخة مرة واحدة، ثم تتغير المكتبتان كل على حدة.</li>
          <li><strong>قد يحذف المتصفح البيانات.</strong> مسح بيانات الموقع يمسح المكتبة. وعلى الهاتف، قد يحذفها المتصفح أيضًا عند نفاد المساحة. يطلب Keepall من المتصفح حماية تخزينه، لكن القرار للمتصفح.</li>
          <li><strong>لا مشاركة.</strong> Keepall مكتبة شخصية. لا توجد مجموعات مشتركة ولا صفحات عامة.</li>
          <li><strong>إضافة واحدة.</strong> Keepall Capture إضافة Chrome للحواسيب. وعلى الهاتف، تحفظ داخل التطبيق.</li>
        </ul>
        <p>إذا كنت تحتاج إلى المكتبة نفسها على عدة أجهزة كل يوم، فستناسبك أكثر خدمة سحابية فيها مزامنة.</p>
      </section>
      <section id="internet">
        <h2>ما الذي لا يزال يستخدم الإنترنت</h2>
        <p>التخزين المحلي لا يعني أن Keepall لا يتصل بالإنترنت أبدًا. فتح الموقع الأصلي يحتاج إلى اتصال. وترسل معاينات الروابط و«الحفظ للقراءة دون اتصال» عنوان الرابط إلى خادم Keepall، الذي يطلب الصفحة العامة. ولا تتضمن هذه الطلبات ملاحظاتك أو وسومك أو مجموعاتك.</p>
        <p>يفصّل <Link href={path("/help/storage-and-backups#previews")}>دليل التخزين</Link> كل طلب، وتغطي <Link href={path("/privacy")}>صفحة الخصوصية</Link> الباقي.</p>
      </section>
      <section id="backup">
        <h2>احتفظ بنسخة احتياطية</h2>
        <p>لأنه لا أحد غيرك يحتفظ بنسخة، فالنسخ الاحتياطية مسؤوليتك. ويوفّر Keepall طريقتين لإنشائها.</p>
        <p>ينزّل «تصدير نسخة احتياطية» ملف .keepall.zip فيه عناصرك ووسائطك والمهملات. احتفظ به خارج المتصفح، مثل قرص آخر أو خدمة تخزين. النسخ الاحتياطية غير مشفّرة، لذا ضعها حيث لا يستطيع غيرك قراءتها.</p>
        <p>في متصفح مدعوم، تحفظ النسخ الاحتياطية في مجلد نسخةً جديدة في مجلد تختاره. وما دام Keepall مفتوحًا، يحفظ التغييرات كل 30 دقيقة تقريبًا ويحتفظ بآخر ثلاث نسخ.</p>
        <figure className="kb-figure kb-figure-reader">
          <Image src={backupImage} width={1152} height={1144} sizes="(max-width: 700px) calc(100vw - 64px), 620px" alt="إعدادات النسخ الاحتياطي مع Export backup وImport backup وChoose backup folder للنسخ الاحتياطية في مجلد" />
          <figcaption>التصدير ينشئ ملفًا واحدًا. والنسخ الاحتياطية في مجلد تحتفظ بآخر ثلاث نسخ في مجلد على هذا الجهاز.</figcaption>
        </figure>
        <p>لاستعادة مكتبتك أو نقلها، اختر «استيراد نسخة احتياطية» في متصفح آخر، ثم «دمج» أو «استبدال المكتبة». ويعرض <Link href={path("/help/storage-and-backups#restore")}>دليل الاستعادة</Link> كل خطوة.</p>
      </section>
      <section id="start">
        <h2>ابدأ مكتبتك</h2>
        <p>افتح Keepall في المتصفح الذي تريد أن تحتفظ فيه بمكتبتك. ولإحضار ما لديك بالفعل، <Link href={path("/help/import#bookmarks")}>استورد الإشارات المرجعية من متصفحك</Link>.</p>
        <p>على الحاسوب، أضف <a href={CHROME_EXTENSION_URL}>إضافة Chrome</a> لحفظ الصفحات والصور والمقتطفات أثناء التصفح. ويشرح <Link href={path("/help/chrome-capture#install")}>دليل الإضافة</Link> طريقة الإعداد. وعلى الهاتف، <Link href={path("/help/install-keepall#choose")}>أضف Keepall إلى الشاشة الرئيسية</Link> قبل أن تبدأ الحفظ.</p>
        <Link href="/" className="ka-button">فتح مكتبتك</Link>
      </section>
    </>
  ),
};
