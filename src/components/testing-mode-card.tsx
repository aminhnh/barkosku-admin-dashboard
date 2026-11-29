import { useNotification } from "@refinedev/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, Space, Switch, Typography } from "antd";
import { useState } from "react";
import { supabaseClient } from "../providers/supabase-client";

const QUERY_KEY = ["app_settings", "testing_mode"];

const fetchTestingMode = async () => {
  const { data, error } = await supabaseClient.from("app_settings").select("testing_mode").single();
  if (error) throw error;
  return data.testing_mode as boolean;
};

export const TestingModeCard = () => {
  const queryClient = useQueryClient();
  const { open } = useNotification();
  const [isSaving, setIsSaving] = useState(false);
  const testingMode = useQuery({ queryKey: QUERY_KEY, queryFn: fetchTestingMode });

  const setTestingMode = async (value: boolean) => {
    setIsSaving(true);
    const { error } = await supabaseClient
      .from("app_settings")
      .update({ testing_mode: value, updated_at: new Date().toISOString() })
      .eq("id", true);
    setIsSaving(false);
    if (error) {
      open?.({ type: "error", message: "Gagal mengubah mode pengujian", description: error.message });
      return;
    }
    queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  };

  return (
    <Card>
      <Space size="middle">
        <Switch
          checked={testingMode.data ?? false}
          loading={testingMode.isLoading || isSaving}
          onChange={setTestingMode}
        />
        <Typography.Text>
          {testingMode.data
            ? "Mode pengujian aktif: aplikasi melewati onboarding dan langsung membuka halaman Masuk."
            : "Mode pengujian nonaktif: aplikasi menampilkan onboarding seperti biasa."}
        </Typography.Text>
      </Space>
    </Card>
  );
};
