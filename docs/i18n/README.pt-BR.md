# Fence Planner Pro

> **Idiomas:** [English](../../README.md) | [Español](README.es.md) | **Português (Brasil)** | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Calculadora de cercas para profissionais e faça-você-mesmo: espaçamento de mourões, furos, concreto, materiais e custos para cinco tipos de cerca, nos sistemas métrico e imperial, com profundidade de geada para todos os 50 estados.

Não há assinatura nem conta obrigatória para calcular — uma conta serve apenas para sincronizar projetos e sua tabela de preços entre aparelhos.

- Web app: https://fence-planner.web.app
- Android: pacote `app.fenceplanner.pro`

## O que ele faz

O motor calcula para qualquer trecho de cerca:

- **Espaçamento e contagem de mourões.** Mourões de linha, fim, canto e portão, com redução automática conforme vento, material ou altura.
- **Furos.** Diâmetro, engastamento e profundidade por tipo de mourão, considerando a linha de geada e base drenante de brita.
- **Concreto.** Volume, quantidade de sacos para compra e margem de perda.
- **Materiais.** Tábuas, réguas, painéis, telas, ferragens e arames com medidas reais aparelhadas.
- **Custo.** Faixa mínimo-máximo por item com fonte e data em cada preço.

Cinco tipos de cerca: madeira fechada, ripado de madeira, alambrado, vinil e mourão com réguas.

Recursos adicionais:

- **Orçamento em PDF.** Tomada de materiais completa compartilhável pelo celular.
- **Sua própria tabela de preços.** Seus preços, seu fornecedor e sua diária de mão de obra.
- **Comparar projetos.** De dois a quatro projetos lado a lado com destaque para diferenças.
- **Simulação (What if).** Custos em outros espaçamentos, alturas e com ou sem instalação.
- **Lista de compras.** Materiais exportados em CSV.
- **Medir por foto.** Contagem local de mourões no aparelho (com fallback IA opcional na edição Play).
- **Consultor IA.** Segunda opinião sobre declive, vento e dúvidas com o cliente (edição Play).
- **Funciona sem sinal.** Tudo funciona offline, exceto os dois recursos de IA na nuvem.

## Execução e testes

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
