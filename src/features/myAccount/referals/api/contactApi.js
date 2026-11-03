import { baseApi } from "../../../../app/baseApi";
import { contacts_url } from "../../../../app/constant";

const contactApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getContacts: builder.query({
            query: (params = {}) => ({
                url: contacts_url,
                method: "GET",
                params: {
                    group: params.group || "all",
                    search: params.search || undefined,
                    page: params.page || 1,
                    limit: params.limit || 50,
                },
            }),
            providesTags: ["Contacts", "ContactTags"],
        }),

        getContactTags: builder.query({
            query: () => ({
                url: `${contacts_url}/tags`,
                method: "GET",
            }),
            providesTags: ["ContactTags"],
        }),

        createContactTag: builder.mutation({
            query: (body) => ({
                url: `${contacts_url}/tags`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["ContactTags", "Contacts"],
        }),

        deleteContactTag: builder.mutation({
            query: (tagId) => ({
                url: `${contacts_url}/tags/${tagId}`,
                method: "DELETE",
            }),
            invalidatesTags: ["ContactTags", "Contacts"],
        }),

        addContact: builder.mutation({
            query: (body) => ({
                url: contacts_url,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Contacts"],
        }),

        updateContact: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `${contacts_url}/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Contacts"],
        }),

        deleteContact: builder.mutation({
            query: (id) => ({
                url: `${contacts_url}/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Contacts"],
        }),

        batchDeleteContacts: builder.mutation({
            query: (contactIds) => ({
                url: `${contacts_url}/batch-delete`,
                method: "POST",
                body: { contactIds },
            }),
            invalidatesTags: ["Contacts"],
        }),
    }),
});

export const {
    useGetContactsQuery,
    useGetContactTagsQuery,
    useCreateContactTagMutation,
    useDeleteContactTagMutation,
    useAddContactMutation,
    useUpdateContactMutation,
    useDeleteContactMutation,
    useBatchDeleteContactsMutation,
} = contactApi;

export { contactApi };

