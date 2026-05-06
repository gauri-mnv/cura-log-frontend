import { useRef, useState } from 'react';
import { useAppDispatch } from '../hooks';
import { IoSettingsOutline } from 'react-icons/io5';
import { ICategory, IRecord } from '../types';
import { AiOutlinePlus } from 'react-icons/ai';
import RecordModal from '../components/record/RecordModal';
import { DateTime } from 'luxon';
import IconSelector from '../components/IconSelector';
import clsx from 'clsx';
import CustomAccordion from '../components/Custom/CustomAccordion';
import CustomModal from '../components/Custom/CustomModal';
import CustomSelector from '../components/Custom/CustomSelector';
import { updateFavPatient } from '../store/patientSlice';
import { useRecord } from '../provider/RecordDataProvider';

type Props = {};

const Records = (props: Props) => {
  const [open, setOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>('');

  const headerRef = useRef<HTMLDivElement>(null);

  const [openSelectPatient, setOpenSelectPatient] = useState(false);

  const [editRecord, setEditRecord] = useState<IRecord>({
    id: 0,
    price: 0,
    notes: '',
    date: DateTime.now().toISO() ?? DateTime.now().toFormat('yyyy-LL-dd'),
    isEmergency: false,
    surchargePercent: 0,
    surchargeAmount: 0,
  });

  const [editRecordCategory, setEditRecordCategory] =
    useState<ICategory | null>(null);

  const { patients, favPatient, variable, fixed, total, dateRecords } =
    useRecord();

  const dispatch = useAppDispatch();

  return (
    <div className="relative h-full pb-14">
      {favPatient ? (
        <div className="bg-primary-500 p-3 rounded-md text-white relative overflow-hidden">
          <div className="relative">
            <div>{favPatient.name}</div>
            <div className="flex items-center justify-between">
              <p>Variable:</p> <p>{variable.toFixed(2)}</p>
            </div>
            <div className="flex items-center justify-between">
              <p>Fixed:</p> <p>{fixed.toFixed(2)}</p>
            </div>
            <div className="flex items-center justify-between">
              <p>Total billed:</p> <p>{total.toFixed(2)}</p>
            </div>
            <div className="absolute text-primary-100 text-opacity-25 text-6xl top-0 right-0">
              {favPatient.currency}
            </div>
          </div>
          <div
            className="absolute top-1 right-1 rounded-full p-1 hover:bg-primary-300 active:bg-primary-100 h-fit"
            onClick={() => {
              // Update the fav patient
              // update the dispatch -> local storage
              setOpenSelectPatient(true);
            }}
          >
            <IoSettingsOutline strokeWidth={1} className="cursor-pointer" />
          </div>
        </div>
      ) : (
        <div>Please create a patient first to create records.</div>
      )}

      <div
        className="fixed sm:absolute bottom-4 right-4 w-fit p-3 text-2xl text-white rounded-full bg-black hover:bg-primary-600 active:bg-primary-700 cursor-pointer shadow-lg z-20"
        onClick={() => {
          setEditRecord((prev) => ({
            ...prev,
            id: 0,
            price: 0,
            notes: '',
            isEmergency: false,
            surchargePercent: 0,
            surchargeAmount: 0,
          }));
          setOpen(true);
        }}
      >
        <AiOutlinePlus />
      </div>
      {Object.keys(dateRecords).length > 0 ? (
        <div className="bg-primary-50 border border-primary-100 dark:bg-primary-900 rounded-md p-2 mt-2">
          {dateRecords.map(({ date, records }, index) => (
            <div key={index} className="py-1">
              <CustomAccordion
                header={
                  <div
                    ref={headerRef}
                    className="accordion-header flex justify-between items-center gap-3"
                    onClick={() => {
                      setEditRecord((prev) => ({ ...prev, date: date }));
                    }}
                  >
                    <div className="truncate">{date}</div>
                    <div className="shrink-0">
                      ${' '}
                      {records
                        .reduce((acc, cur) => {
                          return acc + Number(cur.price);
                        }, 0)
                        .toFixed(2)}
                    </div>
                  </div>
                }
                customClass="bg-primary-100 dark:bg-primary-400"
                triggerUpdate={favPatient}
                hideArrow
                controlled={{
                  expanded: selectedDate === date,
                  handleChange: (
                    open: boolean,
                    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
                  ) => {
                    if (open) {
                      setSelectedDate('');
                    } else {
                      setSelectedDate(date);
                    }
                  },
                }}
              >
                <div className="space-y-2">
                  {records.map((record) => (
                    <div
                      key={record.id}
                      className={clsx(
                        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-2 bg-white dark:bg-black rounded-md cursor-pointer hover:bg-primary-50 border border-transparent hover:border-primary-200',
                        record.category.type === 'fixed'
                          ? 'text-info-500 '
                          : 'text-black dark:text-white',
                      )}
                      onClick={() => {
                        setEditRecord(record);
                        setEditRecordCategory(record.category);
                        setOpen(true);
                      }}
                    >
                      <div className={clsx('flex items-center gap-2 min-w-0')}>
                        <div
                          className={clsx(
                            'p-1 rounded-full text-white bg-primary-500',
                          )}
                        >
                          <IconSelector name={record.category.icon} />
                        </div>
                        <span className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 min-w-0">
                          <span className="font-medium truncate">
                            {record.category.name}
                          </span>
                          <span className="text-sm text-black dark:text-white opacity-70 truncate">
                            {record.notes}
                          </span>
                        </span>
                      </div>

                      <span className="shrink-0 font-semibold">
                        $ {record.price}
                      </span>
                    </div>
                  ))}
                </div>
              </CustomAccordion>
            </div>
          ))}
        </div>
      ) : (
        <div>No records</div>
      )}

      {open && (
        <RecordModal
          patient={favPatient}
          setOpen={setOpen}
          editRecord={editRecord}
          setEditRecord={setEditRecord}
          recordCategory={editRecordCategory ?? undefined}
        />
      )}

      {openSelectPatient && (
        <CustomModal setOpen={setOpenSelectPatient}>
          <div>
            <p className="text-2xl">Select your patient</p>

            <div className="py-2">
              <p className="font-semibold">Current patient:</p>

              <div>Name: {favPatient?.name}</div>
              <div>Currency: {favPatient?.currency}</div>
            </div>
            <div>
              <CustomSelector
                title={'Patient List'}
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
        </CustomModal>
      )}
    </div>
  );
};

export default Records;
