import { useQuery } from '@tanstack/react-query';
import React, { useContext, useMemo, useState } from 'react';
import { fetchPatients } from '../apis/patient';
import {
  ICategory,
  IGroupByCategoryRecord,
  IRecordWithCategory,
  IPatientRecordWithCategory,
} from '../types';
import { useAppSelector } from '../hooks';
import * as _ from 'lodash';
import { DateTime } from 'luxon';
import { GroupByScale } from '../common/group-scale.enum';
import { displayDate, formatDate } from '../common/format-date';
import { useAuth } from './AuthProvider';

interface ProviderValue {
  patients: IPatientRecordWithCategory[];
  favPatient?: IPatientRecordWithCategory;
  variable: number;
  fixed: number;
  total: number;
  dateRecords: {
    date: string;
    records: IRecordWithCategory[];
  }[];
  groupByCategoryRecords: {
    date: string;
    records: IGroupByCategoryRecord | undefined;
  };
  variableByDate: number;
  fixedByDate: number;
  groupBy: GroupByScale;
  updateGroupingScale: (value: GroupByScale, reset?: boolean) => void;
  updateCurrentDate: (type: 'plus' | 'minus') => void;
  filterForTrend: (
    currentYear: number,
    category?: ICategory,
  ) => {
    date: string;
    variable: number;
    fixed: number;
  }[];
}

const RecordDataContext = React.createContext<any>({});

export const useRecord = () => {
  return useContext<ProviderValue>(RecordDataContext);
};

export const RecordDateProvider = ({ children }: any) => {
  const { userId } = useAuth();

  const [groupBy, setGroupBy] = useState<GroupByScale>(GroupByScale.ALL);

  const [currentDate, setCurrentDate] = useState<number>(0);

  const { data: patients } = useQuery<IPatientRecordWithCategory[]>(
    {
  queryKey: ['patients', userId],
  queryFn: () => fetchPatients(userId!),
  enabled: !!userId,
}
  );

  const { id } = useAppSelector((state) => state.patient);

  // Format the date in different format
  const dateGrouping = (scale: GroupByScale, value: IRecordWithCategory[]) => {
    let res;
    switch (scale) {
      case GroupByScale.ALL:
        res = _.toPairs({ ALL: value });
        break;
      case GroupByScale.MONTH:
        res = _.toPairs(
          _.groupBy(value, (r) => {
            return formatDate(r.date, GroupByScale.MONTH);
          }),
        );
        break;
      case GroupByScale.QUARTER:
        res = _.toPairs(
          _.groupBy(value, (r) => {
            return formatDate(r.date, GroupByScale.QUARTER);
          }),
        );
        break;
      case GroupByScale.WEEK:
        res = _.toPairs(
          _.groupBy(value, (r) => {
            return formatDate(r.date, GroupByScale.WEEK);
          }),
        );
        break;
      case GroupByScale.YEAR:
        res = _.toPairs(
          _.groupBy(value, (r) => {
            return formatDate(r.date, GroupByScale.YEAR);
          }),
        );
        break;
      default:
        res = _.toPairs(_.groupBy(value, 'date'));
        break;
    }

    return res;
  };

  // Grouping record by category
  const categoryGrouping = (value: [string, IRecordWithCategory[]][]) => {
    return value.map((groupRecord) => {
      const tmpGrouping = groupRecord[1]?.reduce(
        (acc: IGroupByCategoryRecord, cur) => {
          if (acc[cur.category.type][cur.category.name]) {
            acc[cur.category.type][cur.category.name].push(cur);
          } else {
            acc[cur.category.type][cur.category.name] = [cur];
          }

          return acc;
        },
        { fixed: {}, variable: {} } as IGroupByCategoryRecord,
      );

      return { date: groupRecord[0], records: tmpGrouping };
    });
  };

  // Filter the records by date
  const filterByScale = (
    value: {
      date: string;
      records: IGroupByCategoryRecord;
    }[],
    scale: GroupByScale,
    now: DateTime,
  ) => {
    let variableByDate = 0;
    let fixedByDate = 0;
    const tmpFilter = value
      .filter(
        (gbcr) => gbcr.date === formatDate(now.toFormat('yyyy-LL-dd'), scale),
      )
      .map((t) => {
        Object.values(t.records?.fixed ?? {}).forEach((exp) => {
          exp.forEach((e) => {
            fixedByDate += Number(e.price);
          });
        });

        Object.values(t.records?.variable ?? {}).forEach((inc) => {
          inc.forEach((i) => {
            variableByDate += Number(i.price);
          });
        });
        return { ...t, date: displayDate(t.date, scale) };
      });

    return { variableByDate, fixedByDate, filteredResult: tmpFilter };
  };

  const updateGroupingScale = (value: GroupByScale, reset?: boolean) => {
    if (reset) {
      setCurrentDate(0);
    }
    setGroupBy(value);
  };

  const updateCurrentDate = (type: 'plus' | 'minus') => {
    setCurrentDate((prev) => (type === 'plus' ? prev + 1 : prev - 1));
  };

  // Filter the records by current year and use Month for grouping
  const filterForTrend = (currentYear: number, category?: ICategory) => {
    const now = DateTime.now().plus({
      year: currentYear,
    });
    const groupedDateRecord = dateGrouping(
      GroupByScale.MONTH,
      favPatient?.records ?? [],
    );

    const groupDateRecordByCategory = categoryGrouping(groupedDateRecord);

    return groupDateRecordByCategory
      .filter(
        (gbcr) => DateTime.fromFormat(gbcr.date, 'yyyyLL').year === now.year,
      )
      .map((record) => {
        const fixed = Object.values(record.records.fixed).reduce(
          (acc, cur) => {
            return (
              acc +
              cur.reduce((a, c) => {
                if (category && c.category.name !== category.name) return a;
                return a + Number(c.price);
              }, 0)
            );
          },
          0,
        );
        const variable = Object.values(record.records.variable).reduce(
          (acc, cur) => {
            return (
              acc +
              cur.reduce((a, c) => {
                if (category && c.category.name !== category.name) return a;
                return a + Number(c.price);
              }, 0)
            );
          },
          0,
        );

        return {
          date: record.date,
          variable,
          fixed,
        };
      });
  };

  const { favPatient, variable, fixed, total, dateRecords } = useMemo(() => {
    let tmpPatient;

    if (patients) {
      if (id === 0) {
        tmpPatient = patients[0];
      } else {
        tmpPatient = patients.find((w) => w.id === id);
      }
    }

    const { patientExpense, patientIncome } = tmpPatient?.records?.reduce(
      (i, w) => {
        if (w.category.type === 'variable') {
          i.patientIncome += Number(w.price);
        } else {
          i.patientExpense += Number(w.price);
        }
        return i;
      },
      { patientExpense: 0, patientIncome: 0 },
    ) ?? { patientExpense: 0, patientIncome: 0 };

    const groupedDates = _.groupBy(tmpPatient?.records, 'date');

    const dateRecords = _.sortBy(Object.keys(groupedDates)).map((date) => ({
      date,
      records: groupedDates[date],
    }));

    return {
      favPatient: tmpPatient,
      variable: patientIncome,
      fixed: patientExpense,
      total: patientExpense + patientIncome,
      dateRecords,
    };
  }, [id, patients]);

  const groupByCategoryAndDateRecords = useMemo(() => {
    return dateGrouping(groupBy, favPatient?.records ?? []);
  }, [groupBy, favPatient]);

  const { groupByCategoryRecords, variableByDate, fixedByDate } =
    useMemo(() => {
      const tmpGroupingByCategory = categoryGrouping(
        groupByCategoryAndDateRecords,
      );

      const now = DateTime.now().plus({
        year: groupBy === GroupByScale.YEAR ? currentDate : 0,
        quarter: groupBy === GroupByScale.QUARTER ? currentDate : 0,
        month: groupBy === GroupByScale.MONTH ? currentDate : 0,
        week: groupBy === GroupByScale.WEEK ? currentDate : 0,
        day: groupBy === GroupByScale.DATE ? currentDate : 0,
      });

      if (groupBy === GroupByScale.ALL) {
        return {
          variableByDate: variable,
          fixedByDate: fixed,
          groupByCategoryRecords: tmpGroupingByCategory[0],
        };
      }
      const { variableByDate, fixedByDate, filteredResult } = filterByScale(
        tmpGroupingByCategory,
        groupBy,
        now,
      );

      return {
        variableByDate,
        fixedByDate,
        groupByCategoryRecords:
          filteredResult.length > 0
            ? filteredResult[0]
            : {
                date: displayDate(
                  formatDate(now.toFormat('yyyy-LL-dd'), groupBy),
                  groupBy,
                ),
                records: [],
              },
      };
    }, [groupByCategoryAndDateRecords, groupBy, currentDate, variable, fixed]);

  return (
    <RecordDataContext.Provider
      value={{
        patients,
        favPatient,
        variable,
        fixed,
        total,
        dateRecords,
        groupByCategoryRecords,
        groupBy,
        variableByDate,
        fixedByDate,
        updateGroupingScale,
        updateCurrentDate,
        filterForTrend,
      }}
    >
      {children}
    </RecordDataContext.Provider>
  );
};
