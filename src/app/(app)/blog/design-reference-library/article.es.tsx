import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import collectionImage from "../../../../../public/marketing/app-collection.webp";
import saveItemImage from "../../../../../public/marketing/app-save-item.webp";
import tagsImage from "../../../../../public/marketing/app-tags.webp";
import searchImage from "../../../../../public/marketing/app-design-search.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Cree una biblioteca de referencias de diseño para su próximo proyecto",
  description: "Guarde referencias de diseño con su origen y una nota útil, y luego encuentre ejemplos para las decisiones de su próximo proyecto.",
  eyebrow: "Referencias de diseño",
  readTime: "4 min de lectura",
  contents: [
    { href: "#collection", label: "Dar una colección al proyecto" },
    { href: "#context", label: "Guardar el origen y el motivo" },
    { href: "#tags", label: "Usar etiquetas para los detalles que se repiten" },
    { href: "#return", label: "Volver con una pregunta" },
    { href: "#backup", label: "Conservar una copia del trabajo" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Empiece por la decisión que tiene que tomar</h2>
        <p>Una referencia debería ayudarle a tomar una decisión. Guarde una página por su tipografía legible, una captura de pantalla por su navegación o una fotografía por los colores que quiere probar. Anote el detalle que importa.</p>
        <p>Antes de reunir referencias, guarde una nota que describa el proyecto, como «Un portafolio con casos de estudio legibles y bien espaciados». Use ese resumen para decidir qué referencias encajan.</p>
      </section>
      <section id="collection">
        <h2>Dar una colección al proyecto</h2>
        <p>En Guardar elemento, escriba «Rediseño del portafolio» en Colección, elija Crear colección y guarde la referencia. Elija esta colección para los siguientes guardados o mueva a ella elementos existentes. Elija Todas las colecciones en la barra lateral para ver las vistas previas de las carpetas.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Vista general de las colecciones de Keepall con vistas previas de las carpetas Design Inspiration, Quiet spaces y Weekend projects" />
          <figcaption>Todas las colecciones abre la vista general de las carpetas. Elija una carpeta para ver sus elementos guardados.</figcaption>
        </figure>
        <p>Para una investigación general, puede servir una colección más amplia. El ejemplo de abajo agrupa diseños, tipografía y fotografías en «Design Inspiration». Use una colección de proyecto cuando necesite revisar un conjunto concreto.</p>
        <figure className="kb-figure">
          <Image src={collectionImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="La colección Design Inspiration de Keepall con referencias de diseño, tipografía y fotografías de habitaciones guardadas en una cuadrícula" />
          <figcaption>Design Inspiration seleccionada en Keepall. La cuadrícula muestra las referencias guardadas en esta colección.</figcaption>
        </figure>
        <p>Deje las referencias en Sin clasificar hasta saber dónde encajan. Consulte <Link href={path("/help/collections-and-tags#collections")}>cómo funcionan las colecciones</Link>.</p>
      </section>
      <section id="context">
        <h2>Guardar el origen y el motivo</h2>
        <p>Guarde un enlace para volver a visitar un sitio web. Guarde una imagen por una composición o un detalle concretos. Elija Guardar elemento para pegar un enlace o una imagen, o elija Añadir archivos para archivos de imagen. Incluya un enlace de origen para poder volver al original.</p>
        <figure className="kb-figure kb-figure-drawer">
          <Image src={saveItemImage} width={960} height={2200} sizes="(max-width: 480px) calc(100vw - 64px), 400px" alt="El panel Guardar en Keepall con un enlace sobre CSS grid, una nota personal, Design Inspiration elegida como colección y la etiqueta favorites" />
          <figcaption>Guarde un enlace con una nota personal, una colección y una etiqueta.</figcaption>
        </figure>
        <p>Añada una nota que describa lo que le llamó la atención. Use un título por el que buscaría. Para cambiarlo más tarde, abra el menú del elemento, elija Editar y guarde los cambios.</p>
        <blockquote className="kb-example">
          <p>«La columna de texto estrecha hace que el caso de estudio largo se lea con facilidad. Probar este espaciado en las páginas de proyectos del portafolio».</p>
        </blockquote>
        <p>Una nota breve como «espaciado generoso para el caso de estudio» puede bastar. La <Link href={path("/help/getting-started#first-save")}>guía del primer guardado</Link> explica los enlaces, y la <Link href={path("/help/images-and-videos#images")}>guía de imágenes</Link> explica cómo guardar imágenes y su origen.</p>
      </section>
      <section id="tags">
        <h2>Usar etiquetas para los detalles que se repiten</h2>
        <p>Use una colección para el proyecto y etiquetas para los detalles que sirven en varios proyectos, como «tipografía» o «navegación». Una referencia puede tener varias etiquetas.</p>
        <p>Elija etiquetas que piense recorrer. Si todas las referencias tienen «inspiración», una etiqueta más concreta puede ayudarle a encontrar el detalle que necesita.</p>
        <p>En el menú de tres puntos de un elemento, elija Etiquetas para añadir o quitar una etiqueta. También puede elegir etiquetas en Guardar elemento antes de guardar. Seleccione una etiqueta en la barra lateral para volver a esas referencias.</p>
        <figure className="kb-figure">
          <Image src={tagsImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="La etiqueta favorites seleccionada en Keepall con una referencia de diseño coincidente" />
          <figcaption>La etiqueta favorites filtra la biblioteca hasta dejar una referencia marcada.</figcaption>
        </figure>
        <p>La <Link href={path("/help/collections-and-tags#tags")}>guía de etiquetas</Link> muestra cómo añadirlas y filtrar su biblioteca.</p>
      </section>
      <section id="return">
        <h2>Volver con una pregunta</h2>
        <p>Abra la colección del proyecto con una pregunta, como cómo maquetar la primera página de un caso de estudio. Use la vista de cuadrícula para comparar imágenes o la vista de lista para leer títulos y notas.</p>
        <p>Busque palabras que recuerde de sus notas. Abajo, «quiet spaces» encuentra notas de imágenes y una nota independiente en colecciones distintas.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Una búsqueda de quiet spaces en Keepall con cuatro resultados y las palabras coincidentes resaltadas en notas de imágenes y en una nota independiente" />
          <figcaption>Buscar quiet spaces encuentra notas en colecciones distintas. Las palabras resaltadas muestran por qué coincide cada resultado.</figcaption>
        </figure>
        <p>Elija un detalle para probar y anote por qué encaja con su resumen. Pruébelo en su proyecto antes de reunir más ejemplos.</p>
        <p>Use el filtro de tipo junto a la búsqueda para afinar el resultado, o elija una colección o una etiqueta en la barra lateral. Abra el control de orden y elija Más relevantes mientras busca para que las coincidencias en el título aparezcan primero. Consulte <Link href={path("/help/search#words")}>búsqueda y filtros</Link> para ver los detalles.</p>
      </section>
      <section id="backup">
        <h2>Conservar una copia del trabajo</h2>
        <p>Sus referencias y notas viven en este perfil del navegador, en este dispositivo. Después de una sesión de investigación útil, abra Configuración, elija Almacenamiento y copias de seguridad y luego Exportar copia de seguridad. Guarde el archivo descargado fuera de la app. Incluye los datos de su biblioteca y los archivos de imagen guardados.</p>
        <p>Siga la <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link> antes de borrar los datos del navegador o cambiar de navegador.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
