import type { ReactNode } from "react";

function LauncherIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-7 text-primary"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function DoorIcon() {
  return (
    <LauncherIcon>
      <path d="M2.5 21.5h19M4 21.5V10a8 8 0 0 1 16 0v11.5" />
      <path d="M7.5 21.5V10.5a4.5 4.5 0 0 1 9 0v11M12 6v15.5" />
      <path d="M10 14v1.5M14 14v1.5" />
    </LauncherIcon>
  );
}

export function BellIcon() {
  return (
    <LauncherIcon>
      <path d="M2 20.5h20M4.5 17.5a7.5 7.5 0 0 1 15 0zM12 10V7.5" />
      <circle cx="12" cy="6" r="1.5" />
      <path d="M5.5 9 4 7.5M18.5 9 20 7.5M8 14.5a4.5 4.5 0 0 1 2.5-1.8" />
    </LauncherIcon>
  );
}

export function CrystalBallIcon() {
  return (
    <LauncherIcon>
      <circle cx="12" cy="9.5" r="7.5" />
      <path d="M12.5 5.5a4 4 0 1 0 3.5 5.8 3.6 3.6 0 0 1-3.5-5.8z" />
      <path d="M7.5 16 6 21.5h12L16.5 16M8 18.8h8" />
    </LauncherIcon>
  );
}
