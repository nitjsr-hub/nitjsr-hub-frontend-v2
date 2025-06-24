import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
config({ path: '.env.local' });
console.log('DATABASE_URL:', process.env.DATABASE_URL);

const client = postgres("postgresql://postgres.nlwovslwisxnfppczcsb:shivapreetham@aws-0-ap-south-1.pooler.supabase.com:6543/postgres");

export const db = drizzle({ client });