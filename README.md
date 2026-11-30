# Scroll
# Rebotar

Escena interactiva en Three.js donde el scroll no ilustra un verbo: lo hace.

## El verbo

**Rebotar.** Un balón de basket que la gravedad quiere tirar al suelo. Lo único que lo levanta es la velocidad de tu gesto con la rueda del mouse o el trackpad.

## Cómo funciona

Dos fuerzas compiten todo el tiempo:

- **Fuerza constante:** la gravedad. Nunca se apaga.
- **Fuerza del gesto:** la velocidad del scroll (px/s) se convierte en empuje vertical. A 600 px/s el empuje es igual a la gravedad y el balón se queda quieto en el aire.

La página no se mueve: no hay scroll que leer. Lo que se lee es el gesto, en el evento `wheel`.

## Tres comportamientos

| Gesto | Qué pasa |
|---|---|
| **Scrolleas** | El empuje le gana a la gravedad: el balón sube, gira y se ilumina. |
| **Paras** | La gravedad gana: el balón cae y rebota en el suelo. |
| **Inviertes** | El empuje va hacia abajo: cae más rápido que la gravedad, se aplasta y rebota más fuerte. |

## Datos del gesto

En pantalla se muestran los datos que llegan del evento `wheel`:

- `deltaMode`: unidad del delta (píxeles, líneas o páginas)
- `deltaY`: el último cambio que llegó
- `deltaTotal`: la suma de todos los cambios
- `direction`: 1 abajo · -1 arriba · 0 quieto
- `speed`: velocidad del gesto suavizada, en px/s
- `eventos/s`: cuántos eventos llegan por segundo

## Autora

Natalia Ramírez Cuevas — Interacción y Render Web, 3er semestre.
