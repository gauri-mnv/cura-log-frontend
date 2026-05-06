import BackButton from '../components/BackButton';
import { useMutation, useQuery } from '@tanstack/react-query';
import { profile, updateUser } from '../apis';
import { IUserInfo } from '../types';
import { useState } from 'react';
import CustomTextField from '../components/Custom/CustomTextField';
import { AxiosError } from 'axios';
import { toast } from 'react-toastify';
import { queryClient } from '../App';
import { useAuth } from '../provider/AuthProvider';

type Props = {};

const Profile = (props: Props) => {
  const { userId } = useAuth();

  const { data: user } = useQuery<IUserInfo>({
    queryKey: ['user', userId],
    queryFn: () => profile(userId!),
  });
  const [edit, setEdit] = useState<boolean>(false);

  const [editUser, setEditUser] = useState<IUserInfo>(
    user ?? { id: 0, username: '', email: '', categoryOrder: [] },
  );

  // Update user mutation
  const updateUserMutation = useMutation<
    IUserInfo,
    AxiosError<{ error: string; message: string; statusCode: number }>,
    { id: number; user: IUserInfo }
  >({
    mutationFn:updateUser,
    onMutate: async ({ user }) => {
      // Optimistically update the cache
      queryClient.setQueryData<IUserInfo>(['user'], (oldData) => {
        if (oldData) {
          oldData.username = user.username;
          oldData.email = user.email;
        }
        return oldData;
      });
      return {
        previousPatients: queryClient.getQueryData<IUserInfo>(['user']),
      };
    },
    onError: (error, variables, context) => {
      // Revert the cache to the previous state on error
      const typedContext = context as {
        previousUser: IUserInfo | undefined;
      };

      if (typedContext.previousUser) {
        queryClient.setQueryData<IUserInfo>(
          ['user'],
          typedContext.previousUser,
        );
      }
      toast(error.response?.data.message, { type: 'error' });
    },
    onSettled: () => {
      // Refetch the data to ensure it's up to date
      queryClient.invalidateQueries({ queryKey: ['user']});
    },
    onSuccess(data, variables, context) {
      toast('User is updated', { type: 'success' });
      setEdit(false);
    },
    retry: 3,
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      if (editUser.email && editUser.username) {
        await updateUserMutation.mutateAsync({
          user: editUser,
          id: editUser.id,
        });
      } else {
        toast('Email / Username is missing', { type: 'error' });
      }
    } catch (error) {}
  };

  return (
    <div>
      <BackButton />
      <form onSubmit={handleSubmit} className="p-2 max-w-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          Username:
          {!edit ? (
            <span
              onClick={() => {
                setEdit(true);
              }}
            >
              {user?.username}
            </span>
          ) : (
            <CustomTextField
              type={'text'}
              value={editUser!['username']}
              callbackAction={(event) => {
                setEditUser((prev) => {
                  return {
                    ...prev,
                    username: event.target.value,
                  };
                });
              }}
            />
          )}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          Email:
          {!edit ? (
            <span
              onClick={() => {
                setEdit(true);
              }}
            >
              {user?.email}
            </span>
          ) : (
            <CustomTextField
              type={'email'}
              value={editUser!['email']}
              callbackAction={(event) => {
                setEditUser((prev) => {
                  return {
                    ...prev,
                    email: event.target.value,
                  };
                });
              }}
            />
          )}
        </div>
        {edit && (
          <div className="flex flex-col sm:flex-row sm:justify-end pt-2 gap-2">
            <button
              className="bg-black w-full sm:w-fit px-4 py-2 rounded-md text-white hover:bg-primary-700 cursor-pointer active:bg-primary-800 select-none"
              onClick={async () => {
                setEdit(false);
                setEditUser(
                  user ?? { id: 0, username: '', email: '', categoryOrder: [] },
                );
              }}
              type="button"
            >
              Cancel
            </button>
            <button className="bg-primary-500 w-full sm:w-fit px-4 py-2 rounded-md text-white hover:bg-primary-600 cursor-pointer active:bg-primary-700 select-none">
              Update
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default Profile;
