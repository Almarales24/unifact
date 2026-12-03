import type { TotalesDeVenta } from "@/librerias/impuestos";
import type { Pago } from "@/tipos/pago";
import type { LineaDeVenta } from "@/tipos/producto";

export type AnulacionDeFactura = {
    fechaIso: string;
    motivo: string;
    usuario: string;
    devolvioInventario: boolean;
};

export type Factura = {
    numero: string;
    fechaIso: string;
    lineas: LineaDeVenta[];
    totales: TotalesDeVenta;
    pagos: Pago[];
    cambio: number;
    anulacion?: AnulacionDeFactura;
};