import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { postsApi, usersApi } from '../api/endpoints'
import { config } from '../config'
import { ApiError } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import type { PostCreate, PostRead, PostUpdate } from '../api/types'

export const PAGE_SIZE = config.pageSize

export function usePosts(page: number, author?: string) {
  return useQuery({
    queryKey: queryKeys.posts({ page, author }),
    queryFn: ({ signal }) => postsApi.list({ skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE, author }, signal),
    placeholderData: keepPreviousData,
  })
}

export function usePost(slug: string) {
  return useQuery({
    queryKey: queryKeys.post(slug),
    queryFn: ({ signal }) => postsApi.get(slug, signal),
  })
}

export function useMyPosts(page: number) {
  return useQuery({
    queryKey: queryKeys.myPosts(page),
    queryFn: ({ signal }) => usersApi.myPosts({ skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE }, signal),
    placeholderData: keepPreviousData,
  })
}

/**
 * The API reads posts by slug only, so to edit by id we look through the
 * user's own posts (100 at a time). `initial` comes from router state when
 * the user clicked Edit somewhere, which skips the search.
 */
export function usePostById(id: string, initial?: PostRead) {
  return useQuery({
    queryKey: queryKeys.postById(id),
    queryFn: async ({ signal }) => {
      for (let skip = 0; ; skip += 100) {
        const page = await usersApi.myPosts({ skip, limit: 100 }, signal)
        const found = page.items.find((p) => p.id === id)
        if (found) return found
        if (skip + page.items.length >= page.total || page.items.length === 0) break
      }
      throw new ApiError(404, 'not_found', 'Post not found')
    },
    initialData: initial?.id === id ? initial : undefined,
    staleTime: initial ? 30_000 : 0,
  })
}

function useInvalidatePosts() {
  const queryClient = useQueryClient()
  return (post?: PostRead) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.allPosts })
    void queryClient.invalidateQueries({ queryKey: queryKeys.allMyPosts })
    void queryClient.invalidateQueries({ queryKey: queryKeys.allPost })
    void queryClient.invalidateQueries({ queryKey: queryKeys.allPostById })
    if (post) {
      queryClient.setQueryData(queryKeys.post(post.slug), post)
      queryClient.setQueryData(queryKeys.postById(post.id), post)
    }
  }
}

export function useCreatePost() {
  const invalidate = useInvalidatePosts()
  return useMutation({
    mutationFn: (body: PostCreate) => postsApi.create(body),
    onSuccess: (post) => invalidate(post),
  })
}

export function useUpdatePost() {
  const invalidate = useInvalidatePosts()
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: PostUpdate }) => postsApi.update(id, changes),
    onSuccess: (post) => invalidate(post),
  })
}

export function useDeletePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (post: PostRead) => postsApi.remove(post.id),
    onSuccess: (_data, post) => {
      // Drop the deleted post and refresh the lists (not the post page that
      // may still be on screen while we navigate away).
      queryClient.removeQueries({ queryKey: queryKeys.post(post.slug) })
      queryClient.removeQueries({ queryKey: queryKeys.postById(post.id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.allPosts })
      void queryClient.invalidateQueries({ queryKey: queryKeys.allMyPosts })
    },
  })
}
