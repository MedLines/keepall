import Image from "next/image";
import toolsImage from "../../../../../public/marketing/app-image-tools-detail.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall o Eagle: un gestor de recursos de escritorio o una biblioteca en su navegador",
  description: "En qué se diferencian Keepall y Eagle para diseñadores que reúnen referencias visuales: formatos de archivo, plugins, herramientas de imagen, plataformas, precio y cómo trasladar sus recursos.",
  eyebrow: "Comparación",
  readTime: "6 min de lectura",
  contents: [
    { href: "#local", label: "Los dos guardan la biblioteca en su computadora" },
    { href: "#eagle", label: "En qué es mejor Eagle" },
    { href: "#keepall", label: "Qué hace Keepall de otra forma" },
    { href: "#price", label: "Precio" },
    { href: "#move", label: "Pasar de Eagle a Keepall" },
    { href: "#choose", label: "Cuál elegir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Dos bibliotecas locales, pensadas para trabajos distintos</h2>
        <p>Eagle es una aplicación de escritorio para diseñadores. Guarda imágenes, archivos de diseño y otros recursos, y le permite etiquetarlos, ordenarlos y buscarlos.</p>
        <p>Keepall es una biblioteca que funciona en su navegador. Guarda referencias, enlaces, notas, artículos guardados y documentos, con herramientas de imagen para el color y el texto.</p>
        <p>Esta comparación se basa en el sitio web y las páginas de ayuda de Eagle tal como estaban en diciembre de 2026. Revise sus páginas antes de decidir.</p>
      </section>
      <section id="local">
        <h2>Los dos guardan la biblioteca en su computadora</h2>
        <p>Ninguno necesita una cuenta en la nube para guardar su biblioteca. Eagle la guarda en carpetas de su computadora. Para usarla en más de una computadora, Eagle sugiere poner la biblioteca en una carpeta que mantenga al día un servicio de sincronización en la nube.</p>
        <p>Keepall guarda la biblioteca en el almacenamiento de su navegador, en un solo dispositivo. No hay sincronización. Para trasladarla, exporte un archivo de copia de seguridad e impórtelo en otro lugar. La <Link href={path("/help/storage-and-backups#storage")}>guía de almacenamiento</Link> explica cómo funciona.</p>
      </section>
      <section id="eagle">
        <h2>En qué es mejor Eagle</h2>
        <p>Si su biblioteca es sobre todo de archivos de diseño, Eagle hace más con ellos.</p>
        <ul>
          <li><strong>Formatos de archivo.</strong> Eagle dice que muestra vistas previas de más de 100 formatos. Keepall guarda imágenes PNG, JPEG, GIF, WebP y AVIF, videos MP4 y WebM, PDF y archivos Markdown y de texto. No guarda archivos fuente de diseño.</li>
          <li><strong>Plugins.</strong> Eagle tiene un centro de plugins con herramientas como un eliminador de fondos, un conversor de formatos, un compresor de imágenes y un ampliador de imágenes con IA. Keepall no tiene plugins.</li>
          <li><strong>Búsqueda y acciones con IA.</strong> Eagle ofrece búsqueda con IA por descripción, por color o por imágenes similares, y acciones con IA que etiquetan, renombran o archivan muchos recursos según reglas que usted define. Keepall no etiqueta automáticamente.</li>
          <li><strong>Guardar desde el navegador.</strong> La extensión de Eagle funciona en Chrome, Edge, Safari y Firefox y guarda en la aplicación de Eagle. Incluye guardado en lote y capturas de pantalla. Keepall Capture es una extensión de Chrome.</li>
          <li><strong>Carpetas bloqueadas.</strong> Eagle puede bloquear carpetas privadas con una contraseña. Keepall no tiene bloqueo con contraseña.</li>
        </ul>
        <p>Eagle también ofrece un servidor MCP, para que los agentes de IA trabajen con su biblioteca. Keepall ofrece el mismo tipo de acceso, que se describe abajo.</p>
      </section>
      <section id="keepall">
        <h2>Qué hace Keepall de otra forma</h2>
        <ul>
          <li><strong>Nada que instalar.</strong> Keepall funciona en el navegador. En un teléfono, puede abrirlo en el navegador o <Link href={path("/help/install-keepall#choose")}>añadirlo a la pantalla de inicio</Link>. La página de descarga de Eagle incluye Windows y macOS, con Linux previsto para Eagle 5. No incluye una aplicación para teléfono.</li>
          <li><strong>Más que imágenes.</strong> Guarde enlaces con una nota, conserve una copia legible de un artículo para leerla sin conexión y lea PDF y archivos Markdown junto a sus imágenes.</li>
          <li><strong>Paletas y texto de capturas.</strong> Extraer paleta toma hasta seis colores en su dispositivo. Leer texto reconoce texto en inglés en una captura sin subirla. Después puede buscar por color o por las palabras de la imagen.</li>
          <li><strong>Agentes de IA.</strong> Puede <Link href={path("/help/ai-agents#connect")}>conectar un agente</Link> como Claude Code o Codex para buscar en su biblioteca y ver las imágenes. De forma predeterminada, sus cambios esperan su revisión. Las solicitudes pasan por el relé de Keepall cifradas de extremo a extremo.</li>
        </ul>
        <figure className="kb-figure kb-figure-reader">
          <Image src={toolsImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Las tarjetas Paleta y Texto de la captura de Keepall, con las muestras de color extraídas y el texto en inglés reconocido" />
          <figcaption>Extraer paleta y Leer texto guardan sus resultados debajo de la imagen. Los dos funcionan en su dispositivo.</figcaption>
        </figure>
      </section>
      <section id="price">
        <h2>Precio</h2>
        <p>Keepall es gratuito y no tiene plan de pago.</p>
        <p>Eagle se compra una sola vez, sin suscripción. Una licencia cubre dos computadoras, con macOS o Windows, e incluye las actualizaciones posteriores. Hay una prueba gratuita de 30 días con todas las funciones. Consulte la <a href="https://en.eagle.cool/store">tienda de Eagle</a> para ver el precio actual.</p>
      </section>
      <section id="move">
        <h2>Pasar de Eagle a Keepall</h2>
        <p>Eagle puede exportar una carpeta a su computadora. En Eagle, haga clic con el botón derecho en la carpeta y elija Export Files y luego Export to Computer. Las subcarpetas conservan su estructura.</p>
        <ol>
          <li>Exporte una carpeta de Eagle a una carpeta nueva y vacía.</li>
          <li>En Keepall, elija Guardar elemento, luego Importación en lote e Importar carpeta.</li>
          <li>Seleccione la carpeta exportada y elija Guardar.</li>
        </ol>
        <p>Keepall pone todo lo de una importación en una sola colección con el nombre de la carpeta. Para tener varias colecciones, importe cada carpeta de Eagle por separado. Keepall solo lee los archivos, así que las etiquetas y las notas que añadió en Eagle no se traspasan. Los tipos de archivo que Keepall no admite se quedan en Eagle. La <Link href={path("/help/import#images")}>guía de importación</Link> indica los límites.</p>
      </section>
      <section id="choose">
        <h2>Cuál elegir</h2>
        <p>Elija Eagle si gestiona archivos de diseño y grandes colecciones de imágenes en una computadora, y quiere plugins y muchos formatos de archivo.</p>
        <p>Elija Keepall si reúne referencias de la web, quiere enlaces, notas y artículos en el mismo lugar que las imágenes, y lo quiere gratuito y en el navegador. Añada la <a href={CHROME_EXTENSION_URL}>extensión de Chrome</a> para guardar imágenes y páginas mientras navega.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
