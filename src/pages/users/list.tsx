import { List, useTable, DateField } from "@refinedev/antd";
import { useGetIdentity, useInvalidate, useNotification } from "@refinedev/core";
import { Button, Input, Popconfirm, Space, Table, Tag } from "antd";
import { useState } from "react";
import { supabaseClient } from "../../providers/supabase-client";

type AdminUser = {
  id: string;
  full_name: string;
  email: string;
  is_seller: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  is_banned: boolean;
};

export const UserList = () => {
  const { tableProps, setFilters, setCurrentPage } = useTable<AdminUser>({
    resource: "admin_users",
    sorters: { initial: [{ field: "created_at", order: "desc" }] },
    syncWithLocation: true,
  });
  const { data: me } = useGetIdentity<{ id: string }>();
  const invalidate = useInvalidate();
  const { open } = useNotification();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const search = (value: string) => {
    const keyword = value.trim();
    setFilters(
      keyword
        ? [
            {
              operator: "or",
              value: [
                { field: "full_name", operator: "contains", value: keyword },
                { field: "email", operator: "contains", value: keyword },
              ],
            },
          ]
        : [],
      "replace",
    );
    setCurrentPage(1);
  };

  const setBanned = async (user: AdminUser, banned: boolean) => {
    setPendingId(user.id);
    const { error } = await supabaseClient.rpc("set_user_banned", {
      target_user_id: user.id,
      banned,
    });
    setPendingId(null);

    if (error) {
      open?.({ type: "error", message: "Gagal mengubah status", description: error.message });
      return;
    }
    open?.({
      type: "success",
      message: banned ? `${user.full_name} diblokir` : `Blokir ${user.full_name} dibuka`,
    });
    invalidate({ resource: "admin_users", invalidates: ["list"] });
  };

  return (
    <List
      title="Pengguna"
      headerButtons={
        <Input.Search
          placeholder="Cari nama atau email"
          allowClear
          onSearch={search}
          style={{ width: 280 }}
        />
      }
    >
      <Table {...tableProps} rowKey="id">
        <Table.Column dataIndex="full_name" title="Nama" sorter />
        <Table.Column dataIndex="email" title="Email" sorter />
        <Table.Column
          dataIndex="is_seller"
          title="Peran"
          render={(isSeller: boolean) =>
            isSeller ? <Tag color="blue">Penjual</Tag> : <Tag>Pembeli</Tag>
          }
        />
        <Table.Column
          dataIndex="created_at"
          title="Terdaftar"
          sorter
          render={(value: string) => <DateField value={value} format="DD MMM YYYY" />}
        />
        <Table.Column
          dataIndex="last_sign_in_at"
          title="Login Terakhir"
          sorter
          render={(value: string | null) =>
            value ? <DateField value={value} format="DD MMM YYYY HH:mm" /> : "-"
          }
        />
        <Table.Column
          dataIndex="is_banned"
          title="Status"
          render={(isBanned: boolean) =>
            isBanned ? <Tag color="red">Diblokir</Tag> : <Tag color="green">Aktif</Tag>
          }
        />
        <Table.Column<AdminUser>
          title="Aksi"
          render={(_, user) =>
            user.id === me?.id ? null : (
              <Space>
                <Popconfirm
                  title={user.is_banned ? "Buka blokir pengguna ini?" : "Blokir pengguna ini?"}
                  description={
                    user.is_banned
                      ? undefined
                      : "Pengguna akan dikeluarkan dan tidak bisa login lagi."
                  }
                  okText={user.is_banned ? "Buka Blokir" : "Blokir"}
                  okButtonProps={{ danger: !user.is_banned }}
                  cancelText="Batal"
                  onConfirm={() => setBanned(user, !user.is_banned)}
                >
                  <Button
                    size="small"
                    danger={!user.is_banned}
                    loading={pendingId === user.id}
                  >
                    {user.is_banned ? "Buka Blokir" : "Blokir"}
                  </Button>
                </Popconfirm>
              </Space>
            )
          }
        />
      </Table>
    </List>
  );
};
