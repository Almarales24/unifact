export type VentaDelTurno = {
    numeroDeFactura: string;
    fechaIso: string;
    total: number;
    efectivo: number; // efectivo que quedó en la caja (recibido menos cambio)
    tarjeta: number;
    transferencia: number;
};

// Dinero devuelto al cliente por una factura anulada, registrado en el turno abierto.
export type ReintegroDelTurno = {
    numeroDeFactura: string;
    fechaIso: string;
    motivo: string;
    total: number;
    efectivo: number; // sale de la caja
    tarjeta: number;
    transferencia: number;
};

export type CierreDeCaja = {
    cierreIso: string;
    efectivoEsperado: number;
    efectivoContado: number;
    diferencia: number; // positivo sobra, negativo falta
};

export type TurnoDeCaja = {
    id: string;
    aperturaIso: string;
    montoInicial: number;
    efectivoDelTurnoAnterior?: number; // lo que dejó el turno anterior al cerrar
    ventas: VentaDelTurno[];
    reintegros?: ReintegroDelTurno[];
    cierre?: CierreDeCaja;
};