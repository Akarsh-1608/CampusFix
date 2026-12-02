import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { io } from 'socket.io-client';
import { SocketContext } from './contexts';
import { getAccessToken } from '../services/api';
import { listNotificationsRequest } from '../services/notificationService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export function SocketProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const socketRef = useRef(null);
  const listenersRef = useRef(new Map());
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await listNotificationsRequest({ page: 1, limit: 1 });
      setUnreadCount(res.meta?.unreadCount ?? 0);
    } catch {
      // Ignore transient errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      setUnreadCount(0);
      return undefined;
    }

    const token = getAccessToken();
    if (!token) {
      return undefined;
    }

    const socket = io('/', {
      auth: (cb) => cb({ token: getAccessToken() }),
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    const dispatchLocal = (eventName, payload) => {
      const set = listenersRef.current.get(eventName);
      if (set) {
        set.forEach((cb) => cb(payload));
      }
    };

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('notification:new', (notification) => {
      setUnreadCount((prev) => prev + 1);
      toast.info(notification.message, notification.title);
      dispatchLocal('notification:new', notification);
    });

    socket.on('complaint:updated', (payload) => {
      dispatchLocal('complaint:updated', payload);
    });

    socket.on('dashboard:refresh', (payload) => {
      dispatchLocal('dashboard:refresh', payload);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [isAuthenticated, user, toast]);

  const subscribe = useCallback((eventName, callback) => {
    if (!listenersRef.current.has(eventName)) {
      listenersRef.current.set(eventName, new Set());
    }
    const set = listenersRef.current.get(eventName);
    set.add(callback);
    return () => {
      set.delete(callback);
    };
  }, []);

  const value = useMemo(
    () => ({
      unreadCount,
      setUnreadCount,
      refreshUnreadCount,
      isConnected,
      subscribe,
    }),
    [unreadCount, refreshUnreadCount, isConnected, subscribe]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
