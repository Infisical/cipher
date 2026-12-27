import * as React from "react";
import { type CipherLinkTarget } from "../lib/link";
import { type IconSource } from "./icon";
import { type ShellMenuEntry } from "./top-bar";
export interface SidebarLink {
    id: string;
    label: string;
    icon?: IconSource;
    href?: string;
    onClick?: () => void;
    count?: number;
    /** A Badge after the label, such as Preview. Give it collapse so the label keeps its room in a narrow sidebar. In the rail it shows as a square dot in the badge's tone, and its text joins the row's tooltip and accessible name. */
    badge?: React.ReactNode;
    external?: boolean;
    disabled?: boolean;
    drillIn?: boolean;
    link?: CipherLinkTarget;
    level?: string;
    /** A product hue in degrees for the row's icon, such as each product's row at the organization level. At rest only light shows it; dark keeps every rest icon neutral. Hovering or focusing the row shows it in both. */
    hue?: number;
    /** A hue in degrees whose subtle scope the row keeps whatever scope surrounds the sidebar, for a row that is not a product row, such as an organization-level row inside a product's route. Its icon takes that hue on hover and when current, and its current highlight follows that scope instead of the route's. Children of a group inherit it. */
    scopeHue?: number;
    /** draw redraws the row's icon strokes when the row is hovered or focused, like a product Card's icon. Cipher glyphs only; off under reduced motion. */
    iconMotion?: "draw";
}
export interface SidebarItem extends SidebarLink {
    children?: readonly SidebarLink[];
    defaultOpen?: boolean;
}
export interface SidebarSection {
    label?: string;
    icon?: IconSource;
    items: readonly SidebarItem[];
}
export interface SidebarSpace {
    id: string;
    label: string;
    icon: IconSource;
    sections: readonly SidebarSection[];
}
export interface SidebarScope {
    id: string;
    back: SidebarLink;
    sections: readonly SidebarSection[];
}
export interface SidebarLevel {
    id: string;
    label: string;
    parent?: string;
    sections: readonly SidebarSection[];
}
export interface SidebarHelp {
    status?: {
        label: string;
        href: string;
        state?: "ok" | "warn" | "bad";
    };
    whatsNew?: {
        onSelect: () => void;
        unread?: number;
        latest?: string;
        label?: string;
    };
    items?: readonly ShellMenuEntry[];
    version?: string;
    label?: string;
}
export interface SidebarAnnouncements {
    unread: number;
    onClick: () => void;
    label?: string;
}
export interface SidebarProps {
    sections?: readonly SidebarSection[];
    levels?: readonly SidebarLevel[];
    scope?: SidebarScope;
    spaces?: readonly SidebarSpace[];
    space?: string;
    defaultSpace?: string;
    onSpaceChange?: (space: string) => void;
    spacesLabel?: string;
    current?: string;
    onNavigate?: (item: SidebarLink) => void;
    help?: SidebarHelp;
    announcements?: SidebarAnnouncements;
    footerItems?: readonly SidebarItem[];
    footer?: React.ReactNode;
    footerIcon?: IconSource;
    footerLabel?: string;
    /** A square dot on the rail's footer button, for state the hidden footer holds, such as a usage warning. Say what it means in `footerLabel`. */
    footerIndicator?: "accent" | "warn" | "bad";
    collapsed?: boolean;
    defaultCollapsed?: boolean;
    onCollapsedChange?: (collapsed: boolean) => void;
    collapsible?: boolean;
    header?: React.ReactNode;
    edge?: boolean;
    label?: string;
    className?: string;
}
export declare const Sidebar: (props: SidebarProps) => React.JSX.Element;
