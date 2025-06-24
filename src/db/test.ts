import { config } from 'dotenv';
import path from 'path';

config({ path: path.resolve(process.cwd(), '.env.local') });
console.log('DATABASE_URL:', process.env.DATABASE_URL);