# Fence Planner Pro

> **언어:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | **한국어** | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

시공업자와 DIY 사용자를 위한 울타리 물량 산출 앱입니다. 5가지 울타리 유형의 기둥 간격, 기초 구멍, 콘크리트, 자재 및 비용을 미터법과 야드파운드법으로 계산하며 50개 주의 동결 깊이 데이터를 포함합니다.

계산을 위해 구독, 결제 또는 계정이 필요하지 않으며, 계정은 여러 기기 간 프로젝트와 단가표를 동기화할 때만 사용됩니다.

- 웹 앱: https://fence-planner.web.app
- Android: 패키지 `app.fenceplanner.pro`

## 주요 기능

- **기둥 간격 및 수량:** 중간, 끝, 코너, 출입문 기둥과 자재·풍하중·높이에 따른 자동 간격 조정.
- **기초 구멍:** 동결 깊이 및 배수용 자갈층을 반영한 구멍 지름, 매입 깊이, 총 깊이.
- **콘크리트:** 부피, 구매할 포대 수, 손실 여유율 반영.
- **자재 목록:** 호칭 치수가 아닌 실제 대패 가공 폭 기준으로 판재, 가로대, 패널, 철망, 철물 산출.
- **PDF 견적서 & CSV:** 휴대전화에서 바로 공유 가능한 PDF 견적과 자재상용 CSV 구매 목록.
- **사용자 단가표:** 거래처 단가와 시공 인건비를 직접 입력해 반영.
- **프로젝트 비교 & 가상 시뮬레이션:** 2~4개 프로젝트 비교 및 간격·높이별 비용 시뮬레이션.
- **사진으로 측정:** 기기 내에서 기둥 수를 세며 필요 시 Play 에디션의 클라우드 AI 활용 가능.
- **완전 오프라인 지원:** 클라우드 AI 두 기능을 제외한 모든 기능이 신호 없는 현장에서도 작동합니다.

## 빌드 및 테스트

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
