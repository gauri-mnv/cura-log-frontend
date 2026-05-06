import { Navigate, Outlet } from 'react-router-dom';

import Layout from './Layout';

import { Axios } from '../apis';
import { useAppSelector } from '../hooks';

type Props = {};

const AuthLayout = (props: Props) => {
   const { isSignedIn } = useAppSelector((state) => state.user);

  if (!isSignedIn) {
  return <Navigate to="/login" />;
  }

  const token = sessionStorage.getItem('access_token');

if (token) {
  Axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}


  return (
    <Layout mode="dashboard">
      <Outlet />
    </Layout>
  );
};

export default AuthLayout;
