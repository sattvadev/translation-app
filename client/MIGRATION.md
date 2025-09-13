# UI Refresh Migration Guide

This document outlines the changes made during the UI refresh and provides guidance for developers working with the new structure.

## Overview

The application has been transformed from a basic React app to a modern SaaS product with:
- **shadcn/ui** components and design system
- **Tailwind CSS** for styling
- **Modern folder structure** with path aliases
- **Page templates** for consistent layouts
- **HOC utilities** for common patterns
- **Theme support** with dark mode
- **Quality gates** with ESLint and Prettier

## Folder Structure Changes

### Before
```
src/
├── components/
├── pages/
├── api/
├── types/
└── App.tsx
```

### After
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

## Path Aliases

The following path aliases have been configured:

- `@/` → `src/`
- `@/components` → `src/components`
- `@/lib` → `src/lib`
- `@/hooks` → `src/hooks`
- `@/types` → `src/types`
- `@/styles` → `src/styles`

## Component Migration

### Old Components → New Components

| Old | New | Notes |
|-----|-----|-------|
| Custom buttons | `@/components/ui/button` | Use shadcn/ui Button with variants |
| Custom inputs | `@/components/ui/input` | Use shadcn/ui Input with proper styling |
| Custom modals | `@/components/ui/dialog` | Use shadcn/ui Dialog for modals |
| Custom cards | `@/components/ui/card` | Use shadcn/ui Card components |
| Custom forms | `@/components/ui/form` | Use react-hook-form with shadcn/ui |

### Page Templates

#### ListPage Template
For pages that display lists of items:
```tsx
import { ListPage } from '@/components/templates/list-page';

<ListPage
  title="Projects"
  description="Manage your translation projects"
  primaryAction={<Button>Create Project</Button>}
  data={projects}
  isLoading={isLoading}
  error={error}
  renderItem={renderProjectCard}
  emptyState={{
    title: "No projects yet",
    description: "Get started by creating your first project",
    action: <Button>Create Project</Button>
  }}
  gridLayout
/>
```

#### DetailPage Template
For pages that show details of a single item:
```tsx
import { DetailPage } from '@/components/templates/detail-page';

<DetailPage
  title={project.title}
  description={project.name}
  breadcrumbs={breadcrumbs}
  metaItems={metaItems}
  actions={<Button>Edit</Button>}
>
  <Tabs>
    <TabsContent value="overview">...</TabsContent>
    <TabsContent value="settings">...</TabsContent>
  </Tabs>
</DetailPage>
```

#### EditorPage Template
For complex editing interfaces with two panes:
```tsx
import { EditorPage } from '@/components/templates/editor-page';

<EditorPage
  title="Translation Editor"
  breadcrumbs={breadcrumbs}
  toolbarActions={<Button>Save</Button>}
  leftPane={<SourcePane />}
  rightPane={<TargetPane />}
  summary={<SummaryCard />}
>
  {/* Additional content */}
</EditorPage>
```

## HOC Utilities

### withErrorBoundary
Wrap components to catch and display errors gracefully:
```tsx
import { withErrorBoundary } from '@/hoc/with-error-boundary';

const MyComponent = withErrorBoundary(() => {
  // Component logic
});
```

### withSuspense
Wrap components with Suspense for loading states:
```tsx
import { withSuspense } from '@/hoc/with-suspense';

const MyComponent = withSuspense(() => {
  // Component logic
});
```

### withQueryBoundary
Wrap components that use TanStack Query:
```tsx
import { withQueryBoundary } from '@/hoc/with-query-boundary';

const MyComponent = withQueryBoundary(() => {
  // Component with useQuery
});
```

## Styling Changes

### CSS Classes
- Replace custom CSS classes with Tailwind utilities
- Use design tokens from `DESIGN_TOKENS.md`
- Follow the component variant patterns from shadcn/ui

### Theme Support
- Use `useTheme()` hook for theme-aware components
- CSS variables are automatically handled by the theme provider
- Dark mode is supported out of the box

### Color System
```tsx
// Use semantic color classes
className="text-foreground bg-background"
className="text-muted-foreground"
className="border-border"
```

## State Management

### Loading States
Use the common loading components:
```tsx
import { LoadingState } from '@/components/common/loading-state';

<LoadingState message="Loading projects..." />
```

### Empty States
Use the common empty state component:
```tsx
import { EmptyState } from '@/components/common/empty-state';

<EmptyState
  title="No projects yet"
  description="Get started by creating your first project"
  action={<Button>Create Project</Button>}
/>
```

### Error States
Use the common error state component:
```tsx
import { ErrorState } from '@/components/common/error-state';

<ErrorState
  title="Something went wrong"
  description="Failed to load projects"
  action={<Button onClick={retry}>Try Again</Button>}
/>
```

## API Integration

### Toast Notifications
Replace custom toast systems with sonner:
```tsx
import { toast } from 'sonner';

toast.success('Project created successfully!');
toast.error('Failed to create project');
toast.warning('Please check your input');
```

### Form Handling
Use react-hook-form with zod validation:
```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
});

const form = useForm({
  resolver: zodResolver(schema),
});
```

## Development Workflow

### Code Quality
- Run `npm run lint` to check for issues
- Run `npm run lint:fix` to auto-fix issues
- Run `npm run format` to format code
- Run `npm run type-check` to check TypeScript types

### Adding New Components
1. Use shadcn/ui CLI: `npx shadcn@latest add [component]`
2. Follow the established patterns in `src/components/ui/`
3. Add proper TypeScript types
4. Include accessibility attributes

### Adding New Pages
1. Choose the appropriate template (ListPage, DetailPage, or EditorPage)
2. Follow the established patterns in `src/pages/`
3. Use the AppShell layout
4. Include proper breadcrumbs and navigation

## Breaking Changes

### Import Paths
- Update all imports to use the new path aliases
- Remove relative imports where possible
- Use barrel exports for cleaner imports

### Component Props
- Some components may have changed their prop interfaces
- Check the component documentation for new required props
- Update any custom styling to use Tailwind classes

### Styling
- Remove any custom CSS that conflicts with Tailwind
- Update color references to use the new design tokens
- Ensure components work in both light and dark modes

## Migration Checklist

When migrating existing components:

- [ ] Update import paths to use aliases
- [ ] Replace custom components with shadcn/ui equivalents
- [ ] Update styling to use Tailwind classes
- [ ] Add proper TypeScript types
- [ ] Include accessibility attributes
- [ ] Test in both light and dark modes
- [ ] Update any form handling to use react-hook-form
- [ ] Replace custom toast systems with sonner
- [ ] Use appropriate page templates
- [ ] Add proper loading, empty, and error states
- [ ] Run linting and formatting tools

## Getting Help

- Check the [shadcn/ui documentation](https://ui.shadcn.com/)
- Review the [Tailwind CSS documentation](https://tailwindcss.com/)
- Look at existing components for patterns
- Use the design tokens from `DESIGN_TOKENS.md`
- Check the component templates for examples
