import { API_BASE } from "../config";
// dash.js — Qandeel glassy admin shell
import * as React from 'react';
import PropTypes from 'prop-types';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { makeQandeelAdminTheme } from '../theme/muiTheme';
import Logo from '../theme/Logo';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LogoutIcon from '@mui/icons-material/Logout';
import { AppProvider } from '@toolpad/core/AppProvider';
import { DashboardLayout, ThemeSwitcher } from '@toolpad/core/DashboardLayout';
import { DemoProvider, useDemoRouter } from '@toolpad/core/internal';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminProfile from './adminProfile';
import AllUsers from './adminusers';
import ProductDashboard from './ProductManagement';
import AccountBoxIcon from '@mui/icons-material/AccountBox';
import { Category } from '../adminComponent/AddCategory';
import axios from 'axios';
import RedeemIcon from '@mui/icons-material/Redeem';
import CategoryIcon from '@mui/icons-material/Category';
import OrdersManagement from '../adminComponent/adminOrders';
import DashboardStats from './DashboardStats';
import '../styles/adminGlass.css';

gsap.registerPlugin(useGSAP);

const demoTheme = makeQandeelAdminTheme();

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// One orchestrated entrance per page change
function Reveal({ pathname, children }) {
  const scope = React.useRef(null);
  useGSAP(
    () => {
      if (prefersReduced() || !scope.current) return;
      gsap.from(scope.current.children, {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.08,
        clearProps: 'transform,opacity',
      });
    },
    { scope, dependencies: [pathname], revertOnUpdate: true }
  );
  return (
    <div ref={scope} className="q-reveal">
      {children}
    </div>
  );
}

function DemoPageContent({ pathname, profileData }) {
  const pages = {
    '/dashboard': <DashboardStats />,
    '/Profile': <AdminProfile profileData={profileData} />,
    '/Product': <ProductDashboard />,
    '/category': <Category />,
    '/users': <AllUsers />,
    '/orders': <OrdersManagement />,
  };
  return (
    <Box data-m-admin sx={{ width: '100%', px: { xs: 1, md: 2 }, py: { xs: 1.5, md: 2.5 } }}>
      <Reveal pathname={pathname}>{pages[pathname] || pages['/dashboard']}</Reveal>
    </Box>
  );
}

DemoPageContent.propTypes = { pathname: PropTypes.string.isRequired };

function ToolbarActionsSearch({ onLogout, role }) {
  return (
    <Stack direction="row" alignItems="center" spacing={2}>
      <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
        {role === 'admin' ? 'Signed in as admin' : 'Signed in'}
      </Typography>

      <Tooltip title="View store">
        <IconButton component={RouterLink} to="/" aria-label="View store">
          <StorefrontIcon />
        </IconButton>
      </Tooltip>

      <ThemeSwitcher />

      <Tooltip title="Log out">
        <IconButton onClick={onLogout} aria-label="Log out">
          <LogoutIcon />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

function SidebarFooter({ mini }) {
  return (
    <Typography variant="caption" sx={{ m: 1, whiteSpace: 'nowrap', overflow: 'hidden', opacity: 0.7 }}>
      {mini ? '✦' : `© ${new Date().getFullYear()} Qandeel`}
    </Typography>
  );
}
SidebarFooter.propTypes = { mini: PropTypes.bool.isRequired };

function CustomAppTitle() {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ color: 'text.primary', '& .q-logo': { color: 'inherit' } }}>
      <Logo size={28} />
      <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
        Admin
      </Typography>
    </Stack>
  );
}

function DashboardLayoutSlots(props) {
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState({});
  const [isAdmin, setIsAdmin] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  const NAVIGATION = [
    { kind: 'header', title: 'Store' },
    { segment: 'dashboard', title: 'Dashboard', icon: <DashboardIcon /> },
    { segment: 'orders', title: 'Orders', icon: <ShoppingCartIcon /> },
    { segment: 'Profile', title: 'Profile', icon: <AccountBoxIcon /> },
    ...(isAdmin
      ? [
          { segment: 'Product', title: 'Products', icon: <RedeemIcon /> },
          { segment: 'category', title: 'Categories', icon: <CategoryIcon /> },
          { segment: 'users', title: 'Users', icon: <AccountBoxIcon /> },
        ]
      : []),
  ];

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    async function fetchData() {
      try {
        const res = await axios.get(`${API_BASE}/api/users/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsAdmin(res.data.role === 'admin');
        setProfileData(res.data);
      } catch (error) {
        console.error('Error fetching profile data:', error);
        navigate('/login');
      }
    }
    fetchData();
  }, [navigate]);

  // Lenis smooth scroll on the Toolpad main content region
  useEffect(() => {
    if (prefersReduced()) return undefined;
    let lenis;
    let rafId;
    const timer = setTimeout(() => {
      const main = document.querySelector('.q-admin main');
      if (!main) return;
      lenis = new Lenis({
        wrapper: main,
        content: main.firstElementChild || main,
        duration: 1.05,
        smoothWheel: true,
      });
      const loop = (time) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }, 350);
    return () => {
      clearTimeout(timer);
      if (rafId) cancelAnimationFrame(rafId);
      if (lenis) lenis.destroy();
    };
  }, []);

  const { window: win } = props;
  const router = useDemoRouter('/dashboard');
  const demoWindow = win !== undefined ? win() : undefined;

  return (
    <div className="q-admin">
      <div className="q-aurora" aria-hidden="true">
        <i />
      </div>
      <DemoProvider window={demoWindow}>
        <AppProvider navigation={NAVIGATION} router={router} theme={demoTheme} window={demoWindow}>
          <DashboardLayout
            slots={{
              appTitle: CustomAppTitle,
              toolbarActions: () => <ToolbarActionsSearch onLogout={handleLogout} role={profileData.role} />,
              sidebarFooter: SidebarFooter,
            }}
          >
            <DemoPageContent profileData={profileData} pathname={router.pathname} />
          </DashboardLayout>
        </AppProvider>
      </DemoProvider>
    </div>
  );
}

DashboardLayoutSlots.propTypes = { window: PropTypes.func };

export default DashboardLayoutSlots;
