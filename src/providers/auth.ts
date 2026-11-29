import { AuthProvider } from "@refinedev/core";
import { supabaseClient } from "./supabase-client";

const NOT_ADMIN_ERROR = {
  name: "Akses ditolak",
  message: "Akun ini bukan admin.",
};

const isAdmin = async () => {
  const { data, error } = await supabaseClient.rpc("is_admin");
  return !error && data === true;
};

const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error };
    }

    if (!data.user) {
      return {
        success: false,
        error: { name: "Login gagal", message: "Email atau password salah." },
      };
    }

    if (!(await isAdmin())) {
      await supabaseClient.auth.signOut();
      return { success: false, error: NOT_ADMIN_ERROR };
    }

    return { success: true, redirectTo: "/" };
  },
  logout: async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      return {
        success: false,
        error,
      };
    }

    return {
      success: true,
      redirectTo: "/",
    };
  },
  onError: async (error) => {
    console.error(error);
    return { error };
  },
  check: async () => {
    const { data } = await supabaseClient.auth.getSession();

    if (!data.session) {
      return {
        authenticated: false,
        logout: true,
        redirectTo: "/login",
      };
    }

    if (!(await isAdmin())) {
      return {
        authenticated: false,
        error: NOT_ADMIN_ERROR,
        logout: true,
        redirectTo: "/login",
      };
    }

    return { authenticated: true };
  },
  getPermissions: async () => ((await isAdmin()) ? "admin" : null),
  getIdentity: async () => {
    const { data } = await supabaseClient.auth.getUser();

    if (data?.user) {
      return {
        ...data.user,
        name: data.user.email,
      };
    }

    return null;
  },
};

export default authProvider;
