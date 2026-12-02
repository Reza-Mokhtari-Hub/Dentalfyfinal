import React from "react";
import {
  CheckCircle2,
  Clock,
  FileEdit,
  AlertTriangle,
  XCircle,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Inbox,
} from "lucide-react";
import type { PostStatus } from "../../types";

export const POST_STATUS_META: Record<
  PostStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  published: {
    label: "منتشرشده",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
    icon: CheckCircle2,
  },
  approved: {
    label: "تاییدشده",
    className: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
    icon: BadgeCheck,
  },
  pending: {
    label: "در صف بازبینی",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
    icon: Clock,
  },
  revision_required: {
    label: "نیازمند اصلاح",
    className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60",
    icon: AlertTriangle,
  },
  draft: {
    label: "پیش‌نویس",
    className: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    icon: FileEdit,
  },
  rejected: {
    label: "ردشده",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
    icon: XCircle,
  },
};

export function StatusBadge({ status }: { status: PostStatus | string }) {
  const meta = POST_STATUS_META[(status as PostStatus) || "draft"] || POST_STATUS_META.draft;
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${meta.className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}

export function RoleLabel({ role }: { role: string }) {
  const map: Record<string, { label: string; style: string }> = {
    admin: {
      label: "مدیر ارشد",
      style: "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100",
    },
    editor: {
      label: "دبیر علمی",
      style: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
    },
    author: {
      label: "نویسنده",
      style: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60",
    },
    student: {
      label: "دانشجو",
      style: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    },
  };
  const item = map[role] || map.student;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${item.style}`}>
      {item.label}
    </span>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "teal",
  onClick,
}: {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "teal" | "sky" | "amber" | "rose" | "slate";
  onClick?: () => void;
}) {
  const toneClasses: Record<string, string> = {
    teal: "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300",
    sky: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`text-right w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between gap-4 transition-colors ${
        onClick ? "hover:border-teal-400 dark:hover:border-teal-600 cursor-pointer" : ""
      }`}
    >
      <div className="space-y-1.5 min-w-0">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{title}</p>
        <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
          {typeof value === "number" ? value.toLocaleString("fa-IR") : value}
        </p>
        {subtitle && <p className="text-[11px] text-slate-400 dark:text-slate-500">{subtitle}</p>}
      </div>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${toneClasses[tone] || toneClasses.teal}`}>
        <Icon className="w-5 h-5" />
      </div>
    </Tag>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: "success" | "error" | "info"; text: string } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const styles =
    toast.type === "error"
      ? "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/70 dark:border-rose-800 dark:text-rose-200"
      : toast.type === "info"
      ? "bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950/70 dark:border-sky-800 dark:text-sky-200"
      : "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-200";
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 left-5 sm:left-auto sm:max-w-md z-50 px-4 py-3 rounded-xl border shadow-lg flex items-center justify-between gap-3 text-xs font-bold ${styles}`}
      dir="rtl"
    >
      <span className="leading-relaxed">{toast.text}</span>
      <button type="button" onClick={onDismiss} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "تایید",
  cancelLabel = "انصراف",
  tone = "danger",
  requireInputLabel,
  inputValue,
  onInputChange,
  isBusy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning" | "primary";
  requireInputLabel?: string;
  inputValue?: string;
  onInputChange?: (val: string) => void;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  const confirmCls =
    tone === "danger"
      ? "bg-rose-600 hover:bg-rose-700 text-white"
      : tone === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white"
      : "bg-teal-600 hover:bg-teal-700 text-white";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
          <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
        {requireInputLabel && onInputChange && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">{requireInputLabel}</label>
            <textarea
              value={inputValue || ""}
              onChange={(e) => onInputChange(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-teal-500"
              placeholder="توضیحات یا بازخورد خود را بنویسید..."
            />
          </div>
        )}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50 ${confirmCls}`}
          >
            {isBusy ? "در حال انجام..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function PaginationBar({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-4 pt-3 text-xs text-slate-500 dark:text-slate-400">
      <span className="tabular-nums">
        صفحه {page.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")} ({totalItems.toLocaleString("fa-IR")} مورد)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold"
        >
          <ChevronRight className="w-3.5 h-3.5" /> قبلی
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold"
        >
          بعدی <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
