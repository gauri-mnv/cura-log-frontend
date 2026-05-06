import { ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiOutlineHome, HiOutlineUserGroup } from 'react-icons/hi';
import { AiOutlineBarChart } from 'react-icons/ai';
import { TbReportSearch } from 'react-icons/tb';
type Props = {};

interface INavItem {
  name: string;
  icon: ReactElement;
  path: string;
}

export const navItems: INavItem[] = [
  {
    name: 'Home',
    icon: <HiOutlineHome strokeWidth="1" />,
    path: '/',
  },
  {
    name: 'Chart',
    icon: <AiOutlineBarChart strokeWidth="1" />,
    path: '/charts',
  },
  {
    name: 'Patients',
    icon: <HiOutlineUserGroup strokeWidth="1" />,
    path: '/patients',
  },
  {
    name: 'Records',
    icon: <TbReportSearch strokeWidth="1" />,
    path: '/records',
  },
];

const Navbar = (props: Props) => {
  const navigate = useNavigate();
  return (
    <nav className="bg-black dark:bg-primary-900 rounded-md text-white h-full min-h-[calc(100vh-5rem)]">
      <div
        className="text-2xl py-2 px-4 cursor-pointer w-fit"
        onClick={() => {
          navigate('/');
        }}
      >
        <p>Clinic</p>
        <p>Ledger</p>
      </div>
      <div className="pt-4 text-lg flex flex-col gap-2 px-2">
        {navItems.map((item) => (
          <a
            href={item.path}
            key={item.name}
            className="flex gap-2 items-center cursor-pointer hover:bg-primary-500 active:bg-primary-600 rounded-md m-1 p-2 transition-all duration-300"
          >
            <span className="text-2xl">{item.icon}</span>

            {item.name}
          </a>
        ))}
      </div>
    </nav>
  );
};

export default Navbar;
