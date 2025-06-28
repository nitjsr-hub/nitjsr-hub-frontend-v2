'use client';

import { useSession } from 'next-auth/react';
import { useMemo } from 'react';
import { User, Conversation } from '@/types';

interface ExtendedConversation extends Conversation {
  users: User[];
}

const useOtherUser = (conversation: ExtendedConversation): User | undefined => {
  const session = useSession();

  const otherUser = useMemo(() => {
    const currentUserEmail = session?.data?.user?.email;

    if (!currentUserEmail || !conversation?.users || conversation.users.length === 0) {
      return undefined;
    }

    const otherUsers = conversation.users.filter((user: User) => user.email !== currentUserEmail);

    return otherUsers[0];
  }, [session?.data?.user?.email, conversation?.users]);

  return otherUser;
};

export default useOtherUser;