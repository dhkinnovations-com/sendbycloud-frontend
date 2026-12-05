import { baseApi } from '../../../app/baseApi';

const BLOG_URL = '/api/blog';

export const blogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublishedBlogPosts: builder.query({
      query: (category) => ({
        url: BLOG_URL,
        params: category ? { category } : undefined,
      }),
    }),
    getPublishedBlogPost: builder.query({
      query: (slug) => `${BLOG_URL}/${encodeURIComponent(slug)}`,
    }),
  }),
});

export const {
  useGetPublishedBlogPostsQuery,
  useGetPublishedBlogPostQuery,
} = blogApi;