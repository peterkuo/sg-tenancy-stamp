# LAW-SPEC: Singapore IRAS Tenancy Agreement Stamp Duty (`sg-tenancy-stamp`)

## 1. Metadata & Effective Window
- **App Slug**: `sg-tenancy-stamp`
- **Jurisdiction**: Singapore (SG — Inland Revenue Authority of Singapore / IRAS)
- **Statute / Scheme**: Stamp Duties Act 1929 — Lease / Tenancy Agreement Stamp Duty (0.4% of Total Rent for Leases <= 4 Years; 0.4% of 4 × AAR for Leases > 4 Years; Exempt if AAR <= S$1,000)
- **Active Law Window**: `2014-02-22` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: SGD (S$); IRAS rounds stamp duty down to the nearest dollar (`floor`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Inland Revenue Authority of Singapore (IRAS) | Stamp Duty for Renting a Property (0.4% Lease Duty Rate, 4-Year Cap & S$1,000 AAR Exemption) | https://www.iras.gov.sg/taxes/stamp-duty/for-property/renting-a-property |
| S2 | Inland Revenue Authority of Singapore (IRAS) | Calculating Lease Duty Based on Average Annual Rent (AAR) | https://www.iras.gov.sg/taxes/stamp-duty/for-property/renting-a-property/calculating-lease-duty |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `monthlyRentSgd` | number | `> 0` | `3000` | Contractual monthly rent including maintenance/furniture fees (excluding GST). |
| `leaseMonths` | number | `> 0` | `12` | Total lease duration in months (`<= 48` months uses total rent; `> 48` months caps base at `4 × AAR`). |

### 3.2 Core Statutory Constants (IRAS, S1, S2)
1. **Exemption Threshold**: Leases with Average Annual Rent (`AAR = monthlyRentSgd × 12`) **`<= S$1,000`** are exempt (`stampDuty = 0`).
2. **Lease `<= 4 Years` (`<= 48` months)**: `stampDuty = floor(0.004 × (monthlyRentSgd × leaseMonths))`.
3. **Lease `> 4 Years` (`> 48` months) or Indefinite**: `stampDuty = floor(0.004 × (4 × AAR))`.
4. **Stamping Deadline**: Within `14 days` of signing in Singapore (`30 days` if signed overseas).

### 3.3 Exact Calculation Algorithm
```text
aar = monthlyRentSgd * 12
if aar <= 1000:
  stampDutySgd = 0
elif leaseMonths <= 48:
  stampDutySgd = floor(monthlyRentSgd * leaseMonths * 0.004)
else:
  stampDutySgd = floor(4 * aar * 0.004)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (S$3,000/mo, 12 months -> total S$36,000 × 0.4% = S$144)**: `monthlyRentSgd=3000, leaseMonths=12, totalRent=36000, stampDutySgd=144` (S1).
2. **Case 2 (S$3,000/mo, 24 months -> total S$72,000 × 0.4% = S$288)**: `monthlyRentSgd=3000, leaseMonths=24, totalRent=72000, stampDutySgd=288` (S1).
3. **Case 3 (S$4,000/mo, 36 months -> total S$144,000 × 0.4% = S$576)**: `monthlyRentSgd=4000, leaseMonths=36, totalRent=144000, stampDutySgd=576` (S1).
4. **Case 4 (S$3,000/mo, 60 months > 4 yrs -> base capped at 4 × AAR S$144,000 × 0.4% = S$576)**: `monthlyRentSgd=3000, leaseMonths=60, aar=36000, stampDutySgd=576` (S2).
5. **Case 5 (Exempt AAR <= S$1,000: S$80/mo, 12 months -> AAR S$960 -> S$0)**: `monthlyRentSgd=80, leaseMonths=12, aar=960, stampDutySgd=0` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Singapore IRAS tenancy stamp duty (0.4% total rent <=4 yrs, 0.4% of 4×AAR >4 yrs, S$1,000 AAR exemption) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B12 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched 0.4% duty, <=48m vs 4*AAR cap, AAR<=S$1,000 exemption, floor rounding, and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
