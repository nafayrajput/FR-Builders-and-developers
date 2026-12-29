import react from "eslint-plugin-react";
export default [
  {
    files: ["*.js", "*.jsx", "*.mjs"],
    plugins: { react },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      "react/jsx-no-undef": "error",
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "error",
      "no-unused-vars": ["error", { args: "none" }],
      "no-unreachable": "error",
      "no-dupe-keys": "error",
    },
  },
];
