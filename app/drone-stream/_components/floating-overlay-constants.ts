/**
 * Shared constants for the Drone Stream Floating Overlay (Picture-in-Picture) mode.
 * Kept in a lightweight module so the global PersistentOperationsHost can import it
 * without pulling the overlay UI into the root layout bundle.
 */

/** sessionStorage key holding the most recent non-drone route the user visited. */
export const LAST_NON_DRONE_ROUTE_KEY = 'pdrrmo:last-non-drone-route';

/** Fallback route when no previous screen is known. */
export const DEFAULT_FLOAT_RETURN_ROUTE = '/dashboard';
