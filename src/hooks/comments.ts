import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { commentsApi } from '../api/endpoints'
import { isApiError } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import type { CommentRead, Page } from '../api/types'

export const COMMENTS_PAGE_SIZE = 20
export const REPLIES_PAGE_SIZE = 20
export const COMMENT_MAX_LENGTH = 2000

type Pages = InfiniteData<Page<CommentRead>, number>

const nextSkip = (last: Page<CommentRead>) =>
  last.skip + last.items.length < last.total ? last.skip + last.items.length : undefined

/** Top-level comments, loaded 20 at a time ("Show more comments"). */
export function useComments(postId: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.comments(postId),
    queryFn: ({ pageParam, signal }) =>
      commentsApi.list(postId, { skip: pageParam, limit: COMMENTS_PAGE_SIZE }, signal),
    initialPageParam: 0,
    getNextPageParam: nextSkip,
  })
}

/** Replies under one top-level comment; only fetched once the thread is expanded. */
export function useReplies(commentId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: queryKeys.replies(commentId),
    queryFn: ({ pageParam, signal }) =>
      commentsApi.replies(commentId, { skip: pageParam, limit: REPLIES_PAGE_SIZE }, signal),
    initialPageParam: 0,
    getNextPageParam: nextSkip,
    enabled,
  })
}

export const flattenPages = (data: InfiniteData<Page<CommentRead>, unknown> | undefined) => data?.pages.flatMap((p) => p.items) ?? []

/**
 * Creating or deleting changes several things at once: the comment list,
 * a thread's replies and reply_count, and the post's comment_count (shown on
 * the post page and in post lists). Refetch all of them.
 */
function refreshAfterChange(queryClient: QueryClient, postId: string, threadId?: string | null) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.comments(postId) })
  if (threadId) void queryClient.invalidateQueries({ queryKey: queryKeys.replies(threadId) })
  void queryClient.invalidateQueries({ queryKey: queryKeys.allPost })
  void queryClient.invalidateQueries({ queryKey: queryKeys.allPosts })
}

export function useCreateComment(postId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ content, parentId }: { content: string; parentId?: string }) =>
      commentsApi.create(postId, { content, parent_id: parentId ?? null }),
    onSuccess: (comment) => refreshAfterChange(queryClient, postId, comment.parent_id),
    onError: (err) => {
      // 403 here means "verify your email": our cached user may be out of date.
      if (isApiError(err) && err.status === 403) void queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
  })
}

export function useUpdateComment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) => commentsApi.update(id, content),
    // Swap the edited comment in wherever it is cached; nothing else changes.
    onSuccess: (updated) => {
      const replace = (data: Pages | undefined) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((c) => (c.id === updated.id ? updated : c)),
          })),
        }
      queryClient.setQueriesData<Pages>({ queryKey: queryKeys.allComments }, replace)
      queryClient.setQueriesData<Pages>({ queryKey: queryKeys.allReplies }, replace)
    },
  })
}

export function useDeleteComment(postId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (comment: CommentRead) => commentsApi.remove(comment.id),
    onSuccess: (_data, comment) => {
      // Take a deleted reply out of its thread locally rather than refetching
      // the thread: deleting the last reply under a "[deleted]" comment also
      // removes that comment on the server, and its replies URL would 404.
      // (Deleting a top-level comment doesn't change its replies.)
      if (comment.parent_id) {
        queryClient.setQueryData<Pages>(queryKeys.replies(comment.parent_id), (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.filter((c) => c.id !== comment.id),
              total: Math.max(0, page.total - 1),
            })),
          },
        )
      }
      // The top-level list (reply_count, removed parents) and comment counts.
      refreshAfterChange(queryClient, postId)
    },
  })
}
