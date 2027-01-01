import { z } from 'zod';
import {
  ToolError,
  boardId,
  conversationId,
  id,
  ids,
  messageId,
  taskId,
  text,
  workspaceId,
  type ToolArgs,
  type ToolDefinition
} from './define';
import { buildFile, fileInput } from './files';

const CHAT = '/workspaces/:workspaceId/chat/conversations/:conversationId';
const MESSAGE = `${CHAT}/messages/:messageId`;
/** What the chat composer accepts; a smaller set than task attachments. */
const CHAT_FILES = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'txt', 'md', 'doc', 'docx'];

const chatPath = (args: ToolArgs) => `/workspaces/${args.workspaceId}/chat/conversations/${args.conversationId}`;
const chatWorkspaceId = () => id('Workspace id of the chat, from list_chats.');

export const chatTools: ToolDefinition[] = [
  {
    name: 'list_chats',
    title: 'List chats',
    description:
      'Team chats of the person with the last message and unread count. Without workspaceId: across all their workspaces. Team chat is inside ActJom, not WhatsApp.',
    effect: 'read',
    input: {
      workspaceId: workspaceId().optional(),
      search: text(200, 'Part of a chat or person name.').optional()
    },
    run: ({ workspaceId: workspace, search }, api) =>
      api('GET', workspace ? `/workspaces/${workspace}/chat/conversations` : '/chat/inbox', { query: { search } })
  },
  {
    name: 'get_chat',
    title: 'Open chat details',
    description: 'A team chat with its participants and their roles.',
    effect: 'read',
    input: { workspaceId: chatWorkspaceId(), conversationId: conversationId() },
    call: `GET ${CHAT}`
  },
  {
    name: 'read_messages',
    title: 'Read messages',
    description: 'The latest 50 messages of a team chat. For older ones pass nextBefore of the last answer as before.',
    effect: 'read',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      before: z.string().max(100).optional().describe('nextBefore from the previous answer.')
    },
    run: async (args, api) => {
      // The message list is simply empty for a chat the person is not in; this says so.
      await api('GET', chatPath(args));
      const { messages } = await api('GET', `${chatPath(args)}/messages`, { query: { before: args.before } });
      const oldest = messages.reduce(
        (first: any, message: any) => (!first || message.createdAt < first.createdAt ? message : first),
        null
      );
      return { messages, nextBefore: messages.length === 50 ? `${oldest.createdAt}:${oldest.id}` : null };
    }
  },
  {
    name: 'send_message',
    title: 'Send chat message',
    description: 'Send a message in a team chat as the person. The participants see it at once.',
    effect: 'write',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      body: text(4000, 'Message text.'),
      replyToMessageId: z.uuid().optional().describe('Message id to reply to.')
    },
    run: (args, api) =>
      api('POST', `${chatPath(args)}/messages`, {
        body: {
          body: args.body,
          replyToMessageId: args.replyToMessageId,
          clientMessageId: crypto.randomUUID()
        }
      })
  },
  {
    name: 'send_file_message',
    title: 'Send file in chat',
    description: `Send a file you wrote or hold in a team chat, with an optional message. Types: ${CHAT_FILES.join(', ')}.`,
    effect: 'write',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      body: z.string().max(4000).optional().describe('Message text.'),
      ...fileInput()
    },
    run: async (args, api) => {
      if (!CHAT_FILES.includes(args.fileName.split('.').pop()!.toLowerCase())) {
        throw new ToolError(`Chat accepts ${CHAT_FILES.join(', ')}. Attach other files to a task instead.`);
      }
      const file = buildFile(args as Parameters<typeof buildFile>[0]);
      await api('GET', chatPath(args));
      const form = new FormData();
      form.append('file', file);
      const { attachment } = await api('POST', `${chatPath(args)}/attachments`, { body: form });
      return api('POST', `${chatPath(args)}/messages`, {
        body: { body: args.body ?? '', attachmentIds: [attachment.id], clientMessageId: crypto.randomUUID() }
      });
    }
  },
  {
    name: 'start_direct_chat',
    title: 'Start direct chat',
    description:
      'Open the direct chat with someone, or get it when it exists. Give userId for a workspace member, or email for another ActJom user. Nothing is sent yet.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      userId: z.uuid().optional().describe('User id from list_members.'),
      email: z.email().max(320).optional()
    },
    run: async ({ workspaceId: workspace, userId, email }, api) => {
      if (Boolean(userId) === Boolean(email)) throw new ToolError('Give either userId or email.');
      return userId
        ? api('POST', `/workspaces/${workspace}/chat/direct`, { body: { memberId: userId } })
        : api('POST', `/workspaces/${workspace}/chat/direct/global`, { body: { email } });
    }
  },
  {
    name: 'get_board_or_workflow_chat',
    title: 'Open board or workflow chat',
    description: 'The team chat that belongs to a task board or a workflow.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      type: z.enum(['taskboard', 'workflow']),
      id: id('Id of the board or workflow.')
    },
    call: 'GET /workspaces/:workspaceId/chat/context/:type/:id'
  },
  {
    name: 'create_group_chat',
    title: 'Create group chat',
    description: 'Create a group chat with members of the workspace. The person becomes its admin.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      name: text(120),
      memberIds: ids('User ids from list_members.')
    },
    people: ['memberIds'],
    call: 'POST /workspaces/:workspaceId/chat/rooms'
  },
  {
    name: 'rename_group_chat',
    title: 'Rename group chat',
    description: 'Rename a group chat. Chat admin only.',
    effect: 'write',
    input: { workspaceId: chatWorkspaceId(), conversationId: conversationId(), name: text(120) },
    call: `PATCH ${CHAT}`
  },
  {
    name: 'add_chat_participant',
    title: 'Add person to chat',
    description: 'Add a workspace member to a group chat. They can read its earlier messages. Chat admin only.',
    effect: 'write',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      userId: id('User id from list_members.')
    },
    people: ['userId'],
    call: `POST ${CHAT}/participants`
  },
  {
    name: 'remove_chat_participant',
    title: 'Remove person from chat',
    description: "Remove someone from a group chat (chat admin only), or leave it with the person's own user id.",
    effect: 'delete',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      userId: id('User id from get_chat.')
    },
    call: `DELETE ${CHAT}/participants/:userId`
  },
  {
    name: 'edit_message',
    title: 'Edit message',
    description: "Change the text of the person's own chat message.",
    effect: 'write',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      messageId: messageId(),
      body: text(4000)
    },
    call: `PATCH ${MESSAGE}`
  },
  {
    name: 'delete_message',
    title: 'Delete message',
    description: "Delete the person's own chat message for everyone.",
    effect: 'delete',
    input: { workspaceId: chatWorkspaceId(), conversationId: conversationId(), messageId: messageId() },
    call: `DELETE ${MESSAGE}`
  },
  {
    name: 'toggle_message_pin',
    title: 'Pin or unpin message',
    description: 'Pin a chat message, or unpin it when it is pinned.',
    effect: 'write',
    input: { workspaceId: chatWorkspaceId(), conversationId: conversationId(), messageId: messageId() },
    call: `POST ${MESSAGE}/pin`
  },
  {
    name: 'toggle_message_reaction',
    title: 'React to message',
    description: "Add an emoji reaction to a message, or take the person's own one away.",
    effect: 'write',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      messageId: messageId(),
      reaction: text(32, 'One emoji.')
    },
    call: `PUT ${MESSAGE}/reactions/:reaction`
  },
  {
    name: 'forward_message',
    title: 'Forward message',
    description: 'Forward a message with its files to other chats of the same workspace.',
    effect: 'write',
    input: {
      workspaceId: chatWorkspaceId(),
      conversationId: conversationId(),
      messageId: messageId(),
      targetConversationIds: ids('Conversation ids from list_chats.', 20)
    },
    check: async ({ workspaceId: workspace, targetConversationIds }, api) => {
      // The API only looks at whether the person is in the target chat, not at its workspace.
      for (const target of targetConversationIds) {
        await api('GET', `/workspaces/${workspace}/chat/conversations/${target}`);
      }
    },
    call: `POST ${MESSAGE}/forward`
  },
  {
    name: 'mark_chat_read',
    title: 'Mark chat read',
    description: 'Mark all messages of a chat as read. The others see that.',
    effect: 'write',
    input: { workspaceId: chatWorkspaceId(), conversationId: conversationId() },
    call: `POST ${CHAT}/read`
  },
  {
    name: 'buzz',
    title: 'Buzz someone',
    description:
      'Send a loud alert with sound to the people in a chat, to a member, or to the assignee of a task. It interrupts them, so use it only when the person asks. Give conversationId, userId, or boardId with taskId.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      conversationId: conversationId().optional(),
      userId: z.uuid().optional().describe('User id from list_members.'),
      boardId: boardId().optional(),
      taskId: taskId().optional(),
      note: text(500).optional()
    },
    people: ['userId'],
    run: async ({ workspaceId: workspace, conversationId: conversation, userId, boardId: board, taskId: task, note }, api) => {
      if ([conversation, userId, task].filter(Boolean).length !== 1) {
        throw new ToolError('Give one of conversationId, userId, or boardId with taskId.');
      }
      if (task) {
        if (!board) throw new ToolError('Give the boardId of the task.');
        // The buzz endpoint does not check which workspace a task is in.
        await api('GET', `/workspaces/${workspace}/boards/${board}/tasks/${task}`);
      }
      return api('POST', `/workspaces/${workspace}/chat/buzz`, {
        body: { conversationId: conversation, targetUserId: userId, taskId: task, note }
      });
    }
  }
];
