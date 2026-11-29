import { useList, type CrudFilter } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { Card, Col, Progress, Row, Skeleton, Space, Statistic, Typography } from "antd";
import { TestingModeCard } from "../../components/testing-mode-card";
import { supabaseClient } from "../../providers/supabase-client";

const PAGE_SIZE = 1000;

type Category = { id: string; parent_id: string | null; name: string };
type CategoryCount = { name: string; count: number };

const useCount = (resource: string, filters: CrudFilter[] = []) => {
  const { result, query } = useList({
    resource,
    filters,
    pagination: { currentPage: 1, pageSize: 1 },
  });
  return { total: result.total, isLoading: query.isLoading };
};

const fetchActiveItemCategoryIds = async () => {
  const ids: string[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabaseClient
      .from("items")
      .select("category_id")
      .eq("status", "active")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    ids.push(...data.map((row) => row.category_id as string));
    if (data.length < PAGE_SIZE) return ids;
  }
};

const fetchItemsPerTopCategory = async (): Promise<CategoryCount[]> => {
  const [{ data: categories, error }, categoryIds] = await Promise.all([
    supabaseClient.from("categories").select("id, parent_id, name"),
    fetchActiveItemCategoryIds(),
  ]);
  if (error) throw error;

  const byId = new Map((categories as Category[]).map((c) => [c.id, c]));
  const topOf = (id: string): Category | undefined => {
    let current = byId.get(id);
    while (current?.parent_id) current = byId.get(current.parent_id);
    return current;
  };

  const counts = new Map<string, number>();
  for (const id of categoryIds) {
    const name = topOf(id)?.name ?? "Tanpa kategori";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
};

const StatCard = ({ title, total, isLoading }: { title: string; total?: number; isLoading: boolean }) => (
  <Card>
    <Statistic title={title} value={total ?? 0} loading={isLoading} />
  </Card>
);

export const DashboardPage = () => {
  const users = useCount("profiles");
  const sellers = useCount("profiles", [{ field: "is_seller", operator: "eq", value: true }]);
  const activeItems = useCount("items", [{ field: "status", operator: "eq", value: "active" }]);
  const soldItems = useCount("items", [{ field: "status", operator: "eq", value: "sold" }]);

  const perCategory = useQuery({
    queryKey: ["dashboard", "items-per-category"],
    queryFn: fetchItemsPerTopCategory,
  });
  const maxCount = perCategory.data?.[0]?.count ?? 1;

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Dashboard
      </Typography.Title>

      <TestingModeCard />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Total Pengguna" {...users} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Penjual" {...sellers} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Iklan Aktif" {...activeItems} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Iklan Terjual" {...soldItems} />
        </Col>
      </Row>

      <Card title="Iklan Aktif per Kategori">
        {perCategory.isLoading ? (
          <Skeleton active />
        ) : perCategory.isError ? (
          <Typography.Text type="danger">Gagal memuat data kategori.</Typography.Text>
        ) : (
          <Space direction="vertical" style={{ width: "100%" }}>
            {perCategory.data?.map(({ name, count }) => (
              <div key={name}>
                <Space style={{ width: "100%", justifyContent: "space-between" }}>
                  <Typography.Text>{name}</Typography.Text>
                  <Typography.Text strong>{count}</Typography.Text>
                </Space>
                <Progress percent={(count / maxCount) * 100} showInfo={false} />
              </div>
            ))}
          </Space>
        )}
      </Card>
    </Space>
  );
};
