"use client";
// src/shared/uiComponents/dashboardMenuStore.ts
//
// Dashboard (mentee / mentor / senior-mentor) ka sidebar-drawer aur global navbar (ProfileNavbar)
// ke beech ka chhota shared store. Dashboard layout khud ko yahan register karta hai,
// phir navbar ka hamburger button usi dashboard menu ko open/close karta hai.
import { useEffect, useSyncExternalStore } from "react";

type DashboardMenuState = {
  registered: boolean;
  title: string;
  hasUnread: boolean;
  open: boolean;
};

const INITIAL: DashboardMenuState = {
  registered: false,
  title: "",
  hasUnread: false,
  open: false,
};

let state: DashboardMenuState = INITIAL;
let setOpenImpl: ((open: boolean) => void) | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => state;

/** Navbar yahan se dashboard menu ki state padhta hai */
export function useDashboardMenuState(): DashboardMenuState {
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL);
}

/** Navbar ka hamburger isse dashboard menu toggle karta hai */
export function toggleDashboardMenu() {
  setOpenImpl?.(!state.open);
}

/** Dashboard layout isse apna menu navbar ke saath jodta hai */
export function useRegisterDashboardMenu(opts: {
  title: string;
  hasUnread: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const { title, hasUnread, open, setOpen } = opts;

  useEffect(() => {
    setOpenImpl = setOpen;
    state = { ...state, registered: true };
    emit();
    return () => {
      if (setOpenImpl === setOpen) setOpenImpl = null;
      state = INITIAL;
      emit();
    };
  }, [setOpen]);

  useEffect(() => {
    if (
      state.title === title &&
      state.hasUnread === hasUnread &&
      state.open === open
    )
      return;
    state = { ...state, title, hasUnread, open };
    emit();
  }, [title, hasUnread, open]);
}
