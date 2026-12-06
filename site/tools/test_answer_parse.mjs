// Unit tests for parseAnswer, tolerance, gradeValue, and gradeInterval in site/js/drill-panel.js.
// Run from repo root: node site/tools/test_answer_parse.mjs
import assert from "node:assert/strict";
import { parseAnswer, tolerance, gradeValue, gradeInterval } from "../js/drill-panel.js";

const approx = (actual, expected, eps = 1e-9) => {
  assert.equal(typeof actual, "number", `expected number, got ${actual}`);
  assert.ok(Math.abs(actual - expected) <= eps, `expected ${expected} ± ${eps}, got ${actual}`);
};

// Required edge cases from DRILL_HANDOFF.md
approx(parseAnswer("1/4"), 0.25);
approx(parseAnswer("25%", "probability"), 0.25);
approx(parseAnswer("25%", "percent"), 25);
approx(parseAnswer("25", "percent"), 25);
approx(parseAnswer("$1,680"), 1680);
approx(parseAnswer("340 million"), 3.4e8);
approx(parseAnswer("340 million people", "number", "people"), 3.4e8);
approx(parseAnswer("37 million", "number", "million"), 37);
approx(parseAnswer("8849 m", "number", "m"), 8849);
approx(parseAnswer("8,849 m", "number", "m"), 8849);
assert.equal(parseAnswer("abc"), null);
assert.equal(parseAnswer(""), null);
assert.equal(parseAnswer("1/0"), null);
approx(parseAnswer("-4"), -4);
approx(parseAnswer("−4"), -4);
approx(parseAnswer("-4%", "percent"), -4);
approx(parseAnswer("8.33%", "percent"), 8.33);
approx(parseAnswer("1/12", "probability"), 1 / 12);
approx(parseAnswer("384.4k"), 384400);
approx(parseAnswer("2.5 bn"), 2.5e9);

// Tolerance & grading
approx(tolerance({ answer: 0.25 }), 0.005);
approx(tolerance({ answer: 48 }), 0.5);
approx(tolerance({ answer: 0.25, tol: 0.01 }), 0.01);

assert.equal(gradeValue({ answer: 0.25, format: "probability", tol: 0.005 }, ""), null);
assert.equal(gradeValue({ answer: 0.25, format: "probability", tol: 0.005 }, "1/4").ok, true);
assert.equal(gradeValue({ answer: 0.25, format: "probability", tol: 0.005 }, "25%").ok, true);
assert.equal(gradeValue({ answer: 0.25, format: "probability", tol: 0.005 }, "0.5").ok, false);
assert.equal(gradeValue({ answer: 0.25, format: "probability", tol: 0.005 }, "nope").unreadable, true);

assert.equal(gradeInterval({ truth: 8849, unit: "m" }, "", ""), null);
assert.equal(gradeInterval({ truth: 8849, unit: "m" }, "8000", "").incomplete, true);
assert.equal(gradeInterval({ truth: 8849, unit: "m" }, "9000", "8000").swapped, true);
assert.equal(gradeInterval({ truth: 8849, unit: "m" }, "8000 m", "9500 m").ok, true);
assert.equal(gradeInterval({ truth: 8849, unit: "m" }, "7000", "8000").ok, false);

console.log("All parseAnswer / grade tests passed!");
