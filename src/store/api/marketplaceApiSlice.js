// src/store/api/marketplaceApiSlice.js
import { apiSlice } from '../slices/apiSlice';

export const marketplaceApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Produits
    getProducts: builder.query({
      query: (params) => ({
        url: '/products',
        params: params,
      }),
      providesTags: ['Product'],
    }),
    getProduct: builder.query({
      query: (id) => `/products/${id}`,
      providesTags: ['Product'],
    }),
    getMyProducts: builder.query({
      query: () => '/products/my-products',
      providesTags: ['Product'],
    }),
    createProduct: builder.mutation({
      query: (data) => ({
        url: '/products',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation({
      query: ({ id, data }) => ({
        url: `/products/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Product'],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),
    toggleSoldOut: builder.mutation({
      query: (id) => ({
        url: `/products/${id}/toggle-sold-out`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Product'],
    }),

    // Commandes
    createOrder: builder.mutation({
      query: (data) => ({
        url: '/orders',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Order'],
    }),
    getMyOrders: builder.query({
      query: () => '/orders/my-orders',
      providesTags: ['Order'],
    }),
    getOrder: builder.query({
      query: (id) => `/orders/${id}`,
      providesTags: (result, error, id) => [{ type: 'Order', id }],
    }),
    getSellerOrders: builder.query({
      query: () => '/orders/seller-orders',
      providesTags: ['Order'],
    }),
    updateOrderStatus: builder.mutation({
      query: ({ id, status, comment }) => ({
        url: `/orders/${id}/status`,
        method: 'PATCH',
        body: { status, comment },
      }),
      invalidatesTags: ['Order'],
    }),
    cancelOrder: builder.mutation({
      query: (id) => ({
        url: `/orders/${id}/cancel`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Order'],
    }),

    // Ledger
    getMyLedger: builder.query({
      query: (status = 'pending') => `/ledger?status=${status}`,
      providesTags: ['Ledger'],
    }),
    getLedgerStats: builder.query({
      query: () => '/ledger/stats',
      providesTags: ['Ledger'],
    }),
    settleLedgerWithCode: builder.mutation({
      query: ({ id, settlementCode }) => ({
        url: `/ledger/${id}/settle`,
        method: 'PATCH',
        body: { settlementCode },
      }),
      invalidatesTags: ['Ledger', 'Order', 'User'],
    }),
    clearLedgerEntry: builder.mutation({
      query: (id) => ({
        url: `/ledger/${id}/clear`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Ledger', 'Order', 'User'],
    }),

    // Bannières
    getBanners: builder.query({
      query: () => '/banners',
      providesTags: ['Banner'],
    }),
    getAllBannersAdmin: builder.query({
      query: () => '/banners/admin',
      providesTags: ['Banner'],
    }),
    createBanner: builder.mutation({
      query: (data) => ({
        url: '/banners',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Banner'],
    }),
    updateBanner: builder.mutation({
      query: ({ id, data }) => ({
        url: `/banners/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Banner'],
    }),
    toggleBannerStatus: builder.mutation({
      query: (id) => ({
        url: `/banners/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Banner'],
    }),
    deleteBanner: builder.mutation({
      query: (id) => ({
        url: `/banners/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Banner'],
    }),

    // Vendeurs
    getSellers: builder.query({
      query: (params) => ({
        url: '/users/sellers',
        params,
      }),
      providesTags: ['User'],
    }),
    getSellerProfile: builder.query({
      query: (id) => `/users/sellers/${id}`,
      providesTags: ['User'],
    }),

    // Avis & Notes
    getProductReviews: builder.query({
      query: (productId) => `/reviews/product/${productId}`,
      providesTags: (result, error, productId) => [{ type: 'Review', id: productId }, 'Review'],
    }),
    createReview: builder.mutation({
      query: (body) => ({
        url: '/reviews',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Review', 'Product'],
    }),
    updateReview: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/reviews/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Review', 'Product'],
    }),
    deleteReview: builder.mutation({
      query: (id) => ({
        url: `/reviews/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Review', 'Product'],
    }),
  }),
  overrideExisting: true,
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useGetMyProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useToggleSoldOutMutation,
  useCreateOrderMutation,
  useGetMyOrdersQuery,
  useGetOrderQuery,
  useGetSellerOrdersQuery,
  useUpdateOrderStatusMutation,
  useCancelOrderMutation,
  useGetMyLedgerQuery,
  useGetLedgerStatsQuery,
  useSettleLedgerWithCodeMutation,
  useClearLedgerEntryMutation,
  useGetBannersQuery,
  useGetAllBannersAdminQuery,
  useCreateBannerMutation,
  useUpdateBannerMutation,
  useToggleBannerStatusMutation,
  useDeleteBannerMutation,
  useGetSellersQuery,
  useGetSellerProfileQuery,
  useGetProductReviewsQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
} = marketplaceApiSlice;
