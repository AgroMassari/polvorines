import { 
  useGetAuthMe,
  useListUsers,
  useUpdateUserRole,
  getListUsersQueryKey,
  getGetAuthMeQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

export function useCurrentUser() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useGetAuthMe();

  const role = user?.role;
  const isOficial = role === "oficial";
  const isSupervisorOrOficial = role === "supervisor" || role === "oficial";

  return {
    user,
    role,
    isOficial,
    isSupervisorOrOficial,
    isLoading
  };
}
