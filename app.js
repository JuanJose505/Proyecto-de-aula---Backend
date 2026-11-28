import express from "express";
import "./db.js";
import auth from "./routes/auth.js";
import productos from "./routes/productos.js";
import clientes from "./routes/clientes.js";
import ordenes from "./routes/ordenes.js";
import { permitirFrontend } from "./middlewares/cors.js";

const app = express();
app.disable("x-powered-by");
app.use(permitirFrontend);
app.use(express.json({ limit: "5mb" }));
app.use((req, _res, next) => {
  req.body ??= {};
  next();
});

app.use("/api", auth);
app.use("/api/productos", productos);
app.use("/api/clientes", clientes);
app.use("/api/ordenes", ordenes);

app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
app.use((error, _req, res, _next) => {
  if (error.type === "entity.parse.failed") return res.status(400).json({ error: "El JSON enviado está mal formado." });
  if (error.type === "entity.too.large") return res.status(413).json({ error: "La petición es demasiado grande." });
  console.error(error.code ?? error.name);
  res.status(500).json({ error: "Error interno del servidor." });
});

export default app;
