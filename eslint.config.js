import globals from "globals";
import react from "eslint-plugin-react";
export default [
  {
    files: ["**/*.jsx", "**/*.js"],
    plugins: { react },
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": [
        "error",
        { args: "after-used", argsIgnorePattern: "next" },
      ],
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "error",
    },
  },
];
