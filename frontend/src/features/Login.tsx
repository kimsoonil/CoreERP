import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, Box, Button, Paper, TextField, Typography } from "@mui/material";
import { login, type User } from "../api";
import { ErrorNotice } from "../components/Common";
export default function Login({ done }: { done: (u: User) => void }) {
  const running = useRef(false);
  const {
      register,
      handleSubmit,
      setValue,
      formState: { isSubmitting, errors },
    } = useForm<{ username: string; password: string }>({
      defaultValues: { username: "admin", password: "" },
      mode: "onBlur",
    }),
    [error, setError] = useState<unknown>(null);
  return (
    <main className="login">
      <section>
        <header className="login-heading">
          <Typography component="h1" className="login-wordmark">CoreERP</Typography>
          <Typography component="p" className="login-subtitle">구매부터 출고까지, 업무의 흐름을 잇습니다.</Typography>
        </header>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6">업무 계정 로그인</Typography>
          <Box
            component="form"
            onSubmit={handleSubmit(async (values) => {
              if (running.current) return;
              running.current = true;
              setError(null);
              try {
                done(await login(values.username, values.password));
              } catch (e) {
                setError(e);
              } finally { running.current = false; }
            })}
            sx={{ display: "grid", gap: 2, mt: 3 }}
          >
            <TextField
              label="아이디"
              autoComplete="username"
              slotProps={{ htmlInput: { maxLength: 40, autoCapitalize: "none", spellCheck: false } }}
              error={!!errors.username}
              helperText={errors.username?.message}
              {...register("username", {
                required: "아이디를 입력해 주세요.",
                maxLength: { value: 40, message: "아이디는 최대 40자입니다." },
                pattern: { value: /^[A-Za-z0-9_-]+$/, message: "아이디는 영문·숫자·밑줄·하이픈만 사용할 수 있습니다." },
              })}
              onInput={(e) => {
                if (!(e.nativeEvent as InputEvent).isComposing) {
                  const input = e.target as HTMLInputElement;
                  setValue("username", input.value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40), { shouldValidate: true });
                }
              }}
              onCompositionEnd={(e) => setValue("username", (e.target as HTMLInputElement).value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40), { shouldValidate: true })}
              required
            />
            <TextField
              label="비밀번호"
              type="password"
              autoComplete="current-password"
              slotProps={{ htmlInput: { maxLength: 40, autoCapitalize: "none", spellCheck: false } }}
              error={!!errors.password}
              helperText={errors.password?.message || "영문·숫자·밑줄(_), 하이픈(-) · 최대 40자"}
              {...register("password", {
                required: "비밀번호를 입력해 주세요.",
                maxLength: { value: 40, message: "비밀번호는 최대 40자입니다." },
                pattern: { value: /^[A-Za-z0-9_-]+$/, message: "비밀번호는 영문·숫자·밑줄·하이픈만 사용할 수 있습니다." },
              })}
              required
            />
            {isSubmitting && <Alert severity="info" role="status">서버 응답을 기다리고 있습니다. 무료 서버의 휴면 해제에는 최대 2분이 걸릴 수 있습니다. 로그인 버튼을 다시 누르지 않아도 됩니다.</Alert>}
            <ErrorNotice error={error} />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={isSubmitting}
            >
              {isSubmitting ? "로그인 중…" : "로그인"}
            </Button>
          </Box>
        </Paper>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
          계정별 업무 권한이 적용됩니다. 공개 회원가입은 제공하지 않습니다.
        </Typography>
      </section>
      <aside>
        <span>OPERATIONS, CONNECTED.</span>
        <h2>
          발주를 확인하고
          <br />
          재고를 지키며
          <br />
          정확하게 출고합니다.
        </h2>
        <div className="process">
          <span>구매 발주</span>
          <span>부분 입고</span>
          <span>재고 예약</span>
          <span>출고 확정</span>
        </div>
      </aside>
    </main>
  );
}
