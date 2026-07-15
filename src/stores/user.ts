import { create } from 'zustand';
import Taro from '@tarojs/taro';

interface User {
  id: number;
  nickname: string;
  avatarUrl: string;
}

interface UserState {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  setAuth: (user: User, token: string) => void;
  updateProfile: (nickname: string, avatarUrl: string) => void;
  logout: () => void;
  loadFromStorage: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  token: null,
  isLoggedIn: false,

  setAuth: (user, token) => {
    try {
      Taro.setStorageSync('auth_token', token);
      Taro.setStorageSync('wukong_user', JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
    set({ user, token, isLoggedIn: true });
  },

  updateProfile: (nickname, avatarUrl) => {
    set((state) => {
      if (!state.user) return state;
      const updated = { ...state.user, nickname, avatarUrl };
      try {
        Taro.setStorageSync('wukong_user', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return { user: updated };
    });
  },

  logout: () => {
    try {
      Taro.removeStorageSync('auth_token');
      Taro.removeStorageSync('wukong_user');
    } catch {
      // ignore
    }
    set({ user: null, token: null, isLoggedIn: false });
  },

  loadFromStorage: () => {
    try {
      const token = Taro.getStorageSync('auth_token');
      const userStr = Taro.getStorageSync('wukong_user');
      if (token && userStr) {
        const user = JSON.parse(userStr);
        set({ user, token, isLoggedIn: true });
      }
    } catch {
      // ignore
    }
  },
}));
