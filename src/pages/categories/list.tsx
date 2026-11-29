import { List, useModalForm } from "@refinedev/antd";
import { useDelete, useList, type HttpError } from "@refinedev/core";
import { Avatar, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table } from "antd";
import { useMemo } from "react";

type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  icon_key: string | null;
  sort_order: number;
};

type CategoryRow = Category & { children?: CategoryRow[] };

const ICON_KEYS = [
  ...Array.from({ length: 15 }, (_, i) => `category${i + 1}`),
  "category_lainnya",
];

const iconSrc = (key: string | null) => `/category-icons/${key ?? "category_lainnya"}.png`;

const bySortOrder = (a: Category, b: Category) =>
  a.sort_order - b.sort_order || a.name.localeCompare(b.name);

// Postgres foreign_key_violation: the category still has subcategories or listings.
const isInUseError = (error: HttpError) =>
  String(error.statusCode) === "23503" || error.message?.includes("foreign key");

export const CategoryList = () => {
  const { result, query } = useList<Category>({
    resource: "categories",
    pagination: { mode: "off" },
  });
  const categories = result.data;

  const tree = useMemo<CategoryRow[]>(() => {
    const childrenOf = new Map<string, Category[]>();
    for (const c of categories) {
      if (c.parent_id) childrenOf.set(c.parent_id, [...(childrenOf.get(c.parent_id) ?? []), c]);
    }
    return categories
      .filter((c) => !c.parent_id)
      .sort(bySortOrder)
      .map((parent) => {
        const children = (childrenOf.get(parent.id) ?? []).sort(bySortOrder);
        return children.length ? { ...parent, children } : parent;
      });
  }, [categories]);

  const parentOptions = tree.map((c) => ({ value: c.id, label: c.name }));

  const createForm = useModalForm<Category>({
    resource: "categories",
    action: "create",
    successNotification: () => ({ type: "success", message: "Kategori ditambahkan" }),
  });
  const editForm = useModalForm<Category>({
    resource: "categories",
    action: "edit",
    successNotification: () => ({ type: "success", message: "Kategori diperbarui" }),
  });

  const { mutate: remove } = useDelete();
  const deleteCategory = (category: Category) =>
    remove({
      resource: "categories",
      id: category.id,
      successNotification: () => ({ type: "success", message: `"${category.name}" dihapus` }),
      errorNotification: (error) => ({
        type: "error",
        message: "Gagal menghapus kategori",
        description:
          error && isInUseError(error)
            ? "Kategori ini masih punya subkategori atau masih dipakai iklan."
            : error?.message,
      }),
    });

  const openCreate = (parentId?: string) => {
    createForm.show();
    createForm.formProps.form?.setFieldsValue({ parent_id: parentId ?? null, sort_order: 0 });
  };

  return (
    <List
      title="Kategori"
      headerButtons={
        <Button type="primary" onClick={() => openCreate()}>
          Tambah Kategori
        </Button>
      }
    >
      <Table<CategoryRow>
        dataSource={tree}
        loading={query.isLoading}
        rowKey="id"
        pagination={false}
      >
        <Table.Column<CategoryRow>
          title="Nama"
          render={(_, c) => (
            <Space>
              {!c.parent_id && <Avatar shape="square" size={32} src={iconSrc(c.icon_key)} />}
              {c.name}
            </Space>
          )}
        />
        <Table.Column<CategoryRow>
          title="Jumlah Subkategori"
          render={(_, c) => (c.parent_id ? "" : c.children?.length ?? 0)}
        />
        <Table.Column dataIndex="sort_order" title="Urutan" width={90} />
        <Table.Column<CategoryRow>
          title="Aksi"
          render={(_, c) => (
            <Space>
              {!c.parent_id && (
                <Button size="small" onClick={() => openCreate(c.id)}>
                  + Subkategori
                </Button>
              )}
              <Button size="small" onClick={() => editForm.show(c.id)}>
                Ubah
              </Button>
              <Popconfirm
                title={`Hapus "${c.name}"?`}
                description="Kategori yang masih punya subkategori atau dipakai iklan tidak bisa dihapus."
                okText="Hapus"
                okButtonProps={{ danger: true }}
                cancelText="Batal"
                onConfirm={() => deleteCategory(c)}
              >
                <Button size="small" danger>
                  Hapus
                </Button>
              </Popconfirm>
            </Space>
          )}
        />
      </Table>

      <CategoryFormModal
        title="Tambah Kategori"
        modalProps={createForm.modalProps}
        formProps={createForm.formProps}
        parentOptions={parentOptions}
        hasChildren={false}
      />
      <CategoryFormModal
        title="Ubah Kategori"
        modalProps={editForm.modalProps}
        formProps={editForm.formProps}
        parentOptions={parentOptions.filter((o) => o.value !== editForm.id)}
        hasChildren={categories.some((c) => c.parent_id === editForm.id)}
      />
    </List>
  );
};

type CategoryFormModalProps = {
  title: string;
  modalProps: ReturnType<typeof useModalForm<Category>>["modalProps"];
  formProps: ReturnType<typeof useModalForm<Category>>["formProps"];
  parentOptions: { value: string; label: string }[];
  hasChildren: boolean;
};

const CategoryFormModal = ({
  title,
  modalProps,
  formProps,
  parentOptions,
  hasChildren,
}: CategoryFormModalProps) => {
  const parentId = Form.useWatch("parent_id", formProps.form);

  return (
    <Modal {...modalProps} forceRender title={title} okText="Simpan" cancelText="Batal">
      <Form {...formProps} layout="vertical">
        <Form.Item
          label="Nama"
          name="name"
          rules={[{ required: true, whitespace: true, message: "Nama wajib diisi" }]}
        >
          <Input maxLength={50} />
        </Form.Item>
        <Form.Item
          label="Induk"
          name="parent_id"
          extra={
            hasChildren
              ? "Kategori yang punya subkategori harus tetap jadi kategori utama."
              : "Kosongkan untuk kategori utama."
          }
          getValueProps={(value) => ({ value: value ?? undefined })}
          normalize={(value) => value ?? null}
        >
          <Select
            allowClear
            disabled={hasChildren}
            placeholder="Kategori utama"
            options={parentOptions}
          />
        </Form.Item>
        {!parentId && (
          <Form.Item label="Ikon" name="icon_key" extra="Ikon disimpan di aplikasi, jadi hanya bisa memilih ikon yang sudah ada.">
            <Select
              allowClear
              placeholder="Ikon default (Lainnya)"
              options={ICON_KEYS.map((key) => ({
                value: key,
                label: (
                  <Space>
                    <Avatar shape="square" size={20} src={iconSrc(key)} />
                    {key}
                  </Space>
                ),
              }))}
            />
          </Form.Item>
        )}
        <Form.Item label="Urutan" name="sort_order" extra="Angka kecil tampil lebih dulu.">
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
