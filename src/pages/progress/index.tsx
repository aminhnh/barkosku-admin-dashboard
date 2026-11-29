import { useQuery } from "@tanstack/react-query";
import { Card, Space, Statistic, Table, Tag, Typography } from "antd";
import { supabaseClient } from "../../providers/supabase-client";

type Progress = {
  user_id: string;
  full_name: string;
  scenario: string;
  searches: number;
  relaxed_searches: number;
  filtered_searches: number;
  viewed_items: number;
  favorites: number;
  chats: number;
  offers: number;
  discussions: number;
  shares: number;
  off_scenario_items: number;
};

// The minimums from SKENARIO_PENGUJIAN.md, Sesi 1.
const STEPS: { key: keyof Progress; title: string; min: number }[] = [
  { key: "relaxed_searches", title: "Cari", min: 2 },
  { key: "viewed_items", title: "Lihat detail", min: 6 },
  { key: "favorites", title: "Favorit", min: 3 },
  { key: "chats", title: "Chat", min: 2 },
  { key: "offers", title: "Penawaran", min: 1 },
];

// Shown but not required: the search page's Filter has no category option, so most
// testers never produce a search with a price filter.
const FILTERED_SEARCH_MIN = 2;

const isComplete = (row: Progress) => STEPS.every((step) => Number(row[step.key]) >= step.min);

const fetchProgress = async () => {
  const { data, error } = await supabaseClient.rpc("admin_session1_progress");
  if (error) throw error;
  return data as Progress[];
};

const countTag = (value: number, min: number) => (
  <Tag color={value >= min ? "green" : "red"}>
    {value}/{min}
  </Tag>
);

export const ProgressPage = () => {
  const progress = useQuery({
    queryKey: ["session1-progress"],
    queryFn: fetchProgress,
    refetchOnWindowFocus: false,
  });
  const rows = progress.data ?? [];
  const completed = rows.filter(isComplete).length;

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Progres Sesi 1
      </Typography.Title>

      <Card>
        <Space size="large" style={{ marginBottom: 16 }}>
          <Statistic title="Akun peserta" value={rows.length} loading={progress.isLoading} />
          <Statistic title="Sudah lengkap" value={`${completed}/${rows.length}`} loading={progress.isLoading} />
        </Space>
        <Typography.Paragraph type="secondary">
          Hanya akun yang dibuat dengan seed/testers.py. Muat ulang halaman untuk data terbaru. "Di luar
          skenario" adalah jumlah barang yang disentuh akun ini (dilihat, difavoritkan, di-chat, ditawar,
          didiskusikan, atau dibagikan) dari kategori yang bukan milik skenarionya. "Cari" adalah pencarian
          yang punya kata kunci, kategori, kondisi, atau harga. "Cari + filter harga" tidak dihitung untuk
          status.
        </Typography.Paragraph>
        {progress.isError ? (
          <Typography.Text type="danger">
            Gagal memuat progres: {(progress.error as Error).message}
          </Typography.Text>
        ) : (
          <Table dataSource={rows} rowKey="user_id" loading={progress.isLoading} pagination={false} scroll={{ x: true }}>
            <Table.Column dataIndex="full_name" title="Akun" fixed="left" />
            <Table.Column dataIndex="scenario" title="Skenario" />
            {STEPS.map((step) => (
              <Table.Column
                key={step.key}
                dataIndex={step.key}
                title={step.title}
                render={(value: number) => countTag(Number(value), step.min)}
              />
            ))}
            <Table.Column
              dataIndex="filtered_searches"
              title="Cari + filter harga"
              render={(value: number) => countTag(Number(value), FILTERED_SEARCH_MIN)}
            />
            <Table.Column dataIndex="searches" title="Semua pencarian" />
            <Table.Column dataIndex="discussions" title="Diskusi" />
            <Table.Column dataIndex="shares" title="Bagikan" />
            <Table.Column
              dataIndex="off_scenario_items"
              title="Di luar skenario"
              render={(value: number) => (Number(value) > 0 ? <Tag color="orange">{value}</Tag> : 0)}
            />
            <Table.Column<Progress>
              title="Status"
              render={(_, row) => (isComplete(row) ? <Tag color="green">Lengkap</Tag> : <Tag>Belum</Tag>)}
            />
          </Table>
        )}
      </Card>
    </Space>
  );
};
