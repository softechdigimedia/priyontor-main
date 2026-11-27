import dotenv from 'dotenv';
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

export const requireAuth = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) return res.sendStatus(401);

  const { data, error } = await supabase.auth.getUser(token);

  if (error) return res.sendStatus(401);

  req.user = data.user;
  next();
};
