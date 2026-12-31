import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchStats, unlockDashboard, type Range } from "@/lib/api";

const REFRESH_MS = 10_000;

export function useStats(range: Range) {
    return useQuery({
        queryKey: ["stats", range],
        queryFn: () => fetchStats(range),
        placeholderData: keepPreviousData,
        refetchInterval: (query) => (query.state.error ? false : REFRESH_MS),
        retry: false,
    });
}

export function useUnlockDashboard() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: unlockDashboard,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stats"] }),
    });
}