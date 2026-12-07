# FindIt Smart Matching Algorithm Specification

## 1. Design Principles
- **Zero External AI Dependencies:** Deterministic, fast, auditable TypeScript scoring engine.
- **Strict Tenant Isolation:** Only compares `LOST` and `FOUND` reports sharing the exact same verified `tenantId`.
- **Explainable Recommendations:** Persists full `scoreBreakdown` per criterion; matching recommends candidates and never auto-assigns ownership.

## 2. Weight Allocation (100 Points Base)

| Criterion | Weight | Optional? | Scoring Rule |
|---|---|---|---|
| **Category** | 25 | No (Required) | Exact match = 25; mismatch rejects candidate immediately. |
| **Item Name & Keywords** | 25 | No | Normalized text + stop-word removal + symmetric soft token overlap using Levenshtein fuzzy similarity ($\ge 0.72$) + up to 10% description overlap bonus. |
| **Campus Location** | 20 | No | Same area = 20; Same building = 15; Different building, same campus = 8; Different campus, same college = 2. |
| **Date Proximity** | 15 | No | Same day = 15; 1–2 days = 12; 3–5 days = 9; 6–10 days = 5; 11–30 days = 2; >30 days = rejected. |
| **Colour** | 10 | Yes | Exact normalized match = 10; excluded from denominator if missing on either report. |
| **Brand / Model** | 5 | Yes | Fuzzy match ($\ge 0.80$) on brand or model = 5; excluded from denominator if missing on either report. |

## 3. Denominator Normalization Formula

When optional fields (`colour`, `brand/model`) are absent from one or both reports, they are excluded from `maxPossible` rather than penalized as mismatches:

$$\text{normalizedScore} = \min\left(100,\; \text{round}\left(\frac{\text{rawEarned}}{\text{maxPossible}} \times 100\right)\right)$$

## 4. Classification Thresholds

| Score Range | Classification | Visibility |
|---|---|---|
| **80 – 100** | `STRONG` | Displayed & highlighted |
| **60 – 79** | `POSSIBLE` | Displayed with breakdown |
| **0 – 59** | Discarded | Not persisted or shown |

## 5. Worked Example

- **Lost:** `Black Leather Wallet`, `ACCESSORIES`, `BLACK`, `Wildcraft`, VIT Academic Block Library, Dec 5.
- **Found:** `Black Wallet`, `ACCESSORIES`, `BLACK`, *(brand omitted)*, VIT Academic Block Library, Dec 5.
- **Earned:** Category (25) + Name/Keywords (~22.5) + Location (20) + Date (15) + Colour (10) = **92.5**
- **Max Possible:** $25 + 25 + 20 + 15 + 10 = 95$ (Brand excluded)
- **Normalized Score:** $\text{round}(92.5 / 95 \times 100) = \mathbf{97\%}$ (`STRONG` match).

## 6. Limitations
- Requires exact category selection; items miscategorized under `OTHER` will not match specific categories.
- Lexical/fuzzy matching does not perform cross-lingual translation or visual image-embedding comparison (documented as future enhancements).
