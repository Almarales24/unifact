"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const MINUTOS_DE_INACTIVIDAD = 15;

const EVENTOS_DE_ACTIVIDAD = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"] as const;

// No dibuja nada: solo vigila si la persona sigue usando la pantalla.
export default function CierreAutomatico() {
    const router = useRouter();

    useEffect(() => {
        let temporizador: ReturnType<typeof setTimeout>;

        function reiniciar() {
            clearTimeout(temporizador);
            temporizador = setTimeout(() => {
                router.push("/iniciar-sesion");
            }, MINUTOS_DE_INACTIVIDAD * 60 * 1000);
        }

        for (const evento of EVENTOS_DE_ACTIVIDAD) {
            window.addEventListener(evento, reiniciar, { passive: true });
        }
        reiniciar();

        return () => {
            clearTimeout(temporizador);
            for (const evento of EVENTOS_DE_ACTIVIDAD) {
                window.removeEventListener(evento, reiniciar);
            }
        };
    }, [router]);

    return null;
}