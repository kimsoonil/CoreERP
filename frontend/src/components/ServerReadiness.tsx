import { useEffect, useState, type ReactNode } from "react";
import { Alert, Box, Button, CircularProgress, Typography } from "@mui/material";

export default function ServerReadiness({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 22000);
    setState("waiting");
    fetch("/api/health", { signal: controller.signal, cache: "no-store" })
      .then(async r => {
        if (!r.ok || (await r.json()).status !== "ok") throw new Error("Not ready");
        if (!controller.signal.aborted) setState("ready");
      })
      .catch(() => { if (!cancelled) setState("failed"); })
      .finally(() => clearTimeout(timer));
    return () => { cancelled = true; controller.abort(); clearTimeout(timer); };
  }, [enabled, run]);
  if (!enabled || state === "ready") return children;
  return <Box component="main" sx={{ maxWidth: 520, mx: "auto", px: 3, py: 10 }}>
    <Typography variant="h5" component="h1" gutterBottom>CoreERP 서버 연결</Typography>
    <Typography sx={{ mb: 3 }}>무료 데모 서버는 사용하지 않으면 잠듭니다. 첫 접속에는 약 1분이 걸릴 수 있습니다.</Typography>
    {state === "waiting" ? <Box role="status"><CircularProgress size={24} /><Typography>서버 응답을 기다리고 있습니다…</Typography></Box> : <>
      <Alert severity="info">아직 연결되지 않았습니다. 서버가 시작 중이거나 일시적으로 이용할 수 없습니다. 잠시 후 다시 확인해 주세요.</Alert>
      <Button variant="contained" sx={{ mt: 2 }} onClick={() => setRun(n => n + 1)}>서버 다시 확인</Button>
    </>}
  </Box>;
}
