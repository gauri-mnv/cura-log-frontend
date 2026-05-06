import { useRecord } from '../../provider/RecordDataProvider';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData,
  LineElement,
  PointElement,
} from 'chart.js';

import { useState } from 'react';
import CategorySelector from '../record/CategorySelector';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { DateTime } from 'luxon';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import Annotation from 'chartjs-plugin-annotation';
import { useQuery } from '@tanstack/react-query';
import { fetchCategories } from '../../apis/category';
import { ICategory } from '../../types';
import CustomSelector from '../Custom/CustomSelector';
import CoreChart from './CoreChart';
import { useDarkMode } from '../../provider/DarkModeProvider';
import { displayDate } from '../../common/format-date';
import { GroupByScale } from '../../common/group-scale.enum';

type Props = {};

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartDataLabels,
  Annotation,
);
const Trend = (props: Props) => {
  const { isDarkMode } = useDarkMode();

  const [categoryType, setCategoryType] = useState<
    'fixed' | 'variable' | 'all'
  >('fixed');

  const [category, setCategory] = useState<ICategory>();

  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');

  const [currentYear, setCurrentYear] = useState<number>(0);

  const { data: categories } = useQuery<ICategory[]>(
   {
  queryKey: ['categories'],
  queryFn: fetchCategories,
}
  );

  const { filterForTrend } = useRecord();

  const value = filterForTrend(currentYear, category);

  const total = value.reduce((year, cur) => {
    const v =
      categoryType === 'all'
        ? Number(cur.fixed + cur.variable)
        : Number(cur[categoryType]);
    return year + v;
  }, 0);

  const options: ChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
      datalabels: {
        color: isDarkMode ? 'gray' : 'darkgray',
        display: chartType === 'bar',
      },
      annotation: {
        annotations: {
          avgLine: {
            type: 'line',
            scaleID: 'y',
            value: total / value.length,
            borderColor: '#60B6C3',
            borderDash: [10, 5], // length, gap
            borderWidth: 2,
            label: {
              display: false,
              drawTime: 'afterDatasetsDraw',
              content: `Average: ${(total / value.length).toFixed(2)}`,
            },
            enter({ element }, event) {
              element.label!.options.display = true;
              return true; // force update
            },
            leave({ element }, event) {
              element.label!.options.display = false;
              return true;
            },
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
      },
      y: {
        ticks: {
          sampleSize: 2,
        },
        grid: { color: isDarkMode ? 'gray' : 'lightgray' },
        beginAtZero: true,
      },
    },
  };

  const labels = value.map((year) =>
    displayDate(year.date, GroupByScale.MONTH),
  );
  const data: ChartData = {
    labels,
    datasets: [
      {
        data: value.map((year) =>
          categoryType === 'all'
            ? Number((year.fixed + year.variable).toFixed(2))
            : Number(year[categoryType].toFixed(2)),
        ),
        borderColor:
          categoryType === 'fixed'
            ? '#fecdd3'
            : categoryType === 'variable'
            ? '#DEF0F2'
            : '#b9e1c2',
        backgroundColor:
          categoryType === 'fixed'
            ? '#fecdd3'
            : categoryType === 'variable'
            ? '#DEF0F2'
            : '#b9e1c2',
        hoverBackgroundColor:
          categoryType === 'fixed'
            ? '#fb7185'
            : categoryType === 'variable'
            ? '#9FD3DB'
            : '#8acb9b',
      },
    ],
  };
  return (
    <div>
      <div className="flex justify-between py-2">
        <div
          className="text-white bg-black rounded-full p-2 hover:bg-primary-700 active:bg-primary-800 cursor-pointer"
          onClick={() => {
            setCurrentYear((prev) => prev - 1);
          }}
        >
          <FiChevronLeft className="" />
        </div>
        <div>{DateTime.now().plus({ year: currentYear }).year}</div>
        <div
          className="right-0 text-white bg-black rounded-full p-2 hover:bg-primary-700 active:bg-primary-800 cursor-pointer"
          onClick={() => {
            setCurrentYear((prev) => prev + 1);
          }}
        >
          <FiChevronRight className="" />
        </div>
      </div>

      <div>
        <CategorySelector
          options={['variable', 'fixed', 'all']}
          value={categoryType}
          toggle={(type) => {
            setCategoryType(type as 'fixed' | 'variable' | 'all');
          }}
        />
      </div>

      <div className="py-2 flex flex-col sm:flex-row gap-2 sm:items-end">
        <CategorySelector
          color={{
            selected: isDarkMode ? '#409CAA' : '#C0E2E7',
            background: isDarkMode ? '#204E55' : '#DEF0F2',
          }}
          options={['bar', 'line']}
          value={chartType}
          toggle={(type) => {
            setChartType(type as 'bar' | 'line');
          }}
        />

        <CustomSelector
          title={'Category'}
          options={
            categories
              ?.filter((cat : ICategory) => cat.type === categoryType)
              .map((cat : ICategory) => cat.name) ?? []
          }
          value={category?.name}
          callbackAction={(value: string) => {
            const targetCategory = categories?.find(
              (cat) => cat.name === value,
            );

            if (targetCategory) {
              setCategory(targetCategory);
            }
          }}
        />
      </div>
      <CoreChart chartType={chartType} options={options} data={data} />
    </div>
  );
};

export default Trend;
