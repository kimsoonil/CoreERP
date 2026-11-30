import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ServerReadiness from "./ServerReadiness";
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
it("disabled local mode makes no warmup request", () => {
  const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
  render(<ServerReadiness enabled={false}>ERP</ServerReadiness>);
  expect(screen.getByText("ERP")).toBeVisible(); expect(fetcher).not.toHaveBeenCalled();
});
it("only a real API health response opens the app", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('{"status":"ok"}'));
  vi.stubGlobal("fetch", fetcher);
  render(<ServerReadiness enabled>ERP</ServerReadiness>);
  expect(await screen.findByText("ERP")).toBeVisible();
  expect(fetcher).toHaveBeenCalledWith("/api/health", expect.objectContaining({cache:"no-store",signal:expect.any(AbortSignal)}));
});
it("HTML, HTTP errors and invalid health cannot expose the app; manual retry only sends health GET", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(new Response("starting"))
    .mockResolvedValueOnce(new Response("unavailable",{status:503}))
    .mockResolvedValueOnce(new Response('{"status":"starting"}'))
    .mockResolvedValueOnce(new Response('{"status":"ok"}'));
  vi.stubGlobal("fetch", fetcher);
  render(<ServerReadiness enabled>ERP</ServerReadiness>);
  for(let i=0;i<3;i++) fireEvent.click(await screen.findByRole("button",{name:"서버 다시 확인"}));
  expect(await screen.findByText("ERP")).toBeVisible();
  expect(fetcher).toHaveBeenCalledTimes(4);
  for(const [path,options] of fetcher.mock.calls) {expect(path).toBe("/api/health");expect(options.method).toBeUndefined();}
});
it("timeout shows retry and unmount cancels an in-flight probe", async () => {
  vi.useFakeTimers(); const signals:AbortSignal[]=[];
  vi.stubGlobal("fetch", vi.fn((_path, options) => new Promise((_resolve,reject)=>{
    signals.push(options.signal); options.signal.addEventListener("abort",()=>reject(new Error("aborted")));
  })));
  const view=render(<ServerReadiness enabled>ERP</ServerReadiness>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(22000);});
  expect(screen.getByRole("button",{name:"서버 다시 확인"})).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:"서버 다시 확인"}));
  view.unmount(); await act(async()=>{});
  expect(signals.every(s=>s.aborted)).toBe(true);
});
