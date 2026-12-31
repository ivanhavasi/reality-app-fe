# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React TypeScript application for a real estate platform ("Havasi Reality Platform"). It's a Create React App with Google OAuth authentication, real estate listings management, and notification features. The app has both public and authenticated views.

## Development Commands

```bash
# Start development server (runs on http://localhost:3000)
npm start

# Run tests in watch mode
npm test

# Build for production
npm run build
```

## Architecture

### Context-Based State Management

The app uses React Context API for global state management with four main contexts:

- **AuthContext** (`src/context/AuthContext.tsx`): Manages authentication state, token storage, and login/logout flows. Automatically validates tokens on app initialization and handles token expiration through API interceptors.
- **UserContext** (`src/context/UserContext.tsx`): Stores current user information after login.
- **RealEstateContext** (`src/context/RealEstateContext.tsx`): Caches real estate listings to avoid redundant API calls.
- **ErrorContext** (`src/context/ErrorContext.tsx`): Global error handling with toast notifications.
- **FavoritesContext** (`src/context/FavoritesContext.tsx`): The signed-in user's starred listing ids (`isFavorite`, `toggleFavorite` flips the star at once and reloads on failure). `FavoriteButton` renders nothing when signed out, so the public detail page has no star.

Context providers are nested in `App.tsx` in this order: GoogleOAuthProvider → UserProvider → AuthProvider → RealEstateProvider → Router.

### Authentication Flow

1. Google OAuth is used for authentication via `@react-oauth/google` in the auth-code flow: `Login` gets a code and `startSession` posts it to `/api/auth/login`, which keeps Google's refresh token in an HttpOnly cookie and answers with the access token and its lifetime.
2. The access token and its expiry are stored in localStorage via `TokenService`.
3. The `AuthContext` automatically validates the token on app initialization by fetching user info, and refreshes it (`refreshAccessToken`, `/api/auth/refresh`) 5 minutes before it expires.
4. API requests include the token via `getAuthHeaders()` in `src/services/api.ts`.
5. A global API interceptor (`apiRequest`) refreshes the token on a 401 and retries once; if that fails it clears the token and triggers logout through a callback mechanism. Logout also calls `/api/auth/logout` to drop the cookie.
6. The app distinguishes between authenticated and unauthenticated views (e.g., `RealEstateDetail` vs `PublicRealEstateDetail`).

### API Service Layer

All API calls go through `src/services/api.ts` which provides:

- `API_BASE_URL`: Hardcoded to `https://reality.havasi.me` (overrides environment variable)
- `apiRequest()`: Wrapper around fetch that handles 401 token expiration automatically
- `getAuthHeaders()`: Returns Authorization header with Bearer token
- `handleApiError()`: Extracts error messages from responses with proper formatting

Service modules (`RealEstateService.ts`, `UserService.ts`, `TokenService.ts`) use these utilities for specific domains.

### Routing Structure

The app uses `react-router-dom` v7 with conditional rendering based on authentication:

- `/login`: Login page (redirects to `/dashboard` if authenticated)
- `/real-estates/:id`: Shows `PublicRealEstateDetail` for unauthenticated users, `RealEstateDetail` in `AdminLayout` for authenticated users; the price card shows the price against the area (`AreaPrice`, `/api/real-estates/{id}/area-price`, hidden on 204 or error); a Nearby section and map markers show the nearest supermarket, park, stops, schools etc. (`NearbyPlaces`, `/api/real-estates/{id}/nearby`, hidden when empty). Admins get an Edit button (`EditListing` modal, `PUT /api/real-estates/{id}`): changing the address switches the position to "Find by street" (sent without coordinates, the backend locates it) unless the admin picks the pin; saving reloads the area price and nearby places
- All other routes require authentication and render within `AdminLayout`:
  - `/dashboard`: Dashboard page
  - `/real-estates`: Real estate listings with advanced search, including "Close to" (`NearFilter`: place category + max distance, sent as repeated `near=TRAIN:500`, kept in the URL as one comma-joined `near`, applies to list and map); the map (`/api/real-estates/map`, every match up to 500) has its own "added or updated" period select (`updatedWithin`, kept in the URL, map only: the list ignores it). It is not part of the map's `viewKey`, so changing it keeps the map position instead of refitting
  - `/favorites`: Saved listings (starred), newest first; an unstarred card stays until you leave so a mis-click can be undone
  - `/notifications`: User's notification settings; an alert can be limited to a circle on the map (`filter.area`: center, radius 200 m–10 km, whether listings with no coordinates still match), picked and shown with `AreaMap`, the only map built on `react-leaflet` (without a radius it is a plain pin picker, used by `EditListing`)
  - `/sent-notifications`: Notifications received by the user
  - `/settings`: User settings
  - `/stats`: Market stats per property type from `/api/statistics/market`; layouts/house types are a multi-select (`MultiSelect` in `ui.tsx`) sent as repeated `subCategory` params, so several layouts are pooled into one series; a second request with `groupBy=DISTRICT` feeds the "Price per m² by district" panel (`DistrictPrices`, merges the monthly rows weighted by count, skips "Praha N" values and districts under 5 listings)
  - `/admin` (admins only, own "Admin" sidebar section): Data jobs, starts scrapes and the coordinates backfill on the backend and polls `/api/admin/jobs` while one runs

### Layout Components

- **AdminLayout** (`src/components/AdminLayout.tsx`): Main authenticated layout. Fixed sidebar on desktop; below 992px a sticky top bar opens the sidebar as a drawer.
- **Sidebar** (`src/components/Sidebar.tsx`): Navigation, signed-in user and sign-out.
- **AdminRoute** (`src/components/AdminRoute.tsx`): Route wrapper that checks authentication.

### Key UI Patterns

- **Responsive Design**: The sidebar becomes a drawer below 992px (`lg`); most grids are CSS `auto-fill` grids defined in `theme.css`.
- **Bootstrap 5**: Used for layout and components via `react-bootstrap`. Theme support via `data-bs-theme` attribute.
- **OpenStreetMap Integration**: Real estate locations are displayed using Leaflet (`react-leaflet`) with OpenStreetMap tiles. See `OpenStreetMap.tsx` and `MultiRealEstateMap.tsx`.
- **Dual Range Sliders**: Custom component (`DualRangeSlider.tsx`) for filtering price and size ranges.

### TypeScript Types

Core types are defined in `src/types/`:

- `realEstate.ts`: `RealEstate`, `Locality`, `Duplicate` interfaces
- `user.ts`: User-related types
- `notifications.ts`: Notification types including `AddNotificationCommand`

### Token Storage

Tokens are persisted in localStorage via `TokenService`. The key is `'access_token'`, its expiry (epoch ms) is `'access_token_expires_at'`. User ID is stored separately with key `'userId'`. Both are cleared on logout or token expiration.

### Error Handling

Errors are displayed via a Toast component (`ErrorToast.tsx`) that subscribes to `ErrorContext`. Set errors with `setError()` from the context, and they automatically display and clear after 5 seconds.

## Important Implementation Notes

- **Token Expiration**: Never manually check token expiration. The `apiRequest` wrapper refreshes on a 401 and logs out only when that fails. Just use `apiRequest()` for authenticated calls.
- **User ID**: After login, `getUserInfo()` is called which stores the user ID in localStorage via `userService.setUserId()`. This ID is used for constructing API URLs (e.g., `/api/users/{userId}/notifications`).
- **Context Hook Usage**: Always use context hooks (`useAuth`, `useUser`, `useRealEstate`, `useError`) within provider boundaries. They throw errors if used outside providers.
- **Map Components**: When working with Leaflet maps, ensure `leaflet/dist/leaflet.css` is imported. Marker icons require special handling in React-Leaflet.
- **Environment Variables**: The API base URL is currently hardcoded to production (`https://reality.havasi.me`). To use environment variables, uncomment the line in `src/services/api.ts` and set `REACT_APP_API_BASE_URL`.

## Styling

- Bootstrap 5 CSS is imported first in `index.tsx`, then `theme.css`, which holds the design system: `--app-*` color/radius tokens for light and dark (`data-bs-theme` on `<body>`), Bootstrap variable overrides, and all component classes
- One accent color (`--app-accent`, terracotta) on warm-neutral surfaces; primary buttons are ink (`--app-ink`), not accent. Font is Manrope (Google Fonts, `public/index.html`); icons are `react-bootstrap-icons` only
- Shared UI pieces live in `src/components/ui.tsx` (`PageHeader`, `Segmented`, `EmptyState`, `ListingImage`, skeletons); map tiles and pins in `src/utils/map.ts`
- Theme switching (light/dark) is persisted to localStorage with key `'theme'`