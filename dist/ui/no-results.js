"use client";
import { useListQuery } from "../lib/list-query.js";
import { Button } from "./button.js";
import { EmptyState } from "./empty.js";
import { jsx } from "react/jsx-runtime";
// src/ui/no-results.tsx
/** The empty slot of a list searched or filtered to nothing, with an action that clears the narrowing. */
var NoResultsState = ({ filters, onClear, size, ghost }) => {
	const query = useListQuery();
	const byFilters = filters ?? Boolean(query && query.filters > 0);
	return /* @__PURE__ */ jsx(EmptyState, {
		size,
		ghost,
		icon: "search",
		title: byFilters ? "No results match your filters" : "No results match your search",
		actions: onClear && /* @__PURE__ */ jsx(Button, {
			variant: "outline",
			onClick: onClear,
			children: byFilters ? "Clear filters" : "Clear search"
		})
	});
};
export { NoResultsState };

//# sourceMappingURL=no-results.js.map