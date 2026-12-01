import { useRef, useState } from "react";
import { sessionRevision } from "../api";
import { useQueryClient } from "@tanstack/react-query";
export function useTask() {
  const running = useRef(false);
  const client = useQueryClient(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [message, setMessage] = useState("");
  async function run(task: () => Promise<unknown>, message = "처리했습니다.") {
    if (running.current) return;
    running.current = true;
    const expected = sessionRevision();
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      await task();
      if (expected !== sessionRevision()) return;
      await client.invalidateQueries();
      if (expected === sessionRevision()) setMessage(message);
    } catch (e) {
      if (expected === sessionRevision()) setError(e);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, error, message, run, setError };
}
export function useRequestKey() {
  const ref = useRef<{ payload: string; key: string } | null>(null);
  return {
    key: (payload: unknown) => {
      const p = JSON.stringify(payload);
      if (ref.current?.payload !== p)
        ref.current = { payload: p, key: crypto.randomUUID() };
      return ref.current.key;
    },
    reset: () => {
      ref.current = null;
    },
  };
}
