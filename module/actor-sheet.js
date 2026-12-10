const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

/**
 * The Honey Heist character sheet.
 * @extends {ActorSheetV2}
 */
export class HoneyHeistActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
	/** @override */
	static DEFAULT_OPTIONS = {
		classes: ["honeyheist", "actor", "themed", "theme-light"],
		position: { width: 750, height: 625 },
		window: { resizable: false },
		form: { submitOnChange: true },
		actions: {
			rollAttribute: HoneyHeistActorSheet.#onRollAttribute,
			transferStat: HoneyHeistActorSheet.#onTransferStat,
			rollStat: HoneyHeistActorSheet.#onRollStat,
			addItem: HoneyHeistActorSheet.#onAddItem,
			editItem: HoneyHeistActorSheet.#onEditItem,
			deleteItem: HoneyHeistActorSheet.#onDeleteItem,
			rollItem: HoneyHeistActorSheet.#onRollItem,
			rollDisguise: HoneyHeistActorSheet.#onRollDisguise,
			checkHuman: HoneyHeistActorSheet.#onCheckHuman
		}
	};

	/** Whether the optional disguise rules are switched on for this world. */
	static get disguisesEnabled() {
		return game.settings.get("honey-heist", "disguises");
	}

	/** The sheet is taller when it has the Disguise section. */
	static get sheetHeight() {
		return this.disguisesEnabled ? 800 : 625;
	}

	/** @override */
	_initializeApplicationOptions(options) {
		options = super._initializeApplicationOptions(options);
		options.position.height = HoneyHeistActorSheet.sheetHeight;
		return options;
	}

	/** @override */
	static PARTS = {
		sheet: {
			template: "systems/honey-heist/templates/actor-sheet.html",
			scrollable: [".hh-item-list"]
		}
	};

	/** @override */
	async _prepareContext(options) {
		const context = await super._prepareContext(options);
		const actor = this.actor;
		const system = actor.system;
		const TextEditor = foundry.applications.ux.TextEditor.implementation;
		// The server now cleans these HTML fields on every write (htmlFields in
		// system.json), but text saved before that was never cleaned, so clean it here too.
		const enrich = (html) => TextEditor.enrichHTML(foundry.utils.cleanHTML(html ?? ""), {
			secrets: actor.isOwner,
			relativeTo: actor
		});

		// The two extra hats can't themselves be "Roll Twice!".
		const config = CONFIG.HONEYHEIST;
		const extraHats = { ...config.hats };
		delete extraHats["roll-twice"];

		const items = [];
		for (const item of actor.items) {
			items.push({
				id: item.id,
				name: item.name,
				img: item.img,
				description: await enrich(item.system.description)
			});
		}

		return Object.assign(context, {
			actor,
			system,
			config,
			extraHats,
			showExtraHats: system.hat === "roll-twice",
			// A stat at six means the end for this bear, so show it in red.
			bearAtEnd: system.stats.bear === 6,
			criminalAtEnd: system.stats.criminal === 6,
			biography: await enrich(system.biography),
			items,
			...this._prepareDisguise()
		});
	}

	/** Context for the optional Disguise section. */
	_prepareDisguise() {
		const disguisesEnabled = HoneyHeistActorSheet.disguisesEnabled;
		if (!disguisesEnabled) return { disguisesEnabled };
		const tables = CONFIG.HONEYHEIST.disguise;
		const disguise = this.actor.system.disguise;
		const slot = (field, label, choices) => ({ field, label: game.i18n.localize(label), choices, value: disguise[field] });
		const signed = (n) => (n > 0 ? `+${n}` : `\u2212${-n}`);
		const accessories = tables.accessory.map((name, i) => (i ? `${name} (${signed(tables.accessoryModifier[i])})` : name));
		return {
			disguisesEnabled,
			disguiseSlots: [
				slot("colour", "HH.DisguiseColour", tables.colour),
				slot("top", "HH.DisguiseTop", tables.top),
				slot("pattern", "HH.DisguisePattern", tables.pattern),
				slot("bottom", "HH.DisguiseBottom", tables.bottom),
				{ ...slot("accessory", "HH.DisguiseAccessory", accessories), optional: true }
			],
			hbs: disguise.hbs ?? "\u2014"
		};
	}

	/**
	 * Roll a random value for one of the attribute selects (descriptor, type, role, hat).
	 * @this {HoneyHeistActorSheet}
	 */
	static async #onRollAttribute(event, target) {
		if (!this.isEditable) return;
		const roll = new Roll(target.dataset.roll, this.actor.getRollData());
		await roll.evaluate();
		const attribute = target.closest(".attribute");
		const label = attribute.querySelector("label").innerText;
		const select = attribute.querySelector("select");
		const attributeName = select.name;
		// Option 0 is the "Roll" placeholder, so the +1 on each formula skips it.
		const option = select.options[roll.total - 1];

		await this.actor.update({ [attributeName]: option.value });

		// If you roll an 8 on the d8 hat roll (a total of 9 with the +1 offset),
		// you get two hats! The extra hat fields appear when the sheet re-renders.
		const twoHats = attributeName === "system.hat" && roll.total === 9;
		await roll.toMessage({
			speaker: ChatMessage.getSpeaker({ actor: this.actor }),
			content: `<h2>${label} Roll</h2><h3>${option.innerText}${twoHats ? " You get two hats!!" : ""}</h3>`
		});
	}

	/**
	 * Manually move a point into Bear or Criminal.
	 * @this {HoneyHeistActorSheet}
	 */
	static async #onTransferStat(event, target) {
		if (!this.isEditable) return;
		const isBearRoll = this._isBearRoll(target);
		const isEnd = await this._updateStatsAsync(isBearRoll ? 1 : -1, null, isBearRoll);
		if (!isEnd) {
			await ChatMessage.create({
				content: game.i18n.localize(isBearRoll ? "HH.CriminalToBear" : "HH.BearToCriminal"),
				speaker: ChatMessage.getSpeaker({ actor: this.actor })
			});
		}
	}

	/**
	 * Roll against Bear or Criminal, with one die or two (keep lowest).
	 * @this {HoneyHeistActorSheet}
	 */
	static async #onRollStat(event, target) {
		if (!this.isEditable) return;
		const isBearRoll = this._isBearRoll(target);
		const stats = this.actor.system.stats;
		const currentValue = isBearRoll ? stats.bear : stats.criminal;
		const roll = new Roll(target.dataset.roll, this.actor.getRollData());
		await roll.evaluate();
		const isSuccess = roll.total <= currentValue;
		const rollSuccess = game.i18n.localize(isSuccess ? "HH.Success" : "HH.Failed");
		const actionMessage = game.i18n.localize(isSuccess ? "HH.GreedMessage" : "HH.FrustrationMessage");
		const rollFor = game.i18n.localize(isBearRoll ? "HH.RollForBear" : "HH.RollForCriminal");

		// FRUSTRATION: When the plan fails and you run into
		// difficulty, move one point from Criminal into Bear.
		// GREED: When the plan goes off without a hitch, move
		// one point from Bear into Criminal.
		const isEnd = await this._updateStatsAsync(isSuccess ? -1 : 1, roll, isBearRoll);

		if (!isEnd) {
			await roll.toMessage({
				speaker: ChatMessage.getSpeaker({ actor: this.actor }),
				flavor: `${rollFor}: ${rollSuccess}. <p>${actionMessage}</p>`
			});
		}
	}

	/** @this {HoneyHeistActorSheet} */
	static async #onAddItem(event, target) {
		if (!this.isEditable) return;
		const [item] = await this.actor.createEmbeddedDocuments("Item", [
			{ type: "item", name: game.i18n.localize("HH.NewItemName") }
		]);
		item?.sheet.render({ force: true });
	}

	/** @this {HoneyHeistActorSheet} */
	static async #onEditItem(event, target) {
		this._getItem(target)?.sheet.render({ force: true });
	}

	/** @this {HoneyHeistActorSheet} */
	static async #onDeleteItem(event, target) {
		if (!this.isEditable) return;
		const item = this._getItem(target);
		if (!item) return;
		const confirmed = await foundry.applications.api.DialogV2.confirm({
			window: { title: `${game.i18n.localize("HH.ConfirmItemDelete")}: ${item.name}` },
			content: `<p>${game.i18n.localize("HH.ConfirmItemDeleteText")}</p>`,
			rejectClose: false,
			modal: true
		});
		if (confirmed) await item.delete();
	}

	/** @this {HoneyHeistActorSheet} */
	static async #onRollItem(event, target) {
		const item = this._getItem(target);
		if (!item) return;
		const { escapeHTML, cleanHTML } = foundry.utils;
		const name = escapeHTML(item.name);
		await ChatMessage.create({
			speaker: ChatMessage.getSpeaker({ actor: this.actor }),
			content: `
				<div class="honeyheist">
					<div class="chatItem flexrow">
						<div class="item-image" tabindex="0" aria-label="${name}" style="background-image: url('${escapeHTML(item.img)}')"></div>
						<h4>${name}</h4>
					</div>
				</div>
				<div>${cleanHTML(item.system.description ?? "")}</div>`
		});
	}

	/**
	 * Roll a d6 for one piece of the disguise. The accessory roll is optional,
	 * since it can lower the Human Believability Score.
	 * @this {HoneyHeistActorSheet}
	 */
	static async #onRollDisguise(event, target) {
		if (!this.isEditable) return;
		const field = target.dataset.field;
		const tables = CONFIG.HONEYHEIST.disguise;
		const roll = await new Roll("1d6").evaluate();
		await this.actor.update({ [`system.disguise.${field}`]: roll.total });

		const label = target.closest(".disguise-slot").querySelector("label").innerText;
		let result = tables[field][roll.total];
		if (field === "accessory") {
			const modifier = tables.accessoryModifier[roll.total];
			result += ` (${modifier > 0 ? "+" : "\u2212"}${Math.abs(modifier)} HBS)`;
		}
		const hbs = this.actor.system.disguise.hbs;
		const hbsLine = hbs === null ? "" : `<p>${game.i18n.localize("HH.HBSLong")}: <strong>${hbs}</strong></p>`;
		await roll.toMessage({
			speaker: ChatMessage.getSpeaker({ actor: this.actor }),
			content: `<h2>${label} Roll</h2><h3>${foundry.utils.escapeHTML(result)}</h3>${hbsLine}`
		});
	}

	/**
	 * When humans see the bear, the Bear Master rolls 4d6: equal to or under the
	 * HBS passes as human. This only rolls dice, so a read-only sheet can use it.
	 * @this {HoneyHeistActorSheet}
	 */
	static async #onCheckHuman(event, target) {
		const hbs = this.actor.system.disguise.hbs;
		if (hbs === null) {
			ui.notifications.warn("HH.HumanCheckNeedsOutfit", { localize: true });
			return;
		}
		const roll = await new Roll("4d6").evaluate();
		const passes = roll.total <= hbs;
		const outcome = game.i18n.localize(passes ? "HH.PassesAsHuman" : "HH.Outed");
		await roll.toMessage({
			speaker: ChatMessage.getSpeaker({ actor: this.actor }),
			flavor: `${game.i18n.localize("HH.HumanCheck")} (HBS ${hbs}): ${game.i18n.localize(passes ? "HH.Success" : "HH.Failed")}. <p>${outcome}</p>`
		});
	}

	/**
	 * Find the embedded Item for a control inside an item row.
	 * @param {HTMLElement} target
	 * @returns {Item|undefined}
	 */
	_getItem(target) {
		const itemId = target.closest("[data-item-id]")?.dataset.itemId;
		return this.actor.items.get(itemId);
	}

	async _updateStatsAsync(offset, roll, isBearRoll) {
		// The data model keeps these as integers, even for actors saved as strings.
		let { bear: bearStat, criminal: criminalStat } = this.actor.system.stats;

		let endResult = (isBearRoll && bearStat === 6) || (!isBearRoll && criminalStat === 6);

		if (!endResult) {
			// Adjust the current values based on the given offset.
			bearStat += offset;
			criminalStat -= offset;

			// Only need to check one or the other stat value to make sure they're in the 0-6 range.
			if (bearStat >= 0 && bearStat <= 6) {
				await this.actor.update({ "system.stats.bear": bearStat, "system.stats.criminal": criminalStat });

				// Check to see if either the bear or criminal stat has reached 6,
				// which means it's the end for this bear.
				let endMessage = null;
				if (bearStat === 6) endMessage = "HH.BearEndMessage";
				else if (criminalStat === 6) endMessage = "HH.CriminalEndMessage";

				if (endMessage) {
					endResult = true;
					const speaker = ChatMessage.getSpeaker({ actor: this.actor });
					const text = game.i18n.localize(endMessage);
					if (roll) await roll.toMessage({ speaker, flavor: text });
					else await ChatMessage.create({ speaker, content: text });
				}
			}
		}

		return endResult;
	}

	_isBearRoll(element) {
		return element.closest("#stat-bear") !== null;
	}
}
