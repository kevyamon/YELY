// src/store/api/ridesApiSlice.js
// GESTIONNAIRE D'API RIDES - Optimistic Updates (Zero Latency UI)
// CSCSM Level: Bank Grade

import { apiSlice } from '../slices/apiSlice';

export const ridesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    requestRide: builder.mutation({
      query: (data) => ({
        url: '/rides/request',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Ride'],
    }),

    lockRide: builder.mutation({
      query: (data) => ({
        url: '/rides/lock',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Ride'],
    }),

    submitPrice: builder.mutation({
      query: (data) => ({
        url: '/rides/propose',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Ride'],
    }),

    finalizeRide: builder.mutation({
      query: (data) => ({
        url: '/rides/finalize',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Ride'],
    }),

    markAsArrived: builder.mutation({
      query: (data) => ({
        url: '/rides/arrived',
        method: 'POST',
        body: data,
      }),
      async onQueryStarted({ rideId, pickupCode }, { dispatch, queryFulfilled }) {
        if (pickupCode) {
          try {
            await queryFulfilled;
          } catch {
            // Pas de patch optimiste lorsqu'un code de montée doit être vérifié
          }
          return;
        }
        const patchResult = dispatch(
          ridesApiSlice.util.updateQueryData('getCurrentRide', undefined, (draft) => {
            if (draft && (draft._id === rideId || draft.id === rideId || draft.rideId === rideId)) {
              draft.status = 'arrived';
              draft.arrivedAt = Date.now();
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ['Ride'],
    }),

    startRide: builder.mutation({
      query: (data) => ({
        url: '/rides/start',
        method: 'POST',
        body: data,
      }),
      async onQueryStarted({ rideId, pickupCode }, { dispatch, queryFulfilled }) {
        if (pickupCode) {
          try {
            await queryFulfilled;
          } catch {
            // Pas de patch optimiste lorsqu'un code de montée doit être vérifié
          }
          return;
        }
        const patchResult = dispatch(
          ridesApiSlice.util.updateQueryData('getCurrentRide', undefined, (draft) => {
            if (draft && (draft._id === rideId || draft.id === rideId || draft.rideId === rideId)) {
              draft.status = 'in_progress';
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ['Ride'],
    }),

    completeRide: builder.mutation({
      query: (data) => ({
        url: '/rides/complete',
        method: 'POST',
        body: data,
      }),
      async onQueryStarted({ rideId, deliveryCode, completionCode }, { dispatch, queryFulfilled }) {
        if (deliveryCode || completionCode) {
          try {
            await queryFulfilled;
          } catch {
            // Pas de patch optimiste lorsqu'un code doit être vérifié
          }
          return;
        }
        const patchResult = dispatch(
          ridesApiSlice.util.updateQueryData('getCurrentRide', undefined, (draft) => {
            if (draft && (draft._id === rideId || draft.id === rideId || draft.rideId === rideId)) {
              draft.status = 'completed';
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ['Ride', 'User', 'Ledger', 'Order'],
    }),

    emergencyCancelRide: builder.mutation({
      query: () => ({
        url: '/rides/emergency-cancel',
        method: 'POST',
      }),
      invalidatesTags: ['Ride'],
    }),

    cancelRide: builder.mutation({
      query: ({ rideId, reason }) => ({
        url: `/rides/${rideId}/cancel`,
        method: 'PUT',
        body: { reason },
      }),
      invalidatesTags: ['Ride'],
    }),

    rateRide: builder.mutation({
      query: ({ rideId, rating, comment }) => ({
        url: `/rides/${rideId}/rate`,
        method: 'PUT',
        body: { rating, comment },
      }),
    }),

    getRideHistory: builder.query({
      query: ({ page = 1, limit = 20 }) => `/rides/history?page=${page}&limit=${limit}`,
      providesTags: ['Ride'],
    }),

    hideFromHistory: builder.mutation({
      query: (rideId) => ({
        url: `/rides/${rideId}/history`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Ride'],
    }),

    collectPoint: builder.mutation({
      query: (data) => ({
        url: '/rides/collect-point',
        method: 'POST',
        body: data,
      }),
      async onQueryStarted({ rideId, sellerId, pickupCode }, { dispatch, queryFulfilled }) {
        if (pickupCode) {
          try {
            await queryFulfilled;
          } catch {
            // Pas de patch optimiste si le code de prise en charge doit être vérifié
          }
          return;
        }
        const patchResult = dispatch(
          ridesApiSlice.util.updateQueryData('getCurrentRide', undefined, (draft) => {
            if (draft && (draft._id === rideId || draft.id === rideId || draft.rideId === rideId)) {
              if (draft.collectionPoints) {
                const point = draft.collectionPoints.find((p) => (p.seller?._id || p.seller || p.sellerId) === sellerId);
                if (point) {
                  point.isCollected = true;
                }
              }
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ['Ride', 'Order'],
    }),

    getCurrentRide: builder.query({
      query: () => '/rides/current',
      providesTags: ['Ride'],
    }),

    getRideById: builder.query({
      query: (rideId) => `/rides/${rideId}`,
      providesTags: ['Ride'],
    }),

    estimateRide: builder.query({
      query: ({ pickupLat, pickupLng, dropoffLat, dropoffLng }) =>
        `/rides/estimate?pickupLat=${pickupLat}&pickupLng=${pickupLng}&dropoffLat=${dropoffLat}&dropoffLng=${dropoffLng}`,
    }),
  }),
  overrideExisting: true,
});

export const {
  useRequestRideMutation,
  useLockRideMutation,
  useSubmitPriceMutation,
  useFinalizeRideMutation,
  useMarkAsArrivedMutation,
  useStartRideMutation,
  useCompleteRideMutation,
  useEmergencyCancelRideMutation,
  useCancelRideMutation,
  useRateRideMutation,
  useGetRideHistoryQuery,
  useHideFromHistoryMutation,
  useCollectPointMutation,
  useGetCurrentRideQuery,
  useGetRideByIdQuery,
  useEstimateRideQuery,
  useLazyEstimateRideQuery,
} = ridesApiSlice;
