const origenes = new Set(
  (process.env.FRONTEND_ORIGINS ?? "http://localhost:5500,http://127.0.0.1:5500")
    .split(",").map((origen) => origen.trim()).filter(Boolean)
);

export function permitirFrontend(req, res, next) {
  res.vary("Origin");
  const origen = req.get("Origin");
  if (!origen) return next();
  if (!origenes.has(origen)) return res.status(403).json({ error: "Origen no autorizado." });

  res.set("Access-Control-Allow-Origin", origen);
  if (req.method === "OPTIONS") {
    res.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    return res.status(204).end();
  }
  next();
}
