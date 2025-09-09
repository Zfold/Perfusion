# Surgical Case Management System

## Overview

A full-stack web application for managing surgical case data, built with React frontend and Express backend. The system allows medical professionals to create, track, and analyze surgical cases while providing intelligent suggestions based on historical data patterns. The application focuses on cardiovascular surgical procedures and helps standardize equipment selection and case documentation.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom theming and CSS variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation schemas

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Validation**: Zod schemas shared between frontend and backend
- **API Design**: RESTful endpoints with JSON responses
- **Development Server**: Vite middleware integration for hot reloading

### Data Storage Solutions
- **Database**: PostgreSQL with Neon serverless hosting
- **Schema Management**: Drizzle migrations with declarative schema definitions
- **Connection Handling**: Connection pooling with @neondatabase/serverless
- **Data Models**: Surgical cases and users with UUID primary keys

### Database Schema Design
- **Users Table**: Basic authentication with username/password
- **Surgical Cases Table**: Core entity storing case type, patient size, surgeon, cannula types, and cardioplegia information
- **Relationships**: Time-based tracking with created timestamps for historical analysis

### API Structure
- **POST /api/cases**: Create new surgical cases with validation
- **GET /api/cases**: Retrieve all cases with chronological ordering
- **GET /api/cases/similar**: Find similar cases for suggestion algorithms
- **DELETE /api/cases/:id**: Remove specific cases (referenced but not fully implemented)
- **Error Handling**: Centralized error middleware with proper HTTP status codes

### Frontend Component Architecture
- **Layout Components**: Header with tab navigation and export functionality
- **Form Components**: Multi-field surgical case form with real-time validation
- **Data Display**: Case history table with search, filter, and CRUD operations
- **Suggestions Panel**: AI-like recommendations based on case type and surgeon patterns
- **UI Components**: Comprehensive design system with consistent theming

## External Dependencies

### Core Framework Dependencies
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React routing
- **react-hook-form**: Form state management and validation
- **@hookform/resolvers**: Integration between React Hook Form and Zod

### UI and Styling
- **@radix-ui/***: Headless UI primitives for accessible components
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe variant styling
- **clsx**: Conditional className utility

### Database and Backend
- **@neondatabase/serverless**: PostgreSQL serverless database client
- **drizzle-orm**: Type-safe ORM with schema validation
- **drizzle-zod**: Automatic Zod schema generation from Drizzle schemas
- **connect-pg-simple**: PostgreSQL session store for Express

### Development Tools
- **vite**: Fast build tool and development server
- **tsx**: TypeScript execution engine for Node.js
- **esbuild**: JavaScript bundler for production builds
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Replit-specific development tools

### Utility Libraries
- **zod**: Schema validation and type inference
- **date-fns**: Date manipulation and formatting
- **lucide-react**: Icon library with consistent design
- **cmdk**: Command palette and search functionality
- **embla-carousel-react**: Touch-friendly carousel component