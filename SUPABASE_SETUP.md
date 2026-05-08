# Setup Supabase + Vercel

## 1. Crear proyecto en Supabase

Crea un proyecto en Supabase y copia:

- Project URL
- anon public key

Pegalos en `supabase-config.js`:

```js
SUPABASE_URL: 'https://xxxxx.supabase.co',
SUPABASE_ANON_KEY: 'xxxxx',
WHATSAPP_NUMBER: '51987654321'
```

El numero de WhatsApp debe ir sin `+`, sin espacios y con codigo de pais.

## 2. Crear tablas y politicas

En Supabase abre SQL Editor y ejecuta todo el archivo `supabase-schema.sql`.

Si ya habias ejecutado una version anterior, vuelve a ejecutar el archivo actualizado. Es seguro porque usa `if not exists` y tambien agrega la columna `category` que usan los filtros.

## 3. Crear tu usuario admin

En Supabase ve a Authentication > Users y crea tu usuario con email y contrasena.

Luego ejecuta en SQL Editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'TU_EMAIL_ADMIN@correo.com'
on conflict (user_id) do nothing;
```

Ese usuario sera el unico autorizado para usar `/admin`.

## 4. Publicar en Vercel

Sube este proyecto a Vercel como sitio estatico. Las rutas quedan asi:

- `/` catalogo publico.
- `/admin` panel de gestion con login.

No hay enlace visible hacia `/admin` desde el catalogo.

## 5. Botones de WhatsApp

Cada boton crea un mensaje con:

- nombre del producto
- precio
- etiqueta
- descripcion

El mensaje se abre hacia el numero configurado en `WHATSAPP_NUMBER`.
