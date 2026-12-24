import * as React from "react";
import { type PresenceReport } from "./presence-count";
declare const StretchedLinkContext: React.Context<PresenceReport | null>;
/**
 * A table row or Card whose own stretched RowLink or CardLink covers it. A link inside a nested host,
 * such as a row in a Card's table, belongs to that host and never makes the outer one clickable.
 */
export declare function useStretchedLinkHost(): readonly [boolean, PresenceReport];
/** Reports the link to its host and returns whether one exists, since a link with no host has nothing to cover. */
export declare function useStretchedLink(active: boolean): boolean;
declare const RowButtonContext: React.Context<PresenceReport | null>;
/** A table row covered by its own RowButton, which acts in place, so the row keeps the default cursor. */
export declare function useRowButtonHost(): readonly [boolean, PresenceReport];
export declare function useRowButton(active: boolean): void;
declare const CellLinkContext: React.Context<PresenceReport | null>;
/** A table cell whose own CellLink covers it, without making the row clickable. */
export declare function useCellLinkHost(): readonly [boolean, PresenceReport];
export declare function useCellLink(active: boolean): void;
export { CellLinkContext, RowButtonContext, StretchedLinkContext };
