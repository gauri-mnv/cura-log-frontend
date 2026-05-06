import { AiOutlinePlus } from 'react-icons/ai';
import RecordModal from '../components/record/RecordModal';
import { DateTime } from 'luxon';
import { useEffect, useState } from 'react';
import { useRecord } from '../provider/RecordDataProvider';
import { IRecord, IRecordWithCategory } from '../types';
import { useQuery } from '@tanstack/react-query';
import { fetchRecords } from '../apis/record';
import IconSelector from '../components/IconSelector';
import clsx from 'clsx';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Doughnut } from 'react-chartjs-2';
import { GroupByScale } from '../common/group-scale.enum';
import { useDarkMode } from '../provider/DarkModeProvider';

type Props = {};

ChartJS.register(ArcElement, Tooltip, Legend, ChartDataLabels);
const Home = (props: Props) => {
  const { isDarkMode } = useDarkMode();

  const [open, setOpen] = useState(false);

  const [editRecord, setEditRecord] = useState<IRecord>({
    id: 0,
    price: 0,
    notes: '',
    date: DateTime.now().toISO() ?? DateTime.now().toFormat('yyyy-LL-dd'),
    isEmergency: false,
    surchargePercent: 0,
    surchargeAmount: 0,
  });

  const { favPatient, groupByCategoryRecords, updateGroupingScale } =
    useRecord();

  const { data: records } = useQuery<IRecordWithCategory[]>({
    queryKey: ['records', favPatient?.id],
    queryFn: () => fetchRecords(favPatient!.id),
    enabled: !!favPatient?.id,
  });

  const options: ChartOptions<'doughnut'> = {
    cutout: '30%',
    plugins: {
      legend: {
        labels: {
          font: {
            family: 'Barlow',
          },
          color: isDarkMode ? 'lightgray' : 'black',
        },
      },
      datalabels: {
        display: true,
        font: {
          size: 20,
          family: 'Barlow',
        },
        formatter: function (value, context) {
          return (context.chart.data.labels as [])[context.dataIndex];
        },
        anchor: 'end',
        offset: 0,
        align: 'start',
        color: isDarkMode ? 'lightgray' : 'darkgray',
      },
    },
  };

  const data: ChartData<'doughnut'> = {
    labels: Object.keys(groupByCategoryRecords?.records?.fixed ?? {}),

    datasets: [
      {
        label: 'Billed amount',
        data: Object.values(groupByCategoryRecords?.records?.fixed ?? {}).map(
          (e) =>
            e.reduce((acc, cur) => {
              return acc + Number(cur.price);
            }, 0),
        ),
        backgroundColor: [
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 159, 64, 0.6)',
        ],
        borderColor: [
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
          'rgba(255, 159, 64, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  useEffect(() => {
    updateGroupingScale(GroupByScale.MONTH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupByCategoryRecords, updateGroupingScale]);

  return (
    <div className="select-none">
      <div>Quick Access</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="bg-primary-50 border border-primary-100 rounded-lg p-3 w-full h-fit dark:bg-primary-900">
          Fixed billing distribution for {groupByCategoryRecords.date}
          {Object.keys(groupByCategoryRecords.records?.fixed ?? {}).length ===
            0 &&
          Object.keys(groupByCategoryRecords.records?.variable ?? {}).length ===
            0 ? (
            <div>No record for {groupByCategoryRecords.date}</div>
          ) : (
            <Doughnut options={options} data={data}></Doughnut>
          )}
        </div>
        <div className="bg-white border border-primary-100 rounded-lg p-3 w-full h-fit dark:bg-zinc-900">
          <div className="flex justify-between items-center">
            <p>Latest Record</p>
            <div
              className="cursor-pointer hover:bg-info-200 rounded-full active:bg-info-100 p-1"
              onClick={() => {
                setOpen(true);
              }}
            >
              <AiOutlinePlus className="" />
            </div>
          </div>
          <div className="space-y-1">
            {/* Latest Records */}
            {records?.map((record) => (
              <div
                key={record.id}
                className="flex items-center justify-between gap-3 rounded-md bg-primary-50 p-2 dark:bg-primary-900"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={clsx(
                      'text-white rounded-full p-1',
                      record.category.type === 'fixed'
                        ? 'bg-info-300'
                        : 'bg-black',
                    )}
                  >
                    <IconSelector name={record.category.icon} />
                  </div>
                  {record.category.name}
                </div>
                {favPatient?.currency} {record.price}
              </div>
            ))}
          </div>
        </div>
      </div>

      {open && (
        <RecordModal
          patient={favPatient}
          setOpen={setOpen}
          editRecord={editRecord}
          setEditRecord={setEditRecord}
        />
      )}
    </div>
  );
};

export default Home;
