const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

/**
 * The Honey Heist item sheet.
 * @extends {ItemSheetV2}
 */
export class HoneyHeistItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
	/** @override */
	static DEFAULT_OPTIONS = {
		classes: ["honeyheist", "item", "themed", "theme-light"],
		position: { width: 550, height: 400 },
		window: { resizable: true },
		form: { submitOnChange: true }
	};

	/** @override */
	static PARTS = {
		sheet: { template: "systems/honey-heist/templates/item-sheet.html" }
	};

	/** @override */
	async _prepareContext(options) {
		const context = await super._prepareContext(options);
		const item = this.item;
		const TextEditor = foundry.applications.ux.TextEditor.implementation;
		return Object.assign(context, {
			item,
			system: item.system,
			// No HTMLField behind template.json data, so sanitize before rendering.
			description: await TextEditor.enrichHTML(foundry.utils.cleanHTML(item.system.description ?? ""), {
				secrets: item.isOwner,
				relativeTo: item
			})
		});
	}
}
