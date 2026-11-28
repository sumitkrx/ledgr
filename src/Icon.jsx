import {
  ArrowLeft, ArrowUpRight, Calendar, ChartPie, Check, ChevronDown, ChevronRight, CircleAlert, CircleCheck, Clock, Download, FileSpreadsheet, FileText, Folder,
  FolderPlus, HandCoins, Heart, House, Info, Languages, Link, List, LoaderCircle, LogOut, Mail, Paintbrush, Pencil,
  Phone, Plane, Plus, Printer, Search, ShieldCheck, Sparkles, Store, Trash2, TriangleAlert, Type, Undo2, User, Upload, UserPlus, Users,
  Wallet, X,
} from 'lucide-react';

// One name → one Lucide icon, so components keep a small, stable vocabulary.
const ICONS = {
  plus: Plus, x: X, search: Search, phone: Phone, edit: Pencil, trash: Trash2, check: Check, clock: Clock,
  back: ArrowLeft, logout: LogOut, users: Users, calendar: Calendar, wallet: Wallet, list: List, translate: Languages,
  alert: TriangleAlert, chevron: ChevronRight, chevronDown: ChevronDown, user: User, type: Type, note: FileText, mail: Mail, userPlus: UserPlus,
  link: Link, home: House, brush: Paintbrush, heart: Heart, sparkle: Sparkles, store: Store, plane: Plane, folder: Folder,
  folderPlus: FolderPlus, arrow: ArrowUpRight, pie: ChartPie, success: CircleCheck, error: CircleAlert, info: Info,
  undo: Undo2, loader: LoaderCircle, coins: HandCoins, shield: ShieldCheck,
  download: Download, upload: Upload, printer: Printer, sheet: FileSpreadsheet,
};

export default function Icon({ name, size = 18, className = '', strokeWidth = 1.75, ...rest }) {
  const C = ICONS[name] || Folder;
  return <C size={size} strokeWidth={strokeWidth} className={'shrink-0 ' + className} aria-hidden="true" {...rest} />;
}

export function BrandMark({ size = 32, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="brand-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#brand-g)" />
      <rect x=".5" y=".5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" strokeOpacity=".18" />
      <path d="M10.5 9.5h11M10.5 14h11M14 9.5c3.8 0 5.8 1.9 5.8 4.5s-2 4.5-5.8 4.5h-1.6l7.2 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
