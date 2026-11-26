# Enfoque de catálogo y encargos

## Objetivo

La aplicación se orientará a un catálogo de productos bajo encargo. La persona usuaria configura una solicitud y la remite para su revisión; no existe checkout ni pago automático. La revisión, el cobro por PayPal y el lanzamiento del pedido a Printful se realizan de forma expresa desde la administración.

Este diseño mejora el control operativo y la trazabilidad. No constituye, por sí mismo, una garantía sobre el encuadramiento fiscal o de Seguridad Social, que dependerá de la actividad real y deberá validarse con una gestoría.

## Criterio fiscal y de Seguridad Social previsto

La previsión de partida es mantener el alta censal en Hacienda y cumplir las obligaciones fiscales que correspondan, incluidas las declaraciones trimestrales aplicables aunque el resultado sea cero. No se prevé alta en RETA mientras la actividad sea realmente puntual, de bajo volumen y bajo demanda.

Esta previsión debe ser confirmada por una gestoría antes de aceptar encargos pagados. El alta censal en Hacienda y el alta en RETA son obligaciones independientes: el hecho de no solicitar el alta en RETA no impide que la TGSS pueda valorar posteriormente la habitualidad a partir de la actividad real.

## Flujo de usuario

1. Explora el catálogo y configura productos, variantes, tallas y cantidades.
2. El configurador mantiene los precios dinámicos por variante (por ejemplo, S: 18 EUR y 3XL: 22 EUR).
3. Introduce el destino para calcular el envío con Printful.
4. Ve un desglose claro: productos, envío estimado y total estimado.
5. Envía una **solicitud de encargo**. No realiza una compra ni un pago en ese momento.
6. Recibe confirmación de que se revisará su solicitud y que se le enviarán el importe definitivo e instrucciones de pago.
7. Tras recibir y aceptar la propuesta final, paga mediante el enlace de PayPal enviado manualmente.

## Flujo de administración

1. Revisar el encargo y el desglose calculado.
2. Validar coste, disponibilidad, dirección, envío y plazo frente a Printful.
3. Confirmar o modificar el presupuesto, siempre comunicando al usuario cualquier cambio antes del pago.
4. Enviar manualmente el enlace de PayPal.
5. Registrar/confirmar el pago.
6. Lanzar el pedido a Printful mediante un botón explícito del panel de administración.
7. Registrar identificador de Printful, producción, seguimiento, incidencias y cierre.

## Estados del encargo

`solicitud_recibida` -> `en_revision` -> `presupuesto_enviado` -> `pendiente_de_pago` -> `pagado` -> `enviado_a_printful` -> `en_produccion` -> `enviado` -> `cerrado`

Estados alternativos: `rechazado`, `cancelado`, `reembolsado`.

## Datos que se deben conservar en MongoDB

- Datos de contacto y destino necesarios para gestionar el encargo.
- Líneas de producto: producto, variante, talla, cantidad y precio unitario mostrado.
- Instantánea del cálculo: subtotal de productos, coste de envío estimado por Printful, total, moneda, destino y fecha.
- Presupuesto final aceptado: debe mantenerse inmutable tras la aceptación/pago.
- Historial de estados y de acciones administrativas.
- Referencia y confirmación del pago PayPal.
- Coste y referencia de Printful, seguimiento y comunicaciones al usuario.

## Presentación en la web

- Usar "Catálogo", "Encargos" y "Solicitar encargo"; no "tienda", "carrito" ni "comprar".
- No mostrar stock ni habilitar pago automático.
- Mostrar precios por variante y el envío de forma desglosada.
- Indicar que el total mostrado se calcula según los productos y el destino, que será revisado antes del pago y que el encargo no queda aceptado hasta la confirmación posterior.

Ejemplo de desglose:

```text
Camiseta talla 3XL x 1     22,00 EUR
Envio estimado              5,99 EUR
-----------------------------------
Total estimado             27,99 EUR
```

## Principios de implementación

- El frontend puede automatizar configuración, cálculo y envío de la solicitud.
- El backend guarda la instantánea del precio en el momento de solicitar.
- No se actualizan silenciosamente ni el precio ni el envío: una diferencia posterior requiere una propuesta final nueva o actualizada y aceptación del usuario.
- El pedido de Printful solo se crea tras confirmación de pago y acción manual de administración.
- Deben existir medidas de seguridad, control de acceso de administrador, validación de webhooks y minimización/protección de datos personales.
