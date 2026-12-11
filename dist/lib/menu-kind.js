import { ScrimStateContext, holdMenuInModal } from "./modal-scrim.js";
import * as React from "react";
import { ContextMenu, DropdownMenu } from "radix-ui";
// src/lib/menu-kind.ts
/** Which menu a shared item renders in, so the DropdownMenu items also render inside a ContextMenu. */
var MenuKindContext = React.createContext("dropdown");
/**
* Whether a modal layer Cipher does not own (a modal Popover, Select or another library's dialog) is
* open, read from the body pointer lock Radix holds while one is. Menus are non-modal by default so
* opening one never restyles the whole document, but inside such a layer a non-modal menu would let one
* outside click dismiss the menu and the layer under it, and the lock is already held there, so the
* menu stays modal at little cost. Inside a Cipher Dialog, Sheet or AlertDialog it stays non-modal and
* the layer holds it modal instead (holdMenuInModal), except inside a popover in that layer: the
* popover portals outside the layer, so the hold could not cover it and the menu stays Radix-modal.
*/
var isInsideModalLayer = () => typeof document !== "undefined" && document.body.style.pointerEvents === "none";
/** Whether menus here open inside a Cipher modal layer, which holds them modal while they are open. */
var MenuInLayerContext = React.createContext(false);
/** The modal value a menu inherits, sampled each time it opens: by the trigger, by a controlled `open` prop, or on mount when it mounts open. Call `onOpenChange` from the Root's handler. */
function useInheritedModal(modal, open, defaultOpen) {
	const layer = React.useContext(ScrimStateContext);
	const inLayer = modal === void 0 && layer.open && layer.modal;
	const [state, setState] = React.useState(() => {
		const initial = open ?? defaultOpen ?? false;
		return {
			open: initial,
			insideModal: initial && isInsideModalLayer()
		};
	});
	if (open !== void 0 && open !== state.open) setState({
		open,
		insideModal: open ? isInsideModalLayer() : state.insideModal
	});
	const onOpenChange = (next) => setState((current) => ({
		open: next,
		insideModal: next ? isInsideModalLayer() : current.insideModal
	}));
	React.useEffect(() => {
		if (state.open && inLayer) return holdMenuInModal();
	}, [state.open, inLayer]);
	return [
		modal ?? (state.insideModal && !inLayer),
		onOpenChange,
		inLayer
	];
}
/** The Radix primitives for the menu an item sits in. Both share the same Menu parts and props. */
var useMenuPrimitive = () => React.useContext(MenuKindContext) === "context" ? ContextMenu : DropdownMenu;
/** True while a row action closes its menu through the row's select path, so the row's own handlers and a radio group's value change skip that synthetic select. */
var rowActionClose = { active: false };
export { MenuInLayerContext, MenuKindContext, rowActionClose, useInheritedModal, useMenuPrimitive };

//# sourceMappingURL=menu-kind.js.map