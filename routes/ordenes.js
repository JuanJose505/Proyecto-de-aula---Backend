import { Router } from "express";
import { db } from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.js";
import { validarId, responderCampos, idValido, importeValido } from "../middlewares/validacion.js";

const router = Router();
const ERROR_BD = { error: "Error en la base de datos." };
router.use(verificarToken, soloAdmin);
router.param("id", validarId);

const ESTADOS = ["pendiente", "proceso", "entregada", "cancelada"];

// El JOIN trae los nombres para que la pantalla muestre lo mismo que antes
const SELECT_ORDENES = `
  SELECT o.id, o.codigo, o.cliente_id, o.producto_id,
         c.nombre AS cliente, p.nombre AS producto,
         o.fecha, o.total, o.estado
  FROM ordenes o
  JOIN clientes c ON c.id = o.cliente_id
  JOIN productos p ON p.id = o.producto_id`;

function validarOrden({ cliente_id, producto_id, fecha, total, estado }) {
  const errores = {};
  if (!idValido(cliente_id)) errores.cliente_id = "Selecciona un cliente válido.";
  if (!idValido(producto_id)) errores.producto_id = "Selecciona un producto válido.";
  if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !fechaReal(fecha)) {
    errores.fecha = "Ingresa una fecha válida.";
  }
  if (!importeValido(total)) errores.total = "Ingresa un total válido, mayor o igual a cero.";
  if (!ESTADOS.includes(estado)) errores.estado = "Selecciona un estado válido.";
  return errores;
}

function fechaReal(fecha) {
  const date = new Date(fecha + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === fecha && Number(fecha.slice(0, 4)) >= 1000;
}

// "#ORD-7829" -> la siguiente es "#ORD-7830"
async function generarCodigoOrden() {
  const [filas] = await db.query(
    "SELECT MAX(CAST(SUBSTRING(codigo, 6) AS UNSIGNED)) AS mayor FROM ordenes"
  );
  return "#ORD-" + ((filas[0].mayor ?? 7000) + 1);
}

router.get("/", async (req, res) => {
  try {
    const [filas] = await db.query(SELECT_ORDENES + " ORDER BY o.id DESC");
    res.status(200).json(filas);
  } catch (error) {
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const [filas] = await db.query(SELECT_ORDENES + " WHERE o.id = ?", [req.params.id]);
    if (filas.length === 0) {
      return res.status(404).json({ error: "Orden no encontrada" });
    }
    res.status(200).json(filas[0]);
  } catch (error) {
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.post("/", async (req, res) => {
  try {
    const errores = validarOrden(req.body);
    if (Object.keys(errores).length) return responderCampos(res, errores);
    const { cliente_id, producto_id, fecha, total, estado } = req.body;
    const codigo = await generarCodigoOrden();

    const [resultado] = await db.query(
      "INSERT INTO ordenes (codigo, cliente_id, producto_id, fecha, total, estado) VALUES (?, ?, ?, ?, ?, ?)",
      [codigo, cliente_id, producto_id, fecha, total, estado]
    );
    const [filas] = await db.query(SELECT_ORDENES + " WHERE o.id = ?", [resultado.insertId]);
    res.status(201).json(filas[0]);
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      const campo = error.sqlMessage?.includes("producto_id") ? "producto_id" : "cliente_id";
      return responderCampos(res, { [campo]: "El registro seleccionado ya no existe." });
    }
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.put("/:id", async (req, res) => {
  try {
    const errores = validarOrden(req.body);
    if (Object.keys(errores).length) return responderCampos(res, errores);
    const { cliente_id, producto_id, fecha, total, estado } = req.body;

    const [resultado] = await db.query(
      "UPDATE ordenes SET cliente_id = ?, producto_id = ?, fecha = ?, total = ?, estado = ? WHERE id = ?",
      [cliente_id, producto_id, fecha, total, estado, req.params.id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: "Orden no encontrada" });
    }
    const [filas] = await db.query(SELECT_ORDENES + " WHERE o.id = ?", [req.params.id]);
    res.status(200).json(filas[0]);
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      const campo = error.sqlMessage?.includes("producto_id") ? "producto_id" : "cliente_id";
      return responderCampos(res, { [campo]: "El registro seleccionado ya no existe." });
    }
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const [resultado] = await db.query("DELETE FROM ordenes WHERE id = ?", [req.params.id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: "Orden no encontrada" });
    }
    res.status(204).end();
  } catch (error) {
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

export default router;
