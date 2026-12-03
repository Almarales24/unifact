import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Misma ruta corta "@/" que usa el proyecto.
const raiz = fileURLToPath(new URL(".", import.meta.url)).replace(/\\/g, "/").replace(/\/$/, "");

export default defineConfig({
    resolve: {
        alias: [{ find: /^@\//, replacement: `${raiz}/` }],
    },
    test: {
        environment: "node",
        include: ["pruebas/**/*.prueba.ts"],
    },
});