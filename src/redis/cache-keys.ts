import type { TaskQueryDto } from '../dto/tasks/task-query.dto.js';

const encode = (value: string) => encodeURIComponent(value);

export const CACHE_KEYS = {
  tasks: {
    all: 'tasks:*',
    list(userId: string, query: TaskQueryDto): string {
      const parts = [
        userId,
        query.projectId ?? '',
        query.assigneeId ?? '',
        query.status ?? '',
        query.priority ?? '',
        query.search?.trim() ?? '',
        query.page === undefined ? '' : String(query.page),
        query.limit === undefined ? '' : String(query.limit),
      ];
      return `tasks:list:${parts.map(encode).join(':')}`;
    },
    detail(userId: string, taskId: string): string {
      return `tasks:detail:${encode(userId)}:${encode(taskId)}`;
    },
  },
  projects: {
    all: 'projects:*',
    list(userId: string): string {
      return `projects:list:${encode(userId)}`;
    },
    detail(userId: string, projectId: string): string {
      return `projects:detail:${encode(userId)}:${encode(projectId)}`;
    },
  },
  users: {
    all: 'users:*',
    search(query?: string): string {
      return `users:search:${encode(query?.trim() ?? '')}`;
    },
  },
} as const;
