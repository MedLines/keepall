import type { CatalogueOf } from "../en";
import type { siteDesignComponentsTwo as english } from "../en/site-design-components-2";

/** Spanish text for ../en/site-design-components-2.ts, key for key. The design site renders in English for now. */
export const siteDesignComponentsTwo: CatalogueOf<typeof english> = {
  usage: {
    title: "Cuándo usarlo",
    description: "Dónde encaja esta pieza y qué usar cuando no encaja.",
    use: "Úsalo para",
    instead: "Usa otra cosa",
  },
  samples: {
    note: "Consultar la hora de la bajamar antes de salir. Llevar la linterna roja y la guía de campo pequeña.\nAparcar junto a la estación de salvamento; el camino se inunda con la pleamar.\nLevantar las piedras despacio y dejar cada una como estaba.\nLas anémonas se cierran al tocarlas, así que mirarlas desde arriba.\nVolver por el sendero de la costa si la playa queda cortada.\nApuntar lo encontrado antes de olvidarlo.\nLa próxima vez: las pozas pasado el segundo cabo.",
    markdown: "## Lista de equipaje\n\n**Llevar:** botas, la guía de campo y una linterna roja.\n\n- Consultar la tabla de mareas la noche anterior.\n- Salir una hora antes de la bajamar.\n- Llevar una toalla y un par de calcetines secos.\n\n## En la orilla\n\nLevantar las piedras despacio y dejar cada una como estaba, con las algas encima. Las anémonas se cierran al tocarlas, así que mirarlas desde arriba, con la luz a la espalda.\n\n## Después\n\nApuntar lo encontrado antes de olvidarlo y marcar las pozas en el mapa para la próxima vez.",
    shortNote: "Llevar la linterna roja.",
    title: "Guía de pozas de marea para principiantes",
    collectionOne: "Para leer",
    collectionTwo: "Recetas entre semana",
    collectionThree: "Escapadas de fin de semana",
    tagOne: "costa",
    tagTwo: "fin de semana",
    caption: "Poza entre rocas en bajamar, con anémonas en el borde izquierdo y un cangrejo bajo la repisa. Tomada en el paseo pasada la estación de salvamento, una hora antes de que cambiara la marea. La luz era plana, así que los colores se parecen a como se veían.",
  },
  unused: {
    title: "Aún no se usa en la aplicación",
    description: "El componente los admite, pero ninguna pantalla de la aplicación los usa.",
  },
  scrollArea: {
    lede: "Una caja con desplazamiento y la fina barra superpuesta de Keepall, en lugar de la del navegador. En pantallas táctiles se desplaza de forma nativa.",
    use: "El cuerpo de paneles deslizantes, diálogos y paneles, y la lista dentro de la ventana de un Select.",
    instead: "ScrollPanel cuando el código necesita el elemento viewport. Dentro de un menú de acciones, una caja nativa con la barra oculta y un borde difuminado.",
    sections: {
      inApp: { title: "En la aplicación", description: "La barra reposa estrecha y tenue, aparece al desplazarte o pasar el cursor, y se ensancha bajo el puntero. scroll-fade difumina el borde bajo el que se desplaza el contenido; cuando todo cabe, no se dibuja ninguna pista." },
    },
    captions: {
      notePreview: "Editor de notas · Vista previa de Markdown",
      shortNote: "Editor de notas · Vista previa de una nota corta",
      reviewChoices: "Revisión de Sin clasificar · Opciones de colección",
      both: "Ambas direcciones",
    },
  },
  scrollPanel: {
    lede: "Un ScrollArea que entrega su elemento viewport real, para listas virtualizadas, la posición de lectura y los visores.",
    use: "Listas virtualizadas, una posición de lectura recordada y visores, cuando el código lee o desplaza el viewport.",
    instead: "ScrollArea cuando nada lee el viewport.",
    sections: {
      inApp: { title: "En la aplicación", description: "Un panel que llena el espacio junto a otras piezas lleva flex min-h-0 flex-1 en la raíz y en el viewport, con scroll-fade y overscroll-contain en el viewport." },
    },
    captions: {
      previewNote: "Vista previa rápida · Nota",
      previewCaption: "Vista previa rápida · Pie bajo una imagen",
      pdfPage: "Visor de documentos · Página de PDF ampliada",
      horizontal: "Solo horizontal",
    },
    pageLabel: "Página {number, number}",
  },
  scrollTextarea: {
    lede: "Un campo de texto de varias líneas que se desplaza dentro de la pista común, con edición, selección y desplazamiento del cursor nativos.",
    use: "Notas, descripciones y cualquier texto de más de una línea.",
    instead: "TextField para una sola línea.",
    sections: {
      inApp: { title: "En la aplicación", description: "Su altura viene del diseño, no de un tamaño. El aspecto de campo viene de ui-field y del relleno, como en cada diálogo." },
    },
    captions: {
      editItem: "Diálogo de edición del elemento · Notas",
      noteEditor: "Editor de notas · Editando una nota",
      captureNote: "Panel de captura · Nota sobre un enlace, vacía",
      documentSaving: "Diálogo de edición del documento · Mi nota mientras se guarda",
    },
  },
  segmentedControl: {
    lede: "Un interruptor de dos opciones con un lado siempre activo, para modos de vista como cuadrícula o lista, y edición o vista previa.",
    use: "Un modo de vista con exactamente dos opciones.",
    instead: "Button para una acción, Select para tres opciones o más, y Tabs cuando cada opción tiene su propio panel.",
    sections: {
      inApp: { title: "En la aplicación", description: "La variante de icono mide 44 px, con una información emergente en cada opción. La variante de texto sigue --viewer-control-size: 44 px en las páginas de elemento y 36 px en la Vista previa rápida. Se desactiva mientras carga un documento." },
    },
    captions: {
      layout: "Barra superior de la biblioteca · Cuadrícula o lista",
      noteControls: "Editor de notas · Formato, y edición o vista previa",
      pdfPage: "PDF en la página de un elemento · Páginas o desplazamiento",
      pdfPreview: "PDF en la Vista previa rápida · Controles de 36 px",
      pdfLoading: "PDF en la página de un elemento · Mientras carga el documento",
    },
  },
  select: {
    lede: "El Select de Base UI sobre la superficie de menú común, para elegir un valor de una lista. En la aplicación se usa como ShellTopMenu.",
    use: "Elegir un valor, como un orden o un idioma.",
    instead: "ShellTopMenu para un desplegable de la barra superior o de la configuración, que está construido sobre Select. Menu cuando las entradas ejecutan acciones.",
    sections: {
      inApp: { title: "En la aplicación", description: "ShellTopMenu tal como lo muestra cada pantalla. Abre uno para ver la superficie de menú, el resaltado que se desliza y la marca en el valor elegido." },
      held: { title: "Mantenido abierto", description: "Las piezas de Select del menú de orden mantenidas abiertas en la página. ShellTopMenu en sí es modal, así que no puede mantenerse abierto en su sitio." },
    },
    captions: {
      sort: "Barra superior de la biblioteca · Orden",
      columns: "Barra superior de la biblioteca · Columnas en la vista de lista",
      typeFilter: "Barra superior de la biblioteca · Filtro por tipo",
      held: "Barra superior de la biblioteca · Orden, abierto",
      sm: "Activador sm · 32 px",
    },
  },
  sideDrawer: {
    lede: "Un panel que se desliza desde un borde, con un encabezado con título y un botón de cerrar, para flujos de captura y organización.",
    use: "Capturar y organizar, cuando la página de detrás sigue a la vista.",
    instead: "ModalDialog para una tarea centrada. Las piezas de Drawer solo cuando este encabezado no encaja.",
    sections: {
      live: { title: "En vivo", description: "El panel de organización, abierto desde cualquiera de los dos bordes. Su cuerpo se desplaza en un ScrollArea y Listo lo cierra; el fondo y Escape también." },
      held: { title: "Mantenido abierto", description: "La composición del panel de organización mantenida abierta en la página. Mientras se guarda un cambio, su botón de cerrar y Listo están desactivados." },
    },
    captions: {
      right: "Panel de organización · Desde la derecha",
      left: "Panel de organización · Desde la izquierda, como en los diseños de derecha a izquierda",
      held: "Panel de organización",
      saving: "Panel de organización · Mientras se guarda",
    },
    open: "Organizar",
  },
  tabs: {
    lede: "Las Tabs de Base UI para cambiar de panel sin salir de la página, como hacen las secciones de Configuración.",
    use: "Secciones de una misma superficie que tienen cada una su panel, como Configuración.",
    instead: "SegmentedControl para alternar entre dos vistas sin paneles.",
    sections: {
      inApp: { title: "En la aplicación", description: "Las secciones de Configuración: apiladas junto al panel a partir de pantallas medianas, una fila de etiquetas sin iconos en un teléfono. Las flechas pasan de una pestaña a otra y abren sus paneles." },
    },
    captions: {
      vertical: "Configuración · A partir de pantallas medianas",
      horizontal: "Configuración · En un teléfono",
    },
    panel: "Aquí se muestra el panel {section}.",
  },
  textField: {
    lede: "Un campo de una línea con etiqueta, para diálogos y formularios. Su etiqueta visible es también su nombre accesible.",
    use: "Una línea de texto en un diálogo o formulario: un nombre, un título, un enlace.",
    instead: "ScrollTextarea para varias líneas. Las clases de campo de fieldClassName para un campo simple cuya etiqueta está en otro sitio, como la caja de búsqueda.",
    sections: {
      inApp: { title: "En la aplicación", description: "Todos los TextField de la aplicación son lg, de 44 px, con la etiqueta encima, dentro de un diálogo. Una ayuda va bajo el campo; TextField no tiene estado de error, así que el diálogo dice qué está mal." },
      bare: { title: "Campo simple", description: "La caja de búsqueda de la biblioteca es un campo simple con las mismas clases de campo, con la etiqueta oculta y un icono dentro." },
    },
    captions: {
      editTitle: "Diálogo de edición del elemento · Título",
      linkUrl: "Diálogo de edición del enlace · URL vacía",
      packName: "Diálogo Exportar para un agente de IA · Nombre del paquete",
      documentSaving: "Diálogo de edición del documento · Título mientras se guarda",
      search: "Barra superior de la biblioteca · Búsqueda",
      sizes: "sm 32 px y md 36 px",
    },
    samplePack: "Lecturas de fin de semana",
    sampleFile: "weekend-reading.zip",
    sampleDocument: "Lista de equipaje",
    sizeSm: "Campo pequeño",
    sizeMd: "Campo mediano",
  },
  toaster: {
    lede: "Avisos breves de toast(), mostrados por el Toaster montado una sola vez en la raíz. Lo usan páginas del sitio como Contacto.",
    use: "Confirmar algo en una página del sitio, como un mensaje enviado.",
    instead: "En la biblioteca, los avisos de deshacer y de estado van en el espacio de avisos de la barra superior, nunca en un aviso emergente.",
    sections: {
      live: { title: "En vivo", description: "El único aviso emergente de la aplicación: el éxito del formulario de contacto tras enviar un mensaje. Aparece en la esquina inferior, al final de la línea, y se va solo." },
      held: { title: "Mantenido abierto", description: "El mismo aviso mantenido abierto en la página, en un segundo Toaster con su propio id." },
    },
    captions: {
      live: "Formulario de contacto · Tras enviar",
      held: "Formulario de contacto · Mensaje enviado",
      unused: "Un aviso simple y un error",
    },
    send: "Mostrar el aviso de envío",
    plain: "Mostrar un aviso",
    error: "Mostrar un error",
    plainMessage: "Guardado en Keepall",
    errorMessage: "No se pudo conectar con notes.example",
  },
  tooltip: {
    lede: "Una pista al pasar el cursor o enfocar un control, normalmente un botón de icono. Nunca un title nativo.",
    use: "Nombrar un control que solo tiene icono, o añadirle un atajo o un detalle.",
    instead: "TooltipContent con TooltipPrimitive cuando el activador es a su vez una pieza de Base UI, como el activador de un Select.",
    sections: {
      held: { title: "Mantenido abierto", description: "Informaciones emergentes reales mantenidas abiertas en la página. bottom es la posición por defecto; las tarjetas usan top y la barra lateral contraída inline-end, nunca left ni right, para que la pista se refleje en los diseños de derecha a izquierda." },
      live: { title: "En vivo", description: "Pasa el cursor por un control o enfócalo. Las pistas de la barra de herramientas se abren a los 350 ms; los detalles de las tarjetas, a los 100 ms; una fila de muestras de color comparte un solo TooltipProvider, así que al recorrerla no se vuelve a esperar." },
    },
    captions: {
      expand: "Barra superior de la biblioteca · Expandir la barra lateral",
      preview: "Barra superior de la biblioteca · Vista previa, con su atajo",
      collection: "Tarjeta de la biblioteca · Nombre de la colección",
      sidebar: "Barra lateral contraída · Nombre del destino",
      theme: "Barra superior de la biblioteca · Tema",
      undo: "Aviso de deshacer · Descartar",
      metadata: "Tarjeta de la biblioteca · Colección y etiquetas",
      palette: "Herramientas de imagen · Colores",
      inlineStart: "inline-start",
    },
  },
};
