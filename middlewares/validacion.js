export function responderCampos(res, errores, status = 400) {
  return res.status(status).json({ error: "Revisa los campos indicados.", errores });
}

export function textoValido(valor, maximo) {
  return typeof valor === "string" && valor.trim().length > 0 && valor.trim().length <= maximo;
}

export function correoValido(valor) {
  return textoValido(valor, 100) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim());
}

export function importeValido(valor) {
  return Number.isFinite(valor) && valor >= 0 && valor <= 99999999.99;
}

export function idValido(valor) {
  return Number.isInteger(valor) && valor > 0 && valor <= 2147483647;
}

export function validarId(_req, res, next, id) {
  if (!/^\d+$/.test(id) || !idValido(Number(id))) {
    return responderCampos(res, { id: "El id debe ser un entero positivo." });
  }
  next();
}
