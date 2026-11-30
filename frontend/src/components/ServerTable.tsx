import {
  DataGrid,
  type GridColDef,
  type GridValidRowModel,
} from "@mui/x-data-grid";
import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api, type Page } from "../api";
import { ErrorNotice } from "./Common";
export default function ServerTable<T extends GridValidRowModel>({
  path,
  columns,
  params = "",
  rowId,
}: {
  path: string;
  columns: GridColDef<T>[];
  params?: string;
  rowId?: (row: T) => string | number;
}) {
  const [page, setPage] = useState({ page: 0, pageSize: 25 });
  const q = useQuery({
    queryKey: ["table", path, params, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
      api<Page<T>>(
        path + "?" + params + "&page=" + page.page + "&size=" + page.pageSize,
      ),
  });
  return (
    <>
      <ErrorNotice error={q.error} />
      <DataGrid
        rows={q.data?.items || []}
        columns={columns}
        loading={q.isFetching}
        rowCount={q.data?.total ?? 0}
        paginationMode="server"
        paginationModel={page}
        onPaginationModelChange={setPage}
        pageSizeOptions={[25, 50, 100]}
        density="compact"
        disableColumnSorting
        disableColumnFilter
        localeText={{
          noRowsLabel: "조회된 데이터가 없습니다.",
          noResultsOverlayLabel: "검색 조건에 맞는 데이터가 없습니다.",
          paginationRowsPerPage: "페이지당 행:",
          paginationDisplayedRows: ({ from, to, count }) => `${from.toLocaleString()}–${to.toLocaleString()} / ${count.toLocaleString()}건`,
        }}
        disableRowSelectionOnClick
        getRowId={rowId}
        sx={{ height: 570 }}
      />
    </>
  );
}
