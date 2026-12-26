/**
 * Returns a structural phase template suited to the learner's goal.
 * Match specific domains before broad keywords so words such as "program"
 * in "fitness program" cannot accidentally select a coding curriculum.
 */
const matches = (value: string, patterns: RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(value));

const codingPatterns = [
  /\b(code|coding|programming|developer|software|web development|app development)\b/,
  /\b(python|javascript|typescript|java|kotlin|swift|golang|rust|ruby|php|c\+\+|c#|react|angular|vue|node(?:\.js)?|html|css|sql|git)\b/,
];

const languagePatterns = [
  /\b(language|speak|conversation|pronunciation|vocabulary|grammar|fluency)\b/,
  /\b(spanish|french|german|italian|portuguese|japanese|korean|mandarin|chinese|arabic|hindi|russian|english)\b/,
];

const fitnessPatterns = [
  /\b(fitness|workout|exercise|strength training|weight training|running|yoga|cardio|nutrition|mobility|wellness|muscle|marathon)\b/,
];

const codingPhases = [
  "Foundations & Syntax",
  "Core Concepts & Paradigms",
  "Building Small Projects",
  "Advanced Topics & Best Practices",
  "Capstone Project & Portfolio",
];

const languagePhases = [
  "Basic Vocabulary & Pronunciation",
  "Essential Grammar & Simple Sentences",
  "Everyday Conversations & Listening",
  "Reading & Writing Practice",
  "Fluency & Immersion",
];

const fitnessPhases = [
  "Baseline, Goals & Safe Foundations",
  "Build Consistency & Core Habits",
  "Progressive Training & Technique",
  "Strength, Endurance & Recovery",
  "Measure Progress & Sustain the Routine",
];

const generalPhases = [
  "Introduction & Basics",
  "Core Fundamentals",
  "Guided Practice & Practical Application",
  "Independent Practice & Advanced Skills",
];

const toTemplates = (titles: string[]) =>
  titles.map((title, index) => ({ title, order: index + 1 }));

const getPhaseTemplates = (
  goal: string,
): { title: string; order: number }[] => {
  const normalizedGoal = goal
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#.]+/gu, " ")
    .trim();

  // Domain-specific phrases are checked before technology keywords.
  if (matches(normalizedGoal, fitnessPatterns)) {
    return toTemplates(fitnessPhases);
  }

  if (matches(normalizedGoal, languagePatterns)) {
    return toTemplates(languagePhases);
  }

  if (matches(normalizedGoal, codingPatterns)) {
    return toTemplates(codingPhases);
  }

  return toTemplates(generalPhases);
};

export default { getPhaseTemplates };
