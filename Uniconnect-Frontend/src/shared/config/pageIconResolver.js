import { LayoutDashboard } from "lucide-react";
import { PAGE_ICON_BY_LABEL } from "./navIcons";

export function resolvePageIcon(title, IconProp) {
  if (IconProp) return IconProp;
  return PAGE_ICON_BY_LABEL[title] || LayoutDashboard;
}
