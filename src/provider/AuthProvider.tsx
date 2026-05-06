import React, { useContext, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { jwtDecode } from 'jwt-decode';
import { logout } from '../store/userSlice';

interface ProviderValue {
  authorized: boolean;
  isSignedIn: boolean;
  userId?: number;
}

const AuthContext = React.createContext<any>({});

export const useAuth = () => {
  return useContext<ProviderValue>(AuthContext);
};

export const AuthProvider = ({ children }: any) => {
const [authorized, setAuthorized] = useState<boolean>(false);
  const [userId, setUserId] = useState<number>();

  const { access_token, isSignedIn } = useAppSelector((state) => state.user);
  const dispatch = useAppDispatch();

  useEffect(() => {
    const token =
    access_token || sessionStorage.getItem('access_token');

  if (!token) {
    setAuthorized(false);
    return;
  }

  try {
    const decoded = jwtDecode<{
      sub: number;
      exp: number;
    }>(token);

    const now = Date.now() / 1000;

    if (now > decoded.exp) {
      dispatch(logout());
      setAuthorized(false);
    } else {
      setAuthorized(true);
      setUserId(decoded.sub);
    }
  } catch {
    dispatch(logout());
    setAuthorized(false);
  }
}, [access_token, dispatch]);

  return (
    <AuthContext.Provider value={{ authorized, isSignedIn, userId }}>
      {children}
    </AuthContext.Provider>
  );
};
