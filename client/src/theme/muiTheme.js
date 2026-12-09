import { createTheme } from "@mui/material/styles";

/* MUI components (dialogs, menus, admin) get the same warm palette */
const WARM = {
  light: { text: "#3B2A20", muted: "#7A6455", primary: "#C65D3A", hover: "#7C2D12", secondary: "#D6B98C", bg: "#FBF5EC", paper: "#FFFDF9" },
  dark: { text: "#F4E9DA", muted: "#B8A592", primary: "#DA7451", hover: "#F0A07C", secondary: "#D6B98C", bg: "#1B130E", paper: "#271C15" },
};

const DISPLAY = '"Bricolage Grotesque", "Figtree", sans-serif';
const SHAPE = { borderRadius: 14 };
const TYPO = {
  fontFamily: '"Figtree", system-ui, -apple-system, "Segoe UI", Roboto, Tahoma, sans-serif',
  h1: { fontFamily: DISPLAY, fontWeight: 700, letterSpacing: "-0.03em" },
  h2: { fontFamily: DISPLAY, fontWeight: 700, letterSpacing: "-0.03em" },
  h3: { fontFamily: DISPLAY, fontWeight: 700, letterSpacing: "-0.02em" },
  h4: { fontFamily: DISPLAY, fontWeight: 700, letterSpacing: "-0.02em" },
  h5: { fontFamily: DISPLAY, fontWeight: 700 },
  h6: { fontFamily: DISPLAY, fontWeight: 700 },
  button: { textTransform: "none", fontWeight: 700 },
};
const COMPONENTS = {
  MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
  MuiButton: { styleOverrides: { root: { borderRadius: 999, boxShadow: "none" } } },
};

/* Glass component overrides — admin dashboard only (uses CSS vars from adminGlass.css) */
const GLASS = {
  bg: "var(--glass-bg)",
  bgStrong: "var(--glass-bg-strong)",
  border: "1px solid var(--glass-border)",
  shadow: "var(--glass-shadow)",
  shadowLg: "var(--glass-shadow-lg)",
  inset: "var(--glass-inset)",
  blur: "var(--glass-blur)",
  blurLg: "var(--glass-blur-lg)",
};

const ADMIN_COMPONENTS = {
  ...COMPONENTS,
  MuiCssBaseline: {
    styleOverrides: {
      body: { backgroundColor: "transparent" },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: {
        backgroundImage: "none",
        backgroundColor: GLASS.bg,
        backdropFilter: GLASS.blur,
        WebkitBackdropFilter: GLASS.blur,
        border: GLASS.border,
        borderRadius: 20,
        boxShadow: `${GLASS.shadow}, ${GLASS.inset}`,
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 22,
        transition: "transform .4s cubic-bezier(.16,1,.3,1), box-shadow .4s ease, background-color .4s ease",
        "&:hover": {
          transform: "translateY(-4px)",
          backgroundColor: GLASS.bgStrong,
          boxShadow: `${GLASS.shadowLg}, ${GLASS.inset}`,
        },
      },
    },
  },
  MuiAppBar: {
    styleOverrides: {
      root: {
        backgroundColor: GLASS.bg,
        backdropFilter: GLASS.blur,
        WebkitBackdropFilter: GLASS.blur,
        backgroundImage: "none",
        boxShadow: "none",
        borderBottom: GLASS.border,
        color: "var(--mui-palette-text-primary)",
      },
    },
  },
  MuiDrawer: {
    styleOverrides: {
      paper: {
        backgroundColor: GLASS.bg,
        backdropFilter: GLASS.blur,
        WebkitBackdropFilter: GLASS.blur,
        borderRight: GLASS.border,
        boxShadow: "none",
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        backgroundColor: GLASS.bgStrong,
        backdropFilter: GLASS.blurLg,
        WebkitBackdropFilter: GLASS.blurLg,
        border: GLASS.border,
        borderRadius: 26,
        boxShadow: `${GLASS.shadowLg}, ${GLASS.inset}`,
      },
    },
  },
  MuiMenu: {
    styleOverrides: {
      paper: {
        backgroundColor: GLASS.bgStrong,
        backdropFilter: GLASS.blurLg,
        WebkitBackdropFilter: GLASS.blurLg,
      },
    },
  },
  MuiTableCell: {
    styleOverrides: {
      root: { borderColor: "var(--glass-rim)" },
      head: {
        fontWeight: 700,
        backgroundColor: "var(--head-tint)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        borderBottom: "1px solid var(--glass-rim)",
      },
    },
  },
  MuiTableRow: {
    styleOverrides: {
      root: {
        transition: "background-color .2s ease",
        "&:hover": { backgroundColor: "var(--row-hover)" },
      },
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: 14,
        backgroundColor: "var(--field-bg)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--glass-rim)" },
        "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "var(--q-primary)" },
      },
    },
  },
  MuiButton: {
    styleOverrides: {
      root: { borderRadius: 999, boxShadow: "none" },
      containedPrimary: {
        backgroundImage: "linear-gradient(120deg, var(--q-primary), var(--q-accent))",
        "&:hover": { boxShadow: "0 8px 24px rgba(198,93,58,0.38)" },
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        fontWeight: 600,
      },
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: {
        backgroundColor: "rgba(27,19,14,0.92)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        borderRadius: 10,
        fontWeight: 600,
      },
    },
  },
};

const palette = (c, dark) => ({
  primary: { main: c.primary, dark: c.hover, contrastText: dark ? "#1B130E" : "#FFF8F1" },
  secondary: { main: c.secondary, contrastText: "#3B2A20" },
  text: { primary: c.text, secondary: c.muted },
  background: { default: c.bg, paper: c.paper },
  divider: dark ? "rgba(244,233,218,0.12)" : "rgba(59,42,32,0.12)",
  success: { main: dark ? "#7BC48C" : "#3F7D4E" },
  warning: { main: dark ? "#E3B162" : "#B7791F" },
  error: { main: dark ? "#F08A80" : "#B3261E" },
  info: { main: dark ? "#C9A77A" : "#8A6A4F" },
});

export function makeQandeelTheme(dark) {
  return createTheme({
    palette: { mode: dark ? "dark" : "light", ...palette(dark ? WARM.dark : WARM.light, dark) },
    shape: SHAPE,
    typography: TYPO,
    components: COMPONENTS,
  });
}

/* Admin dashboard (Toolpad): both warm schemes, switched by Toolpad's own toggle */
export function makeQandeelAdminTheme() {
  return createTheme({
    cssVariables: { colorSchemeSelector: "data-toolpad-color-scheme" },
    colorSchemes: {
      light: { palette: { ...palette(WARM.light, false), background: { default: "transparent", paper: WARM.light.paper } } },
      dark: { palette: { ...palette(WARM.dark, true), background: { default: "transparent", paper: WARM.dark.paper } } },
    },
    breakpoints: { values: { xs: 0, sm: 600, md: 600, lg: 1200, xl: 1536 } },
    shape: { borderRadius: 18 },
    typography: TYPO,
    components: ADMIN_COMPONENTS,
  });
}
