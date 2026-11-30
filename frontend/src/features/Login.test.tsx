import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi, beforeEach } from "vitest";
import { login, ApiError } from "../api";
import Login from "./Login";
vi.mock("../api", async (original) => ({
  ...(await original<typeof import("../api")>()),
  login: vi.fn(),
}));
const signIn = vi.mocked(login);
beforeEach(() => signIn.mockReset());
it("빈 로그인 입력은 인증 요청을 보내지 않는다", async () => {
  const done = vi.fn();
  render(<Login done={done} />);
  await userEvent.click(screen.getByRole("button", { name: "로그인" }));
  expect(signIn).not.toHaveBeenCalled();
  expect(done).not.toHaveBeenCalled();
});
it("인증 실패는 표시하고 수정한 입력으로 다시 로그인할 수 있다", async () => {
  const done = vi.fn();
  signIn
    .mockRejectedValueOnce(
      new ApiError("인증 정보가 잘못되었습니다.", 401, "UNAUTHORIZED"),
    )
    .mockResolvedValueOnce({ username: "sales", roles: ["SALES"] });
  render(<Login done={done} />);
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText(/아이디/));
  await user.type(screen.getByLabelText(/아이디/), "sales");
  await user.type(screen.getByLabelText(/^비밀번호/), "wrong");
  await user.click(screen.getByRole("button", { name: "로그인" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("인증 정보");
  expect(done).not.toHaveBeenCalled();
  await user.clear(screen.getByLabelText(/^비밀번호/));
  await user.type(screen.getByLabelText(/^비밀번호/), "correct");
  await user.click(screen.getByRole("button", { name: "로그인" }));
  await waitFor(() =>
    expect(done).toHaveBeenCalledWith({ username: "sales", roles: ["SALES"] }),
  );
  expect(signIn).toHaveBeenLastCalledWith("sales", "correct");
});
it("로그인 응답을 기다리는 동안 재전송 버튼을 잠근다", async () => {
  let resolve!: (u: { username: string; roles: ["ADMIN"] }) => void;
  signIn.mockReturnValue(
    new Promise((r) => {
      resolve = r;
    }),
  );
  const done = vi.fn();
  render(<Login done={done} />);
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText(/아이디/));
  await user.type(screen.getByLabelText(/아이디/), "admin");
  await user.type(screen.getByLabelText(/^비밀번호/), "test-only");
  await user.click(screen.getByRole("button", { name: "로그인" }));
  expect(screen.getByRole("button", { name: "로그인 중…" })).toBeDisabled();
  resolve({ username: "admin", roles: ["ADMIN"] });
  await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
});
it("기본 아이디와 비밀번호 자동 완성 및 입력 길이를 제공한다", () => {
  render(<Login done={vi.fn()} />);
  expect(screen.getByLabelText(/아이디/)).toHaveValue("admin");
  expect(screen.getByLabelText(/아이디/)).toHaveAttribute("maxlength", "40");
  expect(screen.getByLabelText(/^비밀번호/)).toHaveValue("");
  expect(screen.getByLabelText(/^비밀번호/)).toHaveAttribute("maxlength", "72");
  expect(screen.getByLabelText(/^비밀번호/)).toHaveAttribute("autocomplete", "current-password");
});
it("아이디 붙여넣기와 한글 조합 완료를 검사하고 허용 문자만 유지한다", async () => {
  render(<Login done={vi.fn()} />);
  const user = userEvent.setup();
  const name = screen.getByLabelText(/아이디/);
  await user.clear(name);
  await user.click(name);
  await user.paste("ab 한글.c_1-2");
  expect(name).toHaveValue("abc_1-2");
  fireEvent.compositionStart(name);
  fireEvent.input(name, { target: { value: "ab한글" }, isComposing: true });
  fireEvent.compositionEnd(name);
  expect(name).toHaveValue("ab");
  await user.clear(name);
  await user.paste("a".repeat(60));
  expect(name).toHaveValue("a".repeat(40));
});
it("한글 비밀번호는 변경 없이 오류로 안내하고 인증 요청을 차단한다", async () => {
  render(<Login done={vi.fn()} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^비밀번호/), "잘못된입력");
  await user.click(screen.getByRole("button", { name: "로그인" }));
  expect(await screen.findByText(/비밀번호에 한글이 포함/)).toBeVisible();
  expect(screen.getByLabelText(/^비밀번호/)).toHaveValue("잘못된입력");
  expect(signIn).not.toHaveBeenCalled();
});
it("72바이트를 넘는 다중 바이트 비밀번호는 전송하지 않는다", async () => {
  render(<Login done={vi.fn()} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^비밀번호/), "é".repeat(37));
  await user.click(screen.getByRole("button", { name: "로그인" }));
  expect(await screen.findByText(/UTF-8 기준 최대 72바이트/)).toBeVisible();
  expect(signIn).not.toHaveBeenCalled();
});
