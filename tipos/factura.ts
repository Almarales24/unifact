import type { TotalesDeVenta } from "@/librerias/impuestos";
import type { Cliente } from "@/tipos/cliente";
import type { Pago } from "@/tipos/pago";
import type { LineaDeVenta } from "@/tipos/producto";

export type AnulacionDeFactura = {
    fechaIso: string;
    motivo: string;
    usuario: string;
    devolvioInventario: boolean;
};

// Datos del cliente tal como quedaron en la factura el día de la venta.
export type ClienteDeFactura = Pick<Cliente, "tipoDeDocumento" | "numeroDeDocumento" | "nombre">;

export type Factura = {
    numero: string;
    fechaIso: string;
    lineas: LineaDeVenta[];
    totales: TotalesDeVenta;
    pagos: Pago[];
    cambio: number;
    cliente?: ClienteDeFactura;
    anulacion?: AnulacionDeFactura;
};