# Workflow Payback

**[Run a scenario](https://jacob-ondrasik06.github.io/workflow-payback/)** · [Calculation model](model.mjs) · [Tests](test/model.test.mjs)

A five-minute shortcut sounds useful. What happens when the owner still has to check each result, only some minutes can be reused, and the software has a monthly bill?

This browser tool estimates the value of time released by a workflow change. Adjust the inputs, compare two worked examples or paste timing pairs from a trial. Download a plain-text summary or print a one-page estimate.

[![Workflow Payback showing the assumptions, break-even line and first-year net value for an illustrative workflow](preview.png)](https://jacob-ondrasik06.github.io/workflow-payback/)

## Two decisions you can reproduce

| Illustrative inputs and outputs | Quote follow-ups | Weekly reports |
| --- | ---: | ---: |
| Tasks per month | 120 | 4 |
| Minutes per task, before → after review | 8 → 3 | 45 → 20 |
| Hour value × usable share | $35 × 70% | $40 × 80% |
| Setup / monthly cost | $900 / $45 | $600 / $60 |
| Net modeled value per month | $200.00 | −$6.67 |
| First-year net value | $1,500.00 | −$680.04 |
| Setup recovery | Month 5 | No payback |

Switch to **Weekly reports**. Even though each report is 25 minutes faster, doing four a month leaves the running costs uncovered. Try nine reports to cross the first-year threshold. The figures illustrate the model. They do not represent customer results, project rates or guaranteed savings.

## Run a trial

1. Time the same work with the old and proposed processes. Include time spent checking, correcting and handling exceptions.
2. Open **Use paired times from a trial**. Paste two columns of minutes separated by commas or tabs, one matched pair per line.
3. Set the actual monthly volume and costs. Reduce the usable share if saved minutes are too fragmented to use. Compare the result with a low-volume month.
4. Save the estimate and review quality separately. If a faster process skips a required step, the timing alone cannot justify it.

```text
8,3
10,6
6,4
```

## How it works

[The model](model.mjs) is independent of the DOM. It accepts 1 to 500 paired observations and uses arithmetic means rounded to 0.01 minute. Inputs use integer hundredths of a minute, percentage points and cents. Intermediate products use BigInt. The monthly value is rounded once to cents, with ties away from zero.

```text
hours released = tasks × (before minutes − after minutes) ÷ 60
monthly time value = hours released × hourly value × usable share
monthly net = monthly time value − recurring cost
value at month m = m × monthly net − setup cost
```

A slower workflow consumes extra time at the full rate. Setup recovery is the first whole month covering setup when the monthly net is positive. A binary search finds the smallest whole monthly workload that covers the first year’s costs, using the same rounding as the chart. The upper limit is 100,000 tasks per month.

The estimate assumes steady volume and costs. It leaves out ramp-up, financing, taxes, error costs and sales changes. Released time can improve capacity with no change to payroll. The app never assumes a sale.

## Run locally

Use Node.js 22 or newer for tests. The interface needs only a static server and a modern browser.

```sh
node --test
python -m http.server 8000 --bind localhost
```

Open [localhost:8000](http://localhost:8000). No installation, API keys, analytics or account are needed. Timing pairs stay in the tab. Exported estimates contain averages and assumptions, with raw timing rows omitted.

I used AI assistance to build and test this project. The tests cover rounding, invalid entries, slower trials, no-payback decisions and both sides of break-even.

**Have a repetitive task in mind?** [Describe one step and its weekly volume](https://www.linkedin.com/in/jacob-ondrasik/), or [try the quote follow-up workflow](https://jacob-ondrasik06.github.io/quote-queue/) with sample data.
