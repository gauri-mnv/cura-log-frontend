import React from 'react';
import CustomModal from '../Custom/CustomModal';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPatient, deletePatient, updatePatient } from '../../apis/patient';
import { ICreatePatient, IPatient } from '../../types';
import { currencyList } from '../../utils';
import CustomSelector from '../Custom/CustomSelector';
import CustomTextField from '../Custom/CustomTextField';
import { AxiosError } from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../../provider/AuthProvider';

type PatientModalProps = {
  type: 'Create' | 'Edit' | 'Delete';
  editPatient: IPatient;
  setEditPatient: React.Dispatch<React.SetStateAction<IPatient>>;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const PatientModal = ({
  type,
  editPatient,
  setOpen,
  setEditPatient,
}: PatientModalProps) => {
  const queryClient = useQueryClient();

  const { userId } = useAuth();

  // Create patient mutation
  const createPatientMutation = useMutation<
    IPatient,
    AxiosError<{ error: string; message: string; statusCode: number }>,
    Partial<ICreatePatient>
  >({
    mutationFn: createPatient,
    onMutate: async ({ id, name, currency }) => {
      // Optimistically update the cache
      queryClient.setQueryData<IPatient[]>(['patients'], (oldData) => {
        if (oldData) {
          return [...oldData, { id, name, currency } as IPatient];
        }
        return oldData;
      });

      return {
        previousPatients: queryClient.getQueryData<IPatient[]>(['patients']),
      };
    },
    onError: (error, variables, context) => {
      // Revert the cache to the previous state on error
      const typedContext = context as {
        previousPatients: IPatient[] | undefined;
      };

      if (typedContext.previousPatients) {
        queryClient.setQueryData<IPatient[]>(
          ['patients'],
          typedContext.previousPatients,
        );
      }
      toast(error.response?.data.message, { type: 'error' });
    },
    onSettled: () => {
      // Refetch the data to ensure it's up to date
      queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
    onSuccess(data, variables, context) {
      toast(
        `Patient is created\nName: ${data.name}\nCurrency:${data.currency}`,
        { type: 'success' },
      );
    },
    retry: 3,
  });

  // Update patient mutation
  const updatePatientMutation = useMutation<
    IPatient,
    AxiosError<{ error: string; message: string; statusCode: number }>,
    IPatient
  >({
    mutationFn: updatePatient,
    onMutate: async ({ id, name, currency }) => {
      // Optimistically update the cache
      queryClient.setQueryData<IPatient[]>(['patients'], (oldData) => {
        if (oldData) {
          oldData.forEach((old) => {
            if (old.id === id) {
              old.currency = currency;
              old.name = name;
            }
          });
        }
        return oldData;
      });

      return {
        previousPatients: queryClient.getQueryData<IPatient[]>(['patients']),
      };
    },
    onError: (error, variables: any, context) => {
      // Revert the cache to the previous state on error
      const typedContext = context as {
        previousPatients: IPatient[] | undefined;
      };

      if (typedContext.previousPatients) {
        queryClient.setQueryData<IPatient[]>(
          ['patients'],
          typedContext.previousPatients,
        );
      }
      toast(error.response?.data.message, { type: 'error' });
    },
    onSettled: () => {
      // Refetch the data to ensure it's up to date
      queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
    onSuccess(data: any, variables: any, context: any) {
      toast(
        `Patient is updated\nName: ${data.name}\nCurrency:${data.currency}`,
        { type: 'success' },
      );
      setOpen(false);
    },
    retry: 3,
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const patient: Partial<IPatient> = {
      ...editPatient,
    };
    try {
      if (type === 'Create') {
        // Call the mutation to create the patient
        await createPatientMutation.mutateAsync({
          ...patient,
          userId,
        });
      } else {
        await updatePatientMutation.mutateAsync({ ...editPatient });
      }

      // The onSuccess callback will automatically update the cache with the actual data
    } catch (error) {
      console.error('Error creating/editing patient:', error);
      // Handle error here and set appropriate error message if needed
    } finally {
      setEditPatient({ id: 0, name: '', currency: '' });
    }
  };

  const removePatientMutation = useMutation({
    mutationFn: deletePatient,
    onError: (
      error: AxiosError<{ error: string; message: string; statusCode: number }>,
      variables: number,
      context: any,
    ) => {},
    onMutate: async (variables) => {
      queryClient.setQueryData<IPatient[]>(['patients'], (oldData) => {
        if (oldData) {
          return oldData.filter((prev) => prev.id !== variables);
        }
        return oldData;
      });

      return {
        previousPatients: queryClient.getQueryData<IPatient[]>(['patients']),
      };
    },
    onSuccess(data, variables, context) {
      toast(
        `Patient is deleted.\nName: ${data.name}\nCurrency:${data.currency}`,
        { type: 'info' },
      );
      setOpen(false);
    },
  });

  if (type === 'Delete')
    return (
      <CustomModal setOpen={setOpen} size="Medium">
        <div>
          <span className="text-lg">Confirm to delete the patient?</span>

          <div className="flex justify-end pt-2">
            <button
              className="bg-info-400 w-fit p-1 rounded-md text-white hover:bg-info-300 cursor-pointer active:bg-info-500 select-none"
              onClick={async () => {
                try {
                  await removePatientMutation.mutateAsync(editPatient.id);
                } catch (error) {}
              }}
            >
              DELETE
            </button>
          </div>
        </div>
      </CustomModal>
    );

  return (
    <CustomModal setOpen={setOpen}>
      <div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <div className="text-2xl">
            {type === 'Create' ? 'Add new patient' : 'Edit patient'}
          </div>

          <CustomTextField
            type={'text'}
            name={'Name'}
            value={editPatient.name}
            callbackAction={(event) => {
              setEditPatient((prev) => {
                return {
                  ...prev,
                  name: event.target.value,
                };
              });
            }}
          />

          <CustomSelector
            title={'Currency'}
            options={currencyList}
            value={editPatient.currency}
            callbackAction={(option) => {
              setEditPatient((prev) => {
                return { ...prev, currency: option };
              });
            }}
            filter
            placeholder="ISO Code of currency"
          />

          <div className="flex justify-end">
            <button
              className="bg-info-400 w-fit p-1 rounded-md text-white hover:bg-info-300 cursor-pointer active:bg-info-500 select-none"
              type="submit"
            >
              {type === 'Create' ? 'CREATE' : 'UPDATE'}
            </button>
          </div>
        </form>
      </div>
    </CustomModal>
  );
};

export default PatientModal;
