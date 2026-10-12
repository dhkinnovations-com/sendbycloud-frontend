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
            providesTags: ["Contacts"],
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
    useAddContactMutation,
    useUpdateContactMutation,
    useDeleteContactMutation,
    useBatchDeleteContactsMutation,
} = contactApi;

export { contactApi };

