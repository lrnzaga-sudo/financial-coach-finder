import { useCallback, useEffect, useState } from "react";
import { api, apiEnabled } from "../services/apiClient.js";

/** Pending counts for the admin hub. Null until loaded, and always null without an API. */
export function useAdminOverview() {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!apiEnabled) return;
    api("/admin/overview").then((r) => setData(r.data)).catch(() => {});
  }, []);
  return data;
}

/** Server activity log, in the shape the Activity page already renders. */
export function useAdminActivity() {
  const [entries, setEntries] = useState([]);
  useEffect(() => {
    if (!apiEnabled) return;
    api("/admin/activity")
      .then((r) =>
        setEntries(
          r.data.map((a) => ({
            id: a.id,
            action: a.action,
            targetLabel: `${a.subject.type} #${a.subject.id}`,
            reason: a.note,
            actorEmail: a.admin,
            at: a.at,
          }))
        )
      )
      .catch(() => {});
  }, []);
  return entries;
}

//** A filtered admin list (first 100 rows). `counts` always includes an "all" total. */
export function useAdminList(path, status) {
  const [state, setState] = useState({ items: [], counts: {}, loading: true, error: "" });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!path) {
      setState({ items: [], counts: {}, loading: false, error: "" }); // not an admin: clear and skip
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: "" }));
    (async () => {
      const items = [];
      let counts = {};
      let page = 1;
      let last = 1;
      do {
        const query = new URLSearchParams({ page });
        if (status && status !== "all") query.set("status", status);
        const res = await api(`${path}?${query}`);
        items.push(...res.data);
        counts = res.counts ?? counts;
        last = res.meta?.lastPage ?? res.meta?.last_page ?? 1;
        page += 1;
      } while (page <= last && page <= 4);
      const all = Object.values(counts).reduce((sum, n) => sum + Number(n), 0);
      if (!cancelled) setState({ items, counts: { ...counts, all }, loading: false, error: "" });
    })().catch((err) => !cancelled && setState((s) => ({ ...s, loading: false, error: err.message })));
    return () => {
      cancelled = true;
    };
  }, [path, status, version]);

  return { ...state, reload };
}