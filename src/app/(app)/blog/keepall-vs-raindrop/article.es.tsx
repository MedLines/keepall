import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import bookmarkImportImage from "../../../../../public/help/bookmark-import.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall o Raindrop.io: una biblioteca en su dispositivo o marcadores en la nube",
  description: "En qué se diferencian Keepall y Raindrop.io en almacenamiento, sincronización, búsqueda y precio, y cuál se adapta a su forma de guardar.",
  eyebrow: "Comparación",
  readTime: "6 min de lectura",
  contents: [
    { href: "#storage", label: "Dónde se guardan sus elementos" },
    { href: "#raindrop", label: "En qué es mejor Raindrop.io" },
    { href: "#keepall", label: "Qué hace Keepall de otra forma" },
    { href: "#price", label: "Precio" },
    { href: "#move", label: "Traer marcadores de Raindrop.io a Keepall" },
    { href: "#choose", label: "Cuál elegir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Dos respuestas a la misma pregunta</h2>
        <p>Raindrop.io y Keepall guardan enlaces, archivos y notas que usted quiere volver a encontrar. Su mayor diferencia es dónde vive la biblioteca.</p>
        <p>Raindrop.io es un servicio en la nube con cuenta. Keepall guarda su biblioteca en el navegador de un solo dispositivo, sin cuenta. La mayoría de las demás diferencias se derivan de esa decisión.</p>
        <p>Esta comparación se basa en el sitio web y las páginas de ayuda de Raindrop.io tal como estaban en diciembre de 2026. Los planes y las funciones pueden cambiar, así que revise sus páginas antes de decidir.</p>
      </section>
      <section id="storage">
        <h2>Dónde se guardan sus elementos</h2>
        <p>Raindrop.io se describe como un servicio 100 % en la nube. Usted inicia sesión y sus marcadores están disponibles en cada dispositivo donde lo use.</p>
        <p>Keepall guarda la biblioteca en una base de datos dentro del navegador. Los enlaces, las notas, los artículos guardados, las imágenes, los videos y los documentos se quedan en ese perfil del navegador, en ese dispositivo. Cada navegador, perfil y dispositivo tiene su propia biblioteca, y no hay sincronización automática.</p>
        <p>Para mover una biblioteca de Keepall, exporte una copia de seguridad e impórtela en otro lugar. Eso copia la biblioteca una vez; no mantiene las dos sincronizadas. La <Link href={path("/help/storage-and-backups#storage")}>guía de almacenamiento</Link> lo explica en detalle.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Biblioteca de Keepall con imágenes, notas de Markdown y de texto, un enlace guardado, colecciones y etiquetas en una misma cuadrícula" />
          <figcaption>Una biblioteca de Keepall reúne enlaces, notas, imágenes y documentos. Todo se guarda en este navegador.</figcaption>
        </figure>
      </section>
      <section id="raindrop">
        <h2>En qué es mejor Raindrop.io</h2>
        <p>Si necesita los mismos marcadores en el teléfono y en la computadora, Raindrop.io lo hace por usted. Keepall no.</p>
        <ul>
          <li><strong>Sincronización y aplicaciones.</strong> Raindrop.io ofrece aplicaciones para Windows, Mac, iPhone, iPad y Android, y extensiones para Chrome, Firefox, Safari y Edge. Keepall Capture es una extensión de Chrome para computadoras. En un teléfono, usted abre Keepall en el navegador o lo añade a la pantalla de inicio.</li>
          <li><strong>Compartir y colaborar.</strong> Raindrop.io permite invitar a miembros a una colección, gratis en los planes Free y Pro. También puede decidir quién accede a una colección y publicarla como página pública. Keepall no permite compartir: es una biblioteca personal.</li>
          <li><strong>Resaltados y recordatorios.</strong> Raindrop.io incluye resaltados en su plan gratuito, y recordatorios y anotaciones en Pro. Keepall tiene una nota personal en cada elemento, pero no resaltados ni recordatorios.</li>
          <li><strong>Integraciones.</strong> Raindrop.io ofrece una API y muchas integraciones con otros servicios. Keepall no tiene ninguna. Puede conectarse a un agente de IA en su computadora.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>Qué hace Keepall de otra forma</h2>
        <p>Keepall está pensado para una persona que quiere la biblioteca en su propio dispositivo.</p>
        <ul>
          <li><strong>Sin cuenta.</strong> Abra la app y empiece a guardar. No hay registro ni contraseña.</li>
          <li><strong>Búsqueda dentro de lo guardado.</strong> La búsqueda incluye títulos, notas, etiquetas, el texto de los artículos guardados, el contenido de los documentos y el texto reconocido en imágenes. Consulte la <Link href={path("/help/search#words")}>guía de búsqueda</Link>.</li>
          <li><strong>Herramientas de imagen en el dispositivo.</strong> Leer texto reconoce texto en inglés en una captura sin subirla. Extraer paleta permite buscar imágenes por color. La <Link href={path("/help/images-and-videos#image-text")}>guía de imágenes</Link> explica ambas.</li>
          <li><strong>Lectura sin conexión.</strong> Guardar para leer sin conexión conserva una copia legible de un artículo. Cuando la app está en caché, puede explorar, buscar y leer lo guardado sin conexión. Consulte <Link href={path("/help/offline#available")}>qué funciona sin conexión</Link>.</li>
          <li><strong>Copias de seguridad que usted conserva.</strong> Exportar copia de seguridad descarga un archivo con sus elementos y archivos multimedia. En un navegador compatible, las copias en carpeta guardan una copia en la carpeta que usted elija, aproximadamente cada 30 minutos mientras Keepall está abierto.</li>
        </ul>
        <p>Algunas funciones usan internet. Las vistas previas de enlaces y la captura de artículos envían la dirección del enlace al servidor de Keepall, que obtiene la página pública. No se envían sus notas, etiquetas ni colecciones.</p>
      </section>
      <section id="price">
        <h2>Precio</h2>
        <p>Keepall es gratuito y no tiene plan de pago.</p>
        <p>Raindrop.io tiene un plan gratuito con marcadores, colecciones y dispositivos ilimitados, y 100 MB de subidas al mes. Pro añade búsqueda de texto completo, copias permanentes de las páginas, copias de seguridad diarias, un asistente de IA y 10 GB de subidas al mes. Pro se paga por mes o por año. Consulte su <a href="https://raindrop.io/pro/buy">página de planes</a> para ver el precio actual.</p>
      </section>
      <section id="move">
        <h2>Traer marcadores de Raindrop.io a Keepall</h2>
        <p>Raindrop.io exporta los marcadores en un archivo HTML con el mismo formato que usan los navegadores. Keepall importa ese formato con Importar marcadores del navegador. Las carpetas del archivo se convierten en colecciones.</p>
        <ol>
          <li>En la app web o de escritorio de Raindrop.io, exporte una colección o toda su cuenta como HTML. Su <a href="https://help.raindrop.io/export">guía de exportación</a> muestra los pasos e indica que la app de Android aún no puede exportar.</li>
          <li>En Keepall, elija Guardar elemento, luego Importación en lote e Importar marcadores del navegador.</li>
          <li>Seleccione el archivo HTML y elija Importar marcadores.</li>
          <li>Lea los totales de añadidos, combinados y omitidos, y abra una colección conocida para revisarla.</li>
        </ol>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkImportImage} width={960} height={1116} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Cuadro de importación de marcadores del navegador con las opciones que deciden cómo las carpetas actualizan las colecciones de Keepall" />
          <figcaption>La misma importación lee exportaciones de navegadores y otros archivos HTML de marcadores.</figcaption>
        </figure>
        <p>La importación trae direcciones, títulos y carpetas. Conserve su exportación de Raindrop.io hasta revisar el resultado. La <Link href={path("/help/import#bookmarks")}>guía de importación</Link> explica cada opción de carpetas.</p>
      </section>
      <section id="choose">
        <h2>Cuál elegir</h2>
        <p>Elija Raindrop.io si necesita sus marcadores en varios dispositivos, quiere aplicaciones nativas para el teléfono o comparte colecciones con otras personas.</p>
        <p>Elija Keepall si trabaja sobre todo en una computadora, no quiere una cuenta y quiere su biblioteca guardada en su dispositivo. Añada la <a href={CHROME_EXTENSION_URL}>extensión de Chrome</a> para guardar páginas, imágenes y fragmentos mientras navega, y exporte una copia de seguridad después de añadir cosas importantes.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
