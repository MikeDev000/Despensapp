# Mi Despensa Inteligente
____
>[!Note] Nota:
>Este documento provee información y contexto sustancial para establecer las bases de este proyecto. 

### Contexto:

Este proyecto se define como una aplicación **Mobile First** web. Esto significa que desarrollaremos una app 100% funcional y enfocada a dispositivos celulares, máximizando *compatibilidad* al ser una **app web** optimizada para cualquier tipo de dispositivo Android/IOS. Tiene que ser eficiente en celulares de gama baja ya que nuestro usuario principal cuenta con este tipo de dispositivos.

El **Concepto** de la aplicación es muy sencillo pero robusto y funcional y resuelve una problemática clara: ==Mantener un control de inventario de la "alacena" de un domicilio para saber en cada ida a comprar la despensa **¿Qué si comprar y qué todavía no?**==, así generando un ahorro significativo de los costos al comprar la despensa cada mes o respectivamente cada cuanto lo compre una familia.

### Lógica de Negocios:

La lógica es simple, llevar un control del inventario en la despensa de una familia para así hacer compras inteligentes en la siguiente despensa, evitando comprar de más artículos que todavía se tienen y dejar fuera los que ya se acabaron y hacen falta, generando un ahorro máximo y compras eficientes e inteligentes.

Este control se llevará a cabo enlistando cada artículo con su nombre, precio, cantidad y prioridad, del cual el usuario se encarga únicamente de marcar manualmente cuando algún $n$ producto se haya agotado en inventario (casa). La app lleva un control de que si hay y que no hay y en base a la prioridad y respetando un presupuesto límite (ej. $3000 MXN), al accionar el *evento* "Ir de compras" se genera una **Lista de Compras** Inteligente.

#### Diagrama de flujo:

```mermaid
flowchart TD
    %% Estilos por capa
    classDef ui fill:#1e293b,stroke:#38bdf8,stroke-width:2px,color:#f8fafc
    classDef logic fill:#0f172a,stroke:#a855f7,stroke-width:2px,color:#f8fafc
    classDef db fill:#1e1b4b,stroke:#10b981,stroke-width:2px,color:#f8fafc
    classDef decision fill:#31102f,stroke:#f43f5e,stroke-width:2px,color:#f8fafc
    classDef future fill:#1c1917,stroke:#f59e0b,stroke-width:2px,stroke-dasharray: 5 5,color:#fef3c7

    subgraph Entrada ["1. Acceso y Gestión de Inventario (UI)"]
        NFC([Tag NFC en Alacena<br/>Deep Link]):::ui
        AppBtn([Botón Inventario en App]):::ui
        CheckNew{¿Artículo nuevo<br/>en catálogo?}:::decision
        FormNew[Alta única de artículo:<br/>Nombre, Prioridad 1-3,<br/>Cantidad habitual, Precio opcional]:::ui
        ListInv[Muestra Inventario ordenado:<br/>Prioridad 1 → 3]:::ui
        ToggleOut([Usuario marca artículo agotado<br/>en_stock = false]):::ui
        BtnShop([Usuario pulsa 'Ir de compras']):::ui
    end

    subgraph Motor ["2. Motor de Valuación y Presupuesto (Backend)"]
        HasUserPrice{¿Usuario ingresó<br/>precio?}:::decision
        SetManualPrice[Asigna precio_unitario<br/>origen = 'MANUAL']:::logic
        LookupProfeco[Consulta CSV PROFECO<br/>y asigna precio_unitario<br/>origen = 'PROFECO']:::logic

        FilterOut[Filtra únicamente artículos<br/>con en_stock == false]:::logic
        CalcCost[Calcula por artículo:<br/>costo_item = precio_unitario * cantidad_compra]:::logic
        SortGreedy[Ordena candidatos por:<br/>1. prioridad ASC 1→3<br/>2. costo_item ASC más barato primero]:::logic

        IsPrio1{¿Prioridad == 1<br/>Esencial?}:::decision
        ForceInclude[Incluye en lista obligatoriamente<br/>y suma a total_estimado]:::logic
        CheckBudget{¿total_estimado + costo_item<br/><= presupuesto_limite?}:::decision
        IncludeOpt[Incluye en lista<br/>y suma a total_estimado]:::logic
        ExcludeOpt[Descarta de esta compra<br/>mantiene en_stock = false]:::logic

        CheckOverflow{¿total_estimado ><br/>presupuesto_limite?}:::decision
        SetAlert[Activa flag:<br/>alerta_presupuesto_excedido = true]:::logic
    end

    subgraph Cierre ["3. Ejecución de Compra y Cierre de Ciclo"]
        RenderList[Renderiza Lista Optimizada<br/>+ Alerta si aplica]:::ui
        ManualEdit([Edición manual opcional:<br/>Usuario agrega/quita ítems]):::ui
        BtnFinish([Usuario pulsa 'Finalizar compra']):::ui
        Restock[Actualiza ítems comprados a<br/>en_stock = true]:::logic
        SaveSnapshot[Guarda historial de lista<br/>y precios del momento]:::logic
        FutureTicket[SPRINT FUTURO: Módulo Facturación<br/>Ingesta número de ticket / CFDI<br/>y actualiza precio_unitario real]:::future
    end

    subgraph Data ["4. Persistencia (Base de Datos)"]
        DB_Art[(ARTICULO<br/>en_stock, prioridad,<br/>cantidad_compra, precio_unitario)]:::db
        DB_Profeco[(CSV_PROFECO<br/>producto, precio_promedio)]:::db
        DB_Hist[(LISTA_COMPRAS &<br/>DETALLE_LISTA)]:::db
    end

    %% Conexiones Fase 1
    NFC & AppBtn --> CheckNew
    CheckNew -- Sí --> FormNew --> HasUserPrice
    HasUserPrice -- Sí --> SetManualPrice --> DB_Art
    HasUserPrice -- No --> LookupProfeco
    DB_Profeco -.-> LookupProfeco
    LookupProfeco --> DB_Art

    CheckNew -- No --> ListInv
    DB_Art --> ListInv
    ListInv --> ToggleOut --> DB_Art

    %% Conexiones Fase 2
    DB_Art --> BtnShop
    BtnShop --> FilterOut --> CalcCost --> SortGreedy
    SortGreedy --> IsPrio1

    IsPrio1 -- Sí --> ForceInclude --> CheckOverflow
    IsPrio1 -- No --> CheckBudget
    CheckBudget -- Sí --> IncludeOpt --> CheckOverflow
    CheckBudget -- No --> ExcludeOpt --> RenderList

    CheckOverflow -- Sí --> SetAlert --> RenderList
    CheckOverflow -- No --> RenderList

    %% Conexiones Fase 3
    RenderList --> ManualEdit --> BtnFinish
    BtnFinish --> Restock --> DB_Art
    BtnFinish --> SaveSnapshot --> DB_Hist
    SaveSnapshot -.-> FutureTicket
    FutureTicket -.-> DB_Art
```

#### Modelo ER

Este diagrama Entidad-Relación alienado con la lógica del diagrama anterior presenta las entidades y sus características (tablas y tuplas) a desarrollar.

```mermaid
erDiagram
    USUARIO ||--o{ ARTICULO : administra
    USUARIO ||--o{ LISTA_COMPRAS : genera
    ARTICULO ||--o{ DETALLE_LISTA : compone
    LISTA_COMPRAS ||--|{ DETALLE_LISTA : contiene
    LISTA_COMPRAS ||--o| TICKET_FACTURA : concilia_sprint_futuro

    USUARIO {
        uuid id PK
        string nombre
        decimal presupuesto_limite
    }

    ARTICULO {
        uuid id PK
        uuid usuario_id FK
        string nombre
        int prioridad "1: Esencial, 2: Importante, 3: Descartable"
        int cantidad_compra "Unidades habituales por compra"
        decimal precio_unitario
        string origen_precio "MANUAL | PROFECO | TICKET"
        boolean en_stock "true: SÍ HAY | false: NO HAY"
        datetime updated_at
    }

    LISTA_COMPRAS {
        uuid id PK
        uuid usuario_id FK
        decimal presupuesto_snapshot
        decimal total_estimado
        boolean presupuesto_excedido
        string estado "BORRADOR | FINALIZADA"
        datetime fecha_creacion
    }

    DETALLE_LISTA {
        uuid id PK
        uuid lista_id FK
        uuid articulo_id FK
        int cantidad_comprada
        decimal precio_unitario_aplicado
        boolean incluido_por_motor
        boolean comprado_final
    }

    TICKET_FACTURA {
        uuid id PK
        uuid lista_id FK
        string numero_ticket
        string cadena_comercial
        decimal total_real_pagado
        json items_parseados
        datetime fecha_conciliacion
    }
```

### Features a considerar a futuro:

1. Se considera un **sistema para filtrar** datos desde un CSV local con artículos proporcionado por PROFECO, donde se planea generar una BD propia a la cual se le puedan hacer consultas para los precios de respaldo.
2. **Hook de Facturación** que aprovecha el sistema de facturación con el número de ticket, el cual genera un listado con los artículos comprados de la última *despensa*, acoplando los datos precisos como el precio y las cantidades compradas para actualizar el inventario automáticamente. 

### Arquitectura y UX:

1. **Cero fricción de uso:** Interfaz clara, rápida, sin pantallas saturadas ni pasos confusos para quien entra a marcar un producto agotado o revisar la lista en el súper.

2. **Acoplamiento bajo entre capas:** Aunque al inicio viva en una sola base de datos y un solo servicio (o despliegue unificado), la lógica del motor de presupuesto/prioridad y la ingesta de precios/tickets deben estar aisladas en módulos o servicios bien definidos.

### Stack:

| Capa | Elección recomendada | Por qué encaja aquí y cómo escala |
|---|---|---|
| **Frontend (Web App / PWA)** | **Next.js (App Router) + TypeScript** (como *Progressive Web App* instalable en celular) | Permite *deep links* limpios (ideal para que el NFC abra directo una ruta como `/alacena` o `/lista`), funciona genial en móvil sin depender de pasar por tiendas de apps en el MVP, y soporta rutas/API unificadas. |
| **Estilos y UI** | **Tailwind CSS** (con diseño sobrio, táctil y de alto contraste) | Botones grandes, tipografía legible para uso rápido en cocina o súper, y fácil de mantener sin CSS disperso. |
| **Backend / Lógica de negocio** | **Route Handlers / Server Actions en Next.js** (o un servicio **Node/TypeScript** / **Python FastAPI** si separas el motor) | Para el MVP familiar, tener la lógica en TypeScript junto al frontend reduce latencia y complejidad de despliegue. Si en el futuro el motor de precios/CSV/tickets crece o requiere procesamiento pesado de archivos/OCR/facturas, puedes extraer ese módulo a un servicio independiente (por ejemplo en **Python** con `pandas` o servicios dedicados). |
| **Base de datos** | **PostgreSQL** (vía **Supabase** o instancia gestionada) | Soporta relaciones estrictas (`ARTICULO`, `LISTA_COMPRAS`, `DETALLE_LISTA`, `TICKET_FACTURA`), transacciones seguras al finalizar compra y campos `JSONB` para guardar datos crudos de tickets/facturas en sprints futuros sin romper el esquema base. |
| **ORM / Acceso a datos** | **Prisma** | Tipado fuerte de extremo a extremo, migraciones claras y consultas limpias para las reglas de ordenamiento y presupuesto. |
| **Procesamiento de CSV PROFECO y Tickets (Futuro)** | **Script / Job en Python** (o módulo batch) | Ideal para limpiar y normalizar catálogos CSV de PROFECO una sola vez (o periódicamente) hacia tu tabla/catálogo de referencia, y más adelante parsear tickets/facturas sin contaminar la UI. |

### Ingesta de CSV Precios PROFECO

#### Pipeline de ingesta recomendado (ETL)
Para no meter un CSV crudo directo a la base operativa ni ejecutar agregaciones pesadas en cada consulta de la app, conviene separar la ingesta en cuatro etapas:

1. **Extracción y filtro de relevancia:** Lee el CSV con un script por lotes (por ejemplo en Python), descarta columnas de ubicación/sucursal que no uses y filtra filas inválidas (precio <= 0 o nulos).

2. **Normalización de texto y presentación:** Estandariza a minúsculas, limpia acentos/espacios extra y separa o conserva presentacion (ej. 1 kg, 900 ml, 12 piezas). Si no normalizas esto, "Leche entera 1L" y "LECHE ENTERA 1 L" quedarán fragmentados.

3. **Agregación a catálogo de referencia (PRECIO_REFERENCIA_PROFECO):** En lugar de guardar decenas de miles de filas crudas de tiendas en la tabla operativa, consolida por (producto_normalizado, presentacion_normalizada, marca_normalizada) calculando un estimador robusto (por ejemplo, la mediana o promedio filtrado de los registros más recientes) junto con muestras_count y ultima_fecha. La mediana evita que un precio atípico o mal capturado distorsione la estimación.

4. **Resolución al dar de alta un artículo:** Cuando el usuario crea un artículo sin precio propio, el backend busca coincidencias en PRECIO_REFERENCIA_PROFECO y asigna precio_unitario con origen_precio = 'PROFECO'. Si hay varias presentaciones (ej. 500 g vs 1 kg), la app puede mostrar las opciones más cercanas para que el usuario elija o acepte la sugerida.

#### Recursos:

- Sitio para consultar datos de productos mediante factura/ticket: 
    https://facturacion-clientes.walmart.com/ticket
- Sitio para consultar precios de profeco en CSV y XLSX mensualmente:
    https://datos.profeco.gob.mx/index.php#tab-quien-precios

    