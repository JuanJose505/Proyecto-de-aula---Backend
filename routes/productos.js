import { Router } from "express";
import { db } from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.js";
import { validarId, responderCampos, textoValido, importeValido } from "../middlewares/validacion.js";

const router = Router();
const campos = ["nombre", "categoria", "precio", "unidades", "imagen"];
const COLUMNAS = campos.join(", ");
router.param("id", validarId);

function validarProducto(body, parcial = false) {
  const errores = {};
  const datos = {};
  const camposValidar = parcial ? campos.filter((campo) => Object.hasOwn(body, campo)) : campos;
  if (parcial && camposValidar.length === 0) errores.producto = "Envía al menos un campo de producto.";

  for (const campo of camposValidar) {
    const valor = body[campo];
    if (campo === "nombre" || campo === "categoria") {
      const maximo = campo === "nombre" ? 100 : 50;
      if (!textoValido(valor, maximo)) {
        errores[campo] = "Ingresa un texto de hasta " + maximo + " caracteres.";
      } else {
        datos[campo] = valor.trim();
      }
    } else if (campo === "precio") {
      if (!importeValido(valor)) errores.precio = "Ingresa un precio válido, mayor o igual a cero.";
      else datos.precio = valor;
    } else if (campo === "unidades") {
      if (!Number.isInteger(valor) || valor < 0 || valor > 2147483647) {
        errores.unidades = "Ingresa una cantidad entera mayor o igual a cero.";
      } else {
        datos.unidades = valor;
      }
    } else if (valor !== undefined && valor !== null && typeof valor !== "string") {
      errores.imagen = "La imagen debe ser texto o quedar vacía.";
    } else {
      datos.imagen = valor ?? "";
    }
  }
  return { errores, datos };
}

async function buscar(id) {
  const [[producto]] = await db.execute("SELECT id, " + COLUMNAS + " FROM productos WHERE id = ?", [id]);
  return producto;
}

router.get("/", async (_req, res) => {
  const [productos] = await db.execute("SELECT id, " + COLUMNAS + " FROM productos ORDER BY id DESC");
  res.json(productos);
});

router.get("/:id", async (req, res) => {
  const producto = await buscar(req.params.id);
  if (!producto) return res.status(404).json({ error: "Producto no encontrado." });
  res.json(producto);
});

router.post("/", verificarToken, soloAdmin, async (req, res) => {
  const { errores, datos } = validarProducto(req.body);
  if (Object.keys(errores).length) return responderCampos(res, errores);
  const [resultado] = await db.execute(
    "INSERT INTO productos (" + COLUMNAS + ") VALUES (?, ?, ?, ?, ?)",
    campos.map((campo) => datos[campo])
  );
  res.status(201).json({ id: resultado.insertId, ...datos });
});

async function actualizar(req, res, parcial) {
  const { errores, datos } = validarProducto(req.body, parcial);
  if (Object.keys(errores).length) return responderCampos(res, errores);
  const columnas = Object.keys(datos);
  const asignaciones = columnas.map((campo) => campo + " = ?").join(", ");
  const [resultado] = await db.execute(
    "UPDATE productos SET " + asignaciones + " WHERE id = ?", [...Object.values(datos), req.params.id]
  );
  if (!resultado.affectedRows) return res.status(404).json({ error: "Producto no encontrado." });
  const producto = await buscar(req.params.id);
  if (!producto) return res.status(404).json({ error: "Producto no encontrado." });
  res.json(producto);
}

router.put("/:id", verificarToken, soloAdmin, (req, res) => actualizar(req, res, false));
router.patch("/:id", verificarToken, soloAdmin, (req, res) => actualizar(req, res, true));

router.delete("/:id", verificarToken, soloAdmin, async (req, res) => {
  try {
    const [resultado] = await db.execute("DELETE FROM productos WHERE id = ?", [req.params.id]);
    if (!resultado.affectedRows) return res.status(404).json({ error: "Producto no encontrado." });
    res.status(204).end();
  } catch (error) {
    if (error.code !== "ER_ROW_IS_REFERENCED_2") throw error;
    res.status(409).json({ error: "No se puede eliminar: el producto tiene órdenes." });
  }
});

export default router;
