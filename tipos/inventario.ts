export type TipoDeAjuste = "entrada" | "salida";

export type MovimientoDeInventario = {
  codigoDeBarras: string;
  nombre: string;
  tipo: TipoDeAjuste;
  cantidad: number;
  motivo: string;
  existenciasAntes: number;
  existenciasDespues: number;
  fechaIso: string;
  usuario: string;
};