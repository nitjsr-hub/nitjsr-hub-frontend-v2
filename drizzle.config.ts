import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config({ path: '.env.local' });
// DATABASE_URL = postgresql://postgres.nlwovslwisxnfppczcsb:shivapreetham@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: "postgresql://postgres.nlwovslwisxnfppczcsb:shivapreetham@aws-0-ap-south-1.pooler.supabase.com:6543/postgres",
  },
});