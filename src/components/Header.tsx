import { routes } from '../routes';
import { useLocation } from 'react-router-dom';
import Setting from './Setting';
import { useMenu } from '../provider/MenuOpenProvider';
import OpenCloseIcon from './OpenCloseIcon';
import { useDarkMode } from '../hooks';

type Props = {};

const Header = (props: Props) => {
  const location = useLocation();

  const { isSideBarOpen, toggle } = useMenu();

  const { isDarkMode } = useDarkMode();

  const header = () => {
    const authRoute = routes.authRoute.find(
      (route) => route.path === location.pathname,
    );

    if (authRoute) {
      return authRoute.name;
    } else {
      return ' Expense Tracker';
    }
  };

  return (
    <header className="flex justify-between items-center gap-3 text-base sm:text-lg border-b border-primary-100 pb-2">
      <div className="flex items-center gap-2 min-w-0 font-semibold">
        <div className="sm:hidden flex items-center" onClick={toggle}>
          <OpenCloseIcon
            isOpen={isSideBarOpen}
            size={24}
            stroke={2}
            color={isDarkMode ? 'white' : 'black'}
          />
        </div>
        <span className="truncate">{header()}</span>
      </div>
      <Setting />
    </header>
  );
};

export default Header;
