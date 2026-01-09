module.exports = function (plop) {
  // Component generator
  plop.setGenerator('component', {
    description: 'Create a new React component with SCSS and types',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Component name (PascalCase):',
        validate: function (value) {
          if (!value) return 'Name is required';
          if (!/^[A-Z][a-zA-Z0-9]*$/.test(value)) {
            return 'Name must be in PascalCase (e.g., MyComponent)';
          }
          return true;
        },
      },
      {
        type: 'input',
        name: 'description',
        message: 'Component description:',
        default: 'A reusable React component',
      },
      {
        type: 'confirm',
        name: 'hasProps',
        message: 'Does this component have props?',
        default: true,
      },
    ],
    actions: [
      {
        type: 'add',
        path: 'src/components/{{pascalCase name}}/{{pascalCase name}}.tsx',
        templateFile: 'templates/component.tsx.hbs',
      },
      {
        type: 'add',
        path: 'src/components/{{pascalCase name}}/{{pascalCase name}}.module.scss',
        templateFile: 'templates/component.module.scss.hbs',
      },
      {
        type: 'add',
        path: 'src/components/{{pascalCase name}}/index.ts',
        templateFile: 'templates/component.index.ts.hbs',
      },
    ],
  });

  // Page generator
  plop.setGenerator('page', {
    description: 'Create a new Next.js page with SCSS',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Page name (kebab-case):',
        validate: function (value) {
          if (!value) return 'Name is required';
          if (!/^[a-z][a-z0-9-]*$/.test(value)) {
            return 'Name must be in kebab-case (e.g., my-page)';
          }
          return true;
        },
      },
      {
        type: 'input',
        name: 'title',
        message: 'Page title:',
        default: function (data) {
          return data.name
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
        },
      },
      {
        type: 'input',
        name: 'description',
        message: 'Page description:',
        default: function (data) {
          return `${data.title} page`;
        },
      },
      {
        type: 'confirm',
        name: 'isProtected',
        message: 'Is this a protected page (requires authentication)?',
        default: false,
      },
    ],
    actions: [
      {
        type: 'add',
        path: 'src/app/{{kebabCase name}}/page.tsx',
        templateFile: 'templates/page.tsx.hbs',
      },
      {
        type: 'add',
        path: 'src/app/{{kebabCase name}}/page.scss',
        templateFile: 'templates/page.module.scss.hbs',
      },
    ],
  });

  // Redux slice generator
  plop.setGenerator('slice', {
    description: 'Create a new Redux slice',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Slice name (camelCase):',
        validate: function (value) {
          if (!value) return 'Name is required';
          if (!/^[a-z][a-zA-Z0-9]*$/.test(value)) {
            return 'Name must be in camelCase (e.g., mySlice)';
          }
          return true;
        },
      },
      {
        type: 'input',
        name: 'description',
        message: 'Slice description:',
        default: function (data) {
          return `${data.name} state management`;
        },
      },
      {
        type: 'checkbox',
        name: 'features',
        message: 'Select features to include:',
        choices: [
          { name: 'Loading state', value: 'loading' },
          { name: 'Error handling', value: 'error' },
          { name: 'Pagination', value: 'pagination' },
          { name: 'Filters', value: 'filters' },
        ],
      },
    ],
    actions: [
      {
        type: 'add',
        path: 'src/store/slices/{{camelCase name}}Slice.ts',
        templateFile: 'templates/slice.ts.hbs',
      },
    ],
  });

  // API service generator
  plop.setGenerator('api', {
    description: 'Create a new API service with TanStack Query hooks',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'API service name (camelCase):',
        validate: function (value) {
          if (!value) return 'Name is required';
          if (!/^[a-z][a-zA-Z0-9]*$/.test(value)) {
            return 'Name must be in camelCase (e.g., userApi)';
          }
          return true;
        },
      },
      {
        type: 'input',
        name: 'baseEndpoint',
        message: 'Base API endpoint (e.g., /users):',
        validate: function (value) {
          if (!value) return 'Endpoint is required';
          if (!value.startsWith('/')) return 'Endpoint must start with /';
          return true;
        },
      },
      {
        type: 'checkbox',
        name: 'operations',
        message: 'Select CRUD operations to generate:',
        choices: [
          { name: 'Get all (list)', value: 'list', checked: true },
          { name: 'Get by ID', value: 'get', checked: true },
          { name: 'Create', value: 'create', checked: true },
          { name: 'Update', value: 'update', checked: true },
          { name: 'Delete', value: 'delete', checked: true },
        ],
      },
    ],
    actions: [
      {
        type: 'add',
        path: 'src/api/{{camelCase name}}.ts',
        templateFile: 'templates/api.ts.hbs',
      },
    ],
  });

  // Theme generator
  plop.setGenerator('theme', {
    description: 'Create a new theme configuration',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Theme name (e.g., corporate, neon):',
        validate: function (value) {
          if (!value) return 'Theme name is required';
          if (!/^[a-z][a-z0-9]*$/.test(value)) {
            return 'Theme name must be lowercase (e.g., corporate)';
          }
          return true;
        },
      },
      {
        type: 'input',
        name: 'primaryColor',
        message: 'Primary color (HSL format, e.g., 221.2 83.2% 53.3%):',
        default: '221.2 83.2% 53.3%',
      },
      {
        type: 'input',
        name: 'backgroundColor',
        message: 'Background color (HSL format):',
        default: '0 0% 100%',
      },
    ],
    actions: [
      {
        type: 'modify',
        path: 'src/lib/theme.ts',
        pattern: /(export const themes: Record<string, ThemeConfig> = {[\\s\\S]*?)(\\n};)/,
        template: '$1  {{name}}: {\n    colors: {\n      primary: \'hsl({{primaryColor}})\',\n      secondary: \'hsl(210 40% 96%)\',\n      accent: \'hsl(210 40% 96%)\',\n      background: \'hsl({{backgroundColor}})\',\n      foreground: \'hsl(222.2 84% 4.9%)\',\n      muted: \'hsl(210 40% 96%)\',\n      border: \'hsl(214.3 31.8% 91.4%)\',\n    },\n    fonts: {\n      sans: \'Inter, sans-serif\',\n      mono: \'Monaco, Menlo, Ubuntu Mono, monospace\',\n    },\n    spacing: {\n      xs: \'0.5rem\',\n      sm: \'1rem\',\n      md: \'1.5rem\',\n      lg: \'2rem\',\n      xl: \'3rem\',\n    },\n    radius: \'0.5rem\',\n  },\n$2',
      },
    ],
  });
};
