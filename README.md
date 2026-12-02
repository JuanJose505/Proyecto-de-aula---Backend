# TecnoMovil API

API REST con Node.js, Express y MySQL. El frontend se ejecuta por separado.

## Ejecutar

Con Git, Node.js con npm y un servidor MySQL en ejecución, descarga la API y entra en su carpeta:

```sh
git clone https://github.com/JuanJose505/Proyecto-de-aula---Backend.git
cd Proyecto-de-aula---Backend
```

1. Importa **schema.sql** en MySQL (por ejemplo, con HeidiSQL). El script crea la base `proyecto_aula` y las cuatro tablas.
2. Copia `.env.example` como `.env` (`Copy-Item .env.example .env` en PowerShell o `cp .env.example .env` en macOS/Linux). Configura la conexión de MySQL y un `JWT_SECRET` propio.
3. Ejecuta `npm ci` y `npm start`. La API escucha en `http://127.0.0.1:3001` por defecto.
4. Sigue el [README del frontend](https://github.com/JuanJose505/Proyectos-web-#readme) en una segunda terminal para iniciar el servidor del frontend en `http://127.0.0.1:5500`. Si cambia el origen, actualiza `FRONTEND_ORIGINS` y la URL de la API en el frontend.

Puedes generar el secreto desde una terminal con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

## Cuentas de demo

Crea una primera cuenta en el formulario del frontend o con `POST /api/registro`. En una base recién instalada, conviértela en administradora desde HeidiSQL usando el correo de esa cuenta:

```sql
UPDATE proyecto_aula.usuarios SET rol = 'admin'
WHERE email = 'tu-correo-de-demo@example.com';
```

Luego inicia sesión para recibir un token con el rol actualizado. Desde **Usuarios** en el panel puedes crear más administradores o clientes. Si quieres mostrar el catálogo, añade productos de demostración desde el panel.

## Pruebas

Importa `TecnoMovil.postman_collection.json`. Define las variables locales `adminEmail` y `adminPassword`, y ejecuta los casos en orden. El recorrido crea un cliente de demo y un producto temporal, prueba los seis endpoints de productos y elimina el producto al final. Cada petición guarda o reutiliza el identificador y el token cuando corresponda.

Las respuestas de validación incluyen `errores` con un mensaje por campo. Las peticiones protegidas usan `Authorization: Bearer <token>`.
