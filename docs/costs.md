# Costs: fixed and variable

**Status: Draft, Sat 28 Nov 2026, 17:50, H.** Our own estimates for the first year with one fleet. Every figure is an assumption unless a source is given. M to fold it into the business model spreadsheet.

## The unit: one flight minute = one km flown

The drone flies at 60 km/h on average, so **one minute of flight is one km flown**. We count costs, and can price, per flight minute. The same unit covers both use cases:

- **Patrol:** a stretch of line, priced by the km flown.
- **Watch over one area** (an inspection or a surveillance loop around a known spot): priced by the minutes spent there.

How many km of *line* one km flown covers depends on the route: one way with a pickup at the end, it is 1:1; out and back, it is 1:2 or worse. M's spreadsheet assumes 3 km flown per km of line, from a published trial elsewhere (262 km flown for 85 km of line).

## Capacity of one fleet

10 drones × 1 flight a day × 25 min × 200 flight days = **50,000 flight minutes = 50,000 km flown a year.** That is about 4 hours of flight a day for the fleet.

## Fixed costs (per year)

| Item | €/year | Basis |
|---|---|---|
| Core team: 3 people × €30,000 | 90,000 | H, 28 Nov. In year 1 the team also flies and maintains the drones |
| Drones: 10 × €2,000 over 2 years, plus chargers and spare batteries | 13,000 | €2,000 per drone (H) |
| Software platform base: hosting, storage, tools | 10,000 | Placeholder: L to estimate |
| Insurance: drone third-party liability and company | 6,000 | Assumption |
| Permit to fly beyond sight (Traficom): preparation and fees | 10,000 | Assumption, mostly in year 1 |
| Vehicle lease | 8,000 | Assumption |
| Admin: accounting, legal, workspace, licences | 12,000 | Assumption |
| **Total fixed** | **149,000** | |

## Variable costs (per flight minute = per km flown)

| Item | €/min | Basis |
|---|---|---|
| Supervising the flight | 0.67 | €40/h (team calculation, 28 Nov) |
| Maintenance and ground work | 0.67 | 1 h per flight hour at €40/h (team calculation) |
| Travel: fuel and daily allowances | 0.32 | Assumption: about €80 a day for the fleet's 250 min |
| Batteries and wear, crash reserve | 0.10 | Assumption: a €150 battery lasts about 250 flights; 20 % of drone value a year |
| Data storage and processing | 0.15 | Placeholder: L to estimate |
| **Total variable** | **1.90** | of which 1.33 is labour |

While the core team does the flying, the labour is inside their salaries and the extra cost is **€0.57 per minute**. With hired operators it is €1.90.

## What it adds up to

At full capacity (50,000 minutes a year):

| | Total cost a year | Cost per flight minute |
|---|---|---|
| Core team flies | 177,500 | **€3.55** |
| Hired operators | 244,000 | €4.88 |

**Break-even, flight minutes a year** = fixed costs ÷ (price per minute − variable cost per minute):

| Price per flight minute | Core team flies | Hired operators |
|---|---|---|
| €2 | 104,000: more than one fleet can fly | never |
| €5 | 34,000 | 48,000 |
| €10 | 16,000 | 18,000 |

One fleet flies 50,000 minutes a year, so **from about €5 per flight minute one fleet pays for itself**.

## Not included yet

- Sales and marketing.
- Development: docks, autonomy, the analysis software beyond the hackathon.
- Hotel nights for lines far from home.
- The cost of money (loans or investment) and grants (M's spreadsheet has a grants line).

## Differences from M's spreadsheet

- Staff: €30,000 per person here, €60,000 in the spreadsheet.
- Capacity: counted here as km flown (50,000 a year); the spreadsheet counts km of line (50,000 ÷ 3 ≈ 16,700).
- Added here: insurance, permits, vehicle, travel, admin, wear.
