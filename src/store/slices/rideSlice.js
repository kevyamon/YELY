// src/store/slices/rideSlice.js
// STORE RIDE - Gestion multi-courses ECO, codes de confiance et telemetrie
// CSCSM Level: Bank Grade

import { createSlice } from '@reduxjs/toolkit';

const getRideKey = (ride) => String(ride?._id || ride?.id || ride?.rideId || '');

const syncCurrentInList = (activeRides, updatedRide) => {
  const targetId = getRideKey(updatedRide);
  if (!targetId) return activeRides;
  const idx = activeRides.findIndex((r) => getRideKey(r) === targetId);
  if (idx === -1) return [...activeRides, updatedRide];
  const next = [...activeRides];
  next[idx] = { ...next[idx], ...updatedRide };
  return next;
};

const initialState = {
  currentRide: null,
  activeRides: [],
  effectiveLocation: null,
  incomingRide: null,
  rideToRate: null,
};

const rideSlice = createSlice({
  name: 'ride',
  initialState,
  reducers: {
    setIncomingRide: (state, action) => {
      state.incomingRide = action.payload;
    },
    clearIncomingRide: (state) => {
      state.incomingRide = null;
    },
    setCurrentRide: (state, action) => {
      if (action.payload === null) {
        state.currentRide = null;
        state.activeRides = [];
      } else {
        const type = action.payload.type || (state.currentRide ? state.currentRide.type : 'RIDE');
        const nextRide = { type, ...state.currentRide, ...action.payload };
        state.currentRide = nextRide;
        if (getRideKey(nextRide)) {
          state.activeRides = syncCurrentInList(state.activeRides, nextRide);
        }
      }
    },
    setActiveRides: (state, action) => {
      const list = Array.isArray(action.payload) ? action.payload.filter(Boolean) : [];
      state.activeRides = list;
      if (list.length === 0) {
        state.currentRide = null;
        return;
      }
      const selectedId = getRideKey(state.currentRide);
      const existing = selectedId ? list.find((r) => getRideKey(r) === selectedId) : null;
      state.currentRide = existing || list[0];
    },
    upsertActiveRide: (state, action) => {
      const incoming = action.payload;
      if (!incoming) return;
      const incomingId = getRideKey(incoming);
      const type = incoming.type || 'RIDE';
      const idx = incomingId ? state.activeRides.findIndex((r) => getRideKey(r) === incomingId) : -1;
      const merged = idx >= 0 ? { type, ...state.activeRides[idx], ...incoming } : { type, ...incoming };

      if (idx >= 0) {
        state.activeRides[idx] = merged;
      } else {
        state.activeRides.push(merged);
      }

      if (!state.currentRide || getRideKey(state.currentRide) === incomingId || idx === -1) {
        state.currentRide = merged;
      }
    },
    selectActiveRide: (state, action) => {
      const targetId = String(action.payload || '');
      const found = state.activeRides.find((r) => getRideKey(r) === targetId);
      if (found) {
        state.currentRide = found;
      }
    },
    removeActiveRide: (state, action) => {
      const targetId = String(action.payload || '');
      if (!targetId) {
        state.activeRides = [];
        state.currentRide = null;
        state.effectiveLocation = null;
        return;
      }
      state.activeRides = state.activeRides.filter((r) => getRideKey(r) !== targetId);
      if (state.activeRides.length === 0) {
        state.currentRide = null;
        state.effectiveLocation = null;
      } else if (getRideKey(state.currentRide) === targetId || !state.currentRide) {
        state.currentRide = state.activeRides[0];
      }
    },
    updateRideStatus: (state, action) => {
      const {
        rideId,
        status,
        driverName,
        driverProfilePicture,
        startedAt,
        finalPrice,
        arrivedAt,
        searchRadius,
        pickupCode,
        completionCode,
      } = action.payload || {};

      const applyPatch = (target) => {
        if (!target) return target;
        if (status) target.status = status;
        if (driverName) target.driverName = driverName;
        if (driverProfilePicture) target.driverProfilePicture = driverProfilePicture;
        if (startedAt) target.startedAt = startedAt;
        if (finalPrice) target.finalPrice = finalPrice;
        if (arrivedAt !== undefined) target.arrivedAt = arrivedAt;
        if (searchRadius) target.searchRadius = searchRadius;
        if (pickupCode !== undefined) target.pickupCode = pickupCode;
        if (completionCode !== undefined) target.completionCode = completionCode;
        if (status === 'in_progress') {
          delete target.pickupCode;
        }
        return target;
      };

      const targetKey = rideId ? String(rideId) : getRideKey(state.currentRide);

      if (state.currentRide && (!targetKey || getRideKey(state.currentRide) === targetKey)) {
        applyPatch(state.currentRide);
      }

      if (targetKey) {
        state.activeRides = state.activeRides.map((r) =>
          getRideKey(r) === targetKey ? applyPatch({ ...r }) : r
        );
      }
    },
    updateDriverLocation: (state, action) => {
      if (state.currentRide) {
        state.currentRide.driverLocation = action.payload;
      }
    },
    setEffectiveLocation: (state, action) => {
      state.effectiveLocation = action.payload;
    },
    clearCurrentRide: (state) => {
      state.currentRide = null;
      state.activeRides = [];
      state.effectiveLocation = null;
      state.incomingRide = null;
    },
    setRideToRate: (state, action) => {
      state.rideToRate = action.payload;
    },
    clearRideToRate: (state) => {
      state.rideToRate = null;
    },
  },
});

export const {
  setIncomingRide,
  clearIncomingRide,
  setCurrentRide,
  setActiveRides,
  upsertActiveRide,
  selectActiveRide,
  removeActiveRide,
  updateRideStatus,
  updateDriverLocation,
  setEffectiveLocation,
  clearCurrentRide,
  setRideToRate,
  clearRideToRate,
} = rideSlice.actions;

export const selectIncomingRide = (state) => state.ride.incomingRide;
export const selectCurrentRide = (state) => state.ride.currentRide;
export const selectActiveRides = (state) => state.ride.activeRides || [];
export const selectEffectiveLocation = (state) => state.ride.effectiveLocation;
export const selectRideToRate = (state) => state.ride.rideToRate;

export default rideSlice.reducer;
