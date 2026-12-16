# E.ON Next

Integración de Gladys para E.ON Next (Reino Unido): lecturas de contadores, saldo de la cuenta y carga inteligente Next Drive para vehículos eléctricos, leídos desde la nube de E.ON Next.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **E.ON Next** y haga clic en **Instalar**.

## Configuración

Introduzca el **correo** y la **contraseña** de su cuenta en línea de E.ON Next. El **número de cuenta** es opcional (si está vacío se usa la primera cuenta). El **intervalo de actualización** es de 30 minutos por defecto (mínimo 5 minutos). **Probar la conexión** comprueba sus datos. La integración es solo en la nube: no se instala nada en casa y su contraseña se queda en su Gladys.

## Dispositivos

Una vez conectada, aparece un dispositivo **E.ON Next <cuenta>**: lectura del contador de electricidad (kWh), lectura del contador de gas (kWh), saldo de la cuenta (GBP, negativo = crédito), si hay una franja de carga Next Drive activa y la siguiente franja.

## Escenas y paneles

**Disparadores**: _Franja de carga Next Drive iniciada_ y _Nueva lectura de contador_ (filtro electricidad o gas). **Acción**: _Actualizar datos de E.ON Next_, que devuelve las lecturas a las acciones siguientes. **Widget**: _E.ON Next_ muestra la lectura de electricidad, el saldo, la franja Next Drive y un botón de actualización.

## Límites

E.ON Next no tiene documentación pública: la integración usa la misma API en línea que la aplicación de E.ON Next. Los datos ausentes (sin gas, sin vehículo) quedan vacíos. Las lecturas dependen de lo que publique E.ON Next, a menudo una vez al día.

## Ayuda

Abra una incidencia en el repositorio de la integración.
