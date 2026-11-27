import { supabase } from '../integrations/supabase/client';
import { AuthUser } from '../types/archive';

interface AuthResponse { user: AuthUser; token: string; }

async function mapUser(userId: string, email: string): Promise<AuthUser> {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, email, city, wishlist_slugs, created_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return {
    id: userId,
    name: profile?.full_name || email.split('@')[0],
    email: profile?.email || email,
    city: profile?.city || undefined,
    memberTier: 'Heritage Member',
    wishlistIds: profile?.wishlist_slugs || [],
    createdAt: profile?.created_at || new Date().toISOString(),
  };
}

export async function fetchCurrentUser(_token: string | null): Promise<AuthResponse | null> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.user?.email) return null;
  return { user: await mapUser(session.user.id, session.user.email), token: session.access_token };
}

export async function signupPatron(payload: {
  name: string; email: string; password: string; city?: string; wishlistIds?: string[];
}): Promise<AuthResponse> {
  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
    options: { data: { full_name: payload.name.trim(), city: payload.city || '' } },
  });
  if (error) throw error;
  if (!data.user || !data.session) {
    throw new Error('Account created. Please verify your email, then sign in to continue.');
  }
  const { error: profileError } = await supabase.from('profiles').update({
    full_name: payload.name.trim(), city: payload.city || null, wishlist_slugs: payload.wishlistIds || [],
  }).eq('user_id', data.user.id);
  if (profileError) throw profileError;
  return { user: await mapUser(data.user.id, data.user.email || payload.email), token: data.session.access_token };
}

export async function loginPatron(payload: { email: string; password: string }): Promise<AuthResponse> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email.trim().toLowerCase(), password: payload.password,
  });
  if (error) throw error;
  if (!data.user || !data.session) throw new Error('Unable to start your session. Please try again.');
  return { user: await mapUser(data.user.id, data.user.email || payload.email), token: data.session.access_token };
}

export async function logoutPatron(_token: string | null): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function syncPatronWishlist(_token: string | null, wishlistIds: string[]): Promise<AuthUser | null> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user?.email) return null;
  const { error } = await supabase.from('profiles').update({ wishlist_slugs: wishlistIds }).eq('user_id', user.id);
  if (error) throw error;
  return mapUser(user.id, user.email);
}
