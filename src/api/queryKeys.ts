export const queryKeys = {
  me: ['me'] as const,
  posts: (params: { page: number; author?: string }) => ['posts', params] as const,
  allPosts: ['posts'] as const,
  post: (slug: string) => ['post', slug] as const,
  allPost: ['post'] as const,
  postById: (id: string) => ['postById', id] as const,
  allPostById: ['postById'] as const,
  myPosts: (page: number) => ['myPosts', page] as const,
  allMyPosts: ['myPosts'] as const,
  verifyEmail: (token: string) => ['verifyEmail', token] as const,
}
