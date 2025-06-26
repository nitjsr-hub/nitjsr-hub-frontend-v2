import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import getSession from './getSession';

const getCurrentUser = async () => {
  try {
    const session = await getSession();
    if (!session?.user?.email) return null;

    const [currentUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, session.user.email as string))
      .limit(1);

    if (!currentUser) return null;

    return currentUser;
  } catch {
    return null;
  }
};

export default getCurrentUser;