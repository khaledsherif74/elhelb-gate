import { useEffect } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { io } from "socket.io-client";
import { api, refreshSession } from "./api";
import { setSession } from "./authSlice";

export function useLive() {
  const loggedIn = useSelector((s) => Boolean(s.auth.user));
  const dispatch = useDispatch();
  const store = useStore();

  useEffect(() => {
    if (!loggedIn) return;
    const refetch = (...tags) => dispatch(api.util.invalidateTags(tags));
    const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
      auth: (cb) => cb({ token: store.getState().auth.accessToken }),
      transports: ["websocket", "polling"],
      tryAllTransports: true,
    });
    socket.on("gate:state", () => refetch("Gate", "Devices"));
    socket.on("access:new", () => refetch("Events"));
    socket.on("notify:new", () => refetch("Notifications"));
    socket.on("connect", () =>
      refetch("Gate", "Devices", "Events", "Notifications"),
    );
    let retry;
    socket.on("connect_error", async () => {
      const session = await refreshSession();
      if (session) dispatch(setSession(session));
      retry = setTimeout(() => socket.connect(), 5000);
    });
    return () => {
      clearTimeout(retry);
      socket.close();
    };
  }, [loggedIn, dispatch, store]);
}
