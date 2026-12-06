import type { ReactNode } from "react";
import { ADMIN_LOCALE } from "@/lib/auth/paths";

/**
 * The admin area is built in English only (`ADMIN_LOCALE`): every page below
 * inherits these params, so a deploy holds one copy of each admin page instead
 * of one per site language. The proxy leads the other languages' admin
 * addresses here (`adminAddressFor`).
 */
export function generateStaticParams() {
  return [{ locale: ADMIN_LOCALE }];
}

export default function AdminAreaLayout({ children }: { children: ReactNode }) {
  return children;
}
