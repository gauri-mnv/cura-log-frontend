import { useRef, useState } from 'react';

import { AiOutlinePlus } from 'react-icons/ai';
import { HiOutlineTrash } from 'react-icons/hi';

import { IPatient } from '../types';
import PatientModal from '../components/patient/PatientModal';
import { useRecord } from '../provider/RecordDataProvider';

type PatientPageProps = {};

const PatientPage = (prop: PatientPageProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const [editPatient, setEditPatient] = useState<IPatient>({
    id: 0,
    name: '',
    currency: '',
  });

  const [type, setType] = useState<'Create' | 'Edit' | 'Delete'>('Create');

  const trashRef = useRef<HTMLDivElement>(null);

  const { patients } = useRecord();
  const filteredPatients =
    patients?.filter((patient) =>
      patient.name.toLowerCase().includes(search.toLowerCase()),
    ) ?? [];

  return (
    <div>
      <div className="bg-white border border-primary-100 rounded-md p-3 dark:bg-zinc-900 dark:text-white">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center pb-2 gap-2">
          <span>Patient Directory</span>
          <input
            className="w-full sm:flex-1 rounded-md border border-primary-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500"
            placeholder="Search patients"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="hover:bg-primary-50 rounded-full p-1 self-end sm:self-auto">
            <AiOutlinePlus
              className="cursor-pointer "
              onClick={() => {
                setOpen(true);
                setType('Create');
                setEditPatient({ id: 0, name: '', currency: '' });
              }}
            />
          </div>
        </div>
        {patients && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 py-2 gap-3 transition-all duration-300">
            {filteredPatients.map(({ id, name, currency, records }) => (
              <div
                key={id}
                className="rounded-md bg-primary-50 border border-primary-100 p-3 relative flex flex-col gap-3 min-h-[120px] hover:border-primary-400 cursor-pointer transition-all duration-300"
                onClick={(event) => {
                  if (
                    trashRef.current &&
                    !trashRef.current.contains(event.target as Node)
                  ) {
                    setOpen(true);
                    setType('Edit');
                    setEditPatient((prev) => {
                      return { ...prev, id, name, currency };
                    });
                  }
                }}
              >
                <span className="absolute font-semibold text-primary-500 text-opacity-10 text-5xl sm:text-7xl right-1 bottom-1">
                  {currency}
                </span>
                <div
                  className="absolute text-zinc-400 right-1 cursor-pointer hover:bg-zinc-200 hover:bg-opacity-50 rounded-full p-1 active:bg-zinc-300 active:bg-opacity-50"
                  ref={trashRef}
                  onClick={() => {
                    setOpen(true);
                    setType('Delete');
                    setEditPatient((prev) => {
                      return { ...prev, id };
                    });
                  }}
                >
                  <HiOutlineTrash strokeWidth={1} />
                </div>

                <div>{name}</div>
                <div>
                  {new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: currency,
                  }).format(
                    records?.reduce((acc, cur) => acc + Number(cur.price), 0) ??
                      0,
                  )}
                </div>
                <div className="text-sm text-zinc-500">
                  {records?.length ?? 0} billing records
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {open && (
        <PatientModal
          type={type}
          editPatient={editPatient}
          setOpen={setOpen}
          setEditPatient={setEditPatient}
        />
      )}
    </div>
  );
};
export default PatientPage;
