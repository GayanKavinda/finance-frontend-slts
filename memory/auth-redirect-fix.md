---
name: auth-redirect-fix
description: Fix for AUTH-04 authentication redirect failing after clearing storage
metadata:
  type: project
---

## Problem
AUTH-04 test failure: after clearing cookies/localStorage/sessionStorage, navigating to http://localhost:3000/dashboard stays on /dashboard instead of redirecting to /signin.

## Root Cause
The authentication redirect was purely client-side, handled by the `ProtectedRoute` component which uses `useEffect` that runs **after** render. This caused:
1. A flash of content on /dashboard before redirect
2. Failure to redirect when cookies are cleared but the client-side state didn't update properly
3. No server-side authentication check to intercept requests before rendering

## Fix Applied

### 1. Next.js Middleware (`src/middleware.ts`)
Added server-side authentication check that runs **before** any page renders:
- Protected paths: `/dashboard`, `/customers`, `/tenders`, `/jobs`, `/purchase-orders`, `/contractors`, `/contractor-bills`, `/invoices`, `/admin`, `/profile`, `/notifications`, `/settings`, `/help`, `/system-logs`
- Auth paths: `/signin`, `/signup`, `/forgot-password`, `/reset-password`, `/account-success`
- On auth paths: checks if user is already logged in → redirects to dashboard
- On protected paths: verifies authentication via `/api/user` → redirects to /signin with `?redirect=` query param if not authenticated

### 2. Signin Page (`src/app/signin/page.js`)
- Added `useSearchParams()` to capture the `redirect` query parameter
- Default redirect target: `/dashboard`
- After successful login (both regular and 2FA), redirects to the captured `redirect` URL instead of hardcoded `/dashboard`

### 3. How it works
1. User clears all storage/cookies
2. User navigates to `/dashboard`
3. **Middleware intercepts before render** checks `/api/user` with credentials
4. If no valid session → redirects to `/signin?redirect=/dashboard`
5. User lands on signin page with redirect parameter pre-filled
6. After login, user is redirected to `/dashboard` with proper auth state

This eliminates the flash issue and ensures the redirect happens server-side before any client-side rendering occurs.

## Verification
- Frontend build compiles successfully
- Middleware runs on every request to protected/auth routes
- Maintains backward compatibility with existing client-side ProtectedRoute