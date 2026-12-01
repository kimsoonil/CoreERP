import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
const fetchMock = vi.fn();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => vi.unstubAllGlobals());
describe("HTTP 세션·CSRF 계약", () => {
  it("읽기 요청은 CSRF 발급 없이 같은 출처 세션을 사용한다", async () => {
    fetchMock.mockResolvedValueOnce(json({ items: [], total: 0 }));
    const { api } = await import("./api");
    expect(await api("/products")).toEqual({ items: [], total: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products",
      expect.objectContaining({
        method: "GET",
        credentials: "same-origin",
        body: undefined,
      }),
    );
  });
  it("변경 요청에는 발급받은 CSRF와 JSON 본문을 보내고 다음 요청에서 재사용한다", async () => {
    fetchMock
      .mockResolvedValueOnce(
        json({ token: "test-token", header: "X-CSRF-TOKEN" }),
      )
      .mockResolvedValueOnce(json({ id: 1 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { api } = await import("./api");
    await api("/products", { sku: "S-1" });
    expect(await api("/products/1", undefined, "DELETE")).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1]).toEqual([
      "/api/products",
      expect.objectContaining({
        method: "POST",
        headers: {
          "X-CSRF-TOKEN": "test-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sku: "S-1" }),
      }),
    ]);
    expect(fetchMock.mock.calls[2][1].headers["X-CSRF-TOKEN"]).toBe(
      "test-token",
    );
  });
  it("401은 세션 만료를 알리고 다음 변경 요청에 새 토큰을 발급한다", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ token: "old", header: "X-CSRF-TOKEN" }))
      .mockResolvedValueOnce(
        json({ message: "만료", code: "UNAUTHORIZED" }, 401),
      )
      .mockResolvedValueOnce(json({ token: "new", header: "X-CSRF-TOKEN" }))
      .mockResolvedValueOnce(json({ id: 2 }));
    const listener = vi.fn();
    window.addEventListener("session-expired", listener);
    try {
      const { api } = await import("./api");
      await expect(api("/products", {})).rejects.toMatchObject({
        status: 401,
        code: "UNAUTHORIZED",
      });
      expect(listener).toHaveBeenCalledTimes(1);
      await api("/products", {});
      expect(fetchMock.mock.calls[3][1].headers["X-CSRF-TOKEN"]).toBe("new");
    } finally {
      window.removeEventListener("session-expired", listener);
    }
  });
  it("업무 오류의 코드와 필드 오류를 보존한다", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          message: "수량 초과",
          code: "BUSINESS_CONFLICT",
          fieldErrors: { quantity: "재고 부족" },
        },
        409,
      ),
    );
    const { api } = await import("./api");
    await expect(api("/orders")).rejects.toMatchObject({
      message: "수량 초과",
      status: 409,
      code: "BUSINESS_CONFLICT",
      fieldErrors: { quantity: "재고 부족" },
    });
  });
  it("JSON이 아닌 서버 오류도 사용자용 오류로 변환한다", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<html>upstream error</html>", { status: 502 }),
    );
    const { api } = await import("./api");
    await expect(api("/orders")).rejects.toMatchObject({
      message: "요청을 처리하지 못했습니다.",
      status: 502,
      code: "HTTP_ERROR",
    });
  });
  it("CSRF 발급 실패 시 변경 API를 호출하지 않는다", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 400));
    const { api } = await import("./api");
    await expect(api("/orders", {})).rejects.toThrow("보안 토큰");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("로그인 후 토큰을 갱신하고 서버 사용자 정보를 반환한다", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ token: "before", header: "X-CSRF-TOKEN" }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json({ token: "after", header: "X-CSRF-TOKEN" }))
      .mockResolvedValueOnce(json({ username: "admin", roles: ["ADMIN"] }));
    const { login } = await import("./api");
    expect(await login("admin", "test only & +")).toEqual({
      username: "admin",
      roles: ["ADMIN"],
    });
    const loginRequest = fetchMock.mock.calls[1][1];
    expect(loginRequest.headers["X-CSRF-TOKEN"]).toBe("before");
    expect(new URLSearchParams(loginRequest.body).get("password")).toBe(
      "test only & +",
    );
    expect(fetchMock.mock.calls[2][0]).toBe("/api/auth/csrf");
    expect(fetchMock.mock.calls[3][0]).toBe("/api/auth/me");
  });
});

it("동시 변경 요청은 CSRF 발급을 하나로 합친다", async () => {
  let release!: (r: Response) => void;
  fetchMock.mockImplementation((path) => path === "/api/auth/csrf" ? new Promise<Response>(r => {release=r;}) : Promise.resolve(json({id:1})));
  const {api}=await import("./api");
  const first=api("/products",{}),second=api("/orders",{});
  expect(fetchMock).toHaveBeenCalledTimes(1);
  release(json({token:"shared",header:"X-CSRF-TOKEN"}));
  await Promise.all([first,second]);
  expect(fetchMock.mock.calls.filter(([p]) => p === "/api/auth/csrf")).toHaveLength(1);
});
it("만료된 변경 요청의 403은 세션 확인 후 로그인 만료로 전환하고 재전송하지 않는다", async () => {
  fetchMock.mockResolvedValueOnce(json({token:"old",header:"X-CSRF-TOKEN"})).mockResolvedValueOnce(json({code:"FORBIDDEN"},403)).mockResolvedValueOnce(json({},401));
  const listener=vi.fn();window.addEventListener("session-expired",listener);
  try {
    const {api}=await import("./api");
    await expect(api("/sales",{requestKey:"same"})).rejects.toMatchObject({status:401,code:"AUTH_REQUIRED"});
    expect(listener).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls.filter(([p])=>p==="/api/sales")).toHaveLength(1);
  } finally {window.removeEventListener("session-expired",listener);}
});
it("실제 권한 오류 403은 정상 세션을 로그아웃시키지 않는다", async () => {
  fetchMock.mockResolvedValueOnce(json({message:"권한 없음",code:"FORBIDDEN"},403)).mockResolvedValueOnce(json({username:"admin",roles:["ADMIN"]}));
  const listener=vi.fn();window.addEventListener("session-expired",listener);
  try {const {api}=await import("./api"); await expect(api("/users")).rejects.toMatchObject({status:403,code:"FORBIDDEN"});expect(listener).not.toHaveBeenCalled();}
  finally {window.removeEventListener("session-expired",listener);}
});
it.each([200,401])("재로그인 전에 보낸 느린 응답 %s은 새 세션과 캐시 결과를 바꾸지 않는다", async (status) => {
  let release!: (r:Response)=>void;
  fetchMock.mockImplementation(path => path==="/api/slow" ? new Promise<Response>(r=>{release=r;}) : Promise.resolve(path==="/api/auth/me" ? json({username:"admin",roles:["ADMIN"]}) : path==="/api/auth/login" ? new Response(null,{status:204}) : json({token:"new",header:"X-CSRF-TOKEN"})));
  const listener=vi.fn();window.addEventListener("session-expired",listener);
  try {
    const {api,login}=await import("./api");const old=api("/slow");const rejected=expect(old).rejects.toMatchObject({code:"SESSION_CHANGED"});
    await login("admin","test-only");release(json({private:"old"},status));await rejected;
    expect(listener).not.toHaveBeenCalled();
    expect(await api("/auth/me")).toMatchObject({username:"admin"});
  } finally {window.removeEventListener("session-expired",listener);}
});
it("변경 응답 유실은 실패 확정 대신 결과 확인을 안내하고 자동 재전송하지 않는다", async () => {
 fetchMock.mockResolvedValueOnce(json({token:"test",header:"X-CSRF-TOKEN"})).mockRejectedValueOnce(new TypeError("connection reset"));
 const {api}=await import("./api");await expect(api("/sales",{requestKey:"stable"})).rejects.toMatchObject({status:0,code:"OUTCOME_UNKNOWN",message:expect.stringContaining("처리 결과를 확인")});
 expect(fetchMock.mock.calls.filter(([p])=>p==="/api/sales")).toHaveLength(1);
});
it("조회 연결 실패는 재조회 안내를 표시한다", async()=>{
 fetchMock.mockRejectedValueOnce(new TypeError("offline")); const {api}=await import("./api");await expect(api("/products")).rejects.toMatchObject({status:0,code:"NETWORK_ERROR"});
});
it("휴면 서버의 502·503은 CSRF GET만 재시도하고 로그인 POST는 한 번 보낸다",async()=>{
 vi.useFakeTimers();
 fetchMock.mockResolvedValueOnce(json({},502)).mockResolvedValueOnce(json({},503)).mockResolvedValueOnce(json({token:"ready",header:"X-CSRF-TOKEN"})).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(json({token:"after",header:"X-CSRF-TOKEN"})).mockResolvedValueOnce(json({username:"admin",roles:["ADMIN"]}));
 try {
  const {login}=await import("./api");const pending=login("admin","test-only");
  await vi.advanceTimersByTimeAsync(4000);await expect(pending).resolves.toMatchObject({username:"admin"});
  expect(fetchMock.mock.calls.filter(([p])=>p==="/api/auth/login")).toHaveLength(1);
  expect(fetchMock.mock.calls.filter(([p])=>p==="/api/auth/csrf")).toHaveLength(4);
 }finally{vi.useRealTimers();}
});
it("서버가 2분 동안 준비되지 않으면 종료하고 비밀번호 요청을 보내지 않는다",async()=>{
 vi.useFakeTimers();fetchMock.mockResolvedValue(json({},503));
 try {const {login}=await import("./api");const pending=expect(login("admin","test-only")).rejects.toThrow("서버 연결을 기다렸지만");await vi.advanceTimersByTimeAsync(120000);await pending;expect(fetchMock.mock.calls.some(([p])=>p==="/api/auth/login")).toBe(false);}
 finally{vi.useRealTimers();}
});
it("응답 없는 토큰 요청을 12초에 중단하고 안전한 GET만 재시도한다",async()=>{
 vi.useFakeTimers();let tries=0;
 fetchMock.mockImplementation((_path,options)=>{tries++;if(tries<3)return new Promise((_r,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError'))));return Promise.resolve(json({token:'ready',header:'X-CSRF-TOKEN'}));});
 try {const {token}=await import('./api');const pending=token();await vi.advanceTimersByTimeAsync(28000);await pending;expect(tries).toBe(3);expect(fetchMock.mock.calls.every(([p])=>p==='/api/auth/csrf')).toBe(true);}
 finally{vi.useRealTimers();}
});
