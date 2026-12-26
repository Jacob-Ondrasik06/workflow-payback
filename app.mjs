import {
  limits,
  examples,
  estimate,
  summarizePairs,
  money,
  brief,
  recovery,
} from "./model.mjs";

const $ = (id) => document.getElementById(id);
const fields = Object.keys(limits);
const read = () => Object.fromEntries(fields.map((key) => [key, $(key).value]));
let pairs = 0;

function draw(result) {
  const chart = $("chart");
  chart.replaceChildren();
  const add = (type, attributes, label) => {
    const tag = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [k, v] of Object.entries(attributes)) tag.setAttribute(k, v);
    if (label) tag.textContent = label;
    chart.append(tag);
  };
  const low = Math.min(...result.series, 0),
    high = Math.max(...result.series, 0);
  const y = (v) => (high === low ? 87 : 17 + (137 * (high - v)) / (high - low));
  const x = (month) => 26 + month * 45.4;
  const points = result.series.map((v, m) => x(m) + "," + y(v)).join(" ");
  const color = result.year >= 0 ? "#8ee6cd" : "#ffb587";
  const zero = y(0);
  chart.setAttribute(
    "aria-label",
    "Cumulative estimated value starts at " +
      money(result.series[0]) +
      " and ends at " +
      money(result.year) +
      " after 12 months. " +
      recovery(result) +
      ".",
  );
  for (const m of [0, 3, 6, 9, 12]) {
    add("line", { x1: x(m), x2: x(m), y1: 12, y2: 159, stroke: "#35475e" });
    add(
      "text",
      { x: x(m), y: 190, "text-anchor": "middle" },
      m === 0 ? "Start" : "M" + m,
    );
  }
  add("polygon", {
    points: x(0) + "," + zero + " " + points + " " + x(12) + "," + zero,
    fill: color,
    "fill-opacity": ".10",
  });
  add("line", {
    x1: 6,
    x2: 590,
    y1: zero,
    y2: zero,
    stroke: "#a4b4c7",
    "stroke-dasharray": "5 5",
  });
  add(
    "text",
    {
      x: high > -low ? 29 : 567,
      y: zero > 88 ? zero - 9 : zero + 21,
      "text-anchor": high > -low ? "start" : "end",
    },
    "$0",
  );
  add("polyline", {
    points,
    fill: "none",
    stroke: color,
    "stroke-width": 4,
    "stroke-linecap": "round",
  });
  for (const m of [0, 12])
    add("circle", { cx: x(m), cy: y(result.series[m]), r: 6, fill: color });
  if (result.payback > 0 && result.payback < 12) {
    const month = result.setup / result.net;
    add("circle", {
      cx: x(month),
      cy: zero,
      r: 7,
      fill: "#1a2942",
      stroke: color,
      "stroke-width": 4,
    });
  }
}

function update() {
  const input = read();
  $("share").value = input.usable + "%";
  $("source").textContent = pairs
    ? "Averages from " + pairs + (pairs === 1 ? " pair." : " pairs.")
    : "";
  try {
    const r = estimate(input);
    $("error").hidden = true;
    $("outcomes").hidden = false;
    $("scenario").textContent =
      $("example").value === "custom" ? "Your inputs" : "Example";
    $("total").textContent = money(r.year);
    $("verdict").textContent =
      r.year > 0
        ? "Estimated capacity value exceeds the first year’s costs."
        : r.year === 0
          ? "The first year breaks even under these assumptions."
          : r.net > 0
            ? "Setup takes longer than a year to recover."
            : "The workflow can’t recover its costs at this volume.";
    $("hours").textContent = r.hours.toFixed(2);
    $("net").textContent = money(r.net);
    $("payback").textContent = recovery(r);
    $("math").textContent =
      (r.hours < 0
        ? Math.abs(r.hours).toFixed(2) + " extra hours"
        : r.usableHours.toFixed(2) + " usable hours") +
      " per month, valued at " +
      money(r.gross) +
      ". Subtract " +
      money(r.monthly) +
      " each month and " +
      money(r.setup) +
      " once for setup.";
    $("threshold").textContent =
      r.minimum === null
        ? "There’s no positive time value per task, or the required volume exceeds 100,000 tasks a month."
        : "First-year break-even starts at " +
          r.minimum.toLocaleString("en-US") +
          (r.minimum === 1 ? " task" : " tasks") +
          " per month.";
    draw(r);
  } catch (e) {
    $("error").hidden = false;
    $("error").textContent = e.message;
    $("outcomes").hidden = true;
  }
}

function load(key) {
  const preset = examples[key];
  for (const field of fields) $(field).value = preset[field];
  $("example").value = key;
  $("pairError").textContent = "";
  $("timings").open = false;
  pairs = 0;
  update();
}

for (const key of fields)
  $(key).oninput = () => {
    if (key === "before" || key === "after") pairs = 0;
    $("example").value = "custom";
    update();
  };
$("example").onchange = () => load($("example").value);
$("apply").onclick = () => {
  try {
    const summary = summarizePairs($("pairs").value);
    pairs = summary.count;
    $("before").value = summary.before;
    $("after").value = summary.after;
    $("pairError").textContent = "";
    $("timings").open = false;
    $("example").value = "custom";
    update();
  } catch (e) {
    $("pairError").textContent = e.message;
  }
};
$("download").onclick = () => {
  const link = document.createElement("a");
  link.download = "workflow-estimate.txt";
  link.href = URL.createObjectURL(
    new Blob([brief(read(), pairs)], { type: "text/plain;charset=utf-8" }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
$("print").onclick = () => window.print();
load("quotes");
