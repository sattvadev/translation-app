# Design Tokens

This document describes the design system tokens used in the translation management SaaS application.

## Color System

### Brand Colors

- **Primary**: Blue scale (hsl(221.2 83.2% 53.3%)) - Main brand color for buttons, links, and primary actions
- **Secondary**: Gray scale (hsl(210 40% 98%)) - Supporting elements and backgrounds
- **Accent**: Purple scale (hsl(262.1 83.3% 57.8%)) - Highlights and special elements

### Neutral Scale

- **Background**: hsl(0 0% 100%) - Main background
- **Foreground**: hsl(222.2 84% 4.9%) - Primary text
- **Muted**: hsl(210 40% 98%) - Subtle backgrounds
- **Muted Foreground**: hsl(215.4 16.3% 46.9%) - Secondary text
- **Border**: hsl(214.3 31.8% 91.4%) - Borders and dividers
- **Input**: hsl(214.3 31.8% 91.4%) - Form input borders
- **Ring**: hsl(221.2 83.2% 53.3%) - Focus rings

### Semantic Colors

- **Destructive**: hsl(0 84.2% 60.2%) - Error states and destructive actions
- **Success**: hsl(142.1 76.2% 36.3%) - Success states
- **Warning**: hsl(38 92% 50%) - Warning states
- **Info**: hsl(221.2 83.2% 53.3%) - Information states

## Typography

### Font Families

- **UI Font**: Inter - Primary interface font
- **Code Font**: JetBrains Mono - Code and monospace text

### Font Sizes

- **xs**: 0.75rem (12px)
- **sm**: 0.875rem (14px)
- **base**: 1rem (16px)
- **lg**: 1.125rem (18px)
- **xl**: 1.25rem (20px)
- **2xl**: 1.5rem (24px)
- **3xl**: 1.875rem (30px)
- **4xl**: 2.25rem (36px)

### Font Weights

- **normal**: 400
- **medium**: 500
- **semibold**: 600
- **bold**: 700

## Spacing Scale

Based on 0.25rem (4px) increments:

- **0**: 0px
- **1**: 0.25rem (4px)
- **2**: 0.5rem (8px)
- **3**: 0.75rem (12px)
- **4**: 1rem (16px)
- **5**: 1.25rem (20px)
- **6**: 1.5rem (24px)
- **8**: 2rem (32px)
- **10**: 2.5rem (40px)
- **12**: 3rem (48px)
- **16**: 4rem (64px)
- **20**: 5rem (80px)
- **24**: 6rem (96px)

## Border Radius

- **none**: 0px
- **sm**: 0.125rem (2px)
- **base**: 0.25rem (4px)
- **md**: 0.375rem (6px)
- **lg**: 0.5rem (8px)
- **xl**: 0.75rem (12px)
- **2xl**: 1rem (16px)
- **full**: 9999px

## Shadows

- **sm**: 0 1px 2px 0 rgb(0 0 0 / 0.05)
- **base**: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)
- **md**: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)
- **lg**: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)
- **xl**: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)

## Transitions

- **fast**: 150ms ease-in-out
- **base**: 200ms ease-in-out
- **slow**: 300ms ease-in-out

## Component Variants

### Button Variants

- **default**: Primary button style
- **destructive**: Error/danger actions
- **outline**: Secondary actions
- **secondary**: Subtle actions
- **ghost**: Minimal actions
- **link**: Text-based actions

### Button Sizes

- **sm**: Small buttons (h-9 px-3)
- **default**: Standard buttons (h-10 px-4)
- **lg**: Large buttons (h-11 px-8)
- **icon**: Icon-only buttons (h-10 w-10)

## Dark Mode

All color tokens support dark mode variants using CSS custom properties. The theme system automatically switches between light and dark variants based on the user's preference.

## Usage

These tokens are implemented as CSS custom properties and can be used throughout the application for consistent styling. The shadcn/ui components are built on top of these tokens, ensuring visual consistency across the entire application.
