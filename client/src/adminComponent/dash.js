import { API_BASE } from "../config";
// dash.js
import * as React from 'react';
import PropTypes from 'prop-types';
import { AnimatePresence } from 'framer-motion';
import { PageFade } from '../motion/motion';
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

// API base comes from REACT_APP_API_URL (see config.js)


const demoTheme = makeQandeelAdminTheme();

function DemoPageContent({ pathname, profileData }) {
  return (
    <AnimatePresence mode="wait">
    <PageFade key={pathname} style={{ width: '100%' }}>
    <Box data-m-admin sx={{ py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      {pathname === "/dashboard" && (
        <Typography variant="h4" gutterBottom>
          <DashboardStats/>
        </Typography>
      )}

      {pathname ==="/Profile" && <AdminProfile profileData={profileData} />}

      {pathname === "/Product" && (
        <Typography variant="h4" gutterBottom>
          <ProductDashboard/>
        </Typography>
      )}

      {pathname === "/category" && (
        <Typography variant="h4" gutterBottom>
          <Category/>
        </Typography>
      )}

      {pathname === "/users" && (
        <Typography variant="h4" gutterBottom>
          <AllUsers/>
        </Typography>
      )}

      {pathname === "/orders" && (
        <Typography variant="h4" gutterBottom>
          <OrdersManagement/>
        </Typography>
      )}
    </Box>
    </PageFade>
    </AnimatePresence>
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
    <Typography variant="caption" sx={{ m: 1, whiteSpace: 'nowrap', overflow: 'hidden' }}>
      {mini ? '' : `© ${new Date().getFullYear()} Qandeel`}
    </Typography>
  );
}
SidebarFooter.propTypes = { mini: PropTypes.bool.isRequired };

function CustomAppTitle() {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ color: "text.primary", "& .q-logo": { color: "inherit" } }}>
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
    ...(isAdmin ? [
      { segment: 'Product', title: 'Products', icon: <RedeemIcon /> },
      { segment: 'category', title: 'Categories', icon: <CategoryIcon /> },
      { segment: 'users', title: 'Users', icon: <AccountBoxIcon /> },
    ] : []),
  ];

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }

    async function fetchData() {
      try {
        const res = await axios.get(`${API_BASE}/api/users/profile`, {
          headers: { Authorization: `Bearer ${token}` },
          // withCredentials: true, // فعّلها فقط إذا كنت تستخدم كوكيز مشتركة
        });
        setIsAdmin(res.data.role === 'admin');
        setProfileData(res.data);
      } catch (error) {
        console.error("Error fetching profile data:", error);
        navigate('/login');
      }
    }
    fetchData();
  }, [navigate]);

  const { window } = props;
  const router = useDemoRouter('/dashboard');
  const demoWindow = window !== undefined ? window() : undefined;

  return (
    <DemoProvider window={demoWindow}>
      <AppProvider navigation={NAVIGATION} router={router} theme={demoTheme} window={demoWindow}>
        <DashboardLayout
          slots={{
            appTitle: CustomAppTitle,
            toolbarActions: () => (
              <ToolbarActionsSearch onLogout={handleLogout} role={profileData.role} />
            ),
            sidebarFooter: SidebarFooter,
          }}
        >
          <DemoPageContent profileData={profileData} pathname={router.pathname} />
        </DashboardLayout>
      </AppProvider>
    </DemoProvider>
  );
}

DashboardLayoutSlots.propTypes = { window: PropTypes.func };

export default DashboardLayoutSlots;
