import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { api, useLogoutMutation } from "../app/api";
import { clearSession } from "../app/authSlice";

export default function useLogout(loginPath) {
  const [logout] = useLogoutMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return async () => {
    await logout().catch(() => {});
    dispatch(clearSession());
    dispatch(api.util.resetApiState());
    navigate(loginPath, { replace: true });
  };
}
