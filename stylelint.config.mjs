export default {
  extends: ["stylelint-config-standard"],
  rules: {
    // Tailwind CSS v4와 shadcn/ui 지시어
    "at-rule-no-unknown": [
      true,
      { ignoreAtRules: ["theme", "source", "custom-variant", "apply", "utility", "plugin", "variant", "reference", "config"] },
    ],
    "at-rule-prelude-no-invalid": [true, { ignoreAtRules: ["apply", "source", "custom-variant", "theme"] }],
    // `@import "tailwindcss"` 같은 문자열 표기를 그대로 둔다.
    "import-notation": "string",
  },
  ignoreFiles: [
    "**/node_modules/**",
    "**/.next/**",
    "**/coverage/**",
    "**/storybook-static/**",
    "**/public/**",
    "**/playwright-report/**",
    "**/test-results/**",
    "**/fonts.css",
  ],
};
