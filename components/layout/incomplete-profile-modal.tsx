'use client';

import React, { useCallback, useMemo, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, ArrowRight, UserCheck } from 'lucide-react';
import {
  useAuth,
  INCOMPLETE_PROFILE_DISMISSED_KEY,
  INCOMPLETE_PROFILE_DISMISSAL_EVENT,
  readIncompleteProfileDismissedUserId,
  dismissIncompleteProfilePrompt,
} from '@/lib/auth';
import { useTheme } from '@/lib/theme';

const SUPPRESSED_ROUTES = [
  '/profile',
  '/login',
  '/register',
  '/forgot-password',
  '/privacy',
  '/privacy-policy',
  '/terms',
  '/terms-and-conditions',
];

function isSuppressedPath(pathname: string | null): boolean {
  if (!pathname) return true;
  return SUPPRESSED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

const SSR_SNAPSHOT_SENTINEL = '__ssr__';

/**
 * IncompleteProfileModal
 * ======================
 * Floating reminder modal shown when an authenticated officer has not yet filled
 * in all required profile fields (Full Name, Email, Work Position, and Primary
 * Mobile Number).
 *
 * Clicking "Do it Later" caches the dismissal in localStorage so the modal stays
 * hidden across navigations and reloads for the current login session, and
 * automatically resets when the user signs out or signs in again.
 */
export function IncompleteProfileModal() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    profile,
    isAuthenticated,
    isLoading,
    isAccountDeactivated,
    isAccountRemoved,
  } = useAuth();
  const { isDark } = useTheme();

  // Synchronize cached "Do it Later" dismissal with localStorage & auth events
  const subscribeDismissal = useCallback((onStoreChange: () => void) => {
    if (typeof window === 'undefined') return () => {};
    const handleStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === INCOMPLETE_PROFILE_DISMISSED_KEY) {
        onStoreChange();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(INCOMPLETE_PROFILE_DISMISSAL_EVENT, onStoreChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(INCOMPLETE_PROFILE_DISMISSAL_EVENT, onStoreChange);
    };
  }, []);

  const dismissedUserId = useSyncExternalStore(
    subscribeDismissal,
    readIncompleteProfileDismissedUserId,
    () => SSR_SNAPSHOT_SENTINEL
  );

  const isClientHydrated = dismissedUserId !== SSR_SNAPSHOT_SENTINEL;

  const missingFields = useMemo(() => {
    if (!profile) return [];
    const missing: string[] = [];
    if (!profile.full_name?.trim()) missing.push('Full Name');
    if (!profile.email?.trim()) missing.push('Email Address');
    if (!profile.work_position?.trim()) missing.push('Position (Work Position)');
    if (!profile.mobile_number?.trim()) missing.push('Mobile Number');
    return missing;
  }, [profile]);

  const isDismissed = Boolean(user?.id && dismissedUserId === user.id);

  const shouldShow =
    isClientHydrated &&
    isAuthenticated &&
    !isLoading &&
    Boolean(profile) &&
    !isAccountDeactivated &&
    !isAccountRemoved &&
    !isSuppressedPath(pathname) &&
    missingFields.length > 0 &&
    !isDismissed;

  const handleGoToProfile = () => {
    router.push('/profile');
  };

  const handleDoItLater = () => {
    if (user?.id) {
      dismissIncompleteProfilePrompt(user.id);
    }
  };

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9995] flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="incomplete-profile-title"
          aria-describedby="incomplete-profile-description"
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm" />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`relative z-10 w-full max-w-md rounded-3xl shadow-2xl border overflow-hidden ${
              isDark
                ? 'bg-[#0F172A] border-[#1E293B] text-slate-100'
                : 'bg-white border-slate-200 text-[#1E293B]'
            }`}
          >
            <div className="p-6 sm:p-7 text-center space-y-5">
              {/* Icon Badge */}
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500">
                <UserCheck className="w-7 h-7" />
              </div>

              {/* Heading & Message */}
              <div className="space-y-2">
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                    isDark
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Incomplete Profile</span>
                </div>

                <h2
                  id="incomplete-profile-title"
                  className={`text-xl font-extrabold tracking-tight ${
                    isDark ? 'text-white' : 'text-[#1E293B]'
                  }`}
                >
                  Complete Your Profile Information
                </h2>

                <p
                  id="incomplete-profile-description"
                  className={`text-xs sm:text-sm leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-[#505F76]'
                  }`}
                >
                  Your officer profile is missing required details. Please update your profile to keep personnel records and contact information up to date.
                </p>
              </div>

              {/* Action Buttons (grid-cols-1) */}
              <div className="grid grid-cols-1 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleGoToProfile}
                  className="w-full py-3 px-5 rounded-full bg-[#004AC6] hover:bg-[#003896] text-white text-sm font-bold shadow-lg shadow-[#004AC6]/20 transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <span>Go to Profile</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleDoItLater}
                  className={`w-full py-2.5 px-5 rounded-full text-sm font-semibold border transition-all cursor-pointer active:scale-[0.99] ${
                    isDark
                      ? 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'bg-slate-50 border-[#E2E8F0] text-[#505F76] hover:bg-slate-100 hover:text-[#1E293B]'
                  }`}
                >
                  Do it Later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
