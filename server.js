import app from "./app.js";
import { db } from "./db.js";

if (!process.env.JWT_SECRET) {
  console.error("Falta JWT_SECRET en .env");
  process.exit(1);
}

const puerto = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "127.0.0.1";

try {
  await db.query("SELECT 1");
} catch (error) {
  console.error("No se pudo conectar a MySQL:", error.code ?? error.name);
  await db.end();
  process.exit(1);
}

app.listen(puerto, host, (error) => {
  if (error) {
    console.error("No se pudo iniciar la API:", error.message);
    process.exitCode = 1;
    void db.end();
    return;
  }
  console.log("API en http://" + host + ":" + puerto);
});
