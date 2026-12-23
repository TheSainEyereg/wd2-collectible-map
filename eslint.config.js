import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import stylistic from "@stylistic/eslint-plugin";
import globals from "globals";

const arrowDeclaration = {
	selector: ":matches(VariableDeclaration:has(> VariableDeclarator[init.type='ArrowFunctionExpression']), ExportNamedDeclaration:has(> VariableDeclaration > VariableDeclarator[init.type='ArrowFunctionExpression']))"
};

const standaloneExport = {
	selector: "ExportNamedDeclaration[declaration=null], ExportAllDeclaration, ExportDefaultDeclaration[declaration.type='Identifier']"
};

const multilineVariables = ["multiline-const", "multiline-let"];

export default defineConfig(
	{
		ignores: ["**/node_modules/**", "**/build/**", "**/dist/**", "**/*.cjs"]
	},
	js.configs.recommended,
	{
		files: ["helpers/viewer.js"],
		languageOptions: { globals: globals.browser }
	},
	{
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			globals: globals.nodeBuiltin
		}
	},
	{
		...stylistic.configs.customize({
			indent: "tab",
			quotes: "double",
			semi: true,
			jsx: false,
			arrowParens: true,
			commaDangle: "never"
		}),
		files: ["**/*.{js,mjs}"]
	},
	{
		files: ["**/*.{js,mjs}"],
		rules: {
			"@stylistic/no-multi-spaces": ["error", { exceptions: { Property: true, ImportAttribute: true }, ignoreEOLComments: false, includeTabs: true }],
			"no-cond-assign": "off",
			"no-fallthrough": "off",
			"curly": ["error", "multi"],
			"arrow-body-style": ["error", "as-needed"],
			"prefer-arrow-callback": ["error", { allowNamedFunctions: false }],
			"prefer-const": "error",
			"no-var": "error",
			"object-shorthand": ["error", "always"],
			"prefer-template": "error",
			"prefer-destructuring": [
				"warn",
				{
					VariableDeclarator: { array: true, object: true },
					AssignmentExpression: { array: false, object: false }
				},
				{ enforceForRenamedProperties: false }
			],
			"@stylistic/nonblock-statement-body-position": ["error", "below"],
			"@stylistic/implicit-arrow-linebreak": ["error", "below"],
			"@stylistic/brace-style": ["error", "1tbs", { allowSingleLine: false }],
			"@stylistic/indent": ["error", "tab", { SwitchCase: 1 }],
			"@stylistic/padding-line-between-statements": [
				"error",
				{ blankLine: "always", prev: "import", next: "*" },
				{ blankLine: "any", prev: "import", next: "import" },
				{ blankLine: "always", prev: "*", next: ["const", "let"] },
				{ blankLine: "always", prev: ["const", "let"], next: "*" },
				{ blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
				{
					blankLine: "always",
					prev: "*",
					next: ["if", "for", "while", "do", "switch", "try", "function", "class"]
				},
				{
					blankLine: "always",
					prev: ["if", "for", "while", "do", "switch", "try", "function", "class"],
					next: "*"
				},
				{ blankLine: "always", prev: "*", next: ["return", "throw"] },
				{ blankLine: "always", prev: "*", next: multilineVariables },
				{ blankLine: "always", prev: multilineVariables, next: "*" },
				{ blankLine: "always", prev: "*", next: arrowDeclaration },
				{ blankLine: "always", prev: arrowDeclaration, next: "*" },
				{
					blankLine: "always",
					prev: { selector: "SwitchCase[consequent.length>0]" },
					next: ["case", "default"]
				},
				{ blankLine: "always", prev: "*", next: standaloneExport },
				{ blankLine: "any", prev: standaloneExport, next: standaloneExport }
			]
		}
	}
);
