import { List, useTable, DateField } from "@refinedev/antd";
import { useUpdate, type CrudFilter } from "@refinedev/core";
import { Button, Image, Input, Popconfirm, Select, Space, Table, Tag } from "antd";
import { useState } from "react";

type ItemStatus = "active" | "sold" | "hidden" | "draft" | "deleted";

type AdminItem = {
  id: string;
  title: string;
  price: number;
  status: ItemStatus;
  created_at: string;
  categories: { name: string } | null;
  seller_profiles: { shop_name: string } | null;
  item_photos: { photo_url: string; is_cover: boolean }[];
};

const STATUS_TAGS: Record<ItemStatus, { label: string; color?: string }> = {
  active: { label: "Aktif", color: "green" },
  sold: { label: "Terjual", color: "blue" },
  hidden: { label: "Dinonaktifkan", color: "red" },
  draft: { label: "Draf" },
  deleted: { label: "Dihapus penjual", color: "default" },
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export const ItemList = () => {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<ItemStatus | undefined>();

  const { tableProps, setFilters, setCurrentPage } = useTable<AdminItem>({
    resource: "items",
    meta: {
      select:
        "id, title, price, status, created_at, categories(name), seller_profiles(shop_name), item_photos(photo_url, is_cover)",
    },
    sorters: { initial: [{ field: "created_at", order: "desc" }] },
    syncWithLocation: true,
  });

  const { mutate: update, mutation } = useUpdate();
  const pendingId = mutation.isPending ? mutation.variables?.id : undefined;

  const applyFilters = (nextKeyword: string, nextStatus?: ItemStatus) => {
    const filters: CrudFilter[] = [];
    if (nextKeyword.trim()) {
      filters.push({ field: "title", operator: "contains", value: nextKeyword.trim() });
    }
    if (nextStatus) {
      filters.push({ field: "status", operator: "eq", value: nextStatus });
    }
    setFilters(filters, "replace");
    setCurrentPage(1);
  };

  const setItemStatus = (item: AdminItem, next: ItemStatus) =>
    update({
      resource: "items",
      id: item.id,
      values: { status: next },
      successNotification: {
        type: "success",
        message: next === "hidden" ? `"${item.title}" dinonaktifkan` : `"${item.title}" diaktifkan kembali`,
      },
    });

  return (
    <List
      title="Iklan"
      headerButtons={
        <Space wrap>
          <Select
            placeholder="Semua status"
            allowClear
            style={{ width: 180 }}
            value={status}
            options={Object.entries(STATUS_TAGS).map(([value, { label }]) => ({ value, label }))}
            onChange={(value?: ItemStatus) => {
              setStatus(value);
              applyFilters(keyword, value);
            }}
          />
          <Input.Search
            placeholder="Cari judul iklan"
            allowClear
            style={{ width: 240 }}
            onSearch={(value) => {
              setKeyword(value);
              applyFilters(value, status);
            }}
          />
        </Space>
      }
    >
      <Table {...tableProps} rowKey="id">
        <Table.Column<AdminItem>
          title="Foto"
          width={72}
          render={(_, item) => {
            const cover = item.item_photos.find((p) => p.is_cover) ?? item.item_photos[0];
            return cover ? (
              <Image src={cover.photo_url} width={48} height={48} style={{ objectFit: "cover", borderRadius: 6 }} />
            ) : (
              "-"
            );
          }}
        />
        <Table.Column dataIndex="title" title="Judul" sorter />
        <Table.Column<AdminItem>
          title="Penjual"
          render={(_, item) => item.seller_profiles?.shop_name ?? "-"}
        />
        <Table.Column<AdminItem>
          title="Kategori"
          render={(_, item) => item.categories?.name ?? "-"}
        />
        <Table.Column
          dataIndex="price"
          title="Harga"
          sorter
          render={(value: number) => rupiah.format(value)}
        />
        <Table.Column
          dataIndex="status"
          title="Status"
          render={(value: ItemStatus) => {
            const tag = STATUS_TAGS[value] ?? { label: value };
            return <Tag color={tag.color}>{tag.label}</Tag>;
          }}
        />
        <Table.Column
          dataIndex="created_at"
          title="Dibuat"
          sorter
          render={(value: string) => <DateField value={value} format="DD MMM YYYY" />}
        />
        <Table.Column<AdminItem>
          title="Aksi"
          render={(_, item) => {
            if (item.status === "hidden") {
              return (
                <Popconfirm
                  title="Aktifkan kembali iklan ini?"
                  description="Iklan akan tampil lagi untuk semua pengguna."
                  okText="Aktifkan"
                  cancelText="Batal"
                  onConfirm={() => setItemStatus(item, "active")}
                >
                  <Button size="small" loading={pendingId === item.id}>
                    Aktifkan
                  </Button>
                </Popconfirm>
              );
            }
            if (item.status === "active") {
              return (
                <Popconfirm
                  title="Nonaktifkan iklan ini?"
                  description="Iklan tidak akan tampil lagi untuk pengguna lain."
                  okText="Nonaktifkan"
                  okButtonProps={{ danger: true }}
                  cancelText="Batal"
                  onConfirm={() => setItemStatus(item, "hidden")}
                >
                  <Button size="small" danger loading={pendingId === item.id}>
                    Nonaktifkan
                  </Button>
                </Popconfirm>
              );
            }
            return null;
          }}
        />
      </Table>
    </List>
  );
};
