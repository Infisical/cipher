import * as React from "react";
// src/lib/field-context.ts
var FieldControlContext = React.createContext({});
var FieldErrorsContext = React.createContext(null);
var FieldEditContext = React.createContext(() => {});
var FieldEditProvider = FieldEditContext.Provider;
/** Returns a callback that clears the surrounding Field's validate error. A control whose value changes without an input or change event inside the Field, such as a pick in a portal, calls it on every value change. */
function useFieldEdit() {
	return React.useContext(FieldEditContext);
}
function useFieldControlAttributes(props) {
	const field = React.useContext(FieldControlContext);
	return {
		id: props.id ?? field.id,
		"aria-labelledby": props["aria-labelledby"] ?? field["aria-labelledby"],
		"aria-invalid": field["aria-invalid"] || props["aria-invalid"],
		"aria-describedby": [field["aria-describedby"], props["aria-describedby"]].filter(Boolean).join(" ") || void 0
	};
}
export { FieldControlContext, FieldEditProvider, FieldErrorsContext, useFieldControlAttributes, useFieldEdit };

//# sourceMappingURL=field-context.js.map