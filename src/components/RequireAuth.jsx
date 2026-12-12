import { Navigate, useLocation } from "react-router";
import { useSelector } from "react-redux";
import { ADMIN_ROLES, RESIDENT_ROLES } from "../app/authSlice";

export const homeFor = (role) => (ADMIN_ROLES.includes(role) ? "/admin" : "/");

export default function RequireAuth({ roles, loginPath, children }) {
  const { user, ready } = useSelector((s) => s.auth);
  const { pathname } = useLocation();
  if (!ready)
    return (
      <div className="splash" aria-busy="true">
        <img src="/logo.png" alt="ELHELB GATE" />
      </div>
    );
  if (!user)
    return <Navigate to={loginPath} replace state={{ from: pathname }} />;
  if (!roles.includes(user.role))
    return <Navigate to={homeFor(user.role)} replace />;

  if (
    RESIDENT_ROLES.includes(user.role) &&
    user.hasPassword === false &&
    pathname !== "/set-password"
  )
    return <Navigate to="/set-password" replace state={{ from: pathname }} />;
  return children;
}
