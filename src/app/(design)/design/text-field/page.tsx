import type { Metadata } from "next";
import { SearchIcon } from "@/components/ui/primitives/icons";
import { TextField } from "@/components/ui/primitives/text-field";
import { DEFAULT_SHORTCUTS, shortcutLabel } from "@/domain/keyboard-shortcuts";
import { getTranslations } from "@/i18n/server";
import { DesignShell, designMetadata } from "../design-shell";
import { DesignExample, DesignSection, ExampleGrid } from "../design-section";
import { DesignUsage } from "../design-usage";
import { getDesignTranslations } from "@/i18n/design";

export function generateMetadata(): Metadata {
  return designMetadata("text-field", getDesignTranslations()("textField.lede"));
}

/** A compact dialog's field width (ModalDialog max-w-120 less its padding). */
const DIALOG_FIELD = "w-full max-w-108";

export default function TextFieldPage() {
  const t = getDesignTranslations();
  const edit = getTranslations("en", "ItemEditDialog");
  const pack = getTranslations("en", "ContextPackDialog");
  const doc = getTranslations("en", "DocumentEditDialog");
  const topBar = getTranslations("en", "LibraryTopBar");
  const section = (id: "inApp" | "bare") =>
    ({ id, title: t(`textField.sections.${id}.title`), description: t(`textField.sections.${id}.description`) });

  return (
    <DesignShell slug="text-field" title={t("pages.textField")} lede={t("textField.lede")}>
      <DesignSection {...section("inApp")}>
        <ExampleGrid className="sm:grid-cols-2">
          {/* item-edit-dialog.tsx */}
          <DesignExample label={t("textField.captions.editTitle")}>
            <TextField label={edit("titleField")} defaultValue={t("samples.title")} className={DIALOG_FIELD} />
          </DesignExample>
          {/* item-edit-dialog.tsx, SourceUrlField */}
          <DesignExample label={t("textField.captions.linkUrl")}>
            <TextField label={edit("url")} inputMode="url" defaultValue="" hint={edit("savesAsNote")} className={DIALOG_FIELD} />
          </DesignExample>
          {/* context-pack-dialog.tsx */}
          <DesignExample label={t("textField.captions.packName")}>
            <TextField label={pack("packName")} defaultValue={t("textField.samplePack")} maxLength={120}
              hint={pack("downloadsAs", { fileName: t("textField.sampleFile") })} className={DIALOG_FIELD} />
          </DesignExample>
          {/* document-edit-dialog.tsx */}
          <DesignExample label={t("textField.captions.documentSaving")}>
            <TextField label={doc("titleLabel")} defaultValue={t("textField.sampleDocument")} disabled className={DIALOG_FIELD} />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection {...section("bare")}>
        <ExampleGrid>
          {/* library-top-bar.tsx: the same markup and classes as the library's search box. */}
          <DesignExample label={t("textField.captions.search")}>
            <div className="relative min-w-35 flex-1 sm:max-w-62.5">
              <label className="sr-only" htmlFor="design-library-search">{topBar("search")}</label>
              <span className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-text-secondary"><SearchIcon className="size-4" /></span>
              <input id="design-library-search" type="search" placeholder={topBar("searchLibrary")} className="ui-field ui-field-lg w-full ps-10 pe-11 text-sm" />
              <kbd aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 max-w-[40%] -translate-y-1/2 truncate text-2xs text-text-secondary">{shortcutLabel(DEFAULT_SHORTCUTS.search)}</kbd>
            </div>
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="unused" title={t("unused.title")} description={t("unused.description")}>
        <ExampleGrid>
          <DesignExample label={t("textField.captions.sizes")}>
            <TextField size="sm" label={t("textField.sizeSm")} className="w-full max-w-60" />
            <TextField size="md" label={t("textField.sizeMd")} className="w-full max-w-60" />
          </DesignExample>
        </ExampleGrid>
      </DesignSection>

      <DesignSection id="usage" title={t("usage.title")} description={t("usage.description")}>
        <DesignUsage useLabel={t("usage.use")} use={t("textField.use")} insteadLabel={t("usage.instead")} instead={t("textField.instead")} />
      </DesignSection>
    </DesignShell>
  );
}
