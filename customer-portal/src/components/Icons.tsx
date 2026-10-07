// One authored icon set: 20px grid, 1.75 stroke, round caps. Decorative by default.
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 20, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const PlusIcon = (p: IconProps) => <Icon {...p}><path d="M10 4.5v11M4.5 10h11" /></Icon>;
export const SearchIcon = (p: IconProps) => <Icon {...p}><circle cx="9" cy="9" r="5.25" /><path d="m13 13 3.5 3.5" /></Icon>;
export const ChevronDownIcon = (p: IconProps) => <Icon {...p}><path d="m5.5 8 4.5 4.5L14.5 8" /></Icon>;
export const ChevronLeftIcon = (p: IconProps) => <Icon {...p}><path d="M12 5.5 7.5 10l4.5 4.5" /></Icon>;
export const ChevronRightIcon = (p: IconProps) => <Icon {...p}><path d="m8 5.5 4.5 4.5L8 14.5" /></Icon>;
export const CheckIcon = (p: IconProps) => <Icon {...p}><path d="m4.5 10.5 3.5 3.5 7.5-8" /></Icon>;
export const AlertIcon = (p: IconProps) => <Icon {...p}><path d="M10 3.5 2.75 16h14.5L10 3.5Z" /><path d="M10 8.25v3.5M10 13.9v.1" /></Icon>;
export const ArrowLeftIcon = (p: IconProps) => <Icon {...p}><path d="M15.5 10h-11M9 5.5 4.5 10 9 14.5" /></Icon>;
export const ArrowRightIcon = (p: IconProps) => <Icon {...p}><path d="M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5" /></Icon>;
export const MenuIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 6h13M3.5 10h13M3.5 14h13" /></Icon>;
export const CloseIcon = (p: IconProps) => <Icon {...p}><path d="m5.5 5.5 9 9M14.5 5.5l-9 9" /></Icon>;
export const SendIcon = (p: IconProps) => <Icon {...p}><path d="M16.5 3.5 8.75 11.25M16.5 3.5l-5 13-2.75-5.25L3.5 8.5l13-5Z" /></Icon>;
export const RefreshIcon = (p: IconProps) => <Icon {...p}><path d="M15.75 9.25A5.75 5.75 0 1 0 14 13.5" /><path d="M16 4.75v4.5h-4.5" /></Icon>;
export const InboxIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 11.5 5.25 4.5h9.5l1.75 7v4H3.5v-4Z" /><path d="M3.5 11.5h4l1 2h3l1-2h4" /></Icon>;
export const ChatIcon = (p: IconProps) => <Icon {...p}><path d="M4 4.5h12v8.25H9.5L6 15.5v-2.75H4V4.5Z" /></Icon>;
export const UserIcon = (p: IconProps) => <Icon {...p}><circle cx="10" cy="7" r="3" /><path d="M4 16.25c.8-2.6 3.1-4 6-4s5.2 1.4 6 4" /></Icon>;
export const SignInIcon = (p: IconProps) => <Icon {...p}><path d="M11.5 4h3.75v12H11.5M8 6.5 11.5 10 8 13.5M11.5 10H3.5" /></Icon>;
export const RouteRaiseIcon = (p: IconProps) => <Icon {...p}><path d="M5 3.5h7l3 3v10H5v-13Z" /><path d="M12 3.5v3h3M10 9v5M7.5 11.5h5" /></Icon>;
export const RouteTrackIcon = (p: IconProps) => <Icon {...p}><circle cx="5" cy="5" r="1.75" /><circle cx="15" cy="15" r="1.75" /><path d="M6.75 5H12a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h5.25" /></Icon>;
export const RouteReplyIcon = ChatIcon;
