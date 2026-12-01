import type { CatalogueOf } from "../en";
import type { siteLicensesMessages as english } from "../en/site-licenses";

/** Arabic text for ../en/site-licenses.ts, key for key. */
export const siteLicensesMessages: CatalogueOf<typeof english> = {
  SiteLicenses: {
    metaTitle: "تراخيص البرمجيات مفتوحة المصدر · Keepall",
    metaDescription: "الحزم والخطوط والملفات مفتوحة المصدر التي يوزّعها Keepall، مع نص الترخيص والإشعارات لكلٍّ منها.",
    eyebrow: "شكر وتقدير",
    title: "تراخيص البرمجيات مفتوحة المصدر",
    description: "بُني Keepall على برمجيات مفتوحة المصدر. إليك كل حزمة وخط وملف يوزّعه هذا الموقع، مع ترخيصه.",
    ownLicense: "شيفرة Keepall نفسها منشورة بموجب <license>رخصة MIT</license>. وتحمل إضافة Chrome إشعارات الشيفرة التي تضمّها في ملفها THIRD_PARTY_NOTICES.txt.",
    summary: "يتضمن هذا الإصدار {packages, plural, zero {# حزمة} one {حزمة واحدة} two {حزمتين} few {# حزم} many {# حزمة} other {# حزمة}} و{files, plural, zero {# مكوّن} one {مكوّنًا واحدًا} two {مكوّنين} few {# مكوّنات} many {# مكوّنًا} other {# مكوّن}} منسوخة أو مُجمّعة داخلها، بموجب {licenses, plural, zero {# ترخيص} one {ترخيص واحد} two {ترخيصين} few {# تراخيص} many {# ترخيصًا} other {# ترخيص}}. يرتبط كل اسم بصفحة مشروعه.",
    licensesNav: "التراخيص في هذا الإصدار",
    groupCount: "{count, plural, zero {# عنصر} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}}",
    version: "الإصدار {version}",
    licenseText: "نص الترخيص",
    sharedLicenseText: "نص ترخيص مشترك بين {count, plural, zero {# عنصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}",
    noticeText: "ملف NOTICE",
  },
};
