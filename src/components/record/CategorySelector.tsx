import clsx from 'clsx';

type CategorySelectorProps = {
  options: string[];
  value: string;
  toggle: (type: string) => void;
  color?: {
    selected: string;
    background: string;
  };
};

const CategorySelector = ({
  options,
  toggle,
  value,
  color,
}: CategorySelectorProps) => {
  return (
    <div
      className="grid text-center w-full bg-primary-50 dark:bg-primary-900 rounded-md p-2 relative shadow border border-primary-100"
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        background: color?.background,
      }}
    >
      <div
        className={clsx(
          'absolute bg-primary-500 h-[calc(100%-1rem)] top-2 rounded-md shadow transition-all',
        )}
        style={{
          backgroundColor: color?.selected,
          width: `${(1 / options.length) * 100 ?? 100}%`,
          transform: `translateX(${
            options.findIndex((option) => option === value) * 100 ?? 0
          }%)`,
        }}
      ></div>
      {options.map((option) => (
        <div
          key={option}
          className={clsx(
            'z-10 cursor-pointer rounded-md px-2 py-1 text-sm sm:text-base capitalize',
            option === value ? 'text-white' : 'text-black dark:text-white',
          )}
          onClick={() => {
            toggle(option);
          }}
        >
          {option}
        </div>
      ))}
    </div>
  );
};

export default CategorySelector;
