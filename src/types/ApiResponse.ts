import { InferSelectModel } from 'drizzle-orm';
import { anonymousMessages } from '@/db/schema';

export interface ApiResponse {
  success: boolean;
  message: string;
  isAcceptingAnonymousMessages?: boolean;
  anonymousMessages?: Array<InferSelectModel<typeof anonymousMessages>>;
}