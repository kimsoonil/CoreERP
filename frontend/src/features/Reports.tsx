import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Box,
  Button,
  Alert,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
} from "@mui/material";
import { api, money, today, type SalesReport } from "../api";
import { Heading, ErrorNotice, Loading } from "../components/Common";
function shiftDate(date: string, days: number) {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export default function Reports() {
  const [to, setTo] = useState(today()),
    [from, setFrom] = useState(() => shiftDate(today(), -29)),
    [unit, setUnit] = useState("day"),
    [selectedPeriod, setSelectedPeriod] = useState("");
  const days = (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000;
  const periodError = !from || !to ? "시작일과 종료일을 선택해 주세요." : !Number.isFinite(days) || days < 0 ? "시작일은 종료일보다 늦을 수 없습니다." : days > 365 ? "조회 기간은 양 끝 포함 최대 366일입니다." : "";
  function quickRange(days: number) {
    const end = today();
    setFrom(days === 0 ? end.slice(0, 7) + "-01" : shiftDate(end, 1 - days));
    setTo(end);
  }
  const q = useQuery({
    queryKey: ["sales-report", from, to, unit],
    queryFn: () =>
      api<SalesReport>(
        "/reports/sales?" + new URLSearchParams({ from, to, unit }),
      ),
    enabled: !periodError,
  });
  const rows = q.data?.periods || [],
    total = rows.reduce((n, r) => n + BigInt(r.amount), 0n),
    maximum = rows.reduce(
      (n, r) => (BigInt(r.amount) > n ? BigInt(r.amount) : n),
      1n,
    );
  const selectedRow = rows.find((r) => r.period === selectedPeriod) || rows[rows.length - 1];
  return (
    <Box className="reports-page">
      <Heading
        title="매출 분석"
        description="출고 확정일 기준 · 한국 시간 · 종료일 포함 최대 366일. 출고 취소 거래는 집계에서 제외합니다."
      />
      <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap", gap: 1 }} aria-label="빠른 기간 선택">
        <Button variant="outlined" onClick={() => quickRange(7)}>최근 7일</Button>
        <Button variant="outlined" onClick={() => quickRange(30)}>최근 30일</Button>
        <Button variant="outlined" onClick={() => quickRange(0)}>이번 달</Button>
      </Stack>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          type="date"
          label="시작일"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          type="date"
          label="종료일"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          select
          label="집계 단위"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          sx={{ minWidth: 130 }}
        >
          <MenuItem value="day">일별</MenuItem>
          <MenuItem value="month">월별</MenuItem>
        </TextField>
      </Stack>
      {periodError ? <Alert severity="warning" role="alert" sx={{ mb: 3 }}>{periodError}</Alert> : q.error ? <ErrorNotice error={q.error}/> : q.isPending ? (
        <Loading />
      ) : (
        <>
          <Box className="metric-grid">
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography color="text.secondary">기간 출고 매출</Typography>
              <Typography variant="h4" sx={{ mt: 2 }}>
                {money(total)}
              </Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography color="text.secondary">출고 건수</Typography>
              <Typography variant="h4" sx={{ mt: 2 }}>
                {rows.reduce((n, r) => n + r.shipments, 0)}건
              </Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography color="text.secondary">집계 상품</Typography>
              <Typography sx={{ mt: 2 }}>
                {q.data?.products.length || 0}종 · 매출 상위 100개 기준
              </Typography>
            </Paper>
          </Box>
          <Paper variant="outlined" sx={{ p: 3, my: 3 }}>
            <Typography variant="h6">기간별 매출</Typography>
            {!rows.length ? (
              <Typography sx={{ py: 5 }}>
                선택한 기간의 출고 매출이 없습니다.
              </Typography>
            ) : (
              <>
                <Typography variant="body2" sx={{ mt: 2 }}>막대를 누르면 해당 기간의 매출을 확인합니다. 차트·표는 좌우로 이동할 수 있습니다.</Typography>
                <div className="sales-chart" role="group" aria-label="기간별 매출 차트">
                  {rows.map((r) => (
                    <button type="button" className="sales-bar"
                      key={r.period}
                      aria-label={r.period + " 매출 " + money(r.amount) + " 출고 " + r.shipments + "건"}
                      aria-pressed={selectedRow?.period === r.period}
                      onClick={() => setSelectedPeriod(r.period)}
                    >
                      <span
                        style={{
                          height:
                            Math.max(
                              2,
                              Number((BigInt(r.amount) * 100n) / maximum),
                            ) + "%",
                        }}
                      />
                      <small>{r.period.slice(5)}</small>
                    </button>
                  ))}
                </div>
                {selectedRow && <Typography role="status" sx={{ mb: 2 }}>선택 기간 {selectedRow.period} · {money(selectedRow.amount)} · 출고 {selectedRow.shipments}건</Typography>}
                <TableContainer tabIndex={0} aria-label="기간별 매출 표">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>기간</TableCell>
                        <TableCell align="right">출고</TableCell>
                        <TableCell align="right">매출</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {rows.map((r) => (
                        <TableRow key={r.period}>
                          <TableCell>{r.period}</TableCell>
                          <TableCell align="right">{r.shipments}건</TableCell>
                          <TableCell align="right">{money(r.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </Paper>
          <Box className="two-grid">
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6">
                상품별 판매량·매출 · 상위 100개
              </Typography>
              <TableContainer tabIndex={0} aria-label="상품별 매출 표">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>순위·상품</TableCell>
                      <TableCell>수량</TableCell>
                      <TableCell align="right">매출</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {q.data?.products.map((r) => (
                      <TableRow key={r.productId}>
                        <TableCell>
                          {r.rank}. {r.name}
                        </TableCell>
                        <TableCell>{r.quantity}</TableCell>
                        <TableCell align="right">{money(r.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6">고객사별 매출 · 상위 100개</Typography>
              <TableContainer tabIndex={0} aria-label="고객사별 매출 표">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>고객사</TableCell>
                      <TableCell>수량</TableCell>
                      <TableCell align="right">매출</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {q.data?.customers.map((r) => (
                      <TableRow key={r.customerId}>
                        <TableCell>{r.name}</TableCell>
                        <TableCell>{r.quantity}</TableCell>
                        <TableCell align="right">{money(r.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Box>
        </>
      )}
    </Box>
  );
}
