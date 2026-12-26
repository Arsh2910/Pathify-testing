import test from "node:test";
import assert from "node:assert/strict";
import templateService from "../src/services/template.service";

test("classifies common programming goals as coding", () => {
  for (const goal of ["Learn Python", "Learn React in 30 days", "Become a software developer"]) {
    assert.equal(templateService.getPhaseTemplates(goal)[0]?.title, "Foundations & Syntax");
  }
});

test("classifies language goals as language learning", () => {
  for (const goal of ["Learn Spanish", "Practice Japanese conversation"]) {
    assert.equal(templateService.getPhaseTemplates(goal)[0]?.title, "Basic Vocabulary & Pronunciation");
  }
});

test("does not classify a fitness program as software programming", () => {
  assert.equal(
    templateService.getPhaseTemplates("Start a fitness program")[0]?.title,
    "Baseline, Goals & Safe Foundations",
  );
});

test("does not treat the generic word program as a coding intent", () => {
  assert.equal(
    templateService.getPhaseTemplates("Start a community program")[0]?.title,
    "Introduction & Basics",
  );
});
