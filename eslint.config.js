import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/**", "vendor/**"] },
  js.configs.recommended,
  {
    files: ["script.js", "js/**/*.js", "admin/**/*.js"],
    languageOptions: { globals: globals.browser },
    rules: {
      "no-unused-vars": ["error", { caughtErrorsIgnorePattern: "^_$" }]
    }
  },
  {
    files: ["**/*.mjs", "eslint.config.js", "test/**/*.js", "tools/**/*.js"],
    languageOptions: { globals: globals.node }
  }
];
