import type { CrudFilter, DataProvider } from "@refinedev/core";
import { dataProvider as supabaseDataProvider } from "@refinedev/supabase";
import { supabaseClient } from "./supabase-client";

const base = supabaseDataProvider(supabaseClient);

// admin_users is a function (it reads auth.users), so its list goes through rpc().
// The users page only sends an "or" of "contains" filters for its search box.
const orFilter = (filters: CrudFilter[]) =>
  filters
    .flatMap((filter) => (filter.operator === "or" ? filter.value : [filter]))
    .map((filter) => {
      if (!("field" in filter)) return null;
      const keyword = String(filter.value).replace(/[,()%]/g, " ");
      return `${filter.field}.ilike.%${keyword}%`;
    })
    .filter(Boolean)
    .join(",");

export const dataProvider: DataProvider = {
  ...base,
  getList: async (params) => {
    if (params.resource !== "admin_users") return base.getList(params);

    const { currentPage = 1, pageSize = 10 } = params.pagination ?? {};
    let query = supabaseClient.rpc("admin_users", {}, { count: "exact" }).select("*");
    const or = orFilter(params.filters ?? []);
    if (or) query = query.or(or);
    for (const sorter of params.sorters ?? []) {
      query = query.order(sorter.field, { ascending: sorter.order === "asc" });
    }
    const from = (currentPage - 1) * pageSize;
    const { data, count, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    return { data: (data ?? []) as never[], total: count ?? 0 };
  },
};
