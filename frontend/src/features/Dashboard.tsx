import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Box, Paper, Typography, Button } from "@mui/material";
import { api, can, type User } from "../api";
import { Heading, ErrorNotice } from "../components/Common";
export default function Dashboard({ user }: { user: User }) {
  const q = useQuery({
    queryKey: ["overview"],
    queryFn: () =>
      api<{ products: number; lowStock: number; reserved: number }>(
        "/overview",
      ),
  });
  return (
    <>
      <Heading
        title="업무 현황"
        description="발주부터 입고·재고·출고까지 오늘의 운영 상태를 확인하세요."
      />
      <ErrorNotice error={q.error} />
      <Box className="metric-grid" aria-busy={q.isFetching}>
        {[
          ["사용 중인 상품", q.data?.products, "종"],
          ["안전재고 부족", q.data?.lowStock, "건"],
          ["출고 대기 예약", q.data?.reserved, "개"],
        ].map(([name, n, unit]) => (
          <Paper key={name} variant="outlined" className={name === "안전재고 부족" && Number(n) > 0 ? "metric-card metric-warning" : "metric-card"} sx={{ p: 3 }}>
            <Typography color="text.secondary">{name}</Typography>
            <Typography variant="h4" sx={{ mt: 2 }}>
              {n === undefined ? "—" : Number(n).toLocaleString()}
              <Typography component="span" sx={{ ml: 1 }}>
                {unit}
              </Typography>
            </Typography>
            <Button component={Link} to={name === "사용 중인 상품" ? "/products" : name === "출고 대기 예약" && can(user, "SALES", "WAREHOUSE") ? "/sales" : "/inventory"} size="small" sx={{ mt: 2 }}>{name === "사용 중인 상품" ? "상품 목록 →" : name === "안전재고 부족" ? "재고 확인 →" : "예약 확인 →"}</Button>
          </Paper>
        ))}
      </Box>
      <Paper variant="outlined" className="workflow-panel" sx={{ my: 3, p: 3 }}>
        <Typography variant="h6" component="h2">업무 처리 순서</Typography>
        <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>입고는 현재고를 늘리고, 주문은 가용 재고를 예약합니다. 출고 확정 후 매출에 반영됩니다.</Typography>
        <ol className="workflow-steps">
          <li><strong>01 발주 승인</strong><span>공급업체·품목·수량 확인</span></li>
          <li><strong>02 부분 입고</strong><span>실제 입고 수량만 재고 반영</span></li>
          <li><strong>03 판매 예약</strong><span>가용 재고 확인 후 예약</span></li>
          <li><strong>04 출고 확정</strong><span>재고 차감·매출 반영</span></li>
        </ol>
      </Paper>
      <Typography variant="h6" component="h2" sx={{ mb: 2 }}>업무 바로가기</Typography>
      <Box className="two-grid">
        {[
          {
            title: "창고별 재고",
            text: "현재고·예약·가용 재고와 안전재고 부족을 확인합니다.",
            path: "/inventory",
            visible: true,
          },
          {
            title: "발주·입고",
            text: "발주서를 확인하고 품목별로 입고 수량을 확정합니다.",
            path: "/purchases",
            visible: can(user, "PURCHASE", "WAREHOUSE"),
          },
          {
            title: "판매·출고",
            text: "주문을 등록하고 예약 재고를 출고합니다.",
            path: "/sales",
            visible: can(user, "SALES", "WAREHOUSE"),
          },
          {
            title: "매출 분석",
            text: "기간·상품·고객사별 출고 매출을 확인합니다.",
            path: "/reports",
            visible: can(user, "SALES"),
          },
        ]
          .filter((x) => x.visible)
          .map((x) => (
            <Paper key={x.path} variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6">{x.title}</Typography>
              <Typography color="text.secondary" sx={{ my: 2 }}>
                {x.text}
              </Typography>
              <Button component={Link} to={x.path} variant="outlined">
                열기
              </Button>
            </Paper>
          ))}
      </Box>
    </>
  );
}
