import { Component, type ReactNode } from "react";
import { Alert, Box, Button, Typography } from "@mui/material";

/** Keep an interrupted lazy-page load from leaving the entire workspace blank. */
export default class RecoveryBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Box component="main" sx={{ maxWidth: 560, mx: "auto", px: 3, py: 8 }}>
      <Typography component="h1" variant="h5" gutterBottom>화면을 다시 열어 주세요</Typography>
      <Alert severity="warning">새 버전 배포나 연결 오류로 화면을 열지 못했습니다. 새로 고친 뒤 마지막 처리 결과를 확인해 주세요. 진행 중인 업무를 자동으로 다시 실행하지 않습니다.</Alert>
      <Button component="a" href={window.location.pathname + window.location.search} variant="contained" sx={{ mt: 3 }}>화면 다시 열기</Button>
    </Box>;
  }
}
