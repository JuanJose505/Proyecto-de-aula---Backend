import { Router } from "express";
import { db } from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.js";
import { validarId, responderCampos, correoValido, textoValido } from "../middlewares/validacion.js";

const router = Router();
const ERROR_BD = { error: "Error en la base de datos." };
router.use(verificarToken, soloAdmin);
router.param("id", validarId);

function validarCliente({ nombre, correo, telefono }) {
  const errores = {};
  if (!textoValido(nombre, 100)) errores.nombre = "Ingresa un nombre de hasta 100 caracteres.";
  if (!correoValido(correo)) errores.correo = "Ingresa un correo válido.";
  if (!textoValido(telefono, 20)) errores.telefono = "Ingresa un teléfono de hasta 20 caracteres.";
  return errores;
}

router.get("/", async (req, res) => {
  try {
    const [filas] = await db.query("SELECT * FROM clientes ORDER BY id DESC");
    res.status(200).json(filas);
  } catch (error) {
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const [filas] = await db.query("SELECT * FROM clientes WHERE id = ?", [req.params.id]);
    if (filas.length === 0) {
      return res.status(404).json({ error: "Cliente no encontrado" });
    }
    res.status(200).json(filas[0]);
  } catch (error) {
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.post("/", async (req, res) => {
  try {
    const errores = validarCliente(req.body);
    if (Object.keys(errores).length) return responderCampos(res, errores);
    const nombre = req.body.nombre.trim();
    const correo = req.body.correo.trim().toLowerCase();
    const telefono = req.body.telefono.trim();

    const [resultado] = await db.query(
      "INSERT INTO clientes (nombre, correo, telefono) VALUES (?, ?, ?)",
      [nombre, correo, telefono]
    );
    res.status(201).json({ id: resultado.insertId, nombre, correo, telefono });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return responderCampos(res, { correo: "Ya existe un cliente con ese correo." }, 409);
    }
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.put("/:id", async (req, res) => {
  try {
    const errores = validarCliente(req.body);
    if (Object.keys(errores).length) return responderCampos(res, errores);
    const nombre = req.body.nombre.trim();
    const correo = req.body.correo.trim().toLowerCase();
    const telefono = req.body.telefono.trim();

    const [resultado] = await db.query(
      "UPDATE clientes SET nombre = ?, correo = ?, telefono = ? WHERE id = ?",
      [nombre, correo, telefono, req.params.id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: "Cliente no encontrado" });
    }
    res.status(200).json({ id: Number(req.params.id), nombre, correo, telefono });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return responderCampos(res, { correo: "Ya existe un cliente con ese correo." }, 409);
    }
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const [resultado] = await db.query("DELETE FROM clientes WHERE id = ?", [req.params.id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: "Cliente no encontrado" });
    }
    res.status(204).end();
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({ error: "No se puede eliminar: el cliente tiene órdenes" });
    }
    console.error(error.code ?? error.name);
    res.status(500).json(ERROR_BD);
  }
});

export default router;
