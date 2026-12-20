import { test } from "node:test";
import assert from "node:assert/strict";
import { CompositeEngine, TemplateFile } from "@aws/cloudformation-validate";

void test("CloudFormation template validates", () => {
  const engine = new CompositeEngine();
  // I9001 flags create-only properties. They are inherent to this
  // template (function name) and removing them would replace the
  // live function, so the rule is excluded. Every other
  // diagnostic, INFO included, fails.
  const result = engine.validateTemplate(new TemplateFile("cloudformation.yml"), {
    exclude: { ids: ["I9001"] },
  });
  for (const d of result.diagnostics)
    console.log(`[${d.severity}] ${d.ruleId}: ${d.message}`);
  assert.deepEqual(result.diagnostics, []);
});
