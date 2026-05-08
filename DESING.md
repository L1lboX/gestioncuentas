# Guia de diseno del catalogo streaming

Este proyecto usa una estetica de catalogo oscuro con cards inspiradas en plataformas de streaming. La prioridad visual es vender rapido: producto visible, etiqueta corta, descripcion breve, detalles escaneables y precio dominante.

## Principios

- Fondo principal casi negro: `#080808`.
- Superficies internas oscuras por marca/color, no fondos claros.
- Cada producto debe tener un acento fuerte que controle borde, etiqueta, puntos de detalle, precio y boton.
- Las cards normales van en grilla de dos columnas; los productos destacados ocupan ancho completo.
- El gestor debe sentirse operativo y compacto; el flyer debe sentirse como pieza promocional lista para compartir.

## Layout

- `streaming_product_flyer.html` es la vista publica del catalogo.
- `product_manager_with_flyer.html` es el panel de gestion y previsualizacion.
- El flyer usa `.page`, `.header`, `.grid`, `.card`, `.contact-bar`.
- El gestor usa una app de dos columnas: panel izquierdo de formulario y panel derecho de preview.
- Mantener radios amplios en cards promocionales: `14px` a `16px`.
- Usar bordes finos de `0.5px` con baja opacidad del color de acento.

## Tipografia

- Base: `var(--font-sans)` cuando exista; si se vuelve standalone, usar `Inter`, `Arial` o `system-ui`.
- Titulos de producto: blancos, peso `700` a `800`, line-height cerrado.
- Descripciones: gris medio `#aaa`, tamano pequeno, maximo 1-2 lineas idealmente.
- Etiquetas y labels: uppercase, tracking amplio entre `0.08em` y `0.22em`.
- Precios: peso `800` a `900`, color de acento, visualmente mas fuertes que la descripcion.

## Paleta

Colores base existentes:

- Rojo streaming: `#e50914`, fondos `#1a0000` / `#0d0d0d`.
- Azul cyan: `#00a8e0`, fondo `#0a0a14`.
- Azul profundo: `#113ccf` o texto `#60a5fa`, fondo `#080818`.
- Morado: `#7B2FBE` o texto `#c084fc`, fondo `#0c0812`.
- Verde: `#1DB954`, fondo `#080f08`.
- Amber: `#f5a623`, fondo `#1a0e00`.
- Teal: `#00d4aa`, fondo `#001a15`.
- Rosa: `#ff6b6b`, fondo `#1a0000`.
- Gris: `#aaa`, fondo `#111`.

Evitar que toda la pantalla sea un solo color. El negro y los grises deben dominar; los acentos solo guian accion y jerarquia.

## Componentes

### Card destacada

- Clase publica: `.card.full` con `.feat-inner`.
- Imagen a la izquierda en desktop, informacion a la derecha.
- Precio grande `.feat-price`.
- CTA ancho completo: `Pedir ahora`.
- Usar para productos prioritarios o promociones.

### Card normal

- Imagen arriba, contenido abajo.
- Etiqueta dentro de la imagen en la esquina superior izquierda.
- Footer con precio a la izquierda y boton `Pedir` a la derecha.
- Detalles como lista corta con punto de color.

### Imagen

- Si hay foto, debe cubrir con `object-fit: cover`.
- Si no hay foto, usar placeholder oscuro con icono simple y texto `FOTO DEL PRODUCTO`.
- Mantener overlay degradado inferior para conectar imagen y cuerpo de card.

## Datos compartidos

- La fuente publica del catalogo es Supabase.
- La tabla principal es `products`.
- Las imagenes se guardan en el bucket `product-images`.
- El admin se controla con Supabase Auth y la tabla `admin_users`.
- Los productos deben respetar esta estructura logica:

```js
{
  id: string,
  name: string,
  description: string,
  price: number,
  old_price: number,
  details: string[],
  badge: string,
  accent: string,
  bg1: string,
  bg2: string,
  featured: boolean,
  image_url: string | null,
  active: boolean,
  created_at: string
}
```

## Reglas para futuras pantallas

- Reutilizar las mismas clases y escala antes de inventar nuevos estilos.
- Si se agrega una pantalla nueva, partir del negro base, cards oscuras y un acento por producto.
- No usar secciones tipo landing page para gestion; mantener interfaz densa, compacta y directa.
- No agregar decoracion que no ayude a vender o gestionar productos.
- Mantener botones cortos, uppercase y con color de acento.
