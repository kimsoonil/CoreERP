import { useEffect, useState, lazy, Suspense } from "react";
import { Routes, Route, NavLink, Navigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Box, Button, Typography, Alert } from "@mui/material";
import {
  Inventory2Outlined,
  WarehouseOutlined,
  ShoppingCartOutlined,
  LocalShippingOutlined,
  AssessmentOutlined,
  GroupsOutlined,
  ReceiptLongOutlined,
  DashboardOutlined,
  MenuOutlined,
  CloseOutlined,
} from "@mui/icons-material";
import { api, can, type User, type Role, today } from "./api";
import Login from "./features/Login";
import { Loading } from "./components/Common";

const Masters = lazy(() => import("./features/Masters"));
const Inventory = lazy(() => import("./features/Inventory"));
const Documents = lazy(() => import("./features/Documents"));
const Dashboard = lazy(() => import("./features/Dashboard"));
const Reports = lazy(() => import("./features/Reports"));
const DailyBatch = lazy(() => import("./features/DailyBatch"));
const Operations = lazy(() => import("./features/Operations"));
const menu = [
  { path: "/", name: "업무 현황", icon: DashboardOutlined, roles: [] },
  { path: "/products", name: "상품 관리", icon: Inventory2Outlined, roles: [] },
  { path: "/inventory", name: "창고 재고", icon: WarehouseOutlined, roles: [] },
  {
    path: "/suppliers",
    name: "공급업체",
    icon: GroupsOutlined,
    roles: ["PURCHASE", "WAREHOUSE"],
  },
  {
    path: "/customers",
    name: "고객사",
    icon: GroupsOutlined,
    roles: ["SALES", "WAREHOUSE"],
  },
  {
    path: "/warehouses",
    name: "창고 관리",
    icon: WarehouseOutlined,
    roles: [],
  },
  {
    path: "/purchases",
    name: "발주·입고",
    icon: ShoppingCartOutlined,
    roles: ["PURCHASE", "WAREHOUSE"],
  },
  {
    path: "/sales",
    name: "판매·출고",
    icon: LocalShippingOutlined,
    roles: ["SALES", "WAREHOUSE"],
  },
  {
    path: "/reports",
    name: "매출 분석",
    icon: AssessmentOutlined,
    roles: ["SALES"],
  },
  {
    path: "/flows",
    name: "발주·입출고 통계",
    icon: AssessmentOutlined,
    roles: ["PURCHASE", "WAREHOUSE"],
  },
  {
    path: "/movements",
    name: "재고 이력",
    icon: ReceiptLongOutlined,
    roles: ["WAREHOUSE"],
  },
  {
    path: "/audits",
    name: "감사 로그",
    icon: ReceiptLongOutlined,
    roles: ["ADMIN"],
  },
  { path: "/batches", name: "일별 집계 배치", icon: ReceiptLongOutlined, roles: ["ADMIN"] },
  {
    path: "/users",
    name: "사용자 관리",
    icon: GroupsOutlined,
    roles: ["ADMIN"],
  },
];
const menuGroups = [
  { name: "현황", paths: ["/"] },
  { name: "구매 · 판매", paths: ["/purchases", "/sales"] },
  { name: "상품 · 재고", paths: ["/products", "/inventory", "/warehouses", "/movements"] },
  { name: "거래처", paths: ["/suppliers", "/customers"] },
  { name: "분석 · 운영", paths: ["/reports", "/flows", "/batches", "/audits", "/users"] },
];
export default function App() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => setMobileMenuOpen(false), [location.pathname]);
  const [expired, setExpired] = useState(false);
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [logoutError, setLogoutError] = useState(""),
    client = useQueryClient();
  useEffect(() => {
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => {})
      .finally(() => setReady(true));
    const expire = () => {
      setExpired(true);
      setUser(null);
      client.clear();
    };
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, [client]);
  if (!ready) return <Loading />;
  if (!user)
    return (
      <> {expired && <Alert severity="warning" role="alert">로그인이 만료되었습니다. 다시 로그인한 뒤 마지막 처리 결과를 확인해 주세요. 변경 요청을 자동으로 다시 보내지 않습니다.</Alert>}<Login
        done={(u) => {
          client.clear();
          setExpired(false);
          setUser(u);
        }}
      /></>
    );
  const allowed = (path: string) => {
    const m = menu.find((m) => m.path === path);
    return !m?.roles.length || can(user, ...(m.roles as Role[]));
  };
  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">본문 바로가기</a>
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          CoreERP<small>ERP · SCM 통합관리</small>
        </NavLink>
        <Button className="menu-toggle" color="inherit" aria-expanded={mobileMenuOpen} aria-controls="workspace-navigation" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} startIcon={mobileMenuOpen ? <CloseOutlined /> : <MenuOutlined />}>{mobileMenuOpen ? "메뉴 닫기" : "업무 메뉴 열기"}</Button>
        <nav id="workspace-navigation" className={mobileMenuOpen ? "is-open" : ""} aria-label="주 메뉴">
          {menuGroups.map((group) => {
            const items = group.paths.map((path) => menu.find((m) => m.path === path)!)
              .filter((m) => !m.roles.length || can(user, ...(m.roles as Role[])));
            return items.length > 0 && <div className="nav-group" key={group.name}>
              <p className="menu-label">{group.name}</p>
              {items.map((m) => <NavLink key={m.path} to={m.path} end><m.icon fontSize="small" />{m.name}</NavLink>)}
            </div>;
          })}
        </nav>
        <div className="account">
          <strong>{user.username}</strong>
          <small>{user.roles.join(" · ")}</small>
          <Button
            color="inherit"
            size="small"
            onClick={async () => {
              try {
                await api("/auth/logout", {});
                client.clear();
                setUser(null);
              } catch (e) {
                setLogoutError((e as Error).message);
              }
            }}
          >
            로그아웃
          </Button>
        </div>
      </aside>
      <main className="content" id="main-content" tabIndex={-1}>
        <header className="topbar">
          <span>통합 업무관리 <span aria-hidden="true"> / </span><strong>{menu.find((m) => m.path === location.pathname)?.name || "업무 화면"}</strong></span>
          <span>{today()} · KST</span>
        </header>
        {logoutError && <Alert severity="error">{logoutError}</Alert>}
        <Suspense fallback={<Loading />}>
          <Routes><Route path="/batches" element={allowed("/batches")?<DailyBatch/>:<Alert severity="error">접근 권한이 없습니다.</Alert>}/>
            <Route path="/" element={<Dashboard user={user} />} />
            {["products", "suppliers", "customers", "warehouses"].map(
              (type) => (
                <Route
                  key={type}
                  path={"/" + type}
                  element={
                    allowed("/" + type) ? (
                      <Masters
                        key={type}
                        type={
                          type as
                            | "products"
                            | "suppliers"
                            | "customers"
                            | "warehouses"
                        }
                        user={user}
                      />
                    ) : (
                      <Alert severity="error">접근 권한이 없습니다.</Alert>
                    )
                  }
                />
              ),
            )}
            <Route path="/inventory" element={<Inventory user={user} />} />
            {["purchases", "sales"].map((type) => (
              <Route
                key={type}
                path={"/" + type}
                element={
                  allowed("/" + type) ? (
                    <Documents
                      key={type}
                      type={type as "purchases" | "sales"}
                      user={user}
                    />
                  ) : (
                    <Alert severity="error">접근 권한이 없습니다.</Alert>
                  )
                }
              />
            ))}
            <Route
              path="/reports"
              element={
                allowed("/reports") ? (
                  <Reports />
                ) : (
                  <Alert severity="error">접근 권한이 없습니다.</Alert>
                )
              }
            />
            {["flows", "movements", "audits", "users"].map((type) => (
              <Route
                key={type}
                path={"/" + type}
                element={
                  allowed("/" + type) ? (
                    <Operations
                      key={type}
                      type={type as "flows" | "movements" | "audits" | "users"}
                      user={user}
                    />
                  ) : (
                    <Alert severity="error">접근 권한이 없습니다.</Alert>
                  )
                }
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <Box
          component="footer"
          sx={{ mt: 5, color: "text.secondary", fontSize: 12 }}
        >
          CoreERP · 개인 개발 프로젝트 · 업무 데이터는 합성 예시입니다.
        </Box>
      </main>
    </div>
  );
}
