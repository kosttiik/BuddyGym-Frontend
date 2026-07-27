import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { setCredentials } from "@/shared/api/auth";
import { ApiError, api } from "@/shared/api/client";
import type {
  AccountState,
  MeResponse,
  Theme,
  User,
  UserProfileResponse,
} from "@/shared/api/types";
import { avatarPath, forgetAvatar } from "@/shared/lib/useAvatar";

export const meKey = ["me"] as const;
export const userKey = (id: number) => ["user", id] as const;

export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: () => api.get<MeResponse>("/me"),
  });
}

export function useUser(id: number) {
  return useQuery({
    queryKey: userKey(id),
    queryFn: () => api.get<UserProfileResponse>(`/users/${id}`),
    enabled: Number.isFinite(id) && id > 0,
    /* a missing or private profile will not appear on retry */
    retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
  });
}

export function useUpdateTheme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (theme: Theme) => api.patch<User>("/me", { theme }),
    onSuccess: (user) => {
      queryClient.setQueryData<MeResponse>(meKey, (prev) => (prev ? { ...prev, user } : undefined));
    },
  });
}

export function useUpdateStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: { status_emoji: string; status_text: string }) =>
      api.patch<User>("/me", status),
    onSuccess: (user) => {
      queryClient.setQueryData<MeResponse>(meKey, (prev) => (prev ? { ...prev, user } : undefined));
    },
  });
}

function useSetMeUser() {
  const queryClient = useQueryClient();
  return (user: User) => {
    forgetAvatar(avatarPath(user.id));
    queryClient.setQueryData<MeResponse>(meKey, (prev) => (prev ? { ...prev, user } : undefined));
  };
}

export function useUpdateProfile() {
  const setUser = useSetMeUser();
  return useMutation({
    mutationFn: (profile: { first_name: string; username: string }) =>
      api.patch<User>("/me", profile),
    onSuccess: setUser,
  });
}

export function useSetCredentials() {
  const setUser = useSetMeUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: { username: string; password: string; current_password: string }) =>
      setCredentials(credentials.username, credentials.password, credentials.current_password),
    onSuccess: (response) => {
      setUser(response.user);
      queryClient.setQueryData<MeResponse>(meKey, (prev) =>
        prev
          ? {
              ...prev,
              account: { ...prev.account, web_login_enabled: true },
            }
          : undefined,
      );
    },
  });
}

export function useUploadMyAvatar() {
  const setUser = useSetMeUser();
  return useMutation({
    mutationFn: (photo: File) => {
      const form = new FormData();
      form.append("photo", photo);
      return api.putForm<User>("/me/avatar", form);
    },
    onSuccess: setUser,
  });
}

export function useDeleteMyAvatar() {
  const setUser = useSetMeUser();
  return useMutation({
    mutationFn: () => api.del<User>("/me/avatar"),
    onSuccess: setUser,
  });
}

export function useSetAccountState() {
  const queryClient = useQueryClient();
  return (account: AccountState) => {
    queryClient.setQueryData<MeResponse>(meKey, (prev) =>
      prev ? { ...prev, account } : undefined,
    );
  };
}
