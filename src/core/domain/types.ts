export type Prioridad = 1 | 2 | 3;

export type OrigenPrecio = "MANUAL" | "PROFECO" | "TICKET";

export type EstadoLista = "BORRADOR" | "FINALIZADA";

export interface Usuario {
  id: string;
  nombre: string;
  nombreCasa: string | null;
  email: string | null;
  username: string | null;
  presupuestoLimiteCentavos: number;
}

export interface Articulo {
  id: string;
  usuarioId: string;
  nombre: string;
  prioridad: Prioridad;
  cantidadCompra: number;
  presentacion: string | null;
  precioUnitarioCentavos: number | null;
  origenPrecio: OrigenPrecio | null;
  enStock: boolean;
  activo: boolean;
  updatedAt: string;
}

export interface ArticuloMotor {
  id: string;
  nombre: string;
  prioridad: Prioridad;
  cantidadCompra: number;
  precioUnitarioCentavos: number | null;
  enStock: boolean;
}

export interface ItemSeleccionado {
  articuloId: string;
  nombre: string;
  prioridad: Prioridad;
  cantidad: number;
  precioUnitarioCentavos: number;
  costoItemCentavos: number;
  sinPrecio: boolean;
}

export interface ResultadoMotor {
  seleccionados: ItemSeleccionado[];
  descartados: ItemSeleccionado[];
  totalEstimadoCentavos: number;
  presupuestoExcedido: boolean;
}

export interface ResumenFaltantes {
  count: number;
  totalCentavos: number;
  sinPrecioCount: number;
}

export interface DetalleListaItem {
  id: string;
  listaId: string;
  articuloId: string;
  nombre: string;
  prioridad: Prioridad;
  presentacion: string | null;
  cantidadComprada: number;
  precioUnitarioAplicadoCentavos: number;
  costoItemCentavos: number;
  incluidoPorMotor: boolean;
  compradoFinal: boolean;
}

export interface ListaComprasDetalle {
  id: string;
  usuarioId: string;
  presupuestoSnapshotCentavos: number;
  totalEstimadoCentavos: number;
  presupuestoExcedido: boolean;
  estado: EstadoLista;
  fechaCreacion: string;
  detalles: DetalleListaItem[];
}
