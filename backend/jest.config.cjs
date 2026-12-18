module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/modules/**/tests/**/*.test.js", "<rootDir>/tests/**/*.test.js"],
  clearMocks: true,
  collectCoverageFrom: ["src/**/*.js", "!src/generated/**"],
};
