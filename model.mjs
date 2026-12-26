// Estimate capacity, never assume the value of an hour is money in the bank.
// Hundredths of a minute, whole percentage points and integer cents at the boundary.
export const limits = {
  volume: [0, 100000, 0],
  before: [0, 1440, 2],
  after: [0, 1440, 2],
  hourly: [0, 10000, 2],
  usable: [0, 100, 0],
  setup: [0, 1000000, 2],
  monthly: [0, 1000000, 2],
};

export const examples = {
  quotes: {
    volume: 120,
    before: 8,
    after: 3,
    hourly: 35,
    usable: 70,
    setup: 900,
    monthly: 45,
  },
  reports: {
    volume: 4,
    before: 45,
    after: 20,
    hourly: 40,
    usable: 80,
    setup: 600,
    monthly: 60,
  },
};

function units(input, [min, max, places], name) {
  const text = String(input).trim();
  const n = Number(text);
  if (
    !/^\d+(?:\.\d+)?$/.test(text) ||
    (text.split(".")[1]?.length || 0) > places ||
    !Number.isFinite(n) ||
    n < min ||
    n > max
  ) {
    throw Error(
      "Enter " +
        name +
        " from " +
        min +
        " to " +
        max +
        (places ? " with up to two decimals." : " as a whole number."),
    );
  }
  return Math.round(n * 10 ** places);
}

// Round the monthly total once, half away from zero. The maximum intermediate
// product can exceed Number.MAX_SAFE_INTEGER, hence integer BigInt arithmetic.
function round(n, divisor) {
  if (n < 0n) return -round(-n, divisor);
  return Number((n + divisor / 2n) / divisor);
}

export function estimate(input) {
  const values = Object.fromEntries(
    Object.entries(limits).map(([k, range]) => [k, units(input[k], range, k)]),
  );
  const { volume, before, after, hourly, usable, setup, monthly } = values;
  const minutes = before - after;
  const hours = (minutes * volume) / 6000;
  // A slower process consumes the full additional time, even if little released time is usable.
  const factor = minutes < 0 ? 100 : usable;
  const valuePerUnit = BigInt(minutes) * BigInt(hourly) * BigInt(factor);
  const atVolume = (count) => round(valuePerUnit * BigInt(count), 600000n);
  const gross = atVolume(volume);
  const net = gross - monthly;
  const series = Array.from({ length: 13 }, (_, month) => month * net - setup);
  const payback = net > 0 ? Math.ceil(setup / net) : null;
  // Search for the first whole count covering setup and 12 monthly bills.
  // Using the same rounding as the chart avoids a one-item error at boundaries.
  let minimum = null;
  if (
    valuePerUnit > 0n &&
    (atVolume(limits.volume[1]) - monthly) * 12 >= setup
  ) {
    let lo = 0,
      hi = limits.volume[1];
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if ((atVolume(mid) - monthly) * 12 >= setup) hi = mid;
      else lo = mid + 1;
    }
    minimum = lo;
  }
  return {
    hours,
    usableHours: (hours * factor) / 100,
    gross,
    net,
    setup,
    monthly,
    payback,
    series,
    year: series[12],
    minimum,
  };
}

export function summarizePairs(text) {
  const rows = text.trim().split(/\r?\n/);
  if (rows.length > 500 || !text.trim())
    throw Error("Enter 1 to 500 time pairs.");
  let before = 0,
    after = 0;
  rows.forEach((row, index) => {
    const cells = row.split(/[,\t]/);
    if (cells.length !== 2)
      throw Error("Use two numbers on line " + (index + 1) + ".");
    before += units(
      cells[0],
      limits.before,
      "before minutes on line " + (index + 1),
    );
    after += units(
      cells[1],
      limits.after,
      "after minutes on line " + (index + 1),
    );
  });
  const mean = (value) => round(BigInt(value), BigInt(rows.length)) / 100;
  return { count: rows.length, before: mean(before), after: mean(after) };
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
export const money = (cents) => dollars.format(cents / 100);
export function recovery(result) {
  if (result.net === 0 && result.setup === 0) return "Break-even only";
  if (result.payback == null) return "No payback";
  if (result.payback === 0) return "No setup cost";
  return "Month " + result.payback.toLocaleString("en-US");
}

export function brief(input, timingCount = 0) {
  const r = estimate(input);
  return [
    "WORKFLOW PAYBACK  /  12-MONTH ESTIMATE",
    "Planning assumptions in USD. Actual cash savings depend on how you use the time.",
    "",
    input.volume + " tasks per month",
    input.before +
      " min today and " +
      input.after +
      " min with review per task",
    timingCount
      ? "Times averaged from " + timingCount + " paired observations."
      : "Times entered as assumptions.",
    "$" +
      input.hourly +
      " per hour, " +
      input.usable +
      "% of freed time usable",
    money(r.setup) + " setup and " + money(r.monthly) + " monthly running cost",
    "",
    r.hours.toFixed(2) +
      " hours released per month (negative means extra work)",
    money(r.gross) + " monthly capacity value",
    money(r.net) + " monthly value after running costs",
    money(r.year) + " first-year value after all modeled costs",
    "Setup recovery — " + recovery(r),
    r.minimum === null
      ? "No positive unit value or break-even outside the modeled range."
      : "First-year break-even volume — " + r.minimum + " tasks per month",
    "",
    "Check one real batch before spending. Include corrections and exceptions in the new time.",
    "Assumes steady volume and costs for 12 months. Extra work is charged at the full hourly rate.",
    "Built by Jacob Ondrasik · https://jacob-ondrasik06.github.io/workflow-payback/",
  ].join("\n");
}
