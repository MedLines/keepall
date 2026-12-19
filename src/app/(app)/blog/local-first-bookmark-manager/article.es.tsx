import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import backupImage from "../../../../../public/marketing/app-backup.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Un gestor de marcadores que guarda su biblioteca en su dispositivo",
  description: "Qué significa guardar marcadores, notas y archivos en su propio navegador, qué se pierde y cómo maneja Keepall las copias de seguridad.",
  eyebrow: "Primero local",
  readTime: "5 min de lectura",
  contents: [
    { href: "#local", label: "Qué significa «local» aquí" },
    { href: "#why", label: "Por qué guardarla en su dispositivo" },
    { href: "#tradeoffs", label: "Qué se pierde" },
    { href: "#internet", label: "Qué sigue usando internet" },
    { href: "#backup", label: "Guardar una copia de seguridad" },
    { href: "#start", label: "Empezar una biblioteca" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Una biblioteca sin cuenta</h2>
        <p>La mayoría de los gestores de marcadores guardan lo suyo en sus servidores. Usted inicia sesión y el servicio guarda su biblioteca.</p>
        <p>Keepall funciona al revés. Sus enlaces, notas, artículos, imágenes, videos y documentos se guardan en su navegador, en su dispositivo. No hay que crear una cuenta ni iniciar sesión.</p>
      </section>
      <section id="local">
        <h2>Qué significa «local» aquí</h2>
        <p>Keepall guarda la biblioteca en IndexedDB, una base de datos integrada en el navegador. Todo lo que guarda va ahí, incluidas las colecciones, las etiquetas y las notas personales.</p>
        <p>Cada navegador, perfil y dispositivo tiene su propia biblioteca. Una biblioteca en Chrome en su portátil es distinta de la de Safari en su teléfono. Nada se copia entre ellas automáticamente.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Biblioteca de Keepall con imágenes, notas y enlaces ordenados en colecciones y etiquetas" />
          <figcaption>Todo lo que hay en esta biblioteca, imágenes y archivos incluidos, se guarda en el navegador.</figcaption>
        </figure>
      </section>
      <section id="why">
        <h2>Por qué guardarla en su dispositivo</h2>
        <ul>
          <li><strong>Funciona sin conexión.</strong> Cuando la app está en caché, puede explorar, buscar y editar su biblioteca sin conexión. Los artículos guardados, las notas, los documentos, las imágenes y los videos locales siguen disponibles. Consulte <Link href={path("/help/offline#available")}>qué funciona sin conexión</Link>.</li>
          <li><strong>Ninguna cuenta que administrar.</strong> No hay contraseña que olvidar ni servicio donde iniciar sesión. Keepall es gratuito.</li>
          <li><strong>La búsqueda ocurre en su dispositivo.</strong> Keepall busca en títulos, notas, etiquetas, artículos guardados y el contenido de los documentos, dentro del navegador. Leer texto reconoce texto en inglés en capturas sin subir la imagen.</li>
          <li><strong>Su copia es un archivo que usted conserva.</strong> Una copia de seguridad es un solo archivo con todos sus elementos y archivos multimedia. Usted decide dónde guardarlo.</li>
        </ul>
      </section>
      <section id="tradeoffs">
        <h2>Qué se pierde</h2>
        <p>Una biblioteca local tiene costos reales. Conviene conocerlos antes de crear una.</p>
        <ul>
          <li><strong>Sin sincronización.</strong> Su biblioteca no le sigue a otro dispositivo. Una copia de seguridad traslada una copia una vez, pero después las dos bibliotecas cambian por separado.</li>
          <li><strong>El navegador puede borrar datos.</strong> Borrar los datos del sitio borra la biblioteca. En un teléfono, el navegador también puede borrarla cuando falta espacio. Keepall pide al navegador que proteja su almacenamiento, pero decide el navegador.</li>
          <li><strong>No se puede compartir.</strong> Keepall es una biblioteca personal. No hay colecciones compartidas ni páginas públicas.</li>
          <li><strong>Una sola extensión.</strong> Keepall Capture es una extensión de Chrome para computadoras. En un teléfono, usted guarda dentro de la app.</li>
        </ul>
        <p>Si necesita la misma biblioteca en varios dispositivos todos los días, un servicio en la nube con sincronización le servirá mejor.</p>
      </section>
      <section id="internet">
        <h2>Qué sigue usando internet</h2>
        <p>Guardar en local no significa que Keepall nunca se conecte. Abrir un sitio web original requiere conexión. Las vistas previas de enlaces y Guardar para leer sin conexión envían la dirección del enlace al servidor de Keepall, que solicita la página pública. Esas solicitudes no incluyen sus notas, etiquetas ni colecciones.</p>
        <p>Si no hay una imagen de vista previa guardada, el icono de un enlace puede cargarse desde el servicio de favicons de Google, que recibe el nombre de host del enlace. Keepall también cuenta el uso de la app con eventos anónimos que nunca incluyen sus títulos, enlaces, notas ni búsquedas. Puede desactivarlos en <Link href="/settings#usage-stats-heading">Configuración</Link>, en Compartir estadísticas de uso anónimas.</p>
        <p>La <Link href={path("/help/storage-and-backups#previews")}>guía de almacenamiento</Link> detalla cada solicitud, y la <Link href={path("/privacy")}>página de privacidad</Link> cubre el resto.</p>
      </section>
      <section id="backup">
        <h2>Guardar una copia de seguridad</h2>
        <p>Como nadie más guarda una copia, las copias de seguridad son tarea suya. Keepall ofrece dos formas de hacerlas.</p>
        <p>Exportar copia de seguridad descarga un archivo .keepall.zip con sus elementos, archivos multimedia y la papelera. Guárdelo fuera del navegador, por ejemplo en otro disco o en un servicio de almacenamiento. Las copias de seguridad no están cifradas: guárdelas donde nadie más pueda leerlas.</p>
        <p>En un navegador compatible, las copias en carpeta guardan una copia nueva en la carpeta que usted elija. Mientras Keepall está abierto, guarda los cambios aproximadamente cada 30 minutos y conserva las tres copias más recientes.</p>
        <figure className="kb-figure kb-figure-reader">
          <Image src={backupImage} width={1152} height={1144} sizes="(max-width: 700px) calc(100vw - 64px), 620px" alt="Ajustes de copia de seguridad con Export backup, Import backup y Choose backup folder para las copias en carpeta" />
          <figcaption>Exportar crea un archivo. Las copias en carpeta conservan las tres más recientes en una carpeta de este dispositivo.</figcaption>
        </figure>
        <p>Para restaurar o mover su biblioteca, elija Importar copia de seguridad en otro navegador y luego Combinar o Reemplazar la biblioteca. La <Link href={path("/help/storage-and-backups#restore")}>guía de restauración</Link> muestra cada paso.</p>
      </section>
      <section id="start">
        <h2>Empezar una biblioteca</h2>
        <p>Abra Keepall en el navegador donde quiera guardar su biblioteca. Para traer lo que ya tiene, <Link href={path("/help/import#bookmarks")}>importe los marcadores de su navegador</Link>.</p>
        <p>En una computadora, añada la <a href={CHROME_EXTENSION_URL}>extensión de Chrome</a> para guardar páginas, imágenes y fragmentos mientras navega. La <Link href={path("/help/chrome-capture#install")}>guía de la extensión</Link> explica la instalación. En un teléfono, <Link href={path("/help/install-keepall#choose")}>añada Keepall a la pantalla de inicio</Link> antes de empezar a guardar.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
