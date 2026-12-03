# Fence Planner Pro

> **Idiomas:** [English](../../README.md) | **Español** | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Calculadora de cercas para contratistas y bricolaje: separación de postes, hoyos, concreto, materiales y costos para cinco tipos de cercas, en sistema métrico e imperial, con profundidad de helada para los 50 estados.

Todo es gratis en la compilación base. No requiere suscripción, compra ni cuenta para calcular: una cuenta solo sincroniza tus proyectos y tu lista de precios entre dispositivos.

- Aplicación web: https://fence-planner.web.app
- Android: paquete `app.fenceplanner.pro`

## Qué hace

El motor calcula, para cualquier tramo de cerca:

- **Separación y conteo de postes.** Postes intermedios, finales, de esquina y de puerta, ajustando la separación cuando el material, el viento o la altura lo exigen.
- **Hoyos.** Diámetro, empotramiento y profundidad por tipo de poste, frente a la línea de helada, con base drenante de grava.
- **Concreto.** Volumen, número de bolsas a comprar y margen de desperdicio.
- **Materiales.** Tablas, travesaños, paneles, malla, herrajes, amarres y barras tensoras con medidas reales cepilladas.
- **Costo.** Rango bajo-alto por partida con fuente y fecha en cada precio.

Cinco tipos de cerca: madera opaca, madera de estacas, malla ciclónica, vinilo, y postes con travesaños.

Herramientas alrededor del motor:

- **Presupuesto PDF.** Documento profesional con calendario de hoyos, materiales y costos, compartible desde el teléfono.
- **Tu propia lista de precios.** Tus precios, tu proveedor y tu tarifa de mano de obra.
- **Comparar proyectos.** De dos a cuatro proyectos lado a lado, destacando diferencias.
- **Simulador (What if).** Costo con otras separaciones, alturas o con/sin mano de obra.
- **Lista de compra.** Exportación en CSV lista para el almacén.
- **Medir desde una foto.** Cuenta postes localmente en el teléfono (y opcionalmente con modelo de visión en Play).
- **Asesor IA.** Segunda opinión sobre pendientes, viento y preguntas al cliente (edición Play).
- **Funciona sin señal.** Caché offline completa; todo excepto las dos funciones IA en la nube opera sin conexión.

## Compilación y pruebas

```bash
npm install
npm test            # pruebas unitarias (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
