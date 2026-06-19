## Context

The expression-library home currently contains two bundled packs with 30 items each. It renders both as large cards, exposes hard-coded category chips including an empty travel category, labels the first four bundled items as `大家最近在学`, and renders inactive `查看全部` and `查看更多` text controls. Added-state detection reads only the first 50 personal cards, which becomes unreliable as the library grows.

This change keeps content bundled and version-controlled, preserves the existing translation-confirmation flow, and expands discovery without adding community analytics, a CMS, or a cloud content collection.

## Goals / Non-Goals

**Goals:**
- Deliver six practical, privacy-safe packs containing exactly 290 Chinese expression prompts.
- Make all six packs scannable on a phone without turning the home screen into six large banners.
- Ensure every visible category contains content and every visible action works.
- Provide honest, locally derived daily recommendations with a useful `换一批` interaction.
- Keep `已加入` accurate when a user has more than 50 cards.

**Non-Goals:**
- Claim that recommendations represent other users' activity.
- Add popularity tracking, social features, personalization models, or community content.
- Store or suggest a user's real name, address, employer, phone number, identity documents, or itinerary.
- Change translation, pronunciation, review scheduling, or card storage semantics.
- Add a content-management backend or import an entire pack at once.

## Decisions

### Use six fixed communication-domain packs

The bundled module will contain these packs and counts:

| Pack | Count | Internal groups |
|---|---:|---|
| 日常社交 | 60 | 问候寒暄、生活交流、邀约安排、感谢回应、道歉谅解、意见感受 |
| 澄清与求助 | 40 | 请求重复、确认理解、询问含义、请求帮助 |
| 旅行出行 | 60 | 机场登机、入境海关、交通问路、酒店住宿、异常求助 |
| 餐饮购物 | 40 | 入店咨询、点餐需求、结账支付、商品咨询、退换售后 |
| 工作沟通 | 60 | 任务进度、会议沟通、需求确认、协作请求、反馈风险 |
| 紧急情况 | 30 | 医疗求助、遗失被盗、安全报警、联系定位、紧急说明 |

Every item keeps a stable ID, Chinese prompt, disambiguating context, internal group, and suggested tags. Existing pack and item IDs remain unchanged where an existing expression is retained so previously imported cards continue to show `已加入`.

Alternative considered:
- One large ungrouped phrase list: easier to author, but harder to browse and less useful for scenario-based learning.

### Treat privacy-safe content as an editorial invariant

Self-introduction content and concrete personal details are excluded. Generic interaction prompts such as `请问这里有人坐吗？` are allowed; prompts that invite prefilled names, addresses, employers, phone numbers, document numbers, or detailed itineraries are not.

Alternative considered:
- Placeholder templates such as `我的名字是___`: still encourage storing personal data in a shared content surface and add little learning value compared with practical interaction phrases.

### Show all packs in a compact two-column grid

The home screen will render six compact cards in a two-column, three-row grid. Each card shows its title, item count, and visual identity and opens the existing pack-detail page. Because all packs are visible, the section is titled `全部词包`, includes a `6个` count, and does not render `查看全部`.

Category chips are derived from pack metadata rather than hard-coded. Selecting a category filters the pack grid and recommendation pool. This prevents empty categories from appearing as content evolves.

Alternative considered:
- Show four featured packs and keep a separate all-packs page: adds a route and an extra navigation step without benefit at only six packs.

### Replace false social proof with deterministic local recommendations

The section is renamed from `大家最近在学` to `今日推荐`. Its initial batch is selected from bundled items using the local calendar date as a stable seed, so the first recommendations change by day without backend state. `换一批` advances through non-duplicating batches of four and wraps only after the current pool is exhausted.

When a category or search term is active, recommendations come from the matching item pool. Added items retain the existing checkmark and open their card; unadded items open translation confirmation.

Alternative considered:
- Real aggregate popularity: would require new event collection, aggregation, abuse controls, and privacy disclosure, none of which is justified for this stage.

### Page through personal cards when building the provenance index

The library will request personal cards in bounded pages until a short or empty page is returned, then build the `sourceLibraryItemId -> cardId` map. This reuses `listCards`, avoids a new endpoint, and keeps duplicate detection accurate beyond 50 cards. Loading will stop at a documented safety ceiling to avoid unbounded client requests; the ceiling can be replaced by a dedicated provenance endpoint later if needed.

Alternative considered:
- Increase one request to 100 cards: postpones rather than solves the same correctness problem.

## Risks / Trade-offs

- [A 290-item bundled file increases package size and review effort] -> Keep text data structured, add automated count/ID checks, and keep raster covers compressed.
- [Machine-translated phrases may still be unnatural] -> Preserve editable translation confirmation and disambiguating Chinese context.
- [Existing phrases may accidentally receive new IDs] -> Retain current IDs for retained content and verify identifier uniqueness and provenance behavior.
- [Client-side pagination adds loading requests for large libraries] -> Fetch bounded pages in parallel with the home summary and consider a provenance-only API if scale warrants it.
- [Date-derived recommendations are not personalized] -> Label them honestly as recommendations and avoid social or popularity claims.

## Migration Plan

1. Expand the bundled data while preserving IDs for retained expressions.
2. Add four matching pack-cover assets and compact responsive grid styling.
3. Replace hard-coded categories and inactive section links with derived filters and a working recommendation rotation.
4. Replace the first-page-only added-state lookup with bounded pagination.
5. Extend verification for pack counts, total count, unique IDs, required metadata, privacy rules, responsive structure, and bound interactions.
6. Upload a new mini-program client version; no cloud-function deployment or database migration is required.
7. Roll back the client bundle to the pre-change Git commit if content or layout is rejected.

## Open Questions

None. Community popularity and cloud-managed content remain explicit future changes.
