import type { ReactNode } from "react";
import { asset } from "@/lib/format";
import "./EmptyState.css";

export type Illustration =
  | "empty-welcome" | "empty-search" | "error-network" | "offline"
  | "not-found" | "no-favorites" | "error-404" | "loading";

export function EmptyState({
  illustration,
  title,
  text,
  action,
  size = "md",
}: {
  illustration: Illustration;
  title?: string;
  text?: ReactNode;
  action?: ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <div className={`empty empty--${size}`} role={illustration.startsWith("error") ? "alert" : undefined}>
      <img className="empty__img" src={asset(`img/illustrations/${illustration}.webp`)} alt="" />
      {title && <h2 className="empty__title">{title}</h2>}
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  );
}
