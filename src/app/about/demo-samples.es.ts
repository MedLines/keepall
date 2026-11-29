import type { AboutDemoSamples } from "./demo-samples";

/** Spanish samples for ./demo-samples.ts, key for key. */
export const demoSamples: AboutDemoSamples = {
  agentSuggestions: {
    article: { title: "Un poco de espacio para pensar", kind: "Artículo guardado", alt: "Luz del sol sobre una silla y unos libros junto a la ventana" },
    notes: { title: "Notas de lectura", kind: "Imagen", alt: "Notas de lectura escritas a mano" },
    pdf: { title: "notas-de-campo.pdf", kind: "PDF", alt: "Primera página de un PDF de notas de campo" },
  },
  article: {
    title: "Un poco de espacio para pensar",
    summary: "Un libro junto a la ventana. Tiempo para pensar.",
    paragraph: "Un libro junto a la ventana. Una tarde tranquila. A veces, un poco de espacio es todo lo que hace falta.",
  },
  note: "# Un domingo sin prisa\n\nLleve un **libro favorito**.\n\nDeje la tarde libre.",
  importFiles: { PDF: "Notas de campo", MD: "Lista de lectura", JPG: "Costa" },
  preview: {
    image: { title: "Atardecer en la costa", alt: "Una costa tranquila al anochecer" },
    note: { title: "una-pequena-pausa.md", content: "# Una pequeña pausa\n\nUn libro junto a la ventana.\n\nDeje la tarde libre." },
    books: { description: "Una estantería de libros electrónicos gratuitos para su próxima tarde tranquila.", alt: "Libros y una silla junto a una ventana soleada" },
    architecture: { title: "Líneas y luz", alt: "Un estudio arquitectónico de luz y sombra" },
    ideas: { description: "Reúna referencias y siga el hilo de sus ideas.", alt: "Un lienzo de ideas conectadas" },
  },
  search: {
    query: "proyecto",
    suggestions: ["diseño", "colores", "notas"],
    project: { title: "Proyecto web", content: "Reúna referencias de diseño. Compare colores y tipografías. Guarde notas junto a cada referencia." },
    layout: { title: "Referencia de diseño", sourceFileName: "referencia-de-diseno.pdf", noteContent: "Una referencia para el proyecto web.", text: "Use un orden de lectura claro. Dé espacio a las imágenes y mantenga el texto dentro de los márgenes del diseño." },
    colors: { title: "Colores para probar", sourceFileName: "colores-del-proyecto.txt", noteContent: "Colores para el proyecto web.", text: "Papel cálido, carbón y un discreto acento rosa. Compruebe los colores del texto sobre el fondo donde aparecen." },
  },
};
