/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef, useState } from 'react';
import CustomModal from '../Custom/CustomModal';
import {
  ICategory,
  ICreateRecord,
  IRecord,
  IUserInfo,
  IPatient,
  IPatientRecordWithCategory,
} from '../../types';
import Calculator from '../calculator/Calculator';
import { evaluate } from 'mathjs';
import CustomTextField from '../Custom/CustomTextField';
import {
  createRecord,
  deleteRecord,
  getNotes,
  updateRecord,
} from '../../apis/record';
import { useQueryClient, useMutation, useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { toast } from 'react-toastify';
import { fetchCategories } from '../../apis/category';
import { profile } from '../../apis';
import { useAppDispatch } from '../../hooks';
import { ECategoryType } from '../../common/category-type';
import clsx from 'clsx';
import CategorySelector from './CategorySelector';
import IconSelector from '../IconSelector';
import { DateTime } from 'luxon';
import DatePicker from 'react-datepicker';
import CustomSelector from '../Custom/CustomSelector';
import { updateFavPatient } from '../../store/patientSlice';
import { useRecord } from '../../provider/RecordDataProvider';
import { useAuth } from '../../provider/AuthProvider';

type RecordModalProps = {
  patient: IPatient | undefined;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editRecord: IRecord;
  setEditRecord: React.Dispatch<React.SetStateAction<IRecord>>;
  recordCategory?: ICategory;
};

const RecordModal = ({
  patient,
  setOpen,
  editRecord,
  setEditRecord,
  recordCategory,
}: RecordModalProps) => {
  const { userId } = useAuth();

  const [value, setValue] = useState<string>(
    editRecord.price === 0 ? '' : editRecord.price.toString(),
  );

  const [sortedCategories, setSortedCategories] = useState<ICategory[]>([]);

  const [categoryType, setCategoryType] = useState<ECategoryType>(
    ECategoryType.FIXED,
  );

  const [selectedCategory, setSelectedCategory] = useState<ICategory | null>(
    recordCategory ?? null,
  );

  const [openDelete, setOpenDelete] = useState<boolean>(false);

  const queryClient = useQueryClient();

  const { data: categories } = useQuery<ICategory[]>({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const { data: user } = useQuery<IUserInfo>({
  queryKey: ['user', userId],
  queryFn: () => profile(userId!),
  enabled: !!userId,
});

  const { data: notes } = useQuery<string[]>({
    queryKey: ['notes', selectedCategory?.id],
    queryFn: () => getNotes(selectedCategory?.id!),
    enabled: !!selectedCategory?.id,
  });

  const { patients } = useRecord();

  const datePickerRef = useRef<any>(null);
  const textInputRef = useRef<HTMLDivElement>(null);

  const updateCalc = (key: string) => {
    if (key === '=') {
      return setValue((prev) => {
        try {
          return evaluate(prev).toString();
        } catch (error) {
          return prev;
        }
      });
    }
    if (key === 'AC') {
      return setValue('');
    }

    if (key === 'DE') {
      try {
        return setValue((prev) => prev.slice(0, -1));
      } catch (error) {
        return setValue('Error');
      }
    }

    setValue((prev) => prev.concat(key));
  };

  // Create record mutation
  const createRecordMutation = useMutation<
    IRecord,
    AxiosError<{ error: string; message: string; statusCode: number }>,
    ICreateRecord
  >({
    mutationFn: createRecord,
    onMutate: async ({ id, price, notes, date }) => {
      // Optimistically update the cache

      queryClient.setQueryData<IPatientRecordWithCategory[]>(
        ['patients'],
        (oldData) => {
          if (oldData) {
            const patientIndex = oldData.findIndex(
              (old) => old.id === patient?.id,
            );

            if (patientIndex >= 0 && selectedCategory) {
              const record = {
                id,
                price,
                notes,
                date,
                category: selectedCategory,
                isEmergency: false,
                surchargePercent: 0,
                surchargeAmount: 0,
              };
              oldData[patientIndex].records.unshift(record);
            }
          }

          return oldData;
        },
      );

      return {
        previousPatients: queryClient.getQueryData<IPatientRecordWithCategory[]>([
          'patients',
        ]),
      };
    },
    onError: (error, variables, context) => {
      // Revert the cache to the previous state on error
      const typedContext = context as {
        previousPatients: IPatientRecordWithCategory[] | undefined;
      };

      if (typedContext.previousPatients) {
        queryClient.setQueryData<IPatientRecordWithCategory[]>(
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
      toast(`${variables.category.name} is added`, { type: 'success' });
      setEditRecord({
        id: 0,
        price: 0,
        notes: '',
        date: DateTime.now().toISO() ?? DateTime.now().toFormat('yyyy-LL-dd'),
        isEmergency: false,
        surchargePercent: 0,
        surchargeAmount: 0,
      });
      updateCalc('AC');
    },
    retry: 3,
  });

  // Update record mutation
  const updateRecordMutation = useMutation<
    IRecord,
    AxiosError<{ error: string; message: string; statusCode: number }>,
    IRecord
  >({
    mutationFn: updateRecord,
    onMutate: async ({ id, price, notes, date }) => {
      // Optimistically update the cache

      queryClient.setQueryData<IPatientRecordWithCategory[]>(
        ['patients'],
        (oldData) => {
          if (oldData) {
            const patientIndex = oldData.findIndex((o) => o.id === patient?.id);
            if (patientIndex >= 0) {
              const recordIndex = oldData[patientIndex].records.findIndex(
                (o) => o.id === id,
              );
              if (recordIndex >= 0) {
                oldData[patientIndex].records[recordIndex] = {
                  ...oldData[patientIndex].records[recordIndex],
                  price,
                  notes,
                  date,
                };
              }
            }
          }
          return oldData;
        },
      );

      return {
        previousPatients: queryClient.getQueryData<IPatientRecordWithCategory[]>([
          'patients',
        ]),
      };
    },
    onError: (error, variables, context) => {
      // Revert the cache to the previous state on error
      const typedContext = context as {
        previousPatients: IPatientRecordWithCategory[] | undefined;
      };

      if (typedContext.previousPatients) {
        queryClient.setQueryData<IPatientRecordWithCategory[]>(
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
      toast(`Record is updated`, { type: 'success' });
    },
    retry: 3,
  });

  const removeRecordMutation = useMutation<any, AxiosError, number>({
    mutationFn: deleteRecord,
    onError(error, variables, context) {},
    onMutate: async (variables) => {
      queryClient.setQueryData<IPatientRecordWithCategory[]>(
        ['patients'],
        (oldData) => {
          if (oldData) {
            const patientIndex = oldData.findIndex((o) => o.id === patient?.id);
            if (patientIndex >= 0) {
              oldData[patientIndex].records = oldData[
                patientIndex
              ].records.filter((r) => r.id !== variables);
            }
            console.log(oldData);
          }
          return oldData;
        },
      );
    },
    onSuccess(data:any, variables:any, context:any) {
      toast(`Record ID: ${editRecord.id} is delete`, { type: 'info' });
      setOpenDelete(false);
      setOpen(false);
    },
    onSettled: () => {
      // Refetch the data to ensure it's up to date
      queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
  });

  const handleSubmit = async (
    event: React.MouseEvent<HTMLButtonElement, MouseEvent>,
    type: 'Once' | 'Continue',
  ) => {
    event.preventDefault();

    try {
      if (!editRecord.price) {
        return toast('Please input the billing amount', { type: 'warning' });
      }

      if (!patient) {
        return toast('There is no patient is selected', { type: 'warning' });
      }

      if (!selectedCategory) {
        return toast('Please select the category', { type: 'warning' });
      }
      if (editRecord.id === 0) {
        await createRecordMutation.mutateAsync({
          ...editRecord,
          patient: patient,
          category: selectedCategory,
        });
      } else {
        await updateRecordMutation.mutateAsync({
          ...editRecord,
        });
      }

      if (type === 'Once') {
        setOpen(false);
      }
    } catch (error) {}
  };

  const dispatch = useAppDispatch();

  useEffect(() => {
    const keyListener = (event: KeyboardEvent) => {
      if (
        textInputRef.current?.contains(document.activeElement) ||
        datePickerRef.current?.input?.contains(document.activeElement)
      ) {
        return;
      }
      const reg = /\d|\/|\*|-|\+|\./g;

      if (event.key === 'Backspace') {
        return updateCalc('DE');
      }

      if (event.key === 'Enter') {
        return updateCalc('=');
      }

      if (reg.test(event.key)) {
        return updateCalc(event.key);
      }
    };

    window.addEventListener('keydown', keyListener);
    if (!isNaN(Number(value))) {
      setEditRecord((prev) => {
        return { ...prev, price: Number(value) };
      });
    }

    return () => {
      window.removeEventListener('keydown', keyListener);
    };
  }, [value]);

  useEffect(() => {
    if (categories && user) {
      setSortedCategories((prev) => {
        let sorted: ICategory[] = [];
        user.categoryOrder.forEach((id) => {
          const n = categories.filter((category) => category.id === Number(id));

          if (n.length > 0) {
            sorted.push(...n);
          }
        });

        return sorted;
      });
    }
  }, [categories, user]);

  return (
    <div>
      <CustomModal setOpen={setOpen} size="Medium">
        <form className="w-full">
          <p className="text-xl sm:text-2xl pb-2">
            {editRecord.id === 0 ? 'New' : 'Update'}{' '}
            {categoryType.charAt(0).toUpperCase() + categoryType.slice(1)}
          </p>
          <CategorySelector
            options={Object.values(ECategoryType)}
            value={categoryType}
            toggle={(type) => {
              setCategoryType(type as ECategoryType);
            }}
          />
          {/* Category */}
          <div
            className={clsx(
              'rounded-md my-2 w-full overflow-auto border border-primary-100',
              categoryType === ECategoryType.FIXED
                ? 'bg-white dark:bg-zinc-900'
                : 'bg-primary-50 dark:bg-primary-900',
            )}
          >
            <div
              className={clsx(
                'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 p-2 min-w-0',
              )}
            >
              {sortedCategories
                .filter((sorted) => sorted.type === categoryType)
                .map((category) => (
                  <div
                    className={clsx(
                      'rounded-md p-2 shadow cursor-pointer flex gap-2 items-center min-w-0',
                      {
                        'bg-black text-white shadow-secondary-300 hover:bg-primary-700 active:bg-primary-800':
                          categoryType === ECategoryType.FIXED &&
                          selectedCategory?.id === category.id,
                      },

                      {
                        'bg-white text-black border border-primary-100 hover:bg-primary-50 active:bg-primary-100':
                          categoryType === ECategoryType.FIXED &&
                          selectedCategory?.id !== category.id,
                      },

                      {
                        'bg-primary-500 text-white dark:bg-primary-700 shadow-info-300 hover:bg-primary-600 active:bg-primary-700':
                          categoryType === ECategoryType.VARIABLE &&
                          selectedCategory?.id === category.id,
                      },
                      {
                        'bg-primary-50 text-primary-700 dark:bg-primary-900 dark:text-white shadow-info-300 hover:bg-primary-100 active:bg-primary-200':
                          categoryType === ECategoryType.VARIABLE &&
                          selectedCategory?.id !== category.id,
                      },
                    )}
                    key={category.id}
                    onClick={() => {
                      setSelectedCategory(category);
                    }}
                  >
                    <IconSelector name={category.icon} />
                    <span className="truncate">{category.name}</span>
                  </div>
                ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between py-1 gap-3">
            {/* Patient and date */}
            <div className="flex-1">
              <CustomSelector
                title={'Patient:'}
                options={patients?.map((w) => w.name) ?? []}
                value={patient?.name}
                callbackAction={(value) => {
                  const newFavPatient = patients?.find((w) => w.name === value);

                  if (newFavPatient) {
                    dispatch(updateFavPatient(newFavPatient.id));
                  }
                }}
              />
            </div>
            <div className="flex flex-col">
              <div className="flex gap-4 flex-wrap justify-between">
                Date:{' '}
                <div
                  className=" p-1 text-xs text-info-400 rounded-md bg-transparent cursor-pointer hover:bg-info-100 dark:bg-opacity-25"
                  onClick={() => {
                    setEditRecord((prev) => ({
                      ...prev,
                      date: DateTime.now().toFormat('yyyy-LL-dd'),
                    }));
                  }}
                >
                  Today?
                </div>
              </div>
              <DatePicker
                ref={datePickerRef}
                onChange={(e) => {
                  if (e) {
                    setEditRecord((prev) => {
                      return {
                        ...prev,
                        date:
                          DateTime.fromJSDate(e).toISO() ??
                          DateTime.fromJSDate(e).toFormat('yyyy-LL-dd'),
                      };
                    });
                  }
                }}
                selected={new Date(editRecord.date)}
                className="w-full outline-none border border-primary-600 rounded-md p-2 bg-transparent"
              />
            </div>
          </div>
          <div className="relative bg-info-100 dark:bg-zinc-700 text-lg rounded-md p-1 text-right truncate overflow-auto mb-2">
            <span className="absolute left-1 text-info-600 dark:text-info-300 opacity-30 font-semibold">
              {patient && patient.currency}
            </span>

            <span>{value.length > 0 ? value : 0}</span>
          </div>

          <label className="flex items-center gap-2 py-2 text-sm">
            <input
              type="checkbox"
              checked={editRecord.isEmergency}
              onChange={(event) => {
                setEditRecord((prev) => ({
                  ...prev,
                  isEmergency: event.target.checked,
                  surchargePercent: event.target.checked
                    ? prev.surchargePercent || 15
                    : 0,
                }));
              }}
            />
            Emergency visit
          </label>

          <div className="bg-primary-50 dark:bg-zinc-900 rounded-md p-2">
            {/* Calculator */}
            <Calculator
              callback={(key) => {
                updateCalc(key);
              }}
            />
          </div>
          <div className="py-2" ref={textInputRef}>
            <CustomTextField
              type={'text'}
              name="Notes"
              value={editRecord.notes}
              callbackAction={(event: React.ChangeEvent<HTMLInputElement>) => {
                setEditRecord((prev) => {
                  return {
                    ...prev,
                    notes: event.target.value,
                  };
                });
              }}
            />
            <div className="text-sm pt-2 flex flex-wrap gap-2">
              {notes?.map((remark: string) => (
                <span
                  className="bg-info-100 rounded-lg p-1 cursor-pointer hover:bg-info-200"
                  onClick={() => {
                    setEditRecord((prev) => {
                      return {
                        ...prev,
                        notes: remark,
                      };
                    });
                  }}
                >
                  {remark}
                </span>
              ))}
            </div>
          </div>

          {/* Submit button and choose continue or close */}
          <div className="flex flex-col sm:flex-row sm:justify-end py-2 items-stretch sm:items-center gap-2">
            <button
              className="bg-black w-full sm:w-fit px-4 py-2 rounded-md text-white hover:bg-primary-700 cursor-pointer active:bg-primary-800 select-none"
              type="button"
              onClick={(e) => {
                if (editRecord.id === 0) {
                  handleSubmit(e, 'Continue');
                } else {
                  setOpenDelete(true);
                }
              }}
            >
              {editRecord.id === 0 ? 'Create and Continue' : 'Delete'}
            </button>

            <button
              className="bg-primary-500 w-full sm:w-fit px-4 py-2 rounded-md text-white hover:bg-primary-600 cursor-pointer active:bg-primary-700 select-none"
              type="button"
              onClick={(e) => {
                handleSubmit(e, 'Once');
              }}
            >
              {editRecord.id === 0 ? 'Create' : 'Update'}
            </button>
          </div>
        </form>
      </CustomModal>

      {openDelete && (
        <CustomModal setOpen={setOpenDelete} size="Medium">
          <div>
            <span className="text-lg">Confirm to delete the record?</span>

            <div className="flex justify-end pt-2">
              <button
                className="bg-info-400 w-fit p-1 rounded-md text-white hover:bg-info-300 cursor-pointer active:bg-info-500 select-none"
                onClick={async () => {
                  try {
                    await removeRecordMutation.mutateAsync(editRecord.id);
                  } catch (error) {}
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </CustomModal>
      )}
    </div>
  );
};

export default RecordModal;
