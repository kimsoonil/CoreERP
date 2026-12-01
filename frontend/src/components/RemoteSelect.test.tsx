import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import RemoteSelect from "./RemoteSelect";
import { api } from "../api";
vi.mock("../api", async (original) => ({ ...(await original<typeof import("../api")>()), api: vi.fn() }));
it("선택한 이름을 입력칸에 표시하고 검색과 선택 초기화를 구분한다", async () => {
  const request = vi.mocked(api);
  request.mockResolvedValue({ items: [{ id: 1, code: "WH-1", name: "본사 창고", active: true }], total: 1 });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  function Form() {
    const [value, setValue] = useState<{ id: number; name: string; active: boolean } | null>(null);
    return <RemoteSelect path="/warehouses" label="창고 선택" value={value} onChange={setValue}/>;
  }
  const view = render(<QueryClientProvider client={client}><Form/></QueryClientProvider>);
  const user = userEvent.setup();
  const input = screen.getByRole("combobox", { name: "창고 선택" });
  await user.click(input);
  await user.click(await screen.findByRole("option", { name: "WH-1 · 본사 창고" }));
  expect(input).toHaveValue("WH-1 · 본사 창고");
  expect(request.mock.calls.some(([path]) => path.includes(encodeURIComponent(" · ")))).toBe(false);
  await user.click(screen.getByTitle("Clear"));
  expect(input).toHaveValue("");
  await user.type(input, "본사");
  await waitFor(() => expect(request).toHaveBeenCalledWith("/warehouses?size=50&q=" + encodeURIComponent("본사")));
  view.unmount();
  client.clear();
});
