import { useState } from 'react';
import PieChart from '../components/chart/PieChart';
import clsx from 'clsx';
import CustomSelector from '../components/Custom/CustomSelector';
import { useRecord } from '../provider/RecordDataProvider';
import { useAppDispatch } from '../hooks';
import { updateFavPatient } from '../store/patientSlice';
import Trend from '../components/chart/Trend';

type Props = {};

const Chart = (props: Props) => {
  const [chartType, setChartType] = useState<'Pie Chart' | 'Trend'>(
    'Pie Chart',
  );

  const { patients, favPatient } = useRecord();

  const dispatch = useAppDispatch();
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
        <div className="flex py-2">
          <div
            className={clsx(
              'px-3 py-2 hover:bg-primary-100 cursor-pointer rounded-t-md active:bg-primary-50 dark:bg-opacity-40 dark:active:bg-opacity-70',
              { 'bg-primary-200 dark:bg-primary-700': chartType === 'Pie Chart' },
            )}
            onClick={() => {
              setChartType('Pie Chart');
            }}
          >
            Pie Chart
          </div>
          <div
            className={clsx(
              'px-3 py-2 hover:bg-primary-100 cursor-pointer rounded-t-md active:bg-primary-50 dark:bg-opacity-40 dark:active:bg-opacity-70',
              { 'bg-primary-200 dark:bg-primary-700': chartType === 'Trend' },
            )}
            onClick={() => {
              setChartType('Trend');
            }}
          >
            Trend
          </div>
        </div>
        <div className="text-sm w-full sm:w-auto">
          <CustomSelector
            title={'Patient:'}
            titlePosition="left"
            options={patients?.map((w) => w.name) ?? []}
            value={favPatient?.name}
            callbackAction={(value) => {
              const newFavPatient = patients?.find((w) => w.name === value);
              if (newFavPatient) {
                dispatch(updateFavPatient(newFavPatient.id));
              }
            }}
          />
        </div>
      </div>

      {chartType === 'Pie Chart' ? <PieChart /> : <Trend />}
    </div>
  );
};

export default Chart;
