import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';
import { PiDotsSixVerticalBold } from 'react-icons/pi';
import IconSelector from '../IconSelector';
import CustomSwitch from '../Custom/CustomSwitch';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { toast } from 'react-toastify';
import { updateCategory } from '../../apis/category';
import clsx from 'clsx';
import { ICategory } from '../../types';
import { useRef } from 'react';

type CategoryRowProps = {
  category: ICategory;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setEditCategory: React.Dispatch<React.SetStateAction<ICategory>>;
};

const CategoryRow = ({
  category: { id, name, icon, enable, type, editable },
  setOpen,
  setEditCategory,
}: CategoryRowProps) => {
  const enableRef = useRef<HTMLSpanElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    opacity: isDragging ? 0.8 : 1,
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const queryClient = useQueryClient();

  // Update category mutation
  const updateCategoryMutation = useMutation<
    ICategory,
    AxiosError<{ error: string; message: string; statusCode: number }>,
    ICategory
  >( {
    mutationFn: updateCategory,
    onMutate: async (newCategory: ICategory) => {
      // Optimistically update the cache
      queryClient.setQueryData<ICategory[]>(['categories'], (oldData) => {
        if (oldData) {
          oldData.forEach((old) => {
            if (old.id === newCategory.id) {
              old.icon = newCategory.icon;
              old.name = newCategory.name;
              old.enable = newCategory.enable;
            }
          });
        }
        console.log(oldData);
        return oldData;
      });

      return {
        previousPatients: queryClient.getQueryData<ICategory[]>(['categories']),
      };
    },
    onError: (error:any, variables:any, context:any) => {
      // Revert the cache to the previous state on error
      const typedContext = context as {
        previousCategories: ICategory[] | undefined;
      };

      if (typedContext.previousCategories) {
        queryClient.setQueryData<ICategory[]>(
          ['categories'],
          typedContext.previousCategories,
        );
      }
      toast(error.response?.data.message, { type: 'error' });
    },
    onSettled: () => {
      // Refetch the data to ensure it's up to date
     queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    retry: 3,
  });

  return (
    <div
      className={clsx(
        'flex justify-between items-center gap-2 text-3xl sm:text-4xl text-white rounded-md p-2',
        type === 'variable' ? 'bg-primary-500' : 'bg-black',
      )}
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={(event) => {
        if (
          type !== 'fixed' &&
          enableRef.current &&
          !enableRef.current.contains(event.target as Node)
        ) {
          setOpen(true);
          setEditCategory({ id, name, icon, enable, type, editable });
        }
      }}
    >
      <div className="flex gap-2 items-center min-w-0">
        <PiDotsSixVerticalBold className="text-base" />
        <IconSelector name={icon} />
        <p className="text-sm truncate">{name}</p>
        <span className="rounded bg-white bg-opacity-20 px-1 text-xs">
          {type}
        </span>
      </div>

      <span ref={enableRef}>
        {type === 'fixed' ? (
          <span className="rounded bg-white bg-opacity-20 px-2 py-1 text-xs">
            Locked
          </span>
        ) : (
          <CustomSwitch
            on={enable}
            toggle={async () => {
              try {
                await updateCategoryMutation.mutateAsync({
                  id,
                  icon,
                  name,
                  enable: !enable,
                  type,
                  editable,
                });
              } catch (error) {}
            }}
            size={20}
            enableColor="peer-checked:bg-primary-300"
          />
        )}
      </span>
    </div>
  );
};

export default CategoryRow;
