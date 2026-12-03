/**
 * Prints how long each test file took, slowest first, plus the slowest individual tests.
 *
 * Usage:
 *   npx vitest run --reporter=json --outputFile=perf.json
 *   node scripts/test-timings.cjs perf.json
 *
 * Delete perf.json afterwards; it is not meant for the repository.
 */
const fs = require("fs");
const path = require("path");

const report = JSON.parse(fs.readFileSync(process.argv[2] ?? "perf.json", "utf8"));
const relative = (name) => path.relative(process.cwd(), name).split(path.sep).join("/");

console.log(`tests ${report.numTotalTests}, passed ${report.numPassedTests}, failed ${report.numFailedTests}`);
console.log("--- files (ms)");
const files = report.testResults
  .map((file) => [Math.round(file.endTime - file.startTime), relative(file.name)])
  .sort((a, b) => b[0] - a[0]);
for (const [ms, name] of files) console.log(`${ms}\t${name}`);

console.log("--- slowest tests (ms)");
const tests = [];
for (const file of report.testResults) {
  for (const test of file.assertionResults) {
    tests.push([Math.round(test.duration || 0), `${path.basename(file.name)} > ${test.title}`, test.status]);
  }
}
tests.sort((a, b) => b[0] - a[0]);
for (const [ms, name, status] of tests.slice(0, 12)) {
  console.log(`${ms}\t${name}${status === "passed" ? "" : `  [${status}]`}`);
}
