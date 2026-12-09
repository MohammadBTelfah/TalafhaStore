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
    colorSchemes: { light: { palette: palette(WARM.light, false) }, dark: { palette: palette(WARM.dark, true) } },
    breakpoints: { values: { xs: 0, sm: 600, md: 600, lg: 1200, xl: 1536 } },
    shape: SHAPE,
    typography: TYPO,
    components: { ...COMPONENTS, MuiTableCell: { styleOverrides: { head: { fontWeight: 700 } } } },
  });
}
