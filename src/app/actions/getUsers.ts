import { db } from '@/db';
import { users } from '@/db/schema';
import { ne } from 'drizzle-orm';
import getSession from './getSession';

const getUsers = async () => {
  try {
    const session = await getSession();
    if (!session?.user?.email) return [];

    const userList = await db
      .select()
      .from(users)
      .where(ne(users.email, session.user.email as string));

    return userList;
  } catch {
    return [];
  }
};

export default getUsers;