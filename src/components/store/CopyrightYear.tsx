"use client";

import * as React from "react";

const subscribe = () => () => { };

export function CopyrightYear() {
  const year = React.useSyncExternalStore(
    subscribe,
    () => new Date().getFullYear(),
    () => 2026
  );
  return <span>{year}</span>;
}
