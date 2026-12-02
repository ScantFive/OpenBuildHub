import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';

export interface Notification {
  id: string;
  kind: 'success' | 'error';
  message: string;
}

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: [] as Notification[],
  reducers: {
    notify: {
      reducer: (state, action: PayloadAction<Notification>) => {
        state.push(action.payload);
        // держим не больше трёх сообщений
        if (state.length > 3) state.shift();
      },
      prepare: (kind: Notification['kind'], message: string) => ({
        payload: { id: nanoid(), kind, message },
      }),
    },
    dismiss: (state, action: PayloadAction<string>) => state.filter((n) => n.id !== action.payload),
  },
});

export const { notify, dismiss } = notificationsSlice.actions;
export const notificationsReducer = notificationsSlice.reducer;
export const selectNotifications = (state: RootState) => state.notifications;
