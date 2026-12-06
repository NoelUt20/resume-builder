"use client";

import { useEffect, useState } from "react";

import { uid } from "@/lib/resume";

const STORAGE_KEY = "resume-builder-v1";

export function useResumesStorage(makeInitial) {
  const [resumes, setResumes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let loaded = null;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) loaded = JSON.parse(stored);
    } catch (error) {
      console.error("Failed to load resumes from localStorage", error);
    }
    /* eslint-disable react-hooks/set-state-in-effect -- reading browser storage after mount */
    if (loaded?.resumes?.length) {
      setResumes(loaded.resumes);
      setActiveId(loaded.activeId ?? loaded.resumes[0].id);
    } else {
      const id = uid();
      setResumes([{ id, data: makeInitial() }]);
      setActiveId(id);
    }
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ resumes, activeId }));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaveError(null);
    } catch (error) {
      console.error("Failed to save resumes", error);
      setSaveError(
        "Your changes aren't being saved — your browser is blocking or out of local storage. Use Export JSON to keep a copy."
      );
    }
  }, [resumes, activeId, hydrated]);

  useEffect(() => {
    function handleStorage(e) {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        setResumes(parsed.resumes);
        setActiveId(parsed.activeId);
      } catch (error) {
        console.error("Failed to sync resumes from another tab", error);
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const active = resumes.find((r) => r.id === activeId) ?? resumes[0] ?? null;

  const updateActive = (updater) => {
    setResumes((prev) =>
      prev.map((r) =>
        r.id === active?.id ? { ...r, data: typeof updater === "function" ? updater(r.data) : updater } : r
      )
    );
  };

  const addResume = (data) => {
    const id = uid();
    setResumes((prev) => [...prev, { id, data }]);
    setActiveId(id);
  };

  const removeResume = (id) => {
    if (resumes.length <= 1) return;
    const remaining = resumes.filter((r) => r.id !== id);
    setResumes(remaining);
    if (activeId === id) setActiveId(remaining[0].id);
  };

  return { resumes, active, hydrated, saveError, setActiveId, updateActive, addResume, removeResume };
}
