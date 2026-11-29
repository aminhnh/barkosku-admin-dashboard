import { useNotification } from "@refinedev/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, InputNumber, Space, Statistic, Switch, Table, Typography } from "antd";
import { useState } from "react";
import { supabaseClient } from "../../providers/supabase-client";

type Rating = {
  user_id: string;
  item_id: string;
  is_relevant: boolean;
  rank: number;
  model_version: string | null;
  updated_at: string;
  profiles: { full_name: string } | null;
  items: { title: string } | null;
};

type AccountPrecision = {
  user_id: string;
  full_name: string;
  person: string;
  scenario: string;
  rated: number;
  relevant: number;
  precision: number;
};

type GroupAverage = { key: string; accounts: number; precision: number };

// Test accounts are named "Name (S1)" ... "Name (S3)" (see SKENARIO_PENGUJIAN.md).
const parseAccountName = (fullName: string) => {
  const match = fullName.match(/^(.*?)\s*\(S(\d+)\)\s*$/i);
  return match ? { person: match[1].trim(), scenario: `S${match[2]}` } : { person: fullName, scenario: "-" };
};

const averageBy = (accounts: AccountPrecision[], key: (a: AccountPrecision) => string): GroupAverage[] => {
  const groups = new Map<string, AccountPrecision[]>();
  for (const account of accounts) {
    groups.set(key(account), [...(groups.get(key(account)) ?? []), account]);
  }
  return [...groups.entries()]
    .map(([groupKey, rows]) => ({
      key: groupKey,
      accounts: rows.length,
      precision: rows.reduce((sum, r) => sum + r.precision, 0) / rows.length,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
};

const fetchSessionOpen = async () => {
  const { data, error } = await supabaseClient.from("app_settings").select("rating_session_open").single();
  if (error) throw error;
  return data.rating_session_open as boolean;
};

const fetchRatings = async () => {
  const { data, error } = await supabaseClient
    .from("recommendation_ratings")
    .select("user_id, item_id, is_relevant, rank, model_version, updated_at, profiles(full_name), items(title)")
    .order("user_id")
    .order("rank");
  if (error) throw error;
  return data as unknown as Rating[];
};

// Each participant's ratings are already ordered by rank, so the first N are their top N.
// A participant shown fewer than N items is divided by what they were shown, not by N.
const precisionAtN = (ratings: Rating[], n: number): AccountPrecision[] => {
  const byUser = new Map<string, Rating[]>();
  for (const rating of ratings) {
    byUser.set(rating.user_id, [...(byUser.get(rating.user_id) ?? []), rating]);
  }
  return [...byUser.entries()].map(([userId, rows]) => {
    const top = rows.slice(0, n);
    const relevant = top.filter((r) => r.is_relevant).length;
    const fullName = rows[0].profiles?.full_name ?? userId;
    return {
      user_id: userId,
      full_name: fullName,
      ...parseAccountName(fullName),
      rated: top.length,
      relevant,
      precision: top.length ? relevant / top.length : 0,
    };
  });
};

const downloadCsv = (ratings: Rating[]) => {
  const cell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["account", "participant", "scenario", "user_id", "rank", "item", "item_id", "is_relevant", "model_version", "rated_at"],
    ...ratings.map((r) => {
      const name = r.profiles?.full_name ?? r.user_id;
      const { person, scenario } = parseAccountName(name);
      return [
        name, person, scenario, r.user_id, r.rank, r.items?.title, r.item_id, r.is_relevant, r.model_version, r.updated_at,
      ];
    }),
  ];
  const csv = "﻿" + rows.map((row) => row.map(cell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: "recommendation_ratings.csv" }).click();
  URL.revokeObjectURL(url);
};

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

export const RatingsPage = () => {
  const queryClient = useQueryClient();
  const { open } = useNotification();
  const [n, setN] = useState(10);
  const [isSaving, setIsSaving] = useState(false);

  const session = useQuery({ queryKey: ["ratings", "session"], queryFn: fetchSessionOpen });
  const ratings = useQuery({ queryKey: ["ratings", "list"], queryFn: fetchRatings, refetchOnWindowFocus: false });

  const setSessionOpen = async (value: boolean) => {
    setIsSaving(true);
    const { error } = await supabaseClient
      .from("app_settings")
      .update({ rating_session_open: value, updated_at: new Date().toISOString() })
      .eq("id", true);
    setIsSaving(false);
    if (error) {
      open?.({ type: "error", message: "Gagal mengubah sesi", description: error.message });
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["ratings", "session"] });
  };

  const accounts = precisionAtN(ratings.data ?? [], n);
  const perScenario = averageBy(accounts, (a) => a.scenario);
  const perPerson = averageBy(accounts, (a) => a.person);
  // The headline number averages people, not accounts: each person's 3 accounts aren't independent.
  const average = perPerson.length ? perPerson.reduce((sum, p) => sum + p.precision, 0) / perPerson.length : 0;
  const groupColumns = (title: string) => [
    <Table.Column key="key" dataIndex="key" title={title} />,
    <Table.Column key="accounts" dataIndex="accounts" title="Akun" />,
    <Table.Column
      key="precision"
      dataIndex="precision"
      title={`Rata-rata Precision@${n}`}
      render={(value: number) => percent(value)}
    />,
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Penilaian Rekomendasi
      </Typography.Title>

      <Card>
        <Space size="middle">
          <Switch
            checked={session.data ?? false}
            loading={session.isLoading || isSaving}
            onChange={setSessionOpen}
          />
          <Typography.Text>
            {session.data
              ? "Sesi penilaian dibuka: tombol Relevan/Tidak tampil di Beranda."
              : "Sesi penilaian ditutup: tombol tidak tampil di aplikasi."}
          </Typography.Text>
        </Space>
      </Card>

      <Card
        title={
          <Space>
            Precision@
            <InputNumber min={1} max={20} value={n} onChange={(value) => setN(value ?? 10)} size="small" />
          </Space>
        }
        extra={
          <Button onClick={() => downloadCsv(ratings.data ?? [])} disabled={!ratings.data?.length}>
            Unduh CSV
          </Button>
        }
      >
        <Space size="large" style={{ marginBottom: 16 }}>
          <Statistic title="Peserta" value={perPerson.length} loading={ratings.isLoading} />
          <Statistic title="Akun" value={accounts.length} loading={ratings.isLoading} />
          <Statistic
            title={`Rata-rata Precision@${n} (per peserta)`}
            value={percent(average)}
            loading={ratings.isLoading}
          />
        </Space>
        <Typography.Paragraph type="secondary">
          Skenario dan peserta dibaca dari nama akun berformat "Nama (S1)". Akun tanpa format itu masuk ke
          skenario "-".
        </Typography.Paragraph>

        <Typography.Title level={5}>Per skenario</Typography.Title>
        <Table dataSource={perScenario} rowKey="key" loading={ratings.isLoading} pagination={false}>
          {groupColumns("Skenario")}
        </Table>

        <Typography.Title level={5} style={{ marginTop: 24 }}>
          Per peserta
        </Typography.Title>
        <Table dataSource={perPerson} rowKey="key" loading={ratings.isLoading} pagination={false}>
          {groupColumns("Peserta")}
        </Table>

        <Typography.Title level={5} style={{ marginTop: 24 }}>
          Per akun
        </Typography.Title>
        <Table
          dataSource={accounts}
          rowKey="user_id"
          loading={ratings.isLoading}
          pagination={false}
        >
          <Table.Column dataIndex="person" title="Peserta" />
          <Table.Column dataIndex="scenario" title="Skenario" />
          <Table.Column dataIndex="rated" title={`Dinilai (top ${n})`} />
          <Table.Column dataIndex="relevant" title="Relevan" />
          <Table.Column
            dataIndex="precision"
            title={`Precision@${n}`}
            render={(value: number) => percent(value)}
          />
        </Table>
      </Card>
    </Space>
  );
};
