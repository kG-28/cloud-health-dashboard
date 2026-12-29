# CloudScope — Cloud Health & Cost Dashboard

An original, **AI-assisted portfolio learning demo** using fixed, synthetic cloud telemetry. It illustrates the basic thinking behind AWS observability and FinOps without connecting to an actual AWS account or incurring cloud costs.

## Run locally

Download or clone the repository and open `index.html` in any modern web browser. No API keys, packages or build step are needed. Alternatively:

```sh
python -m http.server 8000
```

Open http://localhost:8000/. For the calculation tests, use Node.js 18 or newer:

```sh
node --test model.test.js app.test.js
```

## What the demo does

- Tracks eight synthetic resources across Mumbai, Ireland and Virginia regions.
- Calculates the number of healthy resources, affected resources, and projected 30-day cost (daily estimate × 30).
- Shows projected regional cost against illustrative budgets and sorts alerts by severity.
- Combines region, case-insensitive resource search and attention-only filters. Every metric, cost bar, alert and row reflects the same filtered result.

The sample contains 4 healthy, 2 warning and 2 critical resources. Estimated total is $511.50 per 30 days. The dashboard counts **affected resources**, not individual alert conditions.

| Condition | Warning | Critical |
|---|---:|---:|
| CPU or memory | at least 70% | at least 85% |
| Availability | below 99.9% | below 99% |

The most severe condition determines each resource's health status. The fixed month-length estimate is a modeling choice, not a billing forecast. Regional budget markers describe the whole illustrative regional budget, while cost bars reflect matching resources.

## Architecture

```text
Synthetic resources (model.js)
            ↓
Pure filter, status, monthly cost and summary functions
            ↓
DOM rendering (app.js)
            ↓
Metrics · cost bars · alert queue · resource table
```

`model.js` is shared between the browser and the Node test runner. `app.js` contains only rendering and interaction wiring; `styles.css` handles the responsive layout. The repository includes boundary, aggregation, multi-filter, empty-state and sorting tests in `model.test.js`, plus a dependency-free browser-script DOM contract test in `app.test.js` (not a visual browser test).

## Try this

1. Filter Mumbai, then search for `RDS`, then check **Needs attention only**.
2. The view should show one resource, `reports-db`, critical due to 89% memory and $115.50 estimated cost.
3. Reset to return to the full inventory.
4. Search for an unmatched name. The metrics show zero resources, no cost and no alerts rather than failing.

## Explain in an interview

**Why build this?** A dashboard helps an operations team see whether its resources are healthy and which costs or resource pressures need investigation before a person takes action.

**How does alert severity work?** Evaluate CPU, memory and availability against thresholds and choose the worst status. One resource can have several triggering conditions, but the queue counts the resource once. A production system would require time-windowed measurements and alert deduplication.

**How would you turn this into a real cloud system?** Replace the fixed resources with a secured backend reading CloudWatch metrics, Cost Explorer estimates and budgets; use IAM least privilege, don't expose secrets in frontend code, cache cost queries, and add timestamps, account scoping and retries.

**Why not call it production AWS monitoring?** No AWS services were deployed or connected. This is AI-assisted code intended to be studied, run and explained honestly, not evidence of previous paid experience.

## Limitations

Fixed point-in-time records; no historical series, API, authentication, live billing or automatic incident resolution. Memory telemetry may need agent configuration in AWS. Actual costs depend on resources, usage, discounts, region and taxes; budget markers are demonstration values. Do not use these synthetic estimates for spending decisions.
