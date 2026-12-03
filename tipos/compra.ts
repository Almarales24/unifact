export type Presentacion = "unidades" | "cajas";

export type CompraRegistrada = {
  codigoDeBarras: string;
  nombre: string;
  proveedor: string;
  presentacion: Presentacion;
  cantidad: number;
  unidadesPorCaja: number;
  unidadesTotales: number;
  costoTotal: number;
  fechaIso: string;
  usuario: string;
};