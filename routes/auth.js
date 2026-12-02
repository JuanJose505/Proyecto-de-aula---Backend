import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.js";
import { responderCampos, textoValido, correoValido } from "../middlewares/validacion.js";

const router = Router();
const limpiarNombre = (valor) => typeof valor === "string" ? valor.trim().replace(/\s+/g, " ") : "";

async function registrar(req, res, rol) {
  const { email, password, nombre } = req.body;
  const errores = {};
  const nombreLimpio = limpiarNombre(nombre);
  if (!correoValido(email)) errores.email = "Ingresa un correo válido de hasta 100 caracteres.";
  if (typeof password !== "string" || password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
    errores.password = "Usa al menos 6 caracteres y hasta 72 bytes.";
  }
  if (!textoValido(nombreLimpio, 100)) errores.nombre = "Ingresa un nombre de hasta 100 caracteres.";
  if (!["usuario", "admin"].includes(rol)) errores.rol = "Elige Cliente o Administrador.";
  if (Object.keys(errores).length) return responderCampos(res, errores);

  const correo = email.trim().toLowerCase();
  try {
    const hash = await bcrypt.hash(password, 10);
    const [resultado] = await db.execute(
      "INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)",
      [nombreLimpio, correo, hash, rol]
    );
    res.status(201).json({ id: resultado.insertId, nombre: nombreLimpio, email: correo, rol });
  } catch (error) {
    if (error.code !== "ER_DUP_ENTRY") throw error;
    responderCampos(res, { email: "El correo ya está registrado." }, 409);
  }
}

router.post("/registro", (req, res) => registrar(req, res, "usuario"));
router.post("/usuarios", verificarToken, soloAdmin, (req, res) => registrar(req, res, req.body.rol ?? "usuario"));

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const errores = {};
  if (!correoValido(email)) errores.email = "Ingresa un correo válido.";
  if (typeof password !== "string" || !password) errores.password = "Ingresa tu contraseña.";
  if (Object.keys(errores).length) return responderCampos(res, errores);

  const [[usuario]] = await db.execute(
    "SELECT id, email, password, rol FROM usuarios WHERE email = ?", [email.trim().toLowerCase()]
  );
  if (!usuario || !await bcrypt.compare(password, usuario.password)) {
    return res.status(401).json({ error: "Credenciales incorrectas." });
  }

  const { id, rol } = usuario;
  res.set("Cache-Control", "no-store");
  res.json({ token: jwt.sign({ id, email: usuario.email, rol }, process.env.JWT_SECRET, { expiresIn: "1h" }) });
});

router.get("/sesion", verificarToken, async (req, res) => {
  const { id, email, rol } = req.usuario;
  const [[cuenta]] = await db.execute("SELECT nombre FROM usuarios WHERE id = ?", [id]);
  if (!cuenta) return res.status(401).json({ error: "La cuenta de esta sesión ya no existe." });
  res.set("Cache-Control", "no-store");
  res.json({ id, email, rol, nombre: cuenta.nombre });
});

router.get("/prueba", async (req, res) =>{
  res.status(200).json("prueba exitosa");
})

router.patch("/sesion", verificarToken, soloAdmin, async (req, res) => {
  const nombre = limpiarNombre(req.body.nombre);
  if (!textoValido(nombre, 100)) return responderCampos(res, { nombre: "Ingresa un nombre de hasta 100 caracteres." });

  const { id, email, rol } = req.usuario;
  const [resultado] = await db.execute("UPDATE usuarios SET nombre = ? WHERE id = ?", [nombre, id]);
  if (!resultado.affectedRows) return res.status(401).json({ error: "La cuenta de esta sesión ya no existe." });
  res.json({ id, email, rol, nombre });
});

router.get("/usuarios", verificarToken, soloAdmin, async (_req, res) => {
  const [filas] = await db.execute("SELECT id, nombre, email, rol FROM usuarios ORDER BY id");
  res.json(filas);
});




export default router;
