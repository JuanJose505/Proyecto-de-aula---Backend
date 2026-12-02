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
3. En el archivo `.env`, configura los orígenes permitidos. Usa solo el dominio de GitHub Pages, sin la ruta del proyecto:

   ```dotenv
   FRONTEND_ORIGINS=https://juanjose505.github.io,http://127.0.0.1:5500,http://localhost:5500
   ```

4. Ejecuta `npm ci` para instalar las dependencias. Luego ejecuta `npm start`. La API escucha en `http://127.0.0.1:3001` por defecto. Si editas el archivo `.env`, reinicia la API.

Puedes generar el secreto desde una terminal con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

## Usar TecnoMovil después de la instalación

Enciende MySQL, ejecuta `npm start` desde la carpeta del backend y deja abierta esa terminal. Abre la web en el mismo equipo, ya que `127.0.0.1` apunta al computador donde se ejecuta el navegador. GitHub Pages se encarga de servir el frontend. [Abrir TecnoMovil en GitHub Pages](https://juanjose505.github.io/Proyectos-web-/Proyecto%20de%20aula/).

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
