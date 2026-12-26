import { type EmptyGhost, type EmptySize } from "./empty";
/** The empty slot of a list searched or filtered to nothing, with an action that clears the narrowing. */
export declare const NoResultsState: ({ filters, onClear, size, ghost, }: {
    /** Names filters rather than the search. Inside a ListQueryScope it defaults to whether a FilterBar filter is applied. */
    filters?: boolean;
    /** Clears the search and filters. Without it there is no action. */
    onClear?: () => void;
    size?: EmptySize;
    ghost?: EmptyGhost;
}) => import("react").JSX.Element;
