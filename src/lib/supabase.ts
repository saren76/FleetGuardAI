import { createClient } from '@supabase/supabase-js';

// Environment variables for client-safe connection
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const isPlaceholder =
  !supabaseUrl ||
  supabaseUrl.includes('your-project-id') ||
  !supabaseAnonKey ||
  supabaseAnonKey.includes('your-anon-public-key');

if (isPlaceholder && import.meta.env.DEV) {
  console.info(
    '[FleetGuard AI] Supabase credentials not configured in .env. Operating in high-fidelity mock data mode for Milestone 1.'
  );
}

/**
 * Client-safe Supabase instance using Public Anon Key only.
 * Service role keys MUST NEVER be exposed in frontend client code.
 */
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

export const isSupabaseConfigured = (): boolean => {
  return !isPlaceholder;
};

