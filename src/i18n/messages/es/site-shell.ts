import type { CatalogueOf } from "../en";
import type { siteShellMessages as english } from "../en/site-shell";

/** Spanish text for ../en/site-shell.ts, key for key. */
export const siteShellMessages: CatalogueOf<typeof english> = {
  SiteShell: {
    skipToContent: "Saltar al contenido",
    homeLabel: "Inicio de Keepall",
    mainNavigation: "Navegación principal",
    features: "Funciones",
    extension: "Extensión",
    install: "Instalar",
    help: "Ayuda",
    blog: "Blog",
    contact: "Contacto",
    openAppLabel: "Abrir Keepall",
    openApp: "Abrir <app>Keepall</app>",
    footerNavigation: "Navegación del pie de página",
    about: "Acerca de",
    changelog: "Novedades",
    privacy: "Privacidad",
    licenses: "Licencias",
    storageAndBackups: "Almacenamiento y copias de seguridad",
    extensionPrivacy: "Privacidad de la extensión",
    chromeExtension: "Extensión de Chrome ↗",
    footerTagline: "Su biblioteca se queda en su dispositivo.",
    /** Alt text of the shared Open Graph and Twitter image (public/opengraph-image.png). */
    shareImageAlt: "Keepall, una biblioteca personal para enlaces, notas, imágenes, videos y documentos, con una vista de la app",
  },
};
