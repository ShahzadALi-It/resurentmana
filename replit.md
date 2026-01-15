# Gourmet POS

## Overview

A full-stack Point of Sale (POS) system for restaurant management. The application enables staff to manage menu items, create and track orders, record expenses, and view business analytics through a dashboard. Built with a React frontend and Express backend, using PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, bundled via Vite
- **Routing**: Wouter for client-side navigation
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js running on Node.js
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for type-safe request/response validation
- **Database Access**: Drizzle ORM for type-safe database queries
- **Development**: Vite dev server with HMR proxied through Express

### Data Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with schemas defined in `shared/schema.ts`
- **Migrations**: Drizzle Kit for schema migrations (`drizzle-kit push`)
- **Schema Design**: Four main tables - dishes (menu items), orders, order_items (line items), and expenses

### Shared Code
- The `shared/` directory contains code used by both frontend and backend
- `shared/schema.ts`: Database table definitions and TypeScript types
- `shared/routes.ts`: API route definitions with Zod schemas for validation

### Build System
- **Development**: `tsx` runs TypeScript directly for the server, Vite handles frontend HMR
- **Production**: Custom build script using esbuild for server bundling, Vite for frontend static assets
- **Output**: Server compiled to `dist/index.cjs`, frontend to `dist/public/`

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable
- **connect-pg-simple**: Session storage for Express sessions (available but auth not implemented)

### Frontend Libraries
- **@tanstack/react-query**: Async state management and caching
- **recharts**: Dashboard analytics charts
- **date-fns**: Date formatting utilities
- **Radix UI**: Headless UI component primitives
- **embla-carousel-react**: Carousel functionality

### Backend Libraries
- **drizzle-orm / drizzle-kit**: Database ORM and migration tooling
- **zod**: Runtime type validation for API requests
- **express**: Web server framework

### Development Tools
- **Vite**: Frontend build tool and dev server
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Production server bundling