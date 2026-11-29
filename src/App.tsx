import { Refine, Authenticated } from "@refinedev/core";
import { DevtoolsPanel, DevtoolsProvider } from "@refinedev/devtools";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";

import {
  AuthPage,
  ErrorComponent,
  useNotificationProvider,
  ThemedLayout,
  ThemedSider,
  ThemedTitle,
} from "@refinedev/antd";
import "@refinedev/antd/dist/reset.css";

import { AppstoreOutlined, CheckSquareOutlined, DashboardOutlined, LikeOutlined, ShopOutlined, TeamOutlined } from "@ant-design/icons";
import { liveProvider } from "@refinedev/supabase";
import { App as AntdApp } from "antd";
import { BrowserRouter, Route, Routes, Outlet } from "react-router";
import routerProvider, {
  NavigateToResource,
  CatchAllNavigate,
  UnsavedChangesNotifier,
  DocumentTitleHandler,
} from "@refinedev/react-router";
import { supabaseClient } from "./providers/supabase-client";
import { dataProvider } from "./providers/data";
import { ColorModeContextProvider } from "./contexts/color-mode";
import { Header } from "./components/header";
import authProvider from "./providers/auth";
import { DashboardPage } from "./pages/dashboard";
import { UserList } from "./pages/users/list";
import { ItemList } from "./pages/items/list";
import { CategoryList } from "./pages/categories/list";
import { ProgressPage } from "./pages/progress";
import { RatingsPage } from "./pages/ratings";

const AppTitle = ({ collapsed }: { collapsed: boolean }) => (
  <ThemedTitle collapsed={collapsed} text="Barkosku Admin" />
);

function App() {
  return (
    <BrowserRouter>
      <RefineKbarProvider>
        <ColorModeContextProvider>
          <AntdApp>
            <DevtoolsProvider>
              <Refine
                dataProvider={dataProvider}
                liveProvider={liveProvider(supabaseClient)}
                authProvider={authProvider}
                routerProvider={routerProvider}
                notificationProvider={useNotificationProvider}
                resources={[
                  {
                    name: "dashboard",
                    list: "/",
                    meta: { label: "Dashboard", icon: <DashboardOutlined /> },
                  },
                  {
                    name: "admin_users",
                    list: "/users",
                    meta: { label: "Pengguna", icon: <TeamOutlined /> },
                  },
                  {
                    name: "items",
                    list: "/items",
                    meta: { label: "Iklan", icon: <ShopOutlined /> },
                  },
                  {
                    name: "categories",
                    list: "/categories",
                    meta: { label: "Kategori", icon: <AppstoreOutlined /> },
                  },
                  {
                    name: "session1_progress",
                    list: "/progress",
                    meta: { label: "Progres Sesi 1", icon: <CheckSquareOutlined /> },
                  },
                  {
                    name: "recommendation_ratings",
                    list: "/ratings",
                    meta: { label: "Penilaian Rekomendasi", icon: <LikeOutlined /> },
                  },
                ]}
                options={{
                  syncWithLocation: true,
                  warnWhenUnsavedChanges: true,
                  projectId: "hcFixa-aWawee-2lhBcu",
                }}
              >
                <Routes>
                  <Route
                    element={
                      <Authenticated key="protected" fallback={<CatchAllNavigate to="/login" />}>
                        <ThemedLayout
                          Header={Header}
                          Title={AppTitle}
                          Sider={(props) => <ThemedSider {...props} fixed />}
                        >
                          <Outlet />
                        </ThemedLayout>
                      </Authenticated>
                    }
                  >
                    <Route index element={<DashboardPage />} />
                    <Route path="/users" element={<UserList />} />
                    <Route path="/items" element={<ItemList />} />
                    <Route path="/categories" element={<CategoryList />} />
                    <Route path="/progress" element={<ProgressPage />} />
                    <Route path="/ratings" element={<RatingsPage />} />
                  </Route>

                  <Route
                    element={
                      <Authenticated key="public" fallback={<Outlet />}>
                        <NavigateToResource resource="dashboard" />
                      </Authenticated>
                    }
                  >
                    <Route
                      path="/login"
                      element={
                        <AuthPage
                          type="login"
                          title={<ThemedTitle collapsed={false} text="Barkosku Admin" />}
                          registerLink={false}
                          forgotPasswordLink={false}
                          rememberMe={false}
                        />
                      }
                    />
                  </Route>

                  <Route
                    element={
                      <Authenticated key="catch-all">
                        <ThemedLayout Header={Header} Title={AppTitle}>
                          <Outlet />
                        </ThemedLayout>
                      </Authenticated>
                    }
                  >
                    <Route path="*" element={<ErrorComponent />} />
                  </Route>
                </Routes>
                <RefineKbar />
                <UnsavedChangesNotifier />
                <DocumentTitleHandler />
              </Refine>
              <DevtoolsPanel />
            </DevtoolsProvider>
          </AntdApp>
        </ColorModeContextProvider>
      </RefineKbarProvider>
    </BrowserRouter>
  );
}

export default App;
