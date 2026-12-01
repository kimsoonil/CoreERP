import { test, expect, type Page } from "@playwright/test";
async function login(page: Page, name = "admin") {
  await page.goto("/");
  await page.getByRole("textbox", { name: "아이디", exact: true }).fill(name);
  await page
    .getByLabel(/^비밀번호/)
    .fill(
      name === "admin"
        ? process.env.APP_ADMIN_PASSWORD!
        : process.env.APP_DEMO_PASSWORD!,
    );
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "업무 현황", exact: true }),
  ).toBeVisible();
}
async function choose(
  page: Page,
  label: string,
  text: string,
  search?: string,
) {
  const field = page.getByRole("combobox", { name: label, exact: true });
  await field.click();
  if (search) await field.fill(search);
  await page.getByRole("option", { name: text, exact: true }).click();
}
async function navigate(page: Page, name: string) {
  const toggle = page.getByRole("button", { name: "업무 메뉴 열기", exact: true });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  if ((page.viewportSize()?.width ?? 1280) <= 800) {
    await expect(toggle).toBeVisible();
    await toggle.click();
  }
  await page.getByRole("link", { name, exact: true }).click();
}
for (const {width, delay} of [{width:1280,delay:0},{width:390,delay:0},{width:390,delay:300}]) {
test(`${width}px ${delay ? "API당 300ms 지연 · " : ""}상품 등록 → 발주 승인 → 두 차례 부분 입고 → 판매 예약 → 출고 → 출고 취소`, async ({
  page,
}) => {
  await page.setViewportSize({ width, height: 844 });
  if (delay) await page.route("**/api/**", async route => { await new Promise(r => setTimeout(r, delay)); await route.continue(); });
  const sku = "E2E-" + Date.now(),
    name = "브라우저 검증 부품";
  await login(page);
  const period = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
  }).format(new Date());
  async function salesToday() {
    const response = await page.request.get(
      `/api/reports/sales?from=${period}&to=${period}&unit=day`,
    );
    expect(response.ok()).toBeTruthy();
    return response.json();
  }
  const baseline = await salesToday();
  const baselineAmount = BigInt(baseline.periods[0]?.amount || "0");
  const baselineShipments = baseline.periods[0]?.shipments || 0;
  await navigate(page, "상품 관리");
  await page.getByRole("button", { name: "등록", exact: true }).click();
  await page.getByRole("textbox", { name: "SKU", exact: true }).fill(sku);
  await page.getByRole("textbox", { name: "이름", exact: true }).fill(name);
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await navigate(page, "발주·입고");
  await page.getByRole("button", { name: "발주서 생성", exact: true }).click();
  await choose(page, "대상 창고", "WH-1 · 합성 창고 1");
  await choose(page, "공급업체 선택", "SUP-001 · 합성 공급사 1");
  await choose(page, "추가할 상품 검색", sku + " · " + name, sku);
  await page.getByRole("button", { name: "품목 추가", exact: true }).click();
  await page
    .getByRole("spinbutton", { name: name + " 수량", exact: true })
    .fill("10");
  await page.screenshot({
    path: "test-results/coreerp-purchase-form.png",
    fullPage: true,
  });
  const createDialog = page.getByRole("dialog");
  await expect.poll(() => createDialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.getByRole("button", { name: "발주 저장", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText("작성 중", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "발주 승인", exact: true }).click();
  await page.getByRole("button", { name: "확정", exact: true }).click();
  await page
    .getByRole("spinbutton", { name: name + " 입고 수량", exact: true })
    .fill("11");
  await expect(page.getByRole("button", { name: "입고 확정", exact: true })).toBeDisabled();
  await page.getByRole("spinbutton", { name: name + " 입고 수량", exact: true }).fill("4");
  await page.getByRole("button", { name: "입고 확정", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText("부분 입고", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/coreerp-partial-receipt.png",
    fullPage: true,
  });
  await page
    .getByRole("spinbutton", { name: name + " 입고 수량", exact: true })
    .fill("6");
  await page.getByRole("button", { name: "입고 확정", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText("입고 완료", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await navigate(page, "판매·출고");
  await page
    .getByRole("button", { name: "판매 주문 등록", exact: true })
    .click();
  await choose(page, "대상 창고", "WH-1 · 합성 창고 1");
  await choose(page, "고객사 선택", "CUS-001 · 합성 고객사 1");
  await choose(page, "추가할 상품 검색", sku + " · " + name, sku);
  await page.getByRole("button", { name: "품목 추가", exact: true }).click();
  await page
    .getByRole("spinbutton", { name: name + " 수량", exact: true })
    .fill("3");
  const createdSale = page.waitForResponse(
    (r) => r.url().endsWith("/api/sales") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "주문 예약", exact: true }).click();
  const saleId = (await (await createdSale).json()).id;
  await expect(
    page.getByRole("dialog").getByText("재고 예약", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "출고 확정", exact: true }).click();
  await page.getByRole("button", { name: "확정", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText("출고 완료", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/coreerp-shipment.png",
    fullPage: true,
  });
  const confirmed = await salesToday();
  expect(BigInt(confirmed.periods[0].amount)).toBe(baselineAmount + 3000n);
  expect(confirmed.periods[0].shipments).toBe(baselineShipments + 1);
  expect(
    confirmed.products.find((p: { sku: string }) => p.sku === sku),
  ).toMatchObject({ quantity: 3, amount: "3000" });
  // Visit the real report before cancellation, so the evidence contains this sale.
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await navigate(page, "매출 분석");
  await page.getByLabel("시작일", { exact: true }).fill(period);
  await page.getByLabel("종료일", { exact: true }).fill(period);
  await expect(page.getByRole("row").filter({ hasText: name })).toContainText(
    "3,000",
  );
  await page.screenshot({
    path: "test-results/coreerp-confirmed-sales.png",
    fullPage: true,
  });
  await page.goBack();
  await page
    .getByRole("button", { name: "주문 번호 " + saleId + " 상세 열기", exact: true })
    .click();
  await page.getByRole("button", { name: "출고 취소", exact: true }).click();
  await page.getByRole("button", { name: "확정", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText("취소", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await navigate(page, "창고 재고");
  await page.getByLabel("SKU·상품명 검색", { exact: true }).fill(sku);
  await page.getByRole("button", { name: "검색", exact: true }).click();
  if (width >= 800) {
  await expect(
    page
      .getByRole("row")
      .filter({ hasText: sku })
      .getByRole("gridcell", { name: "10", exact: true }),
  ).toHaveCount(2);
  } else {
    await expect(page.getByRole("row").filter({ hasText: sku })).toBeVisible();
    const stockResponse = await page.request.get("/api/inventory?q=" + encodeURIComponent(sku));
    expect(stockResponse.ok()).toBeTruthy();
    const stock = (await stockResponse.json()).items;
    expect(stock).toHaveLength(1);
    expect(stock[0]).toMatchObject({ onHand: 10, reserved: 0 });
  }
  await navigate(page, "매출 분석");
  await expect(
    page.getByRole("heading", { name: "기간별 매출", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/coreerp-sales.png",
    fullPage: true,
  });
  await navigate(page, "발주·입출고 통계");
  await expect(
    page.getByRole("columnheader", { name: "발주 건수", exact: true }),
  ).toBeVisible();
  const cancelledReport = await salesToday();
  expect(BigInt(cancelledReport.periods[0]?.amount || "0")).toBe(
    baselineAmount,
  );
  expect(cancelledReport.periods[0]?.shipments || 0).toBe(baselineShipments);
  expect(
    cancelledReport.products.some((p: { sku: string }) => p.sku === sku),
  ).toBe(false);
  expect(
    (
      await page.request.get(
        "/api/reports/flows?from=" + period + "&to=" + period,
      )
    ).status(),
  ).toBe(200);
});
}
test("창고 담당자의 메뉴와 API 권한·모바일 레이아웃", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "warehouse");
  const menuToggle = page.getByRole("button", { name: "업무 메뉴 열기", exact: true });
  await expect(menuToggle).toHaveAttribute("aria-expanded", "false");
  await menuToggle.click();
  await expect(page.getByRole("button", { name: "메뉴 닫기", exact: true })).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("link", { name: "사용자 관리", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "발주·입고", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "발주서 생성", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "업무 메뉴 열기", exact: true })).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "업무 메뉴 열기", exact: true }).click();
  expect((await page.request.get("/api/users")).status()).toBe(403);
  await expect(
    page.getByRole("link", { name: "일별 집계 배치", exact: true }),
  ).toHaveCount(0);
  expect((await page.request.get("/api/batches/daily/runs")).status()).toBe(
    403,
  );
  await page.getByRole("button", { name: "메뉴 닫기", exact: true }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: "test-results/coreerp-mobile.png",
    fullPage: true,
  });
});
test("상품 1만 건을 서버 페이지로 탐색하고 검색한다", async ({ page }) => {
  await login(page);
  await page.getByRole("link", { name: "상품 관리", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "상품 SKU-00001 수정 열기", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Go to next page" }).click();
  await expect(
    page.getByRole("button", { name: "상품 SKU-00026 수정 열기", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("코드 또는 이름 검색", { exact: true })
    .fill("SKU-09999");
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "상품 SKU-09999 수정 열기", exact: true }),
  ).toBeVisible();
});

test("320·390px 상품·재고 폼과 매출 차트·기간 오류를 확인한다", async ({ page }) => {
  await login(page);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await navigate(page, "상품 관리");
    await page.getByRole("button", { name: "상품 SKU-00001 수정 열기", exact: true }).click();
    const productDialog = page.getByRole("dialog");
    await expect.poll(() => productDialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole("spinbutton", { name: /^판매가/ }).fill("1.5");
    await productDialog.getByRole("button", { name: "저장", exact: true }).click();
    await expect(productDialog.getByText("0~1,000,000,000 사이의 정수로 입력해 주세요.", { exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/mobile-product-${width}.png`, fullPage: false });
    await productDialog.getByRole("button", { name: "닫기", exact: true }).click();
    await navigate(page, "창고 재고");
    await page.getByRole("button", { name: /재고 상세 열기/ }).first().click();
    const stockDialog = page.getByRole("dialog");
    await expect(stockDialog.getByRole("status")).toContainText("가용 재고");
    await page.getByRole("spinbutton", { name: /^증감 수량/ }).fill("-1000001");
    await page.getByRole("textbox", { name: /^조정 사유/ }).fill("모바일 검증 · 저장하지 않음");
    await stockDialog.getByRole("button", { name: "조정 확정", exact: true }).click();
    await expect(stockDialog.getByText("0이 아닌 정수(±1,000,000 이내)로 입력하세요. 현재고가 예약 수량보다 작아질 수 없습니다.", { exact: true })).toBeVisible();
    await expect.poll(() => stockDialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: `test-results/mobile-stock-${width}.png`, fullPage: false });
    await stockDialog.getByRole("button", { name: "닫기", exact: true }).click();
    await navigate(page, "매출 분석");
    await page.getByRole("button", { name: "최근 30일", exact: true }).click();
    const chart = page.getByRole("group", { name: "기간별 매출 차트", exact: true });
    await chart.getByRole("button").first().click();
    await expect(page.getByRole("status")).toContainText("선택 기간");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/mobile-report-${width}.png`, fullPage: false });
    await page.getByLabel("시작일", { exact: true }).fill("2099-01-01");
    await expect(page.getByRole("alert")).toContainText("시작일은 종료일보다");
    await expect(page.getByText("기간 출고 매출", { exact: true })).toHaveCount(0);
  }
});

test("320·390px 거래처·창고 입력, 감사 상세와 집계 실행·중복 조회를 확인한다", async ({ page }) => {
  await login(page);
  for (const width of [320, 390]) {
    await page.setViewportSize({width, height:844});
    for (const [menu, code] of [["공급업체","SUP-001"], ["고객사","CUS-001"], ["창고 관리","WH-1"]]) {
      await navigate(page, menu);
      await page.getByRole("button", {name:`${menu} ${code} 수정 열기`, exact:true}).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("textbox", {name:/^코드/}).fill("잘못된 코드");
      await dialog.getByRole("textbox", {name:/^이름/}).fill("   ");
      await dialog.getByRole("button", {name:"저장",exact:true}).click();
      await expect(dialog.getByText(/영문·숫자·밑줄/)).toBeVisible();
      await expect(dialog.getByText(/공백만 입력/)).toBeVisible();
      await expect.poll(() => dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
      await expect.poll(() => dialog.evaluate(el => getComputedStyle(el.parentElement!).opacity)).toBe("1");
      await page.screenshot({animations:"disabled",path:`test-results/mobile-${menu === "창고 관리" ? "warehouse" : menu === "공급업체" ? "supplier" : "customer"}-${width}.png`, fullPage:false});
      await dialog.getByRole("button", {name:"닫기",exact:true}).click();
      const search = page.getByRole("textbox", {name:"코드 또는 이름 검색",exact:true});
      await search.fill(code);
      await page.getByRole("button",{name:"검색",exact:true}).click();
      await expect(page.getByRole("button", {name:`${menu} ${code} 수정 열기`,exact:true})).toBeVisible();
      await page.getByRole("button",{name:"검색 초기화",exact:true}).click();
      await expect(search).toHaveValue("");
    }
    await navigate(page,"감사 로그");
    await page.getByRole("button",{name:/감사 기록 .* 상세/}).first().click();
    const audit = page.getByRole("dialog");
    await expect(audit.getByText("감사 기록은 읽기 전용입니다.", {exact:true})).toBeVisible();
    await expect.poll(() => audit.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await expect.poll(() => audit.evaluate(el => getComputedStyle(el.parentElement!).opacity)).toBe("1");
    await page.screenshot({animations:"disabled",path:`test-results/mobile-audit-${width}.png`,fullPage:false});
    await audit.getByRole("button",{name:"닫기",exact:true}).click();
    await navigate(page,"일별 집계 배치");
    const date=await page.getByLabel(/^집계 기준일/).inputValue();
    await page.getByRole("button",{name:"집계 실행",exact:true}).click();
    await expect(page.getByRole("status")).toContainText(/집계 완료|변경 없음/);
    await page.getByRole("button",{name:"집계 실행",exact:true}).click();
    await expect(page.getByRole("status")).toContainText("변경 없음");
    await page.getByRole("button",{name:date+" 집계 상세",exact:true}).click();
    const detail=page.getByRole("dialog");
    await expect(detail.getByText(/출고 매출/)).toBeVisible();
    await expect.poll(() => detail.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await expect.poll(() => detail.evaluate(el => getComputedStyle(el.parentElement!).opacity)).toBe("1");
    await page.screenshot({animations:"disabled",path:`test-results/mobile-batch-detail-${width}.png`,fullPage:false});
    await detail.getByRole("button",{name:"닫기",exact:true}).click();
    await page.getByRole("button",{name:new RegExp(date+" 실행 .* 상세")}).first().click();
    const run=page.getByRole("dialog");
    await expect(run.getByText("집계 실행 이력 상세", {exact:true})).toBeVisible();
    await expect.poll(() => run.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await expect.poll(() => run.evaluate(el => getComputedStyle(el.parentElement!).opacity)).toBe("1");
    await page.screenshot({animations:"disabled",path:`test-results/mobile-batch-run-${width}.png`,fullPage:false});
    await run.getByRole("button",{name:"닫기",exact:true}).click();
    await page.getByLabel("조회 시작일",{exact:true}).fill("2099-01-01");
    await expect(page.getByText("조회 시작일은 종료일보다 늦을 수 없습니다.",{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"최근 7일 · 어제까지",exact:true}).click();
    await expect(page.getByRole("button",{name:date+" 집계 상세",exact:true})).toBeVisible();
    await expect.poll(() => page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
