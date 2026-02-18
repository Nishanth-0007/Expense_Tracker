import { useContext, type JSX } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

interface Props {
  children: JSX.Element;
}

const ProtectedRoute = ({ children }: Props) => {
  const authContext = useContext(AuthContext);

  if (!authContext?.user) {
    return <Navigate to="/" />;
  }

  return children;
};

export default ProtectedRoute;
