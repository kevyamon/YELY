// src/store/api/usersApiSlice.js

import { apiSlice } from '../slices/apiSlice';

export const usersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (data) => ({
        url: '/auth/login',
        method: 'POST',
        body: data,
      }),
    }),
    register: builder.mutation({
      query: (data) => ({
        url: '/auth/register',
        method: 'POST',
        body: data,
      }),
    }),
    googleAuth: builder.mutation({
      query: (data) => ({
        url: '/auth/google',
        method: 'POST',
        body: data,
      }),
    }),
    logout: builder.mutation({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),
    forgotPassword: builder.mutation({
      query: (data) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: data,
      }),
    }),
    resetPassword: builder.mutation({
      query: (data) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body: data,
      }),
    }),
    getUserProfile: builder.query({
      query: () => '/users/profile',
      providesTags: ['User'],
    }),
    updateUserProfile: builder.mutation({
      query: (data) => ({
        url: '/users/update-profile',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['User'],
    }),
    updatePassword: builder.mutation({
      query: (data) => ({
        url: '/users/update-password',
        method: 'PATCH',
        body: data,
      }),
    }),
    uploadProfilePicture: builder.mutation({
      query: (formData) => ({
        url: '/users/profile-picture',
        method: 'PATCH',
        body: formData,
        formData: true,
      }),
      invalidatesTags: ['User'],
    }),
    deleteAccount: builder.mutation({
      query: () => ({
        url: '/users/account',
        method: 'DELETE',
      }),
    }),
    updateAvailability: builder.mutation({
      query: (data) => ({
        url: '/auth/availability',
        method: 'PUT',
        body: data,
      }),
    }),
    updateFcmToken: builder.mutation({
      query: (data) => ({
        url: '/auth/fcm-token',
        method: 'PUT',
        body: data,
      }),
    }),
    updateShopLocation: builder.mutation({
      query: (data) => ({
        url: '/users/update-shop-location',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['User'],
    }),
    updateShopStatus: builder.mutation({
      query: (data) => ({
        url: '/users/shop-status',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['User', 'Product'],
    }),
    verifyIdentity: builder.mutation({
      query: (formData) => ({
        url: '/users/verify-identity',
        method: 'PATCH',
        body: formData,
        formData: true,
      }),
      invalidatesTags: ['User'],
    }),
  }),
  overrideExisting: true,
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGoogleAuthMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUploadProfilePictureMutation,
  useDeleteAccountMutation,
  useUpdateAvailabilityMutation,
  useUpdateFcmTokenMutation,
  useUpdateShopLocationMutation,
  useUpdateShopStatusMutation,
  useUpdatePasswordMutation,
  useVerifyIdentityMutation,
} = usersApiSlice;
