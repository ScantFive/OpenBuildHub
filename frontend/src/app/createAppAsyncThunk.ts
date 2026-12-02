import { createAsyncThunk } from '@reduxjs/toolkit';
import type { SerializedApiError } from '../api';
import type { AppDispatch, RootState } from './store';

/** createAsyncThunk с типами нашего store и ошибкой API в rejectValue. */
export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  state: RootState;
  dispatch: AppDispatch;
  rejectValue: SerializedApiError;
}>();

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';
