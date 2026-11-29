// Hand-tuned 20px line icons. One stroke weight everywhere so they sit quietly next to the type.
type IconProps = { className?: string };

function Icon({ className = "h-4 w-4", children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const CalendarIcon = (p: IconProps) => (
  <Icon {...p}><rect x="3" y="4.5" width="14" height="12.5" rx="2.5" /><path d="M3 8.5h14M7 2.75v3.5M13 2.75v3.5" /></Icon>
);
export const WalletIcon = (p: IconProps) => (
  <Icon {...p}><path d="M3.5 6.5v8A2.5 2.5 0 0 0 6 17h10a1 1 0 0 0 1-1v-7.5a1 1 0 0 0-1-1H5a1.5 1.5 0 0 1 0-3h9.5" /><circle cx="13.5" cy="12.25" r=".9" fill="currentColor" stroke="none" /></Icon>
);
export const PinIcon = (p: IconProps) => (
  <Icon {...p}><path d="M10 17.5s5.5-4.6 5.5-9.25a5.5 5.5 0 0 0-11 0C4.5 12.9 10 17.5 10 17.5Z" /><circle cx="10" cy="8.25" r="2" /></Icon>
);
export const SwapIcon = (p: IconProps) => (
  <Icon {...p}><path d="M4 7h11.5M12.5 3.75 15.75 7 12.5 10.25M16 13H4.5M7.5 9.75 4.25 13l3.25 3.25" /></Icon>
);
export const KeyIcon = (p: IconProps) => (
  <Icon {...p}><circle cx="7" cy="13" r="3.5" /><path d="m9.5 10.5 7-7M14 6l2 2M12 8l1.5 1.5" /></Icon>
);
export const HomeIcon = (p: IconProps) => (
  <Icon {...p}><path d="M3.5 9 10 3.5 16.5 9v7a1 1 0 0 1-1 1H12v-4.5H8V17H4.5a1 1 0 0 1-1-1Z" /></Icon>
);
export const DoorIcon = (p: IconProps) => (
  <Icon {...p}><path d="M5 17V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v13M3 17h14" /><circle cx="12" cy="10.5" r=".9" fill="currentColor" stroke="none" /></Icon>
);
export const SchoolIcon = (p: IconProps) => (
  <Icon {...p}><path d="m10 3.5 8 4-8 4-8-4 8-4Z" /><path d="M5 9v4.25c1.4 1.4 3.1 2.25 5 2.25s3.6-.85 5-2.25V9M18 7.5V12" /></Icon>
);
export const BriefcaseIcon = (p: IconProps) => (
  <Icon {...p}><rect x="2.75" y="6" width="14.5" height="10.5" rx="2" /><path d="M7 6V4.75A1.25 1.25 0 0 1 8.25 3.5h3.5A1.25 1.25 0 0 1 13 4.75V6M2.75 10.5h14.5" /></Icon>
);
export const CheckIcon = (p: IconProps) => (
  <Icon {...p}><path d="m4.5 10.5 3.5 3.5 7.5-8" /></Icon>
);
export const SparkIcon = (p: IconProps) => (
  <Icon {...p}><path d="M10 2.5c.5 3.9 2.1 5.5 6 6-3.9.5-5.5 2.1-6 6-.5-3.9-2.1-5.5-6-6 3.9-.5 5.5-2.1 6-6Z" /></Icon>
);
export const MailIcon = (p: IconProps) => (
  <Icon {...p}><rect x="2.75" y="4.5" width="14.5" height="11" rx="2" /><path d="m3.5 5.5 6.5 5 6.5-5" /></Icon>
);
export const ArrowRightIcon = (p: IconProps) => (
  <Icon {...p}><path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" /></Icon>
);
export const ArrowLeftIcon = (p: IconProps) => (
  <Icon {...p}><path d="M16 10H4M8.5 5.5 4 10l4.5 4.5" /></Icon>
);
export const ShieldIcon = (p: IconProps) => (
  <Icon {...p}><path d="M10 2.75 4 5v4.5c0 3.9 2.6 6.6 6 7.75 3.4-1.15 6-3.85 6-7.75V5l-6-2.25Z" /><path d="m7.5 10 1.75 1.75L12.75 8" /></Icon>
);
export const LockIcon = (p: IconProps) => (
  <Icon {...p}><rect x="4" y="8.5" width="12" height="8.5" rx="2" /><path d="M6.75 8.5V6.25a3.25 3.25 0 0 1 6.5 0V8.5" /></Icon>
);
export const GiftIcon = (p: IconProps) => (
  <Icon {...p}><rect x="3" y="7" width="14" height="3.5" rx="1" /><path d="M4.25 10.5V16a1 1 0 0 0 1 1h9.5a1 1 0 0 0 1-1v-5.5M10 7v10M10 7S8.9 3.5 6.75 3.5a1.75 1.75 0 0 0 0 3.5M10 7s1.1-3.5 3.25-3.5a1.75 1.75 0 0 1 0 3.5" /></Icon>
);
export const FlagIcon = (p: IconProps) => (
  <Icon {...p}><path d="M4.5 17.5V3.5M4.5 4h10l-2 3.5 2 3.5h-10" /></Icon>
);
export const BellIcon = (p: IconProps) => (
  <Icon {...p}><path d="M5 13.5V9a5 5 0 0 1 10 0v4.5l1.25 1.75H3.75L5 13.5ZM8.25 17.25a1.9 1.9 0 0 0 3.5 0" /></Icon>
);
export const CopyIcon = (p: IconProps) => (
  <Icon {...p}><rect x="7" y="7" width="10" height="10" rx="2" /><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /></Icon>
);
export const ChevronDownIcon = (p: IconProps) => (
  <Icon {...p}><path d="m5.5 8 4.5 4.5L14.5 8" /></Icon>
);
export const SearchIcon = (p: IconProps) => (
  <Icon {...p}><circle cx="9" cy="9" r="5.25" /><path d="m13 13 3.75 3.75" /></Icon>
);
export const PlusIcon = (p: IconProps) => (
  <Icon {...p}><path d="M10 4v12M4 10h12" /></Icon>
);
export const EditIcon = (p: IconProps) => (
  <Icon {...p}><path d="M12.5 4.5 15.5 7.5 7 16H4v-3l8.5-8.5Z" /></Icon>
);
export const LogoutIcon = (p: IconProps) => (
  <Icon {...p}><path d="M8 3.5H5a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 5 16.5h3M12.5 13.5 16 10l-3.5-3.5M16 10H8" /></Icon>
);
export const InfoIcon = (p: IconProps) => (
  <Icon {...p}><circle cx="10" cy="10" r="7.25" /><path d="M10 9v4.5" /><circle cx="10" cy="6.5" r=".9" fill="currentColor" stroke="none" /></Icon>
);
export const ChartIcon =(p: IconProps) => (
  <Icon {...p}><path d="M3.5 16.5h13M6 13.5v-4M10 13.5v-8M14 13.5v-6" /></Icon>
);
