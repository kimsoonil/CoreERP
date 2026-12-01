export type Role = "ADMIN" | "PURCHASE" | "WAREHOUSE" | "SALES";
export type User = { username: string; roles: Role[] };
export type Product = {
  id: number;
  sku: string;
  name: string;
  price: number;
  safetyStock: number;
  active: boolean;
};
export type Master = {
  id: number;
  code: string;
  name: string;
  active: boolean;
};
export type Inventory = {
  warehouseId: number;
  productId: number;
  warehouseName: string;
  sku: string;
  name: string;
  onHand: number;
  reserved: number;
  safetyStock: number;
};
export type Document = {
  id: number;
  partnerId: number;
  partnerName: string;
  warehouseId: number;
  warehouseName: string;
  status: string;
  actor: string;
  createdAt: string;
};
export type Item = {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  processed: number;
  unitPrice: number;
};
export type Detail = {
  order: Document;
  items: Item[];
  shipmentId: number | null;
};
export type Page<T> = { items: T[]; total: number };
export type SalesDay = { period: string; amount: string; shipments: number };
export type ProductSales = {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  amount: string;
  rank: number;
};
export type CustomerSales = {
  customerId: number;
  name: string;
  quantity: number;
  amount: string;
};
export type SalesReport = {
  periods: SalesDay[];
  products: ProductSales[];
  customers: CustomerSales[];
};
let csrf: { token: string; header: string } | undefined;
let revision = 0;
let tokenFlight: Promise<void> | undefined;
export const sessionRevision = () => revision;
function resetSession() { revision++; csrf = undefined; tokenFlight = undefined; }
function checkSession(expected: number) {
  if (expected !== revision) throw new ApiError("세션이 변경되어 이전 요청 결과를 표시하지 않습니다.", 409, "SESSION_CHANGED");
}
function expireSession() { resetSession(); window.dispatchEvent(new Event("session-expired")); }
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}
// Only this safe GET is retried while a free server wakes. Login and writes are never replayed.
async function csrfResponse(expected: number) {
  const deadline = Date.now() + 120000;
  for (;;) {
    checkSession(expected);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(12000, deadline - Date.now()));
    try {
      const response = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store", signal: controller.signal });
      checkSession(expected);
      if (![502, 503, 504, 429].includes(response.status)) return response;
    } catch (error) {
      checkSession(expected);
      if (error instanceof ApiError) throw error;
    } finally { clearTimeout(timer); }
    if (Date.now() + 2000 >= deadline) throw new Error("서버 연결을 기다렸지만 로그인 준비를 완료하지 못했습니다. 잠시 후 다시 로그인해 주세요.");
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}
export async function token() {
  if (tokenFlight) return tokenFlight;
  const expected = revision;
  const pending = (async () => {
    const r = await csrfResponse(expected);
    checkSession(expected);
    if (!r.ok) throw new Error("보안 토큰을 가져오지 못했습니다.");
    const value = await r.json();
    checkSession(expected);
    csrf = value;
  })();
  tokenFlight = pending;
  try { await pending; } finally { if (tokenFlight === pending) tokenFlight = undefined; }
}
export async function api<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
): Promise<T> {
  const expected = revision;
  if (method !== "GET" && !csrf) await token();
  checkSession(expected);
  const headers: Record<string, string> = {};
  if (method !== "GET") {
    headers[csrf!.header] = csrf!.token;
    headers["Content-Type"] = "application/json";
  }
  const r = await fetch("/api" + path, {
    method,
    credentials: "same-origin",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    checkSession(expected);
    throw new ApiError(method === "GET" ? "연결을 확인한 뒤 다시 조회해 주세요." : "응답을 확인하지 못했습니다. 목록·재고에서 처리 결과를 확인한 뒤 다시 시도해 주세요.", 0, method === "GET" ? "NETWORK_ERROR" : "OUTCOME_UNKNOWN");
  });
  checkSession(expected);
  if (!r.ok) {
    if (r.status === 401) expireSession();
    // CSRF is checked before authentication: an expired write may return 403.
    // Probe authentication, but never automatically replay the write.
    if (r.status === 403) {
      const auth = await fetch("/api/auth/me", { credentials: "same-origin" });
      checkSession(expected);
      if (auth.status === 401) {
        expireSession();
        throw new ApiError("로그인이 만료되었습니다. 다시 로그인한 뒤 처리 결과를 확인해 주세요.", 401, "AUTH_REQUIRED");
      }
    }
    let e;
    try {
      e = await r.json();
    } catch {}
    throw new ApiError(
      e?.message || "요청을 처리하지 못했습니다.",
      r.status,
      e?.code || "HTTP_ERROR",
      e?.fieldErrors,
    );
  }
  if (path === "/auth/logout") resetSession();
  if (r.status === 204 || r.headers.get("content-length") === "0")
    return undefined as T;
  const text = await r.text();
  if (path !== "/auth/logout") checkSession(expected);
  return text ? JSON.parse(text) : (undefined as T);
}
export async function login(username: string, password: string) {
  resetSession();
  const expected = revision;
  await token();
  checkSession(expected);
  const r = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      [csrf!.header]: csrf!.token,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ username, password }),
  });
  checkSession(expected);
  if (!r.ok) {
    const e = await r.json();
    throw new ApiError(e.message || "로그인 실패", r.status, e.code);
  }
  await token();
  checkSession(expected);
  return api<User>("/auth/me");
}
export const can = (user: User, ...roles: Role[]) =>
  user.roles.includes("ADMIN") || roles.some((r) => user.roles.includes(r));
export const money = (n: bigint | string | number) =>
  new Intl.NumberFormat("ko-KR").format(BigInt(n)) + "원";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(
    new Date(),
  );
export const kst = (s: string) =>
  new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Seoul",
  }).format(new Date(s));
export const label = (s: string) =>
  ({
    DRAFT: "작성 중",
    APPROVED: "승인",
    PARTIAL: "부분 입고",
    RECEIVED: "입고 완료",
    RESERVED: "재고 예약",
    SHIPPED: "출고 완료",
    CANCELLED: "취소",
    CONFIRMED: "확정",
  })[s] || s;

export function previousDate(value=today()){const date=new Date(value+'T00:00:00Z');date.setUTCDate(date.getUTCDate()-1);return date.toISOString().slice(0,10);}
