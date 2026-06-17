const axios = require("axios");

const BASE_URL = process.env.BACKEND_URL || "http://localhost:5000";
const STUDENT_QUERY = process.env.TEST_STUDENT_QUERY || "Rishitha";
const STUDENT_NAME = process.env.TEST_STUDENT_NAME || "Rishitha Matam";
const PEER_TOP_K = process.env.TEST_PEER_TOP_K || 5;

const tests = [
  {
    name: "ML health check",
    path: "/ml/health",
    validate: (response) => response.status === 200 && response.data && response.data.success === true,
  },
  {
    name: "ML suggestion endpoint",
    path: `/ml/recommendations/suggest?student_name=${encodeURIComponent(STUDENT_QUERY)}`,
    validate: (response) => response.status === 200 && Array.isArray(response.data?.suggestions) && response.data.suggestions.length > 0,
  },
  {
    name: "ML recommendations endpoint",
    path: `/ml/recommendations/${encodeURIComponent(STUDENT_NAME)}`,
    validate: (response) =>
      response.status === 200 && response.data && response.data.studentName && Array.isArray(response.data.recommendations),
  },
  {
    name: "ML learning path endpoint",
    path: `/ml/learning-path/${encodeURIComponent(STUDENT_NAME)}`,
    validate: (response) =>
      response.status === 200 && response.data && response.data.data && Array.isArray(response.data.data.learningRecommendations),
  },
  {
    name: "ML peer suggestions endpoint",
    path: `/ml/peer-suggestions/${encodeURIComponent(STUDENT_NAME)}?top_k=${PEER_TOP_K}`,
    validate: (response) =>
      response.status === 200 && response.data && response.data.data && Array.isArray(response.data.data.peerSuggestions),
  },
];

(async () => {
  let failed = 0;

  for (const test of tests) {
    const url = `${BASE_URL}${test.path}`;
    process.stdout.write(`Running ${test.name}... `);

    try {
      const response = await axios.get(url, { timeout: 20000 });
      if (test.validate(response)) {
        console.log("PASS");
      } else {
        failed += 1;
        console.log("FAIL");
        console.error(`  ${test.name} returned unexpected payload for ${url}`);
        console.error("  Response data:", JSON.stringify(response.data, null, 2));
      }
    } catch (error) {
      failed += 1;
      console.log("ERROR");
      console.error(`  ${test.name} failed for ${url}`);
      console.error(error.message || error);
    }
  }

  if (failed > 0) {
    console.error(`\n${failed} test(s) failed.`);
    process.exit(1);
  }

  console.log("\nAll ML endpoint smoke tests passed.");
})();
