export type Producto = {
  codigoDeBarras: string;
  nombre: string;
  categoria: string;
  gradoAlcoholico: number; // porcentaje de alcohol, de 0 a 100
  costo: number; // en pesos
  precioDeVenta: number; // en pesos, antes de impuestos
  porcentajeIva: number;
  porcentajeConsumo: number;
  stockActual: number; // unidades en existencia
  stockMinimo: number; // por debajo de esto se avisa que se está acabando
};

export type LineaDeVenta = {
  producto: Producto;
  cantidad: number;
};

export type CambioDePrecio = {
  codigoDeBarras: string;
  nombre: string;
  precioAnterior: number;
  precioNuevo: number;
  fechaIso: string;
  usuario: string;
};