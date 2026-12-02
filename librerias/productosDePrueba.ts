import type { Producto } from "@/tipos/producto";

// Datos de prueba: se reemplazan por los productos reales de Supabase.
// Los impuestos van en 0 porque el precio de venta ya es el precio final.
export const productosDePrueba: Producto[] = [
  { codigoDeBarras: "7701001", nombre: "Aguardiente 750 ml", categoria: "Aguardiente", gradoAlcoholico: 29, costo: 32000, precioDeVenta: 40000, porcentajeIva: 0, porcentajeConsumo: 0, stockActual: 24, stockMinimo: 6 },
  { codigoDeBarras: "7701002", nombre: "Ron añejo 750 ml", categoria: "Ron", gradoAlcoholico: 35, costo: 52000, precioDeVenta: 65000, porcentajeIva: 0, porcentajeConsumo: 0, stockActual: 12, stockMinimo: 4 },
  { codigoDeBarras: "7701003", nombre: "Cerveza lata 330 ml", categoria: "Cerveza", gradoAlcoholico: 4, costo: 2200, precioDeVenta: 3000, porcentajeIva: 0, porcentajeConsumo: 0, stockActual: 120, stockMinimo: 48 },
  { codigoDeBarras: "7701004", nombre: "Whisky 750 ml", categoria: "Whisky", gradoAlcoholico: 40, costo: 95000, precioDeVenta: 120000, porcentajeIva: 0, porcentajeConsumo: 0, stockActual: 3, stockMinimo: 4 },
];