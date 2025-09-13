# Translation Hub - Modern SaaS Frontend

A modern, scalable React application built with Vite, TypeScript, and shadcn/ui for translation project management.

## 🚀 Features

- **Modern UI**: Built with shadcn/ui components and Tailwind CSS
- **Dark Mode**: Full theme support with system preference detection
- **Responsive Design**: Mobile-first approach with consistent layouts
- **Type Safety**: Full TypeScript support with strict type checking
- **Code Quality**: ESLint, Prettier, and automated formatting
- **Accessibility**: WCAG AA compliant with proper ARIA attributes
- **Performance**: Optimized with React Query and lazy loading

## 🛠️ Tech Stack

- **Framework**: React 19 with Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS with CSS variables
- **Components**: shadcn/ui with Radix UI primitives
- **State Management**: TanStack Query (React Query)
- **Forms**: React Hook Form with Zod validation
- **Icons**: Lucide React
- **Notifications**: Sonner
- **Routing**: React Router DOM

## 📁 Project Structure

```
src/
├── app/                    # Entry point and providers
├── components/
│   ├── ui/                # shadcn/ui primitives
│   ├── common/            # Reusable composite components
│   ├── templates/         # Page templates (ListPage, DetailPage, EditorPage)
│   └── [feature]/         # Feature-specific components
├── features/              # Feature-specific UI and logic
├── hoc/                   # Higher Order Components
├── hooks/                 # Custom React hooks
├── layouts/               # Layout components (AppShell)
├── lib/                   # Utility functions
├── pages/                 # Route components
├── providers/             # Context providers
├── styles/                # Global styles
└── types/                 # TypeScript type definitions
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173) in your browser

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues automatically
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting
- `npm run type-check` - Run TypeScript type checking

## 🎨 Design System

The application uses a comprehensive design system built on:

- **Design Tokens**: CSS variables for colors, spacing, typography
- **Component Variants**: Consistent component styling with variants
- **Theme Support**: Light and dark mode with system preference
- **Responsive Breakpoints**: Mobile-first responsive design

See [DESIGN_TOKENS.md](./DESIGN_TOKENS.md) for detailed design specifications.

## 🧩 Page Templates

### ListPage
For displaying lists of items with search, filters, and actions:
```tsx
import { ListPage } from '@/components/templates/list-page';

<ListPage
  title="Projects"
  description="Manage your translation projects"
  primaryAction={<Button>Create Project</Button>}
  data={projects}
  renderItem={renderProjectCard}
  gridLayout
/>
```

### DetailPage
For showing details of a single item with tabs and actions:
```tsx
import { DetailPage } from '@/components/templates/detail-page';

<DetailPage
  title={project.title}
  breadcrumbs={breadcrumbs}
  actions={<Button>Edit</Button>}
>
  <Tabs>
    <TabsContent value="overview">...</TabsContent>
  </Tabs>
</DetailPage>
```

### EditorPage
For complex editing interfaces with two-pane layouts:
```tsx
import { EditorPage } from '@/components/templates/editor-page';

<EditorPage
  title="Translation Editor"
  leftPane={<SourcePane />}
  rightPane={<TargetPane />}
  toolbarActions={<Button>Save</Button>}
/>
```

## 🔧 HOC Utilities

### Error Boundaries
```tsx
import { withErrorBoundary } from '@/hoc/with-error-boundary';

const MyComponent = withErrorBoundary(() => {
  // Component logic
});
```

### Suspense Wrapper
```tsx
import { withSuspense } from '@/hoc/with-suspense';

const MyComponent = withSuspense(() => {
  // Component logic
});
```

### Query Boundaries
```tsx
import { withQueryBoundary } from '@/hoc/with-query-boundary';

const MyComponent = withQueryBoundary(() => {
  // Component with useQuery
});
```

## 🎯 Adding New Features

### 1. Create a New Page
```tsx
// src/pages/NewPage.tsx
import { ListPage } from '@/components/templates/list-page';

export default function NewPage() {
  return (
    <ListPage
      title="New Feature"
      description="Description of the new feature"
      // ... other props
    />
  );
}
```

### 2. Add a New Component
```tsx
// src/components/NewComponent.tsx
import { Button } from '@/components/ui/button';

export function NewComponent() {
  return <Button>New Component</Button>;
}
```

### 3. Add a New Hook
```tsx
// src/hooks/useNewHook.ts
import { useState } from 'react';

export function useNewHook() {
  const [state, setState] = useState();
  return { state, setState };
}
```

## 🎨 Theming

The application supports light and dark themes with automatic system preference detection:

```tsx
import { useTheme } from '@/providers/theme-provider';

function MyComponent() {
  const { theme, setTheme } = useTheme();
  
  return (
    <Button onClick={() => setTheme('dark')}>
      Switch to Dark Mode
    </Button>
  );
}
```

## 📱 Responsive Design

The application is built with a mobile-first approach:

- **Mobile**: < 768px
- **Tablet**: 768px - 1024px  
- **Desktop**: > 1024px

Use Tailwind's responsive prefixes:
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  {/* Responsive grid */}
</div>
```

## ♿ Accessibility

The application follows WCAG AA guidelines:

- Semantic HTML elements
- Proper ARIA attributes
- Keyboard navigation support
- Focus management
- Color contrast compliance
- Screen reader support

## 🧪 Testing

Run the test suite:
```bash
npm run test
```

## 📦 Building for Production

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory.

## 🔄 Migration Guide

If you're migrating from the old structure, see [MIGRATION.md](./MIGRATION.md) for detailed migration instructions.

## 🤝 Contributing

1. Follow the established code style (ESLint + Prettier)
2. Use the page templates for consistency
3. Add proper TypeScript types
4. Include accessibility attributes
5. Test in both light and dark modes
6. Update documentation as needed

## 📄 License

This project is licensed under the MIT License.
